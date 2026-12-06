import mongoose from 'mongoose';
import BaseService from '../core/BaseService.js';
import User from '../models/User.js';
import Booking from '../models/Booking.js';
import ApiError from '../utils/ApiError.js';

const PROFILE_ALLOWED_FIELDS = [
  'shopName',
  'shopLocation',
  'bio',
  'experience',
  'specialization',
  'workingHours',
  'breakTime',
  'daysAvailable',
  'services'
];

const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const VALID_BARBER_STATUSES = new Set(['available', 'busy', 'off_duty']);

/**
 * BarberService handles salon/barber queries, profile updates, and aggregated earnings analytics.
 */
class BarberService extends BaseService {
  async getActiveBarbers() {
    return User.find({ role: 'barber', isActive: true })
      .select('name avatar bio specialization experience rating reviewCount status shopName shopLocation')
      .populate('services.service', 'name price duration icon category')
      .lean();
  }

  async getPrimaryBarber() {
    const barber = await User.findOne({ role: 'barber', isActive: true })
      .select('-password')
      .populate('services.service', 'name price duration icon category')
      .lean();

    return this.assertFound(barber, 'Barber salon not found');
  }

  async getBarberById(barberId) {
    const barber = await User.findOne({ _id: barberId, role: 'barber' })
      .select('-password')
      .populate('services.service', 'name price duration icon category')
      .lean();

    return this.assertFound(barber, 'Barber not found');
  }

  async updateProfile(barberId, payload) {
    const updateFields = {};
    for (const field of PROFILE_ALLOWED_FIELDS) {
      if (payload[field] !== undefined) {
        updateFields[field] = payload[field];
      }
    }

    const updatedBarber = await User.findByIdAndUpdate(
      barberId,
      { $set: updateFields },
      { returnDocument: 'after', runValidators: true }
    )
      .select('-password')
      .lean();

    return this.assertFound(updatedBarber, 'Barber not found');
  }

  async updateServicePricing(barberId, { serviceId, customPrice, isActive = true }) {
    const barberCheck = await User.findById(barberId).select('services').lean();
    this.assertFound(barberCheck, 'Barber not found');

    const exists = Array.isArray(barberCheck.services)
      && barberCheck.services.some(s => s.service?.toString() === serviceId);

    const updatedBarber = exists
      ? await User.findOneAndUpdate(
          { _id: barberId, 'services.service': serviceId },
          {
            $set: {
              'services.$.customPrice': customPrice,
              'services.$.isActive': isActive
            }
          },
          { returnDocument: 'after' }
        )
      : await User.findByIdAndUpdate(
          barberId,
          { $push: { services: { service: serviceId, customPrice, isActive } } },
          { returnDocument: 'after' }
        );

    await updatedBarber.populate('services.service', 'name category duration icon');
    return updatedBarber.services;
  }

  async updateStatus(barberId, status, io) {
    if (!VALID_BARBER_STATUSES.has(status)) {
      throw new ApiError(400, 'Invalid status');
    }

    const barber = await User.findByIdAndUpdate(
      barberId,
      { $set: { status } },
      { returnDocument: 'after' }
    )
      .select('status name')
      .lean();

    this.assertFound(barber, 'Barber not found');

    this.emitSocket(io, 'barber_status_update', {
      barberId: barber._id,
      status: barber.status
    });

    return barber;
  }

  /**
   * Computes earnings, weekly daily breakdown, and recent transactions in parallel
   * using MongoDB aggregation rather than loading all documents into memory.
   */
  async getEarningsAnalytics(barberId) {
    const barberObjectId = typeof barberId === 'string'
      ? new mongoose.Types.ObjectId(barberId)
      : barberId;

    const now = new Date();
    const todayStr = this.toLocalDateString(now);

    const dayOfWeek = now.getDay();
    const diffToMon = (dayOfWeek + 6) % 7;
    const monday = new Date(now);
    monday.setDate(now.getDate() - diffToMon);
    monday.setHours(0, 0, 0, 0);
    const mondayStr = this.toLocalDateString(monday);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    const sundayStr = this.toLocalDateString(sunday);

    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthStartStr = this.toLocalDateString(monthStart);

    const paidOrCompletedMatch = {
      $or: [{ status: 'completed' }, { paymentStatus: 'paid' }]
    };

    const [aggResult, recentDocs, barberMeta] = await Promise.all([
      Booking.aggregate([
        { $match: { barber: barberObjectId } },
        {
          $addFields: {
            dateKey: { $substrCP: [{ $ifNull: ['$date', ''] }, 0, 10] },
            safeAmount: { $ifNull: ['$amount', 0] }
          }
        },
        {
          $facet: {
            overall: [
              {
                $group: {
                  _id: null,
                  totalAppointments: { $sum: 1 },
                  completedAppointments: {
                    $sum: {
                      $cond: [
                        { $or: [{ $eq: ['$status', 'completed'] }, { $eq: ['$paymentStatus', 'paid'] }] },
                        1,
                        0
                      ]
                    }
                  },
                  totalRevenue: {
                    $sum: {
                      $cond: [
                        { $or: [{ $eq: ['$status', 'completed'] }, { $eq: ['$paymentStatus', 'paid'] }] },
                        '$safeAmount',
                        0
                      ]
                    }
                  },
                  todayRevenue: {
                    $sum: {
                      $cond: [
                        {
                          $and: [
                            { $or: [{ $eq: ['$status', 'completed'] }, { $eq: ['$paymentStatus', 'paid'] }] },
                            { $eq: ['$dateKey', todayStr] }
                          ]
                        },
                        '$safeAmount',
                        0
                      ]
                    }
                  },
                  todayCompletedCount: {
                    $sum: {
                      $cond: [
                        {
                          $and: [
                            { $or: [{ $eq: ['$status', 'completed'] }, { $eq: ['$paymentStatus', 'paid'] }] },
                            { $eq: ['$dateKey', todayStr] }
                          ]
                        },
                        1,
                        0
                      ]
                    }
                  },
                  weekRevenue: {
                    $sum: {
                      $cond: [
                        {
                          $and: [
                            { $or: [{ $eq: ['$status', 'completed'] }, { $eq: ['$paymentStatus', 'paid'] }] },
                            { $gte: ['$dateKey', mondayStr] }
                          ]
                        },
                        '$safeAmount',
                        0
                      ]
                    }
                  },
                  monthRevenue: {
                    $sum: {
                      $cond: [
                        {
                          $and: [
                            { $or: [{ $eq: ['$status', 'completed'] }, { $eq: ['$paymentStatus', 'paid'] }] },
                            { $gte: ['$dateKey', monthStartStr] }
                          ]
                        },
                        '$safeAmount',
                        0
                      ]
                    }
                  }
                }
              }
            ],
            daily: [
              {
                $match: {
                  ...paidOrCompletedMatch,
                  dateKey: { $gte: mondayStr, $lte: sundayStr }
                }
              },
              {
                $group: {
                  _id: '$dateKey',
                  amount: { $sum: '$safeAmount' },
                  count: { $sum: 1 }
                }
              }
            ]
          }
        }
      ]),
      Booking.find({ barber: barberObjectId, ...paidOrCompletedMatch })
        .select('customer service amount date startTime status paymentMethod')
        .populate('customer', 'name')
        .populate('service', 'name')
        .sort('-createdAt')
        .limit(10)
        .lean(),
      User.findById(barberObjectId).select('rating reviewCount').lean()
    ]);

    const summary = aggResult[0]?.overall?.[0] || {
      totalAppointments: 0,
      completedAppointments: 0,
      totalRevenue: 0,
      todayRevenue: 0,
      todayCompletedCount: 0,
      weekRevenue: 0,
      monthRevenue: 0
    };

    const dailyMap = new Map(
      (aggResult[0]?.daily || []).map(item => [item._id, item])
    );

    const dailyBreakdown = WEEK_DAYS.map((day, idx) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + idx);
      const dateStr = this.toLocalDateString(d);
      const stats = dailyMap.get(dateStr);
      return {
        day,
        date: dateStr,
        amount: stats?.amount || 0,
        count: stats?.count || 0
      };
    });

    const recentTransactions = recentDocs.map(b => ({
      id: b._id,
      customerName: b.customer?.name || 'Customer',
      service: b.service?.name || 'Service',
      amount: b.amount || 0,
      date: b.date,
      time: b.startTime,
      status: b.status,
      paymentMethod: b.paymentMethod || 'cash'
    }));

    return {
      totalRevenue: summary.totalRevenue,
      todayRevenue: summary.todayRevenue,
      weekRevenue: summary.weekRevenue,
      monthRevenue: summary.monthRevenue,
      totalAppointments: summary.totalAppointments,
      completedAppointments: summary.completedAppointments,
      todayCompletedCount: summary.todayCompletedCount,
      rating: barberMeta?.rating ?? 0,
      reviewCount: barberMeta?.reviewCount ?? 0,
      dailyBreakdown,
      recentTransactions
    };
  }
}

export default new BarberService();

