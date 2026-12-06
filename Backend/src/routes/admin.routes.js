import express from 'express';
import { protect, authorize } from '../middleware/auth.js';
import User from '../models/User.js';
import Booking from '../models/Booking.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../middleware/asyncHandler.js';

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/dashboard', asyncHandler(async (_req, res) => {
  const [totalCustomers, totalBarbers, totalBookings, completedBookings, revenue] = await Promise.all([
    User.countDocuments({ role: 'customer' }),
    User.countDocuments({ role: 'barber' }),
    Booking.countDocuments(),
    Booking.countDocuments({ status: 'completed' }),
    Booking.aggregate([
      { $match: { status: { $in: ['completed', 'confirmed'] } } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ])
  ]);

  const dashboard = {
    totalCustomers,
    totalBarbers,
    totalBookings,
    completedBookings,
    revenue: revenue[0]?.total || 0
  };

  new ApiResponse(res, 200, 'Admin dashboard fetched successfully', { dashboard });
}));

export default router;
