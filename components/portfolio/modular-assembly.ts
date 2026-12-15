import { assemblyProfiles, createAssemblyDrawing, isCompactAssembly } from "./assembly-geometry";
import type { Layout } from "./section-handoffs";

const timing = {
  fragments: [.025, .15, .22, .43],
  guides: [.055, .29, .56, .76],
  plates: [.16, .35],
  travel: [.2, .714],
  seams: [.59, .79],
  shell: [.735, .8, .837, .908],
  eyebrow: [.44, .68],
  title: [.51, .79],
  panel: [.8, .88],
  heading: [.822, .923],
  logos: { start: .855, span: .07, stagger: .012 },
  caption: [.895, .99],
} as const;

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const interval = (value: number, start: number, end: number) => clamp((value - start) / (end - start));
const smooth = (t: number) => t * t * (3 - 2 * t);
const easeOut = (t: number) => 1 - (1 - t) ** 2;
const rise = (value: number, range: readonly [number, number]) => smooth(interval(value, ...range));

function pulse(value: number, [start, full, fade, end]: readonly [number, number, number, number]) {
  return smooth(interval(value, start, full)) * (1 - smooth(interval(value, fade, end)));
}

export function createModularAssembly(section: HTMLElement, panel: HTMLElement, schedule: () => void, signal: AbortSignal) {
  const header = section.querySelector<HTMLElement>(".toolkit-heading");
  const eyebrow = header?.querySelector<HTMLElement>(".toolkit-eyebrow");
  const title = header?.querySelector<HTMLElement>("h2");
  const panelHeading = panel.querySelector<HTMLElement>(".toolkit-domain-heading");
  const caption = panel.querySelector<HTMLElement>(".toolkit-spotlight-caption");
  if (!header || !eyebrow || !title || !panelHeading) return null;

  const targets: { node: HTMLElement; range: readonly [number, number]; travel: number }[] = [
    { node: eyebrow, range: timing.eyebrow, travel: 0 },
    { node: title, range: timing.title, travel: 5 },
    { node: panel, range: timing.panel, travel: 0 },
    { node: panelHeading, range: timing.heading, travel: 4 },
  ];
  if (caption) targets.push({ node: caption, range: timing.caption, travel: 0 });
  // The Spotlight owns the list-item transforms. Stage its button visuals independently.
  const logos = Array.from(panel.querySelectorAll<HTMLElement>(".logoloop__content"));
  const centerFirst = [0, 1, 6, 2, 5, 3, 4];
  centerFirst.forEach((index, order) => {
    const node = logos[index];
    if (!node) return;
    const start = timing.logos.start + order * timing.logos.stagger;
    targets.push({ node, range: [start, start + timing.logos.span], travel: 4 });
  });

  let start = 0;
  let end = 0;
  let lastScroll = NaN;
  let pending = false;
  let building = false;
  let drawing: ReturnType<typeof createAssemblyDrawing> | undefined;
  let buildDrawing: (() => typeof drawing) | undefined;
  let profile = assemblyProfiles.desktop;
  let reveals: Animation[] | undefined;

  function setPending(next: boolean) {
    if (pending === next) return;
    pending = next;
    panel.toggleAttribute("data-assembling", next);
    panel.dispatchEvent(new Event("toolkitassemblychange"));
  }

  function setBuilding(next: boolean) {
    if (building === next) return;
    building = next;
    panel.toggleAttribute("data-assembly-building", next);
  }

  function clear() {
    drawing?.svg.remove();
    if (reveals) {
      for (const animation of reveals) animation.cancel();
      reveals = undefined;
    }
    setBuilding(false);
    setPending(false);
  }

  panel.addEventListener("focusin", schedule, { signal });
  panel.addEventListener("focusout", schedule, { signal });

  return {
    get start() { return start; },
    measure(scroll: number, { viewport, anchorOffset }: Layout, compact: boolean) {
      const bounds = panel.getBoundingClientRect();
      const sectionBounds = section.getBoundingClientRect();
      const headerTop = header.getBoundingClientRect().top;
      const viewportWidth = document.documentElement.clientWidth;
      const radius = Number.parseFloat(getComputedStyle(panel).borderTopLeftRadius) || 0;
      const light = isCompactAssembly(compact, viewportWidth, viewport);
      profile = light ? assemblyProfiles.compact : assemblyProfiles.desktop;
      // Complete just ahead of the native anchor even in a short landscape viewport.
      end = scroll + Math.min(bounds.top - viewport * profile.finishLine, sectionBounds.top - anchorOffset - 12);
      start = scroll + headerTop - viewport - 10;
      start = Math.min(start, end - profile.minimumSpan);
      lastScroll = NaN;
      drawing?.svg.remove();
      drawing = undefined;
      buildDrawing = bounds.width > 1 && bounds.height > 1
        ? () => createAssemblyDrawing(bounds, sectionBounds, headerTop - (light ? 35 : 46), viewportWidth, radius, light)
        : undefined;
    },
    render(scroll: number) {
      if (scroll <= start || scroll >= end || !buildDrawing) {
        if (reveals) clear();
        lastScroll = NaN;
        return;
      }
      if (panel.querySelector(":focus-visible, .toolkit-evidence-panel:not([hidden])")) {
        clear();
        lastScroll = scroll;
        return;
      }
      if (lastScroll === scroll) return;
      lastScroll = scroll;
      drawing ??= buildDrawing();
      if (!drawing) return;

      const progress = interval(scroll, start, end);
      const { svg, guides, marks, shell, platesGroup, plates } = drawing;
      const seam = rise(progress, timing.seams);
      guides.style.opacity = String(profile.guideOpacity * pulse(progress, timing.guides));
      marks.style.opacity = String(pulse(progress, timing.fragments));
      shell.style.opacity = String(pulse(progress, timing.shell));
      platesGroup.style.opacity = String(rise(progress, timing.plates) * (1 - rise(progress, [.77, .8])));
      platesGroup.style.setProperty("--assembly-edge-opacity", String(1 - seam));

      for (const { group, centerX, centerY, dx, dy, rotation, order } of plates) {
        const delay = order * profile.stagger;
        const travel = interval(progress, timing.travel[0] + delay, timing.travel[1] + delay);
        const alignX = 1 - smooth(travel);
        const alignY = 1 - smooth(clamp((travel - .075) / .925));
        group.style.opacity = String(rise(progress, [timing.plates[0] + delay, timing.plates[1] + delay]));
        group.setAttribute("transform", `translate(${(dx * alignX).toFixed(3)} ${(dy * alignY).toFixed(3)}) rotate(${(rotation * alignX).toFixed(3)} ${centerX} ${centerY})`);
      }
      reveals ??= targets.map(({ node, travel }) => new Animation(new KeyframeEffect(node, [
        { opacity: 0, ...(travel ? { transform: `translateY(${travel}px)` } : {}) },
        { opacity: 1, ...(travel ? { transform: "none" } : {}) },
      ], { duration: 1000, fill: "both" })));
      reveals.forEach((animation, index) => {
        const time = 1000 * easeOut(interval(progress, ...targets[index].range));
        if (animation.currentTime !== time) animation.currentTime = time;
      });
      if (!svg.isConnected) section.prepend(svg);
      setPending(true);
      setBuilding(progress < timing.logos.start);
    },
    dispose: clear,
  };
}
