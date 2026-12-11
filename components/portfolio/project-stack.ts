import { getAnalyticsSnapshot, subscribeAnalytics, trackAnalytics } from "@/lib/portfolio/analytics";
import { isProjectKey, type Locale, type ProjectKey } from "@/lib/portfolio/content";

// Based on React Bits Scroll Stack's native sticky slots and overlap depth.
// https://reactbits.dev/components/scroll-stack
const clampProgress = (value: number) => Math.max(0, Math.min(1, value));
const easeProgress = (value: number) => value * value * (3 - 2 * value);
const readingTime = 750;

function clearCard(card: HTMLElement) {
  card.style.removeProperty("transform");
  card.style.removeProperty("opacity");
  card.removeAttribute("data-covered");
  card.removeAttribute("data-reading");
}

export function createProjectStack(work: HTMLElement, {
  lang,
  motion,
  seen,
  schedule,
  invalidate,
  signal,
}: {
  lang: Locale;
  motion: boolean;
  seen: Set<ProjectKey>;
  schedule: () => void;
  invalidate: () => void;
  signal: AbortSignal;
}) {
  const root = work.querySelector<HTMLElement>(".project-stack");
  const deck = root?.querySelector<HTMLElement>(".project-deck");
  const rail = root?.querySelector<HTMLElement>(".project-progress");
  const counter = root?.querySelector<HTMLElement>("[data-project-count]");
  const fill = root?.querySelector<HTMLElement>(".project-progress-fill");
  if (!root || !deck || !counter || !fill) return;

  const slots = [...deck.querySelectorAll<HTMLElement>(".project-slot")];
  const cards = slots.map((slot) => slot.querySelector<HTMLElement>(".project-card")!);
  const heights: number[] = [];
  const offsets: number[] = [];
  const depths: number[] = [];
  const coverage: number[] = [];
  const tops: number[] = [];
  let viewport = 0;
  let anchorOffset = 0;
  let pin = 0;
  let deckTop = 0;
  let deckBottom = 0;
  let edge = 0;
  let compact = false;
  let stacked = false;
  let keyboard = false;
  let selected = 0;
  let reading = -1;
  let candidate = -1;
  let timer = 0;
  let progress = "";
  let railOffset = 0;
  let counterMotion: Animation | undefined;

  function expose(index: number) {
    if (candidate === index) return;
    candidate = index;
    window.clearTimeout(timer);
    const key = cards[index]?.dataset.project;
    if (!key || !isProjectKey(key) || seen.has(key) || getAnalyticsSnapshot()?.choice !== "accepted") return;
    timer = window.setTimeout(() => {
      if (document.hidden || candidate !== index || seen.has(key)) return;
      const sent = trackAnalytics({ name: "project_exposed", params: { project_id: key, site_language: lang, section: "selected_work" } });
      if (sent) seen.add(key);
    }, readingTime);
  }

  const unsubscribe = subscribeAnalytics(() => {
    expose(-1);
    schedule();
  });

  function measure(scroll: number, height: number, header: number, light: boolean) {
    viewport = height;
    anchorOffset = header;
    compact = light;
    const styles = getComputedStyle(root!);
    const pinOffset = Number.parseFloat(styles.getPropertyValue("--project-pin-offset")) || 32;
    pin = header + pinOffset;
    edge = Number.parseFloat(styles.getPropertyValue("--project-edge")) || 0;
    cards.forEach((card, index) => { heights[index] = card.offsetHeight; });
    const tallest = Math.max(...heights);
    const shortest = Math.min(...heights);
    stacked = motion && !keyboard && !!window.CSS?.supports("position", "sticky") &&
      shortest > 0 && tallest - shortest <= 32 &&
      tallest + pin + (cards.length - 1) * edge + (pinOffset < 32 ? 8 : 16) <= viewport;
    root!.toggleAttribute("data-stacked", stacked);

    deckTop = deck!.getBoundingClientRect().top + scroll;
    deckBottom = deckTop + deck!.offsetHeight;
    const gap = Number.parseFloat(getComputedStyle(deck!).rowGap) || 0;
    let offset = deckTop;
    slots.forEach((slot, index) => {
      offsets[index] = offset;
      offset += slot.offsetHeight + gap;
    });
  }

  function setReading(index: number) {
    if (index === reading) return;
    cards[reading]?.removeAttribute("data-reading");
    cards[index]?.setAttribute("data-reading", "");
    reading = index;
  }

  function render(scroll: number) {
    if (document.hidden || scroll + viewport < deckTop || scroll + anchorOffset >= deckBottom) {
      expose(-1);
      setReading(-1);
      return;
    }

    let dominant = 0;
    let mostVisible = 0;
    let totalCover = 0;
    for (let i = 0; i < cards.length; i++) {
      const natural = offsets[i] - scroll;
      const end = deckBottom - scroll - heights[i] - (cards.length - i - 1) * edge;
      tops[i] = stacked ? Math.min(Math.max(natural, pin + i * edge), end) : natural;
      if (stacked && i > 0) {
        const overlap = tops[i - 1] + heights[i - 1] - tops[i];
        const cover = clampProgress(overlap / Math.max(1, heights[i - 1] - edge));
        coverage[i] = easeProgress(cover);
        totalCover += coverage[i];
        if (cover >= .53) dominant = i;
      } else if (!stacked) {
        const visible = Math.max(0, Math.min(tops[i] + heights[i], viewport) - Math.max(tops[i], anchorOffset));
        if (visible > mostVisible) {
          mostVisible = visible;
          dominant = i;
        }
      }
    }

    const nextRailOffset = stacked ? Math.min(0, tops[0] - pin) : 0;
    if (rail && nextRailOffset !== railOffset) {
      railOffset = nextRailOffset;
      rail.style.transform = railOffset ? `translateY(${railOffset}px)` : "";
    }

    let depth = 0;
    for (let i = cards.length - 1; i >= 0; i--) {
      const card = cards[i];
      const nextDepth = stacked ? Number(depth.toFixed(3)) : 0;
      if (depths[i] !== nextDepth) {
        depths[i] = nextDepth;
        if (nextDepth > 0) {
          card.style.transform = `scale(${1 - nextDepth * (compact ? .011 : .018)})`;
          card.style.opacity = String(1 - nextDepth * .045);
        } else {
          card.style.removeProperty("transform");
          card.style.removeProperty("opacity");
        }
      }
      const covered = stacked && i < dominant;
      if (card.hasAttribute("data-covered") !== covered) card.toggleAttribute("data-covered", covered);
      depth += coverage[i] ?? 0;
    }

    if (selected !== dominant) {
      counter!.textContent = String(dominant + 1).padStart(2, "0");
      counterMotion?.cancel();
      if (stacked) counterMotion = counter!.animate?.([{ opacity: .55 }, { opacity: 1 }], { duration: 150, easing: "ease-out" });
      selected = dominant;
    }
    const nextProgress = ((1 + (stacked ? totalCover : dominant)) / cards.length).toFixed(3);
    if (progress !== nextProgress) {
      fill!.style.transform = `scaleX(${nextProgress})`;
      progress = nextProgress;
    }

    const ceiling = anchorOffset;
    const floor = stacked ? Math.min(tops[dominant + 1] ?? viewport, viewport) : viewport;
    const visible = Math.min(tops[dominant] + heights[dominant], floor) - Math.max(tops[dominant], ceiling);
    const isReadable = visible >= .65 * Math.min(heights[dominant], viewport - ceiling);
    expose(isReadable ? dominant : -1);
    setReading(isReadable && motion && !keyboard ? dominant : -1);
  }

  if (motion) {
    work.addEventListener("focusin", (event) => {
      const target = event.target;
      if (!stacked || !(target instanceof HTMLElement) || !target.matches(":focus-visible") || !deck.contains(target)) return;

      // Unpin before revealing the focused link so keyboard order stays in document flow.
      keyboard = true;
      stacked = false;
      root.removeAttribute("data-stacked");
      rail?.style.removeProperty("transform");
      railOffset = 0;
      cards.forEach(clearCard);
      depths.fill(0);
      reading = -1;
      target.scrollIntoView({ block: "nearest", behavior: "instant" });
      invalidate();
    }, { signal });
    work.addEventListener("focusout", (event) => {
      if (!keyboard || (event.relatedTarget instanceof Node && work.contains(event.relatedTarget))) return;
      keyboard = false;
      invalidate();
    }, { signal });
  }

  return {
    cards,
    measure,
    render,
    visibilityChanged() {
      if (document.hidden) {
        expose(-1);
        setReading(-1);
      }
    },
    dispose() {
      window.clearTimeout(timer);
      unsubscribe();
      counterMotion?.cancel();
      root.removeAttribute("data-stacked");
      counter.textContent = "01";
      fill.style.removeProperty("transform");
      rail?.style.removeProperty("transform");
      cards.forEach(clearCard);
    },
  };
}
