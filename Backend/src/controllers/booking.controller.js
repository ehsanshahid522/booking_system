import Booking from '../models/Booking.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import Service from '../models/Service.js';
import Review from '../models/Review.js';
import ApiResponse from '../utils/ApiResponse.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../middleware/asyncHandler.js';

// Helper: Convert "10:30 AM" -> total minutes from midnight
function timeToMinutes(timeStr) {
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

// Helper: Convert total minutes from midnight -> "10:30 AM"
function minutesToTime(minutes) {
  let h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const period = h >= 12 ? 'PM' : 'AM';
  if (h === 0) h = 12;
  else if (h > 12) h -= 12;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
}

// Helper: Normalize date input to "YYYY-MM-DD"
function normalizeDate(d) {
  if (!d) return new Date().toISOString().split('T')[0];
  if (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
  const parsed = new Date(d);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString().split('T')[0];
}

// Standard daily slots generator
const DEFAULT_SLOTS = [
  '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM',
  '11:00 AM', '11:30 AM', '02:00 PM', '02:30 PM',
  '03:00 PM', '03:30 PM', '04:00 PM', '04:30 PM',
  '05:00 PM', '05:30 PM', '06:00 PM', '06:30 PM', '07:00 PM'
];

// @desc    Get available and booked slots for a barber on a specific date
// @route   GET /api/bookings/available-slots
// @access  Public
export const getAvailableSlots = asyncHandler(async (req, res) => {
  const { barberId, date } = req.query;

  if (!barberId) {
    throw new ApiError(400, 'Barber ID is required');
  }

  const queryDate = normalizeDate(date);
  if (!queryDate) {
    throw new ApiError(400, 'Invalid date format');
  }

  // Fetch all active bookings for this barber on this date
  const bookings = await Booking.find({
    barber: barberId,
    date: { $regex: `^${queryDate}` },
    status: { $in: ['pending', 'confirmed'] }
  }).select('startTime endTime status');

  const bookedSlotTimes = bookings.map(b => b.startTime);

  const slots = DEFAULT_SLOTS.map(slot => {
    const isBooked = bookedSlotTimes.includes(slot);
    return {
      time: slot,
      isAvailable: !isBooked,
      isBooked
    };
  });

  new ApiResponse(res, 200, 'Slots fetched successfully', {
    date: queryDate,
    slots,
    totalSlots: slots.length,
    availableCount: slots.filter(s => s.isAvailable).length
  });
});

// @desc    Create a new booking
// @route   POST /api/bookings
// @access  Private (Customer or Barber)
export const createBooking = asyncHandler(async (req, res) => {
  let { barberId, serviceId, date, startTime, endTime, notes } = req.body;

  if (!barberId || !serviceId || !date || !startTime) {
    throw new ApiError(400, 'Barber, service, date, and start time are required');
  }

  const cleanDate = normalizeDate(date);
  if (!cleanDate) {
    throw new ApiError(400, 'Invalid date format');
  }

  const barber = await User.findById(barberId);
  const service = await Service.findById(serviceId);

  if (!barber || barber.role !== 'barber') {
    throw new ApiError(404, 'Barber not found');
  }
  if (!service) {
    throw new ApiError(404, 'Service not found');
  }

  // Calculate clean endTime if missing or equal to startTime
  const duration = service.duration || 30;
  if (!endTime || endTime === startTime) {
    const startMin = timeToMinutes(startTime);
    endTime = minutesToTime(startMin + duration);
  }

  // Check for conflicting bookings at the exact slot or overlapping
  const conflictingBooking = await Booking.findOne({
    barber: barberId,
    date: { $regex: `^${cleanDate}` },
    startTime,
    status: { $in: ['pending', 'confirmed'] }
  });

  if (conflictingBooking) {
    throw new ApiError(400, `The slot at ${startTime} on ${cleanDate} is already booked. Please choose another time.`);
  }

  // Find custom price from barber's profile or fallback to global service price
  let bookingAmount = service.price;
  if (Array.isArray(barber.services)) {
    const barberService = barber.services.find(s => s.service?.toString() === serviceId.toString());
    if (barberService?.customPrice) {
      bookingAmount = barberService.customPrice;
    }
  }

  const bookingStatus =
    req.body.status === 'manual_offline' && req.user?.role !== 'customer'
      ? 'manual_offline'
      : 'pending';
  const customerId = req.user ? req.user._id : barberId;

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

  await booking.populate('barber', 'name shopName avatar shopLocation');
  await booking.populate('service', 'name price duration icon category');
  await booking.populate('customer', 'name phone email avatar');

  const customerName = req.user?.name || 'A customer';
  await Notification.create({
    user: barberId,
    title: 'New Booking Request 💈',
    body: `${customerName} booked ${service.name} on ${cleanDate} at ${startTime}.`,
    type: 'booking',
    actionUrl: `/bookings/${booking._id}`
  });

  // Notify barber via Socket.io
  const io = req.app.get('io');
  if (io) {
    io.to(`user_${barberId}`).emit('new_booking', booking);
  }

  new ApiResponse(res, 201, 'Booking created successfully', { booking });
});

// @desc    Get user's bookings (Customer or Barber)
// @route   GET /api/bookings/my
// @access  Private
export const getMyBookings = asyncHandler(async (req, res) => {
  const filter = req.user.role === 'customer'
    ? { customer: req.user._id }
    : { barber: req.user._id };

  const bookings = await Booking.find(filter)
    .populate('customer', 'name avatar phone email')
    .populate('barber', 'name shopName avatar shopLocation')
    .populate('service', 'name price duration icon category')
    .sort('-createdAt');

  // Also check if customer has reviewed each completed booking
  const bookingIds = bookings.filter(b => b.status === 'completed').map(b => b._id);
  const reviews = await Review.find({ booking: { $in: bookingIds } }).select('booking rating comment');
  const reviewMap = new Map();
  reviews.forEach(r => reviewMap.set(r.booking.toString(), r));

  const enrichedBookings = bookings.map(b => {
    const obj = b.toObject();
    if (reviewMap.has(b._id.toString())) {
      obj.review = reviewMap.get(b._id.toString());
      obj.hasReviewed = true;
    } else {
      obj.hasReviewed = false;
    }
    return obj;
  });

  new ApiResponse(res, 200, 'Bookings fetched successfully', { bookings: enrichedBookings });
});

// @desc    Get single booking by ID
// @route   GET /api/bookings/:id
// @access  Private
export const getBookingById = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id)
    .populate('customer', 'name avatar phone email')
    .populate('barber', 'name shopName avatar shopLocation rating')
    .populate('service', 'name price duration icon category');

  if (!booking) {
    throw new ApiError(404, 'Booking not found');
  }

  // Authorization check
  const isCustomer = booking.customer?._id?.toString() === req.user._id.toString();
  const isBarber = booking.barber?._id?.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';

  if (!isCustomer && !isBarber && !isAdmin) {
    throw new ApiError(403, 'Not authorized to view this booking');
  }

  const review = await Review.findOne({ booking: booking._id });

  const bookingData = booking.toObject();
  bookingData.review = review || null;
  bookingData.hasReviewed = !!review;

  new ApiResponse(res, 200, 'Booking details fetched', { booking: bookingData });
});

// @desc    Update booking status (Accept/Reject/Cancel/Complete)
// @route   PUT /api/bookings/:id/status
// @access  Private
export const updateBookingStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;

  const validStatuses = ['confirmed', 'completed', 'cancelled', 'no_show', 'manual_offline'];
  if (!validStatuses.includes(status)) {
    throw new ApiError(400, 'Invalid status value');
  }

  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    throw new ApiError(404, 'Booking not found');
  }

  // Role authorization
  if (req.user.role === 'customer') {
    if (booking.customer.toString() !== req.user._id.toString()) {
      throw new ApiError(403, 'Not authorized to update this booking');
    }
    if (status !== 'cancelled') {
      throw new ApiError(400, 'Customers can only cancel appointments');
    }
  } else if (req.user.role === 'barber') {
    if (booking.barber.toString() !== req.user._id.toString()) {
      throw new ApiError(403, 'Not authorized to update this booking');
    }
  }

  booking.status = status;
  if (status === 'completed') {
    booking.paymentStatus = 'paid';
  }
  await booking.save();

  const customer = await User.findById(booking.customer);
  const service = await Service.findById(booking.service);
  const statusMessage = {
    confirmed: 'accepted and confirmed',
    cancelled: 'cancelled',
    completed: 'marked as completed',
    no_show: 'marked as no-show',
    manual_offline: 'updated manually'
  }[status] || 'updated';

  if (customer && req.user.role !== 'customer') {
    await Notification.create({
      user: customer._id,
      title: 'Booking Update 💈',
      body: `Your ${service?.name || 'appointment'} on ${booking.date} was ${statusMessage}.`,
      type: 'booking',
      actionUrl: `/bookings/${booking._id}`
    });
  }

  // Notify via Socket.io
  const io = req.app.get('io');
  if (io) {
    if (booking.customer) {
      io.to(`user_${booking.customer}`).emit('booking_status_update', {
        bookingId: booking._id,
        status: booking.status
      });
    }
    if (booking.barber) {
      io.to(`user_${booking.barber}`).emit('booking_status_update', {
        bookingId: booking._id,
        status: booking.status
      });
    }
  }

  new ApiResponse(res, 200, 'Booking status updated', { booking });
});

// @desc    Mark booking as paid
// @route   POST /api/bookings/:id/pay
// @access  Private (Customer)
export const payBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);

  if (!booking) {
    throw new ApiError(404, 'Booking not found');
  }

  if (booking.customer.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Not authorized to pay for this booking');
  }

  booking.paymentStatus = 'paid';
  if (booking.status === 'pending') {
    booking.status = 'confirmed';
  }
  await booking.save();

  new ApiResponse(res, 200, 'Payment successful', { booking });
});
