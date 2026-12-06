import { BaseApiService } from './BaseApiService';
import { BookingStatus } from '@/constants/types';

export interface CreateBookingPayload {
  barberId: string;
  serviceId: string;
  date: string;
  startTime: string;
  endTime?: string;
  notes?: string;
}

class BookingApiService extends BaseApiService {
  protected readonly resourcePrefix = '/bookings';

  async getAvailableSlots(barberId: string, date: string): Promise<{
    date: string;
    slots: Array<{ time: string; isAvailable: boolean; isBooked: boolean }>;
    totalSlots: number;
    availableCount: number;
  }> {
    return this.get(`/available-slots?barberId=${encodeURIComponent(barberId)}&date=${encodeURIComponent(date)}`);
  }

  async getMyBookings(forceRefresh = false): Promise<any[]> {
    if (forceRefresh) this.invalidatePrefix('/bookings/my');
    const data = await this.get<{ bookings: any[] }>('/my', forceRefresh ? 0 : 8_000);
    return data?.bookings || [];
  }

  async getById(bookingId: string): Promise<any> {
    const data = await this.get<{ booking: any }>(`/${bookingId}`);
    return data?.booking || data;
  }

  async create(payload: CreateBookingPayload): Promise<any> {
    return this.post('', payload);
  }

  async updateStatus(bookingId: string, status: BookingStatus): Promise<any> {
    return this.put(`/${bookingId}/status`, { status });
  }

  async pay(bookingId: string): Promise<any> {
    return this.post(`/${bookingId}/pay`);
  }
}

export const bookingService = new BookingApiService();

