export type ReviewRating = 'again' | 'hard' | 'gotIt';

// Intervals are elapsed 24-hour days; missed cards are due again after 10 minutes.
export function nextReview(rating: ReviewRating, previousDays: number, now: Date) {
  const previous = Number.isFinite(previousDays) ? Math.max(0, previousDays) : 0;
  const days = rating === 'again' ? 0 : rating === 'hard'
    ? Math.max(1, Math.round(previous * 1.2))
    : previous === 0 ? 1 : Math.max(3, Math.round(previous * 2));
  return { reviewIntervalDays: days, reviewDueAt: new Date(now.getTime() + (days || 10 / 1440) * 86400000) };
}
