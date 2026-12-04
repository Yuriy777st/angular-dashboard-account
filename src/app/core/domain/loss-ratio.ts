/** How healthy a loss ratio is. */
export type LossRatioBand = 'good' | 'watch' | 'poor';

/** Band limits, %, matching the mockups: 22–32 % good, 38–58 % watch, 67 %+ poor. */
export const LOSS_RATIO_GOOD_MAX = 35;
export const LOSS_RATIO_WATCH_MAX = 60;

export function lossRatioBand(lossRatio: number): LossRatioBand {
  if (lossRatio <= LOSS_RATIO_GOOD_MAX) return 'good';
  if (lossRatio <= LOSS_RATIO_WATCH_MAX) return 'watch';
  return 'poor';
}
