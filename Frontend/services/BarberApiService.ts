import { BaseApiService } from './BaseApiService';
import { BarberStatus } from '@/constants/types';

export interface DailyBreakdownPoint {
  day: string;
  date: string;
  amount: number;
  count: number;
}

export interface TransactionItem {
  id: string;
  customerName: string;
  service: string;
  amount: number;
  date: string;
  time: string;
  status: string;
  paymentMethod: string;
}

export interface BarberEarningsData {
  totalRevenue: number;
  todayRevenue: number;
  weekRevenue: number;
  monthRevenue: number;
  totalAppointments: number;
  completedAppointments: number;
  todayCompletedCount: number;
  rating: number;
  reviewCount: number;
  dailyBreakdown: DailyBreakdownPoint[];
  recentTransactions: TransactionItem[];
}

class BarberApiService extends BaseApiService {
  protected readonly resourcePrefix = '/barbers';

  async getAll(): Promise<any[]> {
    const data = await this.get<{ barbers: any[] }>('', 15_000);
    return data?.barbers || [];
  }

  async getPrimary(forceRefresh = false): Promise<any> {
    if (forceRefresh) this.invalidatePrefix('/barbers/primary');
    const data = await this.get<{ barber: any }>('/primary', forceRefresh ? 0 : 15_000);
    return data?.barber || data;
  }

  async getById(barberId: string): Promise<any> {
    const data = await this.get<{ barber: any }>(`/${barberId}`, 15_000);
    return data?.barber || data;
  }

  async getEarnings(forceRefresh = false): Promise<BarberEarningsData> {
    if (forceRefresh) this.invalidatePrefix('/barbers/earnings');
    const data = await this.get<{ earnings: BarberEarningsData }>('/earnings', forceRefresh ? 0 : 10_000);
    return data.earnings;
  }

  async updateStatus(status: BarberStatus): Promise<any> {
    return this.put('/status', { status });
  }

  async updateServicePricing(payload: { serviceId: string; customPrice: number; isActive?: boolean }): Promise<any> {
    return this.put('/services', payload);
  }

  async updateProfile(payload: Record<string, unknown>): Promise<any> {
    return this.put('/profile', payload);
  }
}

export const barberService = new BarberApiService();

