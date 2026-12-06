import { BaseApiService } from './BaseApiService';

export interface AdminDashboardData {
  totalCustomers: number;
  totalBarbers: number;
  totalBookings: number;
  completedBookings: number;
  revenue: number;
}

class AdminApiService extends BaseApiService {
  protected readonly resourcePrefix = '/admin';

  async getDashboard(): Promise<AdminDashboardData> {
    const data = await this.get<{ dashboard: AdminDashboardData }>('/dashboard');
    return data.dashboard;
  }
}

export const adminService = new AdminApiService();

