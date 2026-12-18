import { Directive, ElementRef, effect, inject, input, output } from '@angular/core';
import { gsap } from 'gsap';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';

gsap.registerPlugin(ScrambleTextPlugin);

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

@Directive({
  selector: '[magnetic]',
  host: { '(pointermove)': 'pull($event)', '(pointerleave)': 'release()' }
})
export class Magnetic {
  private el: HTMLElement = inject(ElementRef).nativeElement;

  private x = gsap.quickTo(this.el, 'x', { duration: .3 });
  private y = gsap.quickTo(this.el, 'y', { duration: .3 });

  pull(e: PointerEvent) {
    if (still()) return;
    const r = this.el.getBoundingClientRect();
    const [dx, dy] = [gsap.getProperty(this.el, 'x') as number, gsap.getProperty(this.el, 'y') as number];
    this.x((e.clientX - r.x + dx - r.width / 2) * .25);
    this.y((e.clientY - r.y + dy - r.height / 2) * .25);
  }

  release() { gsap.to(this.el, { x: 0, y: 0, duration: .8, ease: 'elastic.out(1, .4)' }); }
}

@Directive({ selector: '[decode]' })
export class Decode {
  decode = input.required<string>();

  constructor() {
    const el: HTMLElement = inject(ElementRef).nativeElement;
    effect(onCleanup => {
      const text = this.decode();
      el.setAttribute('aria-label', text);
      if (still()) { el.textContent = text; return; }
      const tween = gsap.to(el, { duration: .8, scrambleText: { text, chars: 'upperCase' } });
      onCleanup(() => tween.kill());
    });
  }
}

// Put on the drag handle. Lifts the closest .block and tilts it with pointer speed.
@Directive({
  selector: '[dragLift]',
  host: {
    '(pointerdown)': 'start($event)', '(pointermove)': 'move($event)',
    '(pointerup)': 'end($event)', '(pointercancel)': 'reset()'
  }
})
export class DragLift {
  dropped = output<number>();
  private el: HTMLElement = inject(ElementRef).nativeElement;
  private item?: HTMLElement;
  private startY = 0;
  private lastX = 0;

  start(e: PointerEvent) {
    this.item = this.el.closest<HTMLElement>('.block')!;
    this.startY = e.clientY;
    this.lastX = e.clientX;
    this.el.setPointerCapture(e.pointerId);
    this.item.classList.add('lifted');
  }

  move(e: PointerEvent) {
    if (!this.item) return;
    const tilt = still() ? 0 : Math.max(-6, Math.min(6, (e.clientX - this.lastX) * .6));
    this.lastX = e.clientX;
    gsap.set(this.item, { y: e.clientY - this.startY });
    gsap.to(this.item, { rotation: tilt, scale: 1.02, duration: .25, overwrite: 'auto' });
  }

  // Emits the index the block should end up at.
  end(e: PointerEvent) {
    if (!this.item) return;
    const others = [...this.item.parentElement!.querySelectorAll<HTMLElement>(':scope > .block')]
      .filter(b => b !== this.item);
    const to = others.filter(b => {
      const r = b.getBoundingClientRect();
      return e.clientY > r.y + r.height / 2;
    }).length;
    this.reset();
    this.dropped.emit(to);
  }

  reset() {
    this.item?.classList.remove('lifted');
    if (this.item) {
      gsap.killTweensOf(this.item);
      gsap.set(this.item, { clearProps: 'transform' });
    }
    this.item = undefined;
  }
}
