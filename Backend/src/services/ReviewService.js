import BaseService from '../core/BaseService.js';
import Review from '../models/Review.js';
import Booking from '../models/Booking.js';
import ApiError from '../utils/ApiError.js';

/**
 * ReviewService manages customer ratings, review creation/updates, and rating statistics.
 */
class ReviewService extends BaseService {
  async createOrUpdateReview(user, { bookingId, rating, comment }, io) {
    const trimmedComment = typeof comment === 'string' ? comment.trim() : '';
    if (!bookingId || rating === undefined || rating === null || !trimmedComment) {
      throw new ApiError(400, 'Booking ID, rating (1-5), and comment are required');
    }

    const numericRating = Number(rating);
    if (!Number.isFinite(numericRating) || numericRating < 1 || numericRating > 5) {
      throw new ApiError(400, 'Rating must be between 1 and 5');
    }

    const booking = await Booking.findById(bookingId).select('customer barber status').lean();
    this.assertFound(booking, 'Booking not found');

    this.assertAuthorized(
      booking.customer.toString() === user._id.toString(),
      'Not authorized to review this booking'
    );

    if (booking.status !== 'completed') {
      throw new ApiError(400, 'Can only review completed appointments');
    }

    let review = await Review.findOne({ booking: bookingId });
    if (review) {
      review.rating = numericRating;
      review.comment = trimmedComment;
      await review.save();
      await review.populate('customer', 'name avatar');
      return { review, updated: true };
    }

    review = await Review.create({
      booking: bookingId,
      customer: user._id,
      barber: booking.barber,
      rating: numericRating,
      comment: trimmedComment
    });

    await review.populate('customer', 'name avatar');

    this.emitSocket(
      io,
      'new_review',
      {
        review,
        message: `${user.name || 'A customer'} left a ${numericRating}★ review.`
      },
      `user_${booking.barber}`
    );

    return { review, updated: false };
  }

  async getBarberReviews(barberId) {
    const reviews = await Review.find({ barber: barberId })
      .populate('customer', 'name avatar')
      .sort('-createdAt')
      .lean();

    const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let sum = 0;

    for (const r of reviews) {
      const star = Math.min(5, Math.max(1, Math.round(r.rating)));
      if (distribution[star] !== undefined) distribution[star]++;
      sum += r.rating;
    }

    const totalReviews = reviews.length;
    const avgRating = totalReviews > 0 ? Math.round((sum / totalReviews) * 10) / 10 : 0;

    return {
      reviews,
      stats: {
        totalReviews,
        avgRating,
        distribution
      }
    };
  }

  async getBookingReview(user, bookingId) {
    const [booking, review] = await Promise.all([
      Booking.findById(bookingId).select('customer barber').lean(),
      Review.findOne({ booking: bookingId })
        .populate('customer', 'name avatar')
        .lean()
    ]);

    this.assertFound(booking, 'Booking not found');

    const isCustomer = booking.customer?.toString() === user._id.toString();
    const isBarber = booking.barber?.toString() === user._id.toString();
    const isAdmin = user.role === 'admin';

    this.assertAuthorized(
      isCustomer || isBarber || isAdmin,
      'Not authorized to view this booking review'
    );

    return review;
  }

  async getMyReviews(userId) {
    return Review.find({ customer: userId })
      .populate('barber', 'name shopName avatar')
      .populate('booking', 'date service startTime')
      .sort('-createdAt')
      .lean();
  }
}

export default new ReviewService();

