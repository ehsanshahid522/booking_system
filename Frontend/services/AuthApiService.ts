import { BaseApiService } from './BaseApiService';

class AuthApiService extends BaseApiService {
  protected readonly resourcePrefix = '/auth';

  async forgotPassword(email: string): Promise<{ email: string; message: string }> {
    return this.post('/forgot-password', { email });
  }
}

export const authService = new AuthApiService();

