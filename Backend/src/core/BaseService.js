import ApiError from '../utils/ApiError.js';

/**
 * BaseService encapsulates shared domain invariants, date normalization,
 * authorization assertions, and Socket.IO event dispatch across all services.
 */
export default class BaseService {
  /**
   * Ensures a requested resource exists, throwing a 404 ApiError otherwise.
   */
  assertFound(resource, message = 'Resource not found') {
    if (!resource) {
      throw new ApiError(404, message);
    }
    return resource;
  }

  /**
   * Ensures a condition holds for authorization, throwing a 403 ApiError otherwise.
   */
  assertAuthorized(condition, message = 'Not authorized to perform this action') {
    if (!condition) {
      throw new ApiError(403, message);
    }
  }

  /**
   * Formats a Date instance as a local YYYY-MM-DD string.
   */
  toLocalDateString(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  /**
   * Normalizes arbitrary date input to YYYY-MM-DD or returns null if invalid.
   */
  normalizeDate(input) {
    if (!input) return new Date().toISOString().split('T')[0];
    if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input)) return input;
    const parsed = new Date(input);
    if (Number.isNaN(parsed.getTime())) return null;
    return parsed.toISOString().split('T')[0];
  }

  /**
   * Emits a Socket.IO event globally or to a specific user room when available.
   */
  emitSocket(io, event, payload, room = null) {
    if (!io) return;
    if (room) {
      io.to(room).emit(event, payload);
      return;
    }
    io.emit(event, payload);
  }
}

