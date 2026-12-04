import { LossRatioBand } from '../../core/domain/loss-ratio';

/** Semantic color of a UI element. Status tones always come with a text label, never color alone. */
export type Tone = 'success' | 'warning' | 'danger' | 'info' | 'accent' | 'neutral';

export const LOSS_RATIO_TONE: Record<LossRatioBand, Tone> = {
  good: 'success',
  watch: 'warning',
  poor: 'danger',
};
