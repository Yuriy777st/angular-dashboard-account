export type WinnabilityLabel = 'Very Strong' | 'Strong' | 'Medium' | 'Weak';

export interface WinnabilityLevel {
  /** 1–4 filled dots. */
  level: 1 | 2 | 3 | 4;
  label: WinnabilityLabel;
}

/** Maps a 0–100 winnability score to the four-step scale shown in the UI. */
export function winnabilityLevel(score: number): WinnabilityLevel {
  if (score >= 80) return { level: 4, label: 'Very Strong' };
  if (score >= 70) return { level: 3, label: 'Strong' };
  if (score >= 50) return { level: 2, label: 'Medium' };
  return { level: 1, label: 'Weak' };
}
