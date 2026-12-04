import { Pipe, PipeTransform } from '@angular/core';
import { formatCompactCurrency } from './format';

/** Formats an amount in USD in compact notation: `2300000 | compactCurrency` -> "$2.3M". */
@Pipe({ name: 'compactCurrency' })
export class CompactCurrencyPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    return value === null || value === undefined ? '' : formatCompactCurrency(value);
  }
}
