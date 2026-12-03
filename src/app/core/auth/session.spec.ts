import { TestBed } from '@angular/core/testing';
import { Session } from './session';

describe('Session', () => {
  beforeEach(() => localStorage.clear());

  it('defaults to the underwriter role, which can edit', () => {
    const session = TestBed.inject(Session);

    expect(session.role()).toBe('underwriter');
    expect(session.canEdit()).toBe(true);
  });

  it('persists the selected role and restores it', () => {
    TestBed.inject(Session).setRole('viewer');

    TestBed.resetTestingModule();
    const restored = TestBed.inject(Session);

    expect(restored.role()).toBe('viewer');
    expect(restored.canEdit()).toBe(false);
    expect(restored.token()).toBe('mock-viewer');
  });

  it('ignores an unknown stored role', () => {
    localStorage.setItem('ada.role', 'admin');

    expect(TestBed.inject(Session).role()).toBe('underwriter');
  });
});
