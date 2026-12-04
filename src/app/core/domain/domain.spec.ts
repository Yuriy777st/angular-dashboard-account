import { lossRatioBand } from './loss-ratio';
import { winnabilityLevel } from './winnability';

describe('lossRatioBand', () => {
  it.each([
    [22, 'good'],
    [35, 'good'],
    [38, 'watch'],
    [60, 'watch'],
    [67, 'poor'],
  ] as const)('puts %d%% in the %s band', (lossRatio, band) => {
    expect(lossRatioBand(lossRatio)).toBe(band);
  });
});

describe('winnabilityLevel', () => {
  it.each([
    [92, 4, 'Very Strong'],
    [80, 4, 'Very Strong'],
    [79, 3, 'Strong'],
    [55, 2, 'Medium'],
    [30, 1, 'Weak'],
  ] as const)('maps %d to %d dots, "%s"', (score, level, label) => {
    expect(winnabilityLevel(score)).toEqual({ level, label });
  });
});
