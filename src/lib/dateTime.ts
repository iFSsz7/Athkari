/**
 * All match times are stored/transmitted in UTC and rendered in Asia/Riyadh (UTC+3, no DST) —
 * this is a fixed offset so date-only arithmetic below is safe without a tz database dependency.
 */
export const RIYADH_TIME_ZONE = 'Asia/Riyadh';

export type SupportedLocale = 'ar' | 'en';

const LOCALE_TAG: Record<SupportedLocale, string> = {
  // -ca-gregory forces the Gregorian calendar (ar-SA otherwise defaults to Islamic Umm al-Qura
  // per CLDR) and -nu-latn forces Western digits — both explicit product requirements.
  ar: 'ar-SA-u-ca-gregory-nu-latn',
  en: 'en-US',
};

/** Returns the YYYY-MM-DD calendar date for the given instant, in Riyadh local time. */
export function toRiyadhDateKey(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: RIYADH_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(date); // en-CA formats as YYYY-MM-DD
}

/** Today's date key in Riyadh local time, evaluated at call time (not memoized). */
export function todayRiyadhDateKey(): string {
  return toRiyadhDateKey(new Date());
}

/** Builds a UTC ISO instant for a given Riyadh calendar date + Riyadh local hour/minute. */
export function riyadhDateKeyToUtcIso(dateKey: string, riyadhHour: number, riyadhMinute = 0): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  const utcHour = riyadhHour - 3; // Asia/Riyadh is a fixed UTC+3 offset, no DST
  return new Date(Date.UTC(year, month - 1, day, utcHour, riyadhMinute, 0)).toISOString();
}

export function addDaysToDateKey(dateKey: string, days: number): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  const utcNoon = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  utcNoon.setUTCDate(utcNoon.getUTCDate() + days);
  return toRiyadhDateKey(utcNoon);
}

export function formatKickoffTime(isoDate: string, locale: SupportedLocale): string {
  return new Intl.DateTimeFormat(LOCALE_TAG[locale], {
    timeZone: RIYADH_TIME_ZONE,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(isoDate));
}

export function formatMatchDayLabel(dateKey: string, locale: SupportedLocale): string {
  const today = todayRiyadhDateKey();
  const yesterday = addDaysToDateKey(today, -1);
  const tomorrow = addDaysToDateKey(today, 1);

  if (dateKey === today) return locale === 'ar' ? 'اليوم' : 'Today';
  if (dateKey === yesterday) return locale === 'ar' ? 'أمس' : 'Yesterday';
  if (dateKey === tomorrow) return locale === 'ar' ? 'غدًا' : 'Tomorrow';

  const [year, month, day] = dateKey.split('-').map(Number);
  const utcNoon = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  return new Intl.DateTimeFormat(LOCALE_TAG[locale], {
    timeZone: RIYADH_TIME_ZONE,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(utcNoon);
}

export function formatFullDate(isoDate: string, locale: SupportedLocale): string {
  return new Intl.DateTimeFormat(LOCALE_TAG[locale], {
    timeZone: RIYADH_TIME_ZONE,
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date(isoDate));
}

export function formatRelativeUpdatedAt(isoDate: string, locale: SupportedLocale): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const diffSeconds = Math.max(0, Math.round(diffMs / 1000));

  if (diffSeconds < 10) return locale === 'ar' ? 'الآن' : 'just now';
  if (diffSeconds < 60) {
    return locale === 'ar' ? `منذ ${diffSeconds} ثانية` : `${diffSeconds}s ago`;
  }
  const diffMinutes = Math.round(diffSeconds / 60);
  if (diffMinutes < 60) {
    return locale === 'ar' ? `منذ ${diffMinutes} دقيقة` : `${diffMinutes}m ago`;
  }
  const diffHours = Math.round(diffMinutes / 60);
  return locale === 'ar' ? `منذ ${diffHours} ساعة` : `${diffHours}h ago`;
}
