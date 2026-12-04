const compactCurrency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
});

/** 2300000 -> "$2.3M", 875000 -> "$875K", 12000000 -> "$12M". */
export function formatCompactCurrency(value: number): string {
  return compactCurrency.format(value);
}

/** "Sam Masters" -> "SM", "Ana" -> "A", "  " -> "". At most two letters. */
export function toInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return letters.map((word) => word[0].toUpperCase()).join('');
}
