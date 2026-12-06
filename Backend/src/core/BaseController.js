import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../middleware/asyncHandler.js';

/**
 * BaseController standardizes HTTP response dispatch and async error wrapping
 * for Express controller classes.
 */
export default class BaseController {
  /**
   * Wraps an async controller method with Express error forwarding.
   */
  handle(handler) {
    return asyncHandler((req, res, next) => handler.call(this, req, res, next));
  }

  /**
   * Sends a uniform JSON ApiResponse.
   */
  ok(res, message, data = null, statusCode = 200) {
    return new ApiResponse(res, statusCode, message, data);
  }

  /**
   * Sends a 201 Created ApiResponse.
   */
  created(res, message, data = null) {
    return new ApiResponse(res, 201, message, data);
  }
}

