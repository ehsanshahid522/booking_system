import mongoose from 'mongoose';
import BaseService from '../core/BaseService.js';
import User from '../models/User.js';
import generateToken from '../utils/generateToken.js';
import ApiError from '../utils/ApiError.js';

/**
 * AuthService encapsulates user registration, authentication, password reset, and profile retrieval.
 */
class AuthService extends BaseService {
  async signup({ name, email, phone, password, role, shopName, shopLocation }) {
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : email;
    const userExists = await User.findOne({ email: normalizedEmail }).select('_id').lean();
    if (userExists) {
      throw new ApiError(400, 'User already exists with this email');
    }

    const user = await User.create({
      name,
      email: normalizedEmail,
      phone,
      password,
      role: role || 'customer',
      shopName: role === 'barber' ? shopName : undefined,
      shopLocation: role === 'barber' ? shopLocation : undefined
    });

    if (!user) {
      throw new ApiError(400, 'Invalid user data');
    }

    const token = generateToken(user._id);
    const userResponse = user.toObject();
    delete userResponse.password;

    return { user: userResponse, token };
  }

  async login({ email, password }) {
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : email;
    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) {
      throw new ApiError(401, 'Invalid credentials');
    }

    if (!user.isActive) {
      throw new ApiError(401, 'Your account has been deactivated');
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      throw new ApiError(401, 'Invalid credentials');
    }

    const token = generateToken(user._id);
    const userResponse = user.toObject();
    delete userResponse.password;

    return { user: userResponse, token };
  }

  async requestPasswordReset(email) {
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!normalizedEmail) {
      throw new ApiError(400, 'Email is required');
    }

    if (mongoose.connection.readyState !== 1) {
      throw new ApiError(404, 'No user found with this email');
    }

    const user = await User.findOne({ email: normalizedEmail }).select('email').lean();
    this.assertFound(user, 'No user found with this email');

    return {
      email: user.email,
      message: 'Please check your email inbox for reset instructions.'
    };
  }

  async getCurrentUser(userId) {
    const user = await User.findById(userId).lean();
    return this.assertFound(user, 'User not found');
  }
}

export default new AuthService();

