import BaseController from '../core/BaseController.js';
import bookingService from '../services/BookingService.js';

/**
 * BookingController handles HTTP endpoints for slots, booking lifecycle, and payments.
 */
class BookingController extends BaseController {
  getAvailableSlots = this.handle(async (req, res) => {
    const data = await bookingService.getAvailableSlots(req.query.barberId, req.query.date);
    this.ok(res, 'Slots fetched successfully', data);
  });

  createBooking = this.handle(async (req, res) => {
    const booking = await bookingService.createBooking(req.user, req.body, req.app.get('io'));
    this.created(res, 'Booking created successfully', { booking });
  });

  getMyBookings = this.handle(async (req, res) => {
    const bookings = await bookingService.getMyBookings(req.user);
    this.ok(res, 'Bookings fetched successfully', { bookings });
  });

  getBookingById = this.handle(async (req, res) => {
    const booking = await bookingService.getBookingById(req.user, req.params.id);
    this.ok(res, 'Booking details fetched', { booking });
  });

  updateBookingStatus = this.handle(async (req, res) => {
    const booking = await bookingService.updateBookingStatus(
      req.user,
      req.params.id,
      req.body.status,
      req.app.get('io')
    );
    this.ok(res, 'Booking status updated', { booking });
  });

  payBooking = this.handle(async (req, res) => {
    const booking = await bookingService.payBooking(req.user, req.params.id);
    this.ok(res, 'Payment successful', { booking });
  });
}

const controller = new BookingController();

export const {
  getAvailableSlots,
  createBooking,
  getMyBookings,
  getBookingById,
  updateBookingStatus,
  payBooking
} = controller;
