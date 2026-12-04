import { Component, input } from '@angular/core';

/**
 * Surface for a dashboard block. With a `heading` the card renders a level-2 heading and
 * labels itself with it, so it shows up as a named region for screen reader users.
 * Header actions go into the `[card-actions]` slot.
 */
@Component({
  selector: 'app-card',
  templateUrl: './card.html',
  styleUrl: './card.scss',
  host: {
    '[attr.role]': 'heading() ? "region" : null',
    '[attr.aria-labelledby]': 'heading() ? headingId : null',
  },
})
export class Card {
  readonly heading = input<string>();

  private static nextId = 0;
  protected readonly headingId = `card-heading-${Card.nextId++}`;
}
