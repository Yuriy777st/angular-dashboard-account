import { Pipe, PipeTransform } from '@angular/core';
import { toInitials } from './format';

/** `'Sam Masters' | initials` -> "SM". */
@Pipe({ name: 'initials' })
export class InitialsPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    return value ? toInitials(value) : '';
  }
}
