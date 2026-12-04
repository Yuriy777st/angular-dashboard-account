import { CompactCurrencyPipe } from './compact-currency-pipe';
import { formatCompactCurrency, toInitials } from './format';
import { InitialsPipe } from './initials-pipe';

describe('formatCompactCurrency', () => {
  it.each([
    [2_300_000, '$2.3M'],
    [12_000_000, '$12M'],
    [875_000, '$875K'],
    [28_400_000, '$28.4M'],
    [950, '$950'],
  ])('formats %d as %s', (value, expected) => {
    expect(formatCompactCurrency(value)).toBe(expected);
  });

  it('is exposed as a pipe that renders nothing for missing values', () => {
    const pipe = new CompactCurrencyPipe();
    expect(pipe.transform(8_100_000)).toBe('$8.1M');
    expect(pipe.transform(null)).toBe('');
    expect(pipe.transform(undefined)).toBe('');
  });
});

describe('toInitials', () => {
  it.each([
    ['Sam Masters', 'SM'],
    ['patrick de la Devenport', 'PD'],
    ['  Ana  ', 'A'],
    ['', ''],
  ])('turns "%s" into "%s"', (name, expected) => {
    expect(toInitials(name)).toBe(expected);
  });

  it('is exposed as a pipe', () => {
    const pipe = new InitialsPipe();
    expect(pipe.transform('Annalise Willis')).toBe('AW');
    expect(pipe.transform(null)).toBe('');
  });
});
