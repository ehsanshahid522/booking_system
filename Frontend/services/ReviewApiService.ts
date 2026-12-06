import { BaseApiService } from './BaseApiService';

export interface ReviewItem {
  _id: string;
  rating: number;
  comment: string;
  createdAt?: string;
  customer?: { name?: string; avatar?: string };
}

export interface ReviewStats {
  totalReviews: number;
  avgRating: number;
  distribution: Record<number, number>;
}

class ReviewApiService extends BaseApiService {
  protected readonly resourcePrefix = '/reviews';

  async getBarberReviews(barberId: string): Promise<{ reviews: ReviewItem[]; stats: ReviewStats }> {
    const data = await this.get<{ reviews: ReviewItem[]; stats: ReviewStats }>(`/barber/${barberId}`, 15_000);
    return {
      reviews: data?.reviews || [],
      stats: data?.stats || { totalReviews: 0, avgRating: 0, distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } }
    };
  }

  async getBookingReview(bookingId: string): Promise<ReviewItem | null> {
    const data = await this.get<{ review: ReviewItem | null }>(`/booking/${bookingId}`);
    return data?.review || null;
  }

  async getMyReviews(): Promise<ReviewItem[]> {
    const data = await this.get<{ reviews: ReviewItem[] }>('/my');
    return data?.reviews || [];
  }

  async submitReview(payload: { bookingId: string; rating: number; comment: string }): Promise<ReviewItem> {
    const data = await this.post<{ review: ReviewItem }>('', payload);
    return data.review;
  }
}

export const reviewService = new ReviewApiService();

