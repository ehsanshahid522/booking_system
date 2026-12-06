import express from 'express';
import {
  createBooking,
  getMyBookings,
  getBookingById,
  getAvailableSlots,
  updateBookingStatus,
  payBooking
} from '../controllers/booking.controller.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// Public / flexible slot checking
router.get('/available-slots', getAvailableSlots);

// Protected routes
router.use(protect);

router.post('/', authorize('customer', 'barber'), createBooking);
router.get('/my', getMyBookings);
router.get('/:id', getBookingById);
router.post('/:id/pay', authorize('customer'), payBooking);
router.put('/:id/status', updateBookingStatus);

export default router;
