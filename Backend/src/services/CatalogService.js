import BaseService from '../core/BaseService.js';
import Service from '../models/Service.js';

/**
 * CatalogService manages salon service catalog CRUD operations.
 */
class CatalogService extends BaseService {
  async getActiveServices() {
    return Service.find({ isActive: true }).lean();
  }

  async createService(payload) {
    return Service.create(payload);
  }

  async updateService(serviceId, payload) {
    const service = await Service.findByIdAndUpdate(
      serviceId,
      payload,
      { returnDocument: 'after', runValidators: true }
    ).lean();

    return this.assertFound(service, 'Service not found');
  }

  async softDeleteService(serviceId) {
    const service = await Service.findByIdAndUpdate(
      serviceId,
      { isActive: false },
      { returnDocument: 'after' }
    ).lean();

    return this.assertFound(service, 'Service not found');
  }
}

export default new CatalogService();

