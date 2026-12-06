import BaseController from '../core/BaseController.js';
import barberService from '../services/BarberService.js';

/**
 * BarberController handles HTTP requests for salon/barber profiles, services, status, and earnings.
 */
class BarberController extends BaseController {
  getBarbers = this.handle(async (_req, res) => {
    const barbers = await barberService.getActiveBarbers();
    this.ok(res, 'Barbers fetched successfully', { barbers });
  });

  getPrimaryBarber = this.handle(async (_req, res) => {
    const barber = await barberService.getPrimaryBarber();
    this.ok(res, 'Primary barber fetched successfully', { barber });
  });

  getBarberById = this.handle(async (req, res) => {
    const barber = await barberService.getBarberById(req.params.id);
    this.ok(res, 'Barber fetched successfully', { barber });
  });

  updateBarberProfile = this.handle(async (req, res) => {
    const barber = await barberService.updateProfile(req.user._id, req.body);
    this.ok(res, 'Profile updated successfully', { barber });
  });

  updateBarberServices = this.handle(async (req, res) => {
    const services = await barberService.updateServicePricing(req.user._id, req.body);
    this.ok(res, 'Services updated successfully', { services });
  });

  updateBarberStatus = this.handle(async (req, res) => {
    const barber = await barberService.updateStatus(
      req.user._id,
      req.body.status,
      req.app.get('io')
    );
    this.ok(res, 'Status updated successfully', { barber });
  });

  getBarberEarnings = this.handle(async (req, res) => {
    const earnings = await barberService.getEarningsAnalytics(req.user._id);
    this.ok(res, 'Barber earnings fetched successfully', { earnings });
  });
}

const controller = new BarberController();

export const {
  getBarbers,
  getPrimaryBarber,
  getBarberById,
  updateBarberProfile,
  updateBarberServices,
  updateBarberStatus,
  getBarberEarnings
} = controller;
