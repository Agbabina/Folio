import { Component, Injectable, inject, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class Toasts {
  list = signal<{ id: number; text: string }[]>([]);
  private next = 0;

  show(text: string) {
    const id = this.next++;
    this.list.update(l => [...l, { id, text }]);
    setTimeout(() => this.dismiss(id), 4000);
  }

  dismiss(id: number) {
    this.list.update(l => l.filter(t => t.id !== id));
  }
}

@Component({
  selector: 'app-toasts',
  template: `
    <div class="toasts" role="status">
      @for (t of toasts.list(); track t.id) {
        <button class="toast" animate.enter="toast-in" (click)="toasts.dismiss(t.id)">{{ t.text }}</button>
      }
    </div>`
})
export class ToastStack {
  toasts = inject(Toasts);
}
