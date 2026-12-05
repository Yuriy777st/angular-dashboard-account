import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, Router, TitleStrategy } from '@angular/router';
import { APP_NAME, PageTitleStrategy } from './page-title-strategy';

@Component({ template: '' })
class Blank {}

describe('PageTitleStrategy', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'dashboard', title: 'Dashboard', component: Blank },
          { path: 'untitled', component: Blank },
          { path: 'new-account', outlet: 'modal', title: 'New account', component: Blank },
        ]),
        { provide: TitleStrategy, useClass: PageTitleStrategy },
      ],
    });
  });

  it('prefixes the app name with the route title', async () => {
    await TestBed.inject(Router).navigateByUrl('/dashboard');

    expect(TestBed.inject(Title).getTitle()).toBe(`Dashboard · ${APP_NAME}`);
  });

  it('falls back to the app name for routes without a title', async () => {
    await TestBed.inject(Router).navigateByUrl('/untitled');

    expect(TestBed.inject(Title).getTitle()).toBe(APP_NAME);
  });

  it('names the tab after a dialog open in a secondary outlet, then after the page again', async () => {
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/dashboard(modal:new-account)');
    expect(TestBed.inject(Title).getTitle()).toBe(`New account · ${APP_NAME}`);

    await router.navigateByUrl('/dashboard');
    expect(TestBed.inject(Title).getTitle()).toBe(`Dashboard · ${APP_NAME}`);
  });
});
