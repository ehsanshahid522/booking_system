import { BaseApiService } from './BaseApiService';

class NotificationApiService extends BaseApiService {
  protected readonly resourcePrefix = '/notifications';

  async getAll(): Promise<any[]> {
    const data = await this.get<{ notifications: any[] }>('', 5_000);
    return data?.notifications || [];
  }

  async markAsRead(id: string): Promise<any> {
    return this.put(`/${id}/read`);
  }

  async markAllAsRead(): Promise<void> {
    await this.put('/read-all');
  }
}

export const notificationService = new NotificationApiService();

