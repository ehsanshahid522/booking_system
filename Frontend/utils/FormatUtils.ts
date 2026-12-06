/**
 * FormatUtils centralizes currency, date, percentage, and display formatting across the app.
 */
export class FormatUtils {
  static currencyGBP(amount: number = 0, maximumFractionDigits = 0): string {
    const safe = Number.isFinite(amount) ? amount : 0;
    return `£${safe.toLocaleString('en-GB', {
      minimumFractionDigits: 0,
      maximumFractionDigits
    })}`;
  }

  static initials(name?: string, fallback = 'ES'): string {
    if (!name || typeof name !== 'string') return fallback;
    const trimmed = name.trim();
    if (!trimmed) return fallback;
    const parts = trimmed.split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return trimmed.substring(0, 2).toUpperCase();
  }

  static percentage(part: number, total: number): number {
    if (!total || total <= 0) return 0;
    return Math.min(100, Math.max(0, Math.round((part / total) * 100)));
  }

  static relativeTime(isoDate?: string): string {
    if (!isoDate) return 'Recently';
    const parsed = new Date(isoDate);
    if (Number.isNaN(parsed.getTime())) return String(isoDate);
    const diffDays = Math.floor((Date.now() - parsed.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays <= 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} wk ago`;
    return parsed.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  }
}

