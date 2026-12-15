// React Bits Logo Loop by David Haz. See LICENSE.md in this directory.
// https://github.com/DavidHDev/react-bits/tree/main/src/ts-default/Animations/LogoLoop
// Horizontal Spotlight lens, easing and snap geometry adapted for one interactive node per logo.

export const spotlight = { focus: 0.7, muted: 0.4, hold: 2400, move: 650 };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const wrap = (value: number, period: number) => ((value % period) + period) % period;
const HALF_SQRT_PI = Math.sqrt(Math.PI) / 2;

const erf = (x: number) => {
  const a = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * a);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a);
  return x < 0 ? -y : y;
};

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function createSpotlight(rail: HTMLElement, onActive: (index: number) => void) {
  const items = Array.from(rail.querySelectorAll<HTMLElement>(".logoloop__item"));
  const panel = rail.closest(".toolkit-primary");
  const count = items.length;
  const lensFocus = clamp(spotlight.focus, 0, 1) * 0.9;
  const listeners = new AbortController();
  const { signal } = listeners;
  let sigma = 40;
  let pitch = 0;
  let offset = 0;
  let active = 0;
  let visible = typeof IntersectionObserver === "undefined";
  let hovered = rail.matches(":hover");
  let keyboard = false;
  let paused = false;
  let reduced = false;
  let held = false;
  let timer = 0;
  let frame = 0;
  let move: { from: number; to: number; start?: number; duration: number; automatic: boolean; focus: boolean } | null = null;
  let gesture: { id: number; x: number; y: number; start: number; origin: number; swiping: boolean } | null = null;
  let suppressClick = false;

  function render() {
    const nextActive = wrap(Math.round(offset), count);
    if (active !== nextActive) {
      active = nextActive;
      onActive(active);
    }
    if (!pitch) return;

    const period = pitch * count;
    items.forEach((item, index) => {
      // Equivalent copies of the logo meet beneath the edge fade. Keep a single button in the DOM.
      const u = wrap((index - offset) * pitch + period / 2, period) - period / 2;
      const kf = u / sigma;
      const scale = 1 + lensFocus * Math.exp(-kf * kf);
      const opacity = 1 - 0.45 * lensFocus * (1 - Math.exp(-((u / (sigma * 1.8)) ** 2)));
      const x = u + lensFocus * sigma * HALF_SQRT_PI * erf(kf);
      item.style.setProperty("--spotlight-x", `${x.toFixed(2)}px`);
      item.style.setProperty("--spotlight-scale", scale.toFixed(4));
      item.style.opacity = opacity.toFixed(3);
    });
  }

  const onScreen = () => visible && !document.hidden;
  const canPlay = () => onScreen() && !panel?.hasAttribute("data-assembling") &&
    !reduced && !paused && !held && !hovered && !keyboard && !gesture;

  function sync() {
    window.clearTimeout(timer);
    timer = 0;
    if (move && onScreen() && !held && (!move.automatic || canPlay())) {
      if (!frame) frame = window.requestAnimationFrame(tick);
      return;
    }
    if (frame) window.cancelAnimationFrame(frame);
    frame = 0;
    if (move) {
      if (move.start !== undefined) {
        move.from = offset;
        move.duration = Math.max(140, move.duration - (performance.now() - move.start));
        move.start = undefined;
      }
      return;
    }
    if (canPlay()) timer = window.setTimeout(() => {
      if (canPlay()) seek(Math.round(offset) + 1, true);
    }, spotlight.hold);
  }

  function settle(target: number, focus: boolean) {
    move = null;
    offset = wrap(target, count);
    render();
    if (focus) items[wrap(Math.round(target), count)].querySelector("button")?.focus({ preventScroll: true });
    sync();
  }

  function tick(now: number) {
    frame = 0;
    if (!move) return;
    move.start ??= now;
    const t = clamp((now - move.start) / move.duration, 0, 1);
    if (t === 1) {
      settle(move.to, move.focus);
      return;
    }
    offset = move.from + (move.to - move.from) * easeInOut(t);
    render();
    frame = window.requestAnimationFrame(tick);
  }

  function seek(target: number, automatic: boolean, focus = false) {
    if (reduced || paused || !onScreen() || Math.abs(target - offset) < 0.001) {
      settle(target, focus);
      return;
    }
    move = { from: offset, to: target, duration: automatic ? spotlight.move : 390, automatic, focus };
    sync();
  }

  const step = (direction: number, focus = false) => {
    const current = move && !move.automatic ? move.to : Math.round(offset);
    // Use the next matching snap nearest the current offset after repeated input.
    const target = current + direction;
    seek(target - Math.round((target - offset) / count) * count, false, focus);
  };

  function measure() {
    if (!visible) return;
    sigma = Math.max(40, rail.clientWidth * 0.18);
    pitch = items[0].offsetWidth;
    render();
  }

  const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
  resize?.observe(rail);
  window.addEventListener("resize", measure, { signal });
  measure();

  const view = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= 0.25;
    if (visible) measure();
    sync();
  }, { threshold: 0.25 });
  view?.observe(rail);
  panel?.addEventListener("toolkitassemblychange", sync, { signal });
  document.addEventListener("visibilitychange", sync, { signal });
  // Pause for users exploring the logos while allowing Play to work under hover or focus.
  rail.addEventListener("pointerenter", (event) => {
    if (event.pointerType !== "mouse") return;
    hovered = true;
    sync();
  }, { signal });
  rail.addEventListener("pointerleave", () => { hovered = false; sync(); }, { signal });
  rail.addEventListener("focusin", (event) => {
    keyboard = (event.target as HTMLElement).matches(":focus-visible");
    sync();
  }, { signal });
  rail.addEventListener("focusout", (event) => {
    if (rail.contains(event.relatedTarget as Node | null)) return;
    keyboard = false;
    sync();
  }, { signal });
  rail.addEventListener("keydown", () => { keyboard = true; sync(); }, { signal });

  rail.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    suppressClick = false;
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, start: offset, origin: Math.round(offset), swiping: false };
    sync();
  }, { signal });
  rail.addEventListener("pointermove", (event) => {
    if (!gesture || gesture.id !== event.pointerId) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    if (!gesture.swiping) {
      if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) {
        gesture = null;
        sync();
        return;
      }
      if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(dy) * 1.15) return;
      gesture.swiping = true;
      move = null;
      sync();
      rail.setPointerCapture(event.pointerId);
    }
    if (!reduced && !paused && pitch) {
      offset = gesture.start - clamp(dx / (pitch * (1 + lensFocus)), -1, 1);
      render();
    }
  }, { signal });
  function endGesture(event: PointerEvent) {
    if (!gesture || gesture.id !== event.pointerId) return;
    const { swiping, x, origin } = gesture;
    gesture = null;
    if (swiping) {
      const dx = event.clientX - x;
      suppressClick = true;
      seek(origin - (event.type === "pointerup" && Math.abs(dx) >= 28 ? Math.sign(dx) : 0), false);
    } else sync();
  }
  window.addEventListener("pointerup", endGesture, { signal });
  window.addEventListener("pointercancel", endGesture, { signal });
  rail.addEventListener("lostpointercapture", (event) => {
    // A touch on a logo transfers its implicit capture to the rail when swiping starts.
    if (event.target === rail) endGesture(event);
  }, { signal });
  rail.addEventListener("click", (event) => {
    if (!suppressClick || !event.detail) return;
    suppressClick = false;
    event.preventDefault();
    event.stopPropagation();
  }, { signal, capture: true });

  return {
    step,
    update(options: { paused: boolean; reduced: boolean; held: boolean }) {
      ({ paused, reduced, held } = options);
      if (move && (paused || reduced)) settle(move.automatic ? Math.round(offset) : move.to, move.focus);
      else sync();
    },
    destroy() {
      listeners.abort();
      resize?.disconnect();
      view?.disconnect();
      window.clearTimeout(timer);
      window.cancelAnimationFrame(frame);
    },
  };
}
