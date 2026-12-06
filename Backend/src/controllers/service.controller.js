import BaseController from '../core/BaseController.js';
import catalogService from '../services/CatalogService.js';

/**
 * ServiceController manages salon service catalog endpoints.
 */
class ServiceController extends BaseController {
  getServices = this.handle(async (_req, res) => {
    const services = await catalogService.getActiveServices();
    this.ok(res, 'Services fetched successfully', { services });
  });

  createService = this.handle(async (req, res) => {
    const service = await catalogService.createService(req.body);
    this.created(res, 'Service created successfully', { service });
  });

  updateService = this.handle(async (req, res) => {
    const service = await catalogService.updateService(req.params.id, req.body);
    this.ok(res, 'Service updated successfully', { service });
  });

  deleteService = this.handle(async (req, res) => {
    await catalogService.softDeleteService(req.params.id);
    this.ok(res, 'Service deleted successfully');
  });
}

const controller = new ServiceController();

export const { getServices, createService, updateService, deleteService } = controller;
