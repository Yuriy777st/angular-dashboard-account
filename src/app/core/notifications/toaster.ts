import { Service, signal } from '@angular/core';

export type ToastKind = 'success' | 'error' | 'info';

export interface Toast {
  id: number;
  kind: ToastKind;
  message: string;
}

const DURATION_MS: Record<ToastKind, number> = { success: 4000, info: 4000, error: 6000 };

/** App-wide toast notifications. Rendered by `ToastContainer`. */
@Service()
export class Toaster {
  private readonly items = signal<Toast[]>([]);
  private nextId = 1;

  readonly toasts = this.items.asReadonly();

  success(message: string): void {
    this.show('success', message);
  }

  info(message: string): void {
    this.show('info', message);
  }

  error(message: string): void {
    this.show('error', message);
  }

  dismiss(id: number): void {
    this.items.update((items) => items.filter((toast) => toast.id !== id));
  }

  private show(kind: ToastKind, message: string): void {
    // Parallel failing requests often produce the same message: show it once.
    if (this.items().some((toast) => toast.kind === kind && toast.message === message)) {
      return;
    }
    const toast: Toast = { id: this.nextId++, kind, message };
    this.items.update((items) => [...items, toast]);
    setTimeout(() => this.dismiss(toast.id), DURATION_MS[kind]);
  }
}
