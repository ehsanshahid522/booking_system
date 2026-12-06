import { BaseApiService } from './BaseApiService';

class CatalogApiService extends BaseApiService {
  protected readonly resourcePrefix = '/services';

  async getActiveServices(): Promise<any[]> {
    const data = await this.get<{ services: any[] } | any[]>('', 30_000);
    if (Array.isArray(data)) return data;
    return Array.isArray(data?.services) ? data.services : [];
  }
}

export const catalogService = new CatalogApiService();

