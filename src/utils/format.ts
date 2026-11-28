import { Language } from '../types/pos';

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return 'Rp ' + safe.toLocaleString('id-ID');
}

export function formatCompactRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  if (safe >= 1_000_000) {
    const m = (safe / 1_000_000).toFixed(1).replace(/\.0$/, '');
    return `Rp ${m}jt`;
  }
  if (safe >= 1_000 && safe % 1_000 === 0) {
    return `Rp ${safe / 1_000}rb`;
  }
  return formatRupiah(safe);
}

export function formatOrderNumber(num: number): string {
  return '#' + String(num).padStart(3, '0');
}

export function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function formatDateLabel(timestamp: number, lang: Language): string {
  return new Date(timestamp).toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatElapsed(timestamp: number, now: number, lang: Language): string {
  const diffSec = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (diffSec < 60) {
    return lang === 'id' ? 'Baru saja' : 'Just now';
  }
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) {
    return lang === 'id' ? `${mins}m lalu` : `${mins}m ago`;
  }
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return lang === 'id' ? `${hrs}j ${remMins}m lalu` : `${hrs}h ${remMins}m ago`;
}

export function getSuggestedCashBills(total: number): number[] {
  const standardBills = [5000, 10000, 20000, 50000, 100000];
  const suggestions = new Set<number>();

  for (const bill of standardBills) {
    if (bill > total) {
      suggestions.add(bill);
    }
  }

  // Add rounded-up combinations like nearest 10k or 50k if helpful
  const nextTenK = Math.ceil((total + 1) / 10000) * 10000;
  if (nextTenK > total && nextTenK <= 200000) {
    suggestions.add(nextTenK);
  }
  const nextFiftyK = Math.ceil((total + 1) / 50000) * 50000;
  if (nextFiftyK > total && nextFiftyK <= 500000) {
    suggestions.add(nextFiftyK);
  }

  return Array.from(suggestions)
    .sort((a, b) => a - b)
    .slice(0, 4);
}

export function safeReadStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function safeWriteStorage<T>(key: string, value: T): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
