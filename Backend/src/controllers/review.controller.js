import Review from '../models/Review.js';
import Booking from '../models/Booking.js';
import ApiResponse from '../utils/ApiResponse.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../middleware/asyncHandler.js';

// @desc    Create new review
// @route   POST /api/reviews
// @access  Private (Customer)
export const createReview = asyncHandler(async (req, res) => {
  const { bookingId, rating, comment } = req.body;
  const trimmedComment = typeof comment === 'string' ? comment.trim() : '';

  if (!bookingId || rating === undefined || rating === null || !trimmedComment) {
    throw new ApiError(400, 'Booking ID, rating (1-5), and comment are required');
  }

  const numericRating = Number(rating);
  if (!Number.isFinite(numericRating) || numericRating < 1 || numericRating > 5) {
    throw new ApiError(400, 'Rating must be between 1 and 5');
  }

  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new ApiError(404, 'Booking not found');
  }

  if (booking.customer.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Not authorized to review this booking');
  }

  // Check if appointment is completed
  if (booking.status !== 'completed') {
    throw new ApiError(400, 'Can only review completed appointments');
  }

  // Check if review already exists
  let review = await Review.findOne({ booking: bookingId });
  if (review) {
    review.rating = numericRating;
    review.comment = trimmedComment;
    await review.save();
    await review.populate('customer', 'name avatar');
    return new ApiResponse(res, 200, 'Review updated successfully', { review });
  }

  review = await Review.create({
    booking: bookingId,
    customer: req.user._id,
    barber: booking.barber,
    rating: numericRating,
    comment: trimmedComment
  });

  await review.populate('customer', 'name avatar');

  // Notify barber via Socket.io if available
  const io = req.app.get('io');
  if (io) {
    io.to(`user_${booking.barber}`).emit('new_review', {
      review,
      message: `${req.user.name || 'A customer'} left a ${numericRating}★ review.`
    });
  }

  new ApiResponse(res, 201, 'Review submitted successfully', { review });
});

// @desc    Get reviews for a barber
// @route   GET /api/reviews/barber/:barberId
// @access  Public
export const getBarberReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ barber: req.params.barberId })
    .populate('customer', 'name avatar')
    .sort('-createdAt');

  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let sum = 0;
  reviews.forEach(r => {
    const star = Math.min(5, Math.max(1, Math.round(r.rating)));
    if (distribution[star] !== undefined) distribution[star]++;
    sum += r.rating;
  });

  const totalReviews = reviews.length;
  const avgRating = totalReviews > 0 ? Math.round((sum / totalReviews) * 10) / 10 : 0;

  new ApiResponse(res, 200, 'Reviews fetched successfully', {
    reviews,
    stats: {
      totalReviews,
      avgRating,
      distribution
    }
  });
});

// @desc    Get review for a specific booking
// @route   GET /api/reviews/booking/:bookingId
// @access  Private
export const getBookingReview = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.bookingId).select('customer barber');
  if (!booking) {
    throw new ApiError(404, 'Booking not found');
  }

  const isCustomer = booking.customer?.toString() === req.user._id.toString();
  const isBarber = booking.barber?.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';

  if (!isCustomer && !isBarber && !isAdmin) {
    throw new ApiError(403, 'Not authorized to view this booking review');
  }

  const review = await Review.findOne({ booking: req.params.bookingId })
    .populate('customer', 'name avatar');

  new ApiResponse(res, 200, 'Booking review fetched', { review });
});

// @desc    Get current user reviews
// @route   GET /api/reviews/my
// @access  Private
export const getMyReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ customer: req.user._id })
    .populate('barber', 'name shopName avatar')
    .populate('booking', 'date service startTime')
    .sort('-createdAt');

  new ApiResponse(res, 200, 'My reviews fetched successfully', { reviews });
});
