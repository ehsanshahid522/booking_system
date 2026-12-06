import apiClient from '@/api/client';

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

/**
 * BaseApiService provides centralized HTTP methods, response unwrapping,
 * and an optional short-lived in-memory TTL cache with automatic invalidation.
 */
export abstract class BaseApiService {
  private static cache = new Map<string, CacheEntry<unknown>>();
  protected abstract readonly resourcePrefix: string;

  protected buildPath(path = ''): string {
    if (!path) return this.resourcePrefix;
    return `${this.resourcePrefix}${path.startsWith('/') ? path : `/${path}`}`;
  }

  protected async get<T>(path = '', ttlMs = 0): Promise<T> {
    const fullPath = this.buildPath(path);
    if (ttlMs > 0) {
      const hit = BaseApiService.cache.get(fullPath);
      if (hit && hit.expiresAt > Date.now()) {
        return hit.data as T;
      }
    }

    const res = await apiClient.get(fullPath);
    const data = (res.data?.data ?? res.data) as T;

    if (ttlMs > 0) {
      BaseApiService.cache.set(fullPath, { data, expiresAt: Date.now() + ttlMs });
    }
    return data;
  }

  protected async post<T>(path = '', body?: unknown): Promise<T> {
    const fullPath = this.buildPath(path);
    const res = await apiClient.post(fullPath, body);
    this.invalidatePrefix();
    return (res.data?.data ?? res.data) as T;
  }

  protected async put<T>(path = '', body?: unknown): Promise<T> {
    const fullPath = this.buildPath(path);
    const res = await apiClient.put(fullPath, body);
    this.invalidatePrefix();
    return (res.data?.data ?? res.data) as T;
  }

  protected async delete<T>(path = ''): Promise<T> {
    const fullPath = this.buildPath(path);
    const res = await apiClient.delete(fullPath);
    this.invalidatePrefix();
    return (res.data?.data ?? res.data) as T;
  }

  public invalidatePrefix(prefix = this.resourcePrefix): void {
    for (const key of BaseApiService.cache.keys()) {
      if (key.startsWith(prefix)) {
        BaseApiService.cache.delete(key);
      }
    }
  }

  public static clearAllCache(): void {
    BaseApiService.cache.clear();
  }
}

