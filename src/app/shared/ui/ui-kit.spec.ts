import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Avatar } from './avatar/avatar';
import { Badge } from './badge/badge';
import { Card } from './card/card';
import { DotsRating } from './dots-rating/dots-rating';
import { MeterBar } from './meter-bar/meter-bar';
import { StateMessage } from './state-message/state-message';
import { StatusDot } from './status-dot/status-dot';
import { Stepper } from './stepper/stepper';

const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, ' ').trim();

async function render<T>(component: new () => T, inputs: Record<string, unknown> = {}) {
  const fixture = TestBed.createComponent(component);
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  await fixture.whenStable();
  return { fixture, host: fixture.nativeElement as HTMLElement };
}

describe('Card', () => {
  @Component({
    imports: [Card],
    template: `<app-card heading="Work Queue"
      ><a card-actions href="/x">See all</a>
      <p>Body</p></app-card
    >`,
  })
  class Host {}

  it('is a region named by its heading, with header actions and body', async () => {
    const { host } = await render(Host);
    const card = host.querySelector('app-card');
    const heading = card?.querySelector('h2');

    expect(card?.getAttribute('role')).toBe('region');
    expect(card?.getAttribute('aria-labelledby')).toBe(heading?.id);
    expect(text(heading)).toBe('Work Queue');
    expect(card?.querySelector('header a')?.textContent).toBe('See all');
    expect(text(card?.querySelector('p'))).toBe('Body');
  });

  it('is a plain container without a heading', async () => {
    const { host } = await render(Card);
    expect(host.getAttribute('role')).toBeNull();
    expect(host.querySelector('h2')).toBeNull();
  });
});

describe('MeterBar', () => {
  it('exposes its value as a meter and clamps the fill', async () => {
    const { host } = await render(MeterBar, {
      label: 'New business target',
      value: 15,
      max: 12,
      valueText: '$15M of $12M',
      fillLabel: '$15M',
    });

    expect(host.getAttribute('role')).toBe('meter');
    expect(host.getAttribute('aria-label')).toBe('New business target');
    expect(host.getAttribute('aria-valuenow')).toBe('15');
    expect(host.getAttribute('aria-valuemax')).toBe('12');
    expect(host.getAttribute('aria-valuetext')).toBe('$15M of $12M');
    expect(host.querySelector<HTMLElement>('.fill')?.style.width).toBe('100%');
    expect(text(host.querySelector('.fill__label'))).toBe('$15M');
  });
});

describe('DotsRating', () => {
  it('fills one dot per level and names the level', async () => {
    const { host } = await render(DotsRating, { score: 72 });
    expect(host.querySelectorAll('.dot--on').length).toBe(3);
    expect(text(host)).toBe('Strong');
  });

  it('keeps the word for screen readers when it is not shown', async () => {
    const { host } = await render(DotsRating, { score: 90, showLabel: false });
    expect(host.querySelector('.visually-hidden')?.textContent).toBe('Very Strong');
  });
});

describe('Stepper', () => {
  it('marks finished steps and the current one in text, not only by color', async () => {
    const { host } = await render(Stepper, {
      label: 'Account status',
      steps: ['Submitted', 'Review', 'Quote'],
      completed: 1,
    });
    const items = Array.from(host.querySelectorAll('li'));

    expect(host.querySelector('ol')?.getAttribute('aria-label')).toBe('Account status');
    expect(items.map(text)).toEqual([
      'Submitted , completed',
      'Review , in progress',
      'Quote , not started',
    ]);
    expect(items.map((li) => li.getAttribute('aria-current'))).toEqual([null, 'step', null]);
  });
});

describe('StateMessage', () => {
  it('announces an error and offers a retry', async () => {
    const { fixture, host } = await render(StateMessage, {
      kind: 'error',
      heading: 'Could not load the work queue',
    });
    let retried = 0;
    fixture.componentInstance.retry.subscribe(() => retried++);

    expect(host.getAttribute('role')).toBe('alert');
    host.querySelector('button')?.click();
    expect(retried).toBe(1);
  });

  it('shows an empty state politely, without a retry button', async () => {
    const { host } = await render(StateMessage, {
      heading: 'No accounts match',
      message: 'Try another search.',
    });

    expect(host.getAttribute('role')).toBe('status');
    expect(Array.from(host.querySelectorAll('p')).map(text)).toEqual([
      'No accounts match',
      'Try another search.',
    ]);
    expect(host.querySelector('button')).toBeNull();
  });
});

describe('small presentational parts', () => {
  it('Avatar shows initials and is hidden from assistive tech', async () => {
    const { host } = await render(Avatar, { name: 'Sam Masters' });
    expect(text(host)).toBe('SM');
    expect(host.getAttribute('aria-hidden')).toBe('true');
  });

  it('StatusDot pairs the dot with a text label', async () => {
    const { host } = await render(StatusDot, { label: 'Under review', tone: 'info' });
    expect(text(host)).toBe('Under review');
    expect(host.querySelector('.dot')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('Badge applies its variant and tone', async () => {
    const { host } = await render(Badge, { tone: 'success', variant: 'solid' });
    expect(host.className).toContain('badge--solid');
    expect(host.className).toContain('tone-success');
  });
});
