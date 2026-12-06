import BaseController from '../core/BaseController.js';
import reviewService from '../services/ReviewService.js';

/**
 * ReviewController handles HTTP requests for creating and querying customer reviews.
 */
class ReviewController extends BaseController {
  createReview = this.handle(async (req, res) => {
    const { review, updated } = await reviewService.createOrUpdateReview(
      req.user,
      req.body,
      req.app.get('io')
    );

    if (updated) {
      return this.ok(res, 'Review updated successfully', { review });
    }
    return this.created(res, 'Review submitted successfully', { review });
  });

  getBarberReviews = this.handle(async (req, res) => {
    const data = await reviewService.getBarberReviews(req.params.barberId);
    this.ok(res, 'Reviews fetched successfully', data);
  });

  getBookingReview = this.handle(async (req, res) => {
    const review = await reviewService.getBookingReview(req.user, req.params.bookingId);
    this.ok(res, 'Booking review fetched', { review });
  });

  getMyReviews = this.handle(async (req, res) => {
    const reviews = await reviewService.getMyReviews(req.user._id);
    this.ok(res, 'My reviews fetched successfully', { reviews });
  });
}

const controller = new ReviewController();

export const {
  createReview,
  getBarberReviews,
  getBookingReview,
  getMyReviews
} = controller;
