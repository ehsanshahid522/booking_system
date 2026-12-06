import BaseController from '../core/BaseController.js';
import authService from '../services/AuthService.js';

/**
 * AuthController handles registration, login, password reset, and current user lookup.
 */
class AuthController extends BaseController {
  signup = this.handle(async (req, res) => {
    const data = await authService.signup(req.body);
    this.created(res, 'User registered successfully', data);
  });

  login = this.handle(async (req, res) => {
    const data = await authService.login(req.body);
    this.ok(res, 'Login successful', data);
  });

  forgotPassword = this.handle(async (req, res) => {
    const data = await authService.requestPasswordReset(req.body.email);
    this.ok(res, 'Password reset instructions sent', data);
  });

  getMe = this.handle(async (req, res) => {
    const user = await authService.getCurrentUser(req.user._id);
    this.ok(res, 'User data fetched successfully', { user });
  });
}

const controller = new AuthController();

export const { signup, login, forgotPassword, getMe } = controller;
