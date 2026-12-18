import { Component, ElementRef, afterRenderEffect, computed, effect, input, output, signal, viewChild } from '@angular/core';
import { gsap } from 'gsap';

@Component({
  selector: 'hold-button',
  template: `
    <button #button class="hold" [attr.aria-label]="label() + ' (hold)'"
      (pointerdown)="start()" (pointerup)="stop()" (pointerleave)="stop()" (pointercancel)="stop()"
      (keydown.enter)="start()" (keyup.enter)="stop()" (blur)="stop()"><i #fill></i><span>{{ label() }}</span></button>`
})
export class HoldButton {
  label = input('Delete');
  confirmed = output();
  private fill = viewChild.required<ElementRef<HTMLElement>>('fill');
  private tween?: gsap.core.Tween;

  start() {
    if (this.tween?.isActive()) return;
    this.tween = gsap.fromTo(this.fill().nativeElement, { scaleX: 0 }, {
      scaleX: 1, duration: .9, ease: 'none',
      onComplete: () => { gsap.set(this.fill().nativeElement, { scaleX: 0 }); this.confirmed.emit(); }
    });
  }

  stop() {
    if (!this.tween?.isActive()) return;
    this.tween.kill();
    gsap.to(this.fill().nativeElement, { scaleX: 0, duration: .2 });
  }
}

@Component({
  selector: 'progress-button',
  template: `
    <button class="progress" [class.busy]="busy()" [disabled]="busy()" (click)="pressed.emit()">
      {{ busy() ? '' : label() }}
    </button>`
})
export class ProgressButton {
  label = input.required<string>();
  busy = input(false);
  pressed = output();
}

@Component({
  selector: 'pill-tabs',
  template: `
    <div class="pills" [style.--count]="options().length" [style.--index]="index()">
      <span class="glide"></span>
      @for (o of options(); track o) {
        <button [class.on]="o === value()" (click)="picked.emit(o)">{{ o }}</button>
      }
    </div>`
})
export class PillTabs {
  options = input.required<string[]>();
  value = input.required<string>();
  picked = output<string>();
  index = computed(() => this.options().indexOf(this.value()));
}

@Component({
  selector: 'squash-toggle',
  template: `
    <button class="toggle" role="switch" [attr.aria-checked]="on()" [attr.aria-label]="label()"
      (click)="flipped.emit($event)"><span></span></button>`
})
export class SquashToggle {
  on = input(false);
  label = input.required<string>();
  flipped = output<MouseEvent>();
}

@Component({
  selector: 'odometer',
  template: `
    <span #host class="odometer" [attr.aria-label]="value()">
      @for (d of digits(); track $index) {
        <span class="digit" aria-hidden="true">
          <span class="reel">
            @for (n of numbers; track n) { <i>{{ n }}</i> }
          </span>
        </span>
      }
    </span>`
})
export class Odometer {
  value = input.required<number>();
  digits = computed(() => String(this.value()).split('').map(Number));
  numbers = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  private host = viewChild.required<ElementRef<HTMLElement>>('host');

  constructor() {
    afterRenderEffect(() => {
      const digits = this.digits();
      this.host().nativeElement.querySelectorAll('.reel').forEach((reel, i) =>
        gsap.to(reel, { yPercent: -10 * digits[i], duration: .6, ease: 'back.out' }));
    });
  }
}

@Component({
  selector: 'liquid-heart',
  template: `
    <button class="heart" [attr.aria-pressed]="loved()"
      aria-label="Love Folio" (click)="toggle()">
      <svg viewBox="0 0 24 24" width="40" height="40">
        <defs><clipPath id="heart"><path d="M12 21S3 15 3 8.500A4.5 4.500 0 0 1 12 6a4.5 4.500 0 0 1 9 2.500C21 15 12 21 12 21Z"/></clipPath></defs>
        <g clip-path="url(#heart)">
          <g #level class="level"><path class="liquid" d="M-24 6q6-3 12 0t12 0 12 0 12 0 12 0V30H-24Z"/></g>
        </g>
        <path class="outline" d="M12 21S3 15 3 8.500A4.5 4.500 0 0 1 12 6a4.5 4.500 0 0 1 9 2.500C21 15 12 21 12 21Z"/>
      </svg>
    </button>`
})
export class LiquidHeart {
  loved = signal(localStorage.getItem('loved') === 'yes');

  private level = viewChild.required<ElementRef<SVGElement>>('level');

  constructor() {
    effect(() => gsap.to(this.level().nativeElement, { y: this.loved() ? -4 : 18, duration: 1 }));
  }

  toggle() {
    this.loved.update(v => !v);
    localStorage.setItem('loved', this.loved() ? 'yes' : 'no');
  }
}
