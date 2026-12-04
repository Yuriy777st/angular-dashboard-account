import { Component, computed, input } from '@angular/core';

export type StepState = 'done' | 'current' | 'upcoming';

/**
 * Read-only progress through ordered stages, e.g. Submitted → … → Renew.
 * `completed` is the number of finished steps; the next one is the current step.
 */
@Component({
  selector: 'app-stepper',
  templateUrl: './stepper.html',
  styleUrl: './stepper.scss',
})
export class Stepper {
  readonly steps = input.required<readonly string[]>();
  readonly completed = input.required<number>();
  /** Accessible name of the list, e.g. "Account status". */
  readonly label = input.required<string>();

  protected readonly items = computed(() =>
    this.steps().map((name, index) => ({
      name,
      state: (index < this.completed()
        ? 'done'
        : index === this.completed()
          ? 'current'
          : 'upcoming') satisfies StepState as StepState,
    })),
  );
}
