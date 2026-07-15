import {
  addDaysToDateKey,
  formatKickoffTime,
  formatMatchDayLabel,
  riyadhDateKeyToUtcIso,
  toRiyadhDateKey,
  todayRiyadhDateKey,
} from '@/lib/dateTime';

describe('dateTime', () => {
  describe('toRiyadhDateKey', () => {
    it('converts a UTC instant to the correct Riyadh calendar date', () => {
      // 21:30 UTC on Jan 1 is 00:30 the next day in Riyadh (UTC+3).
      expect(toRiyadhDateKey('2026-01-01T21:30:00.000Z')).toBe('2026-01-02');
      // 20:30 UTC on Jan 1 is 23:30 the same day in Riyadh.
      expect(toRiyadhDateKey('2026-01-01T20:30:00.000Z')).toBe('2026-01-01');
    });
  });

  describe('riyadhDateKeyToUtcIso / toRiyadhDateKey round trip', () => {
    it('round-trips a Riyadh date + hour back to the same date key', () => {
      const iso = riyadhDateKeyToUtcIso('2026-03-15', 20, 0);
      expect(toRiyadhDateKey(iso)).toBe('2026-03-15');
      // 20:00 Riyadh = 17:00 UTC
      expect(iso).toBe('2026-03-15T17:00:00.000Z');
    });
  });

  describe('addDaysToDateKey', () => {
    it('adds and subtracts days, including across month boundaries', () => {
      expect(addDaysToDateKey('2026-01-31', 1)).toBe('2026-02-01');
      expect(addDaysToDateKey('2026-02-01', -1)).toBe('2026-01-31');
      expect(addDaysToDateKey('2026-06-15', 7)).toBe('2026-06-22');
    });
  });

  describe('formatMatchDayLabel', () => {
    it('labels today, yesterday, and tomorrow relative to now', () => {
      const today = todayRiyadhDateKey();
      const yesterday = addDaysToDateKey(today, -1);
      const tomorrow = addDaysToDateKey(today, 1);

      expect(formatMatchDayLabel(today, 'ar')).toBe('اليوم');
      expect(formatMatchDayLabel(today, 'en')).toBe('Today');
      expect(formatMatchDayLabel(yesterday, 'ar')).toBe('أمس');
      expect(formatMatchDayLabel(yesterday, 'en')).toBe('Yesterday');
      expect(formatMatchDayLabel(tomorrow, 'ar')).toBe('غدًا');
      expect(formatMatchDayLabel(tomorrow, 'en')).toBe('Tomorrow');
    });

    it('falls back to a formatted date for days further away', () => {
      const farFuture = addDaysToDateKey(todayRiyadhDateKey(), 30);
      const label = formatMatchDayLabel(farFuture, 'en');
      expect(label).not.toBe('Today');
      expect(label).not.toBe('Tomorrow');
      expect(label.length).toBeGreaterThan(0);
    });

    it('uses the Gregorian calendar for Arabic, never Hijri (ar-SA defaults to Islamic Umm al-Qura otherwise)', () => {
      // A fixed date whose Gregorian and Hijri month names are unambiguous and easy to tell apart.
      const label = formatMatchDayLabel('2026-01-15', 'ar');
      const hijriMonthNames = [
        'محرم',
        'صفر',
        'ربيع',
        'جمادى',
        'رجب',
        'شعبان',
        'رمضان',
        'شوال',
        'ذو القعدة',
        'ذو الحجة',
      ];
      expect(hijriMonthNames.some((month) => label.includes(month))).toBe(false);
      expect(label).toContain('يناير'); // Gregorian "January" in Arabic
    });
  });

  describe('formatKickoffTime', () => {
    it('uses Western digits by default for Arabic locale', () => {
      const formatted = formatKickoffTime('2026-03-15T17:00:00.000Z', 'ar');
      expect(formatted).toMatch(/[0-9]/);
      expect(formatted).not.toMatch(/[٠-٩]/); // no Eastern Arabic-Indic digits
    });
  });
});
