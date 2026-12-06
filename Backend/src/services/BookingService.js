import BaseService from '../core/BaseService.js';
import Booking from '../models/Booking.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import Service from '../models/Service.js';
import Review from '../models/Review.js';
import ApiError from '../utils/ApiError.js';

const DEFAULT_SLOTS = [
  '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM',
  '11:00 AM', '11:30 AM', '02:00 PM', '02:30 PM',
  '03:00 PM', '03:30 PM', '04:00 PM', '04:30 PM',
  '05:00 PM', '05:30 PM', '06:00 PM', '06:30 PM', '07:00 PM'
];

const VALID_STATUSES = new Set(['confirmed', 'completed', 'cancelled', 'no_show', 'manual_offline']);

const STATUS_MESSAGES = {
  confirmed: 'accepted and confirmed',
  cancelled: 'cancelled',
  completed: 'marked as completed',
  no_show: 'marked as no-show',
  manual_offline: 'updated manually'
};

/**
 * BookingService centralizes slot availability, booking creation, status transitions, and payment.
 */
class BookingService extends BaseService {
  timeToMinutes(timeStr) {
    if (!timeStr) return 0;
    const parts = timeStr.trim().split(' ');
    const [hStr, mStr] = parts[0].split(':');
    let h = parseInt(hStr, 10);
    const m = parseInt(mStr || '0', 10);
    const period = parts[1]?.toUpperCase();
    if (period === 'PM' && h !== 12) h += 12;
    if (period === 'AM' && h === 12) h = 0;
    return h * 60 + m;
  }

  minutesToTime(minutes) {
    let h = Math.floor(minutes / 60);
    const m = minutes % 60;
    const period = h >= 12 ? 'PM' : 'AM';
    if (h === 0) h = 12;
    else if (h > 12) h -= 12;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
  }

  async getAvailableSlots(barberId, date) {
    if (!barberId) {
      throw new ApiError(400, 'Barber ID is required');
    }

    const queryDate = this.normalizeDate(date);
    if (!queryDate) {
      throw new ApiError(400, 'Invalid date format');
    }

    const bookings = await Booking.find({
      barber: barberId,
      date: { $regex: `^${queryDate}` },
      status: { $in: ['pending', 'confirmed'] }
    })
      .select('startTime')
      .lean();

    const bookedTimes = new Set(bookings.map(b => b.startTime));

    const slots = DEFAULT_SLOTS.map(slot => {
      const isBooked = bookedTimes.has(slot);
      return {
        time: slot,
        isAvailable: !isBooked,
        isBooked
      };
    });

    return {
      date: queryDate,
      slots,
      totalSlots: slots.length,
      availableCount: slots.filter(s => s.isAvailable).length
    };
  }

  async createBooking(user, payload, io) {
    let { barberId, serviceId, date, startTime, endTime, notes, status } = payload;

    if (!barberId || !serviceId || !date || !startTime) {
      throw new ApiError(400, 'Barber, service, date, and start time are required');
    }

    const cleanDate = this.normalizeDate(date);
    if (!cleanDate) {
      throw new ApiError(400, 'Invalid date format');
    }

    const [barber, service, conflictingBooking] = await Promise.all([
      User.findById(barberId).select('role services').lean(),
      Service.findById(serviceId).select('name price duration').lean(),
      Booking.findOne({
        barber: barberId,
        date: { $regex: `^${cleanDate}` },
        startTime,
        status: { $in: ['pending', 'confirmed'] }
      })
        .select('_id')
        .lean()
    ]);

    if (!barber || barber.role !== 'barber') {
      throw new ApiError(404, 'Barber not found');
    }
    this.assertFound(service, 'Service not found');

    if (conflictingBooking) {
      throw new ApiError(
        400,
        `The slot at ${startTime} on ${cleanDate} is already booked. Please choose another time.`
      );
    }

    const duration = service.duration || 30;
    if (!endTime || endTime === startTime) {
      endTime = this.minutesToTime(this.timeToMinutes(startTime) + duration);
    }

    let bookingAmount = service.price;
    if (Array.isArray(barber.services)) {
      const barberService = barber.services.find(
        s => s.service?.toString() === serviceId.toString()
      );
      if (barberService?.customPrice) {
        bookingAmount = barberService.customPrice;
      }
    }

    const bookingStatus =
      status === 'manual_offline' && user?.role !== 'customer'
        ? 'manual_offline'
        : 'pending';
    const customerId = user ? user._id : barberId;

    const booking = await Booking.create({
      customer: customerId,
      barber: barberId,
      service: serviceId,
      date: cleanDate,
      startTime,
      endTime,
      status: bookingStatus,
      amount: bookingAmount,
      notes: typeof notes === 'string' ? notes.trim() : ''
    });

    await booking.populate([
      { path: 'barber', select: 'name shopName avatar shopLocation' },
      { path: 'service', select: 'name price duration icon category' },
      { path: 'customer', select: 'name phone email avatar' }
    ]);

    const customerName = user?.name || 'A customer';
    await Notification.create({
      user: barberId,
      title: 'New Booking Request 💈',
      body: `${customerName} booked ${service.name} on ${cleanDate} at ${startTime}.`,
      type: 'booking',
      actionUrl: `/bookings/${booking._id}`
    });

    this.emitSocket(io, 'new_booking', booking, `user_${barberId}`);

    return booking;
  }

  async getMyBookings(user) {
    const filter = user.role === 'customer'
      ? { customer: user._id }
      : { barber: user._id };

    const bookings = await Booking.find(filter)
      .populate('customer', 'name avatar phone email')
      .populate('barber', 'name shopName avatar shopLocation')
      .populate('service', 'name price duration icon category')
      .sort('-createdAt')
      .lean();

    const completedIds = bookings
      .filter(b => b.status === 'completed')
      .map(b => b._id);

    const reviews = completedIds.length > 0
      ? await Review.find({ booking: { $in: completedIds } })
          .select('booking rating comment')
          .lean()
      : [];

    const reviewMap = new Map(reviews.map(r => [r.booking.toString(), r]));

    return bookings.map(b => {
      const review = reviewMap.get(b._id.toString()) || null;
      return {
        ...b,
        ...(review ? { review } : {}),
        hasReviewed: Boolean(review)
      };
    });
  }

  async getBookingById(user, bookingId) {
    const [booking, review] = await Promise.all([
      Booking.findById(bookingId)
        .populate('customer', 'name avatar phone email')
        .populate('barber', 'name shopName avatar shopLocation rating')
        .populate('service', 'name price duration icon category')
        .lean(),
      Review.findOne({ booking: bookingId }).lean()
    ]);

    this.assertFound(booking, 'Booking not found');

    const isCustomer = booking.customer?._id?.toString() === user._id.toString();
    const isBarber = booking.barber?._id?.toString() === user._id.toString();
    const isAdmin = user.role === 'admin';

    this.assertAuthorized(
      isCustomer || isBarber || isAdmin,
      'Not authorized to view this booking'
    );

    return {
      ...booking,
      review: review || null,
      hasReviewed: Boolean(review)
    };
  }

  async updateBookingStatus(user, bookingId, status, io) {
    if (!VALID_STATUSES.has(status)) {
      throw new ApiError(400, 'Invalid status value');
    }

    const booking = await Booking.findById(bookingId);
    this.assertFound(booking, 'Booking not found');

    if (user.role === 'customer') {
      this.assertAuthorized(
        booking.customer.toString() === user._id.toString(),
        'Not authorized to update this booking'
      );
      if (status !== 'cancelled') {
        throw new ApiError(400, 'Customers can only cancel appointments');
      }
    } else if (user.role === 'barber') {
      this.assertAuthorized(
        booking.barber.toString() === user._id.toString(),
        'Not authorized to update this booking'
      );
    }

    booking.status = status;
    if (status === 'completed') {
      booking.paymentStatus = 'paid';
    }
    await booking.save();

    if (user.role !== 'customer' && booking.customer) {
      const service = await Service.findById(booking.service).select('name').lean();
      const statusMessage = STATUS_MESSAGES[status] || 'updated';
      await Notification.create({
        user: booking.customer,
        title: 'Booking Update 💈',
        body: `Your ${service?.name || 'appointment'} on ${booking.date} was ${statusMessage}.`,
        type: 'booking',
        actionUrl: `/bookings/${booking._id}`
      });
    }

    const socketPayload = { bookingId: booking._id, status: booking.status };
    if (booking.customer) {
      this.emitSocket(io, 'booking_status_update', socketPayload, `user_${booking.customer}`);
    }
    if (booking.barber) {
      this.emitSocket(io, 'booking_status_update', socketPayload, `user_${booking.barber}`);
    }

    return booking;
  }

  async payBooking(user, bookingId) {
    const booking = await Booking.findById(bookingId);
    this.assertFound(booking, 'Booking not found');

    this.assertAuthorized(
      booking.customer.toString() === user._id.toString(),
      'Not authorized to pay for this booking'
    );

    booking.paymentStatus = 'paid';
    if (booking.status === 'pending') {
      booking.status = 'confirmed';
    }
    await booking.save();

    return booking;
  }
}

export default new BookingService();

