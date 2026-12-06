import express from 'express';
import {
  getBarbers,
  getPrimaryBarber,
  getBarberById,
  updateBarberProfile,
  updateBarberStatus,
  updateBarberServices,
  getBarberEarnings
} from '../controllers/barber.controller.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.get('/', getBarbers);
router.get('/primary', getPrimaryBarber);
router.get('/earnings', protect, authorize('barber', 'admin'), getBarberEarnings);
router.get('/:id', getBarberById);

router.put('/profile', protect, authorize('barber'), updateBarberProfile);
router.put('/status', protect, authorize('barber'), updateBarberStatus);
router.put('/services', protect, authorize('barber'), updateBarberServices);

export default router;
