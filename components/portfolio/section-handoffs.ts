export type Layout = {
  viewport: number;
  anchorOffset: number;
  scrollLimit: number;
  heroTop: number;
  heroHeight: number;
};

type ScrollRange = { start: number; end: number; holdFrom?: number; holdUntil?: number };

export type ScrollTrack = {
  target: Element;
  keyframes: Keyframe[];
  measure: (layout: Layout) => ScrollRange;
  range: ScrollRange;
  animation?: Animation;
};

export type AddTrack = (target: Element, keyframes: Keyframe[], measure: ScrollTrack["measure"]) => void;

const sections = [
  { id: "about", strength: .86, content: ".about-portrait, .about-copy", departing: ".about-journey, .about-resume" },
  { id: "toolkit", strength: .7, content: ".toolkit-primary, .toolkit-principles > li", departing: ".toolkit-principles > li" },
  { id: "education", strength: .57, content: ".education-records, .education-area-heading", departing: ".education-divider" },
  { id: "contact", strength: .44, content: ".contact-description, .contact-actions, .contact-links", departing: null },
] as const;

const timing = {
  lead: 12,
  eyebrow: .19,
  rule: .22,
  title: .3,
  content: .23,
  stagger: .014,
  exit: .29,
};

function documentTop(element: HTMLElement) {
  // Offset geometry stays stable while an element or its ancestors are being animated.
  let top = element.offsetTop;
  let parent = element.offsetParent as HTMLElement | null;
  while (parent) {
    top += parent.offsetTop + parent.clientTop;
    parent = parent.offsetParent as HTMLElement | null;
  }
  return top;
}

function readingHeight({ viewport, anchorOffset }: Layout) {
  return Math.max(1, Math.min(900, viewport - anchorOffset));
}

export function addSectionHandoffs(
  page: HTMLElement, work: HTMLElement, compact: boolean, addTrack: AddTrack, projectMotion: boolean,
  assemblyStart: (() => number) | null = null,
) {
  const motion = compact ? .55 : 1;

  const enter = (target: HTMLElement, keyframes: Keyframe[], span: number, delay = 0, origin = target) => {
    addTrack(target, keyframes, (layout) => {
      const unit = readingHeight(layout);
      const holdFrom = documentTop(origin) - layout.viewport - timing.lead;
      const start = holdFrom + delay * unit;
      // A short last section can run out of scroll before it reaches the reading area.
      const end = Math.min(start + span * unit * (compact ? .76 : 1), layout.scrollLimit);
      return { start, end, holdFrom };
    });
  };

  const exit = (target: HTMLElement, strength: number, recedeWithAssembly = false) => {
    addTrack(target, [
      { opacity: 1, transform: "none" },
      { opacity: 1 - .32 * strength * motion, transform: `translateY(${-10 * strength * motion}px)` },
    ], (layout) => {
      const bottom = documentTop(target) + target.offsetHeight;
      const end = bottom - layout.anchorOffset;
      const start = end - readingHeight(layout) * timing.exit;
      return { start: recedeWithAssembly && assemblyStart ? Math.min(start, assemblyStart()) : start, end, holdUntil: bottom };
    });
  };

  const deck = work.querySelector<HTMLElement>(".project-deck");
  const firstProject = deck?.querySelector<HTMLElement>(".project-card-body");
  if (projectMotion && deck && firstProject) {
    enter(firstProject, [
      { opacity: compact ? .85 : .68, transform: `translateY(${compact ? 4 : 10}px)` },
      { opacity: 1, transform: "none" },
    ], .26, 0, deck);
  }

  for (const { id, strength, content, departing } of sections) {
    const section = page.querySelector<HTMLElement>(`#${id}`);
    const eyebrow = section?.querySelector<HTMLElement>("header > p");
    const title = section?.querySelector<HTMLElement>("header > h2");
    if (!section || !eyebrow || !title) continue;

    if (!projectMotion && id === "about") continue;
    if (!projectMotion && id === "toolkit") {
      section.querySelectorAll<HTMLElement>(".toolkit-principles > li").forEach((target) => exit(target, strength));
      continue;
    }

    if (id !== "toolkit" || !assemblyStart) {
      enter(eyebrow, [{ opacity: 1 - .55 * strength * motion }, { opacity: 1 }], timing.eyebrow);
      const rule = eyebrow.querySelector<HTMLElement>("span");
      if (rule && !compact) enter(rule, [{ transform: `scaleX(${1 - .72 * strength})` }, { transform: "none" }], timing.rule);

      const titleStart: Keyframe = {
        opacity: 1 - .65 * strength * motion,
        transform: `translateY(${12 * strength * motion}px)`,
      };
      const titleEnd: Keyframe = { opacity: 1, transform: "none" };
      if (!compact) {
        titleStart.clipPath = `inset(-.12em -.12em ${.64 * strength}em)`;
        titleEnd.clipPath = "inset(-.12em)";
      }
      enter(title, [titleStart, titleEnd], timing.title);
    }

    const incoming = id === "toolkit" && assemblyStart ? ".toolkit-principles > li" : content;
    section.querySelectorAll<HTMLElement>(incoming).forEach((target, index) => {
      const travel = 10 * strength * motion;
      const from = target.classList.contains("about-portrait") && !compact
        ? `translate(${-travel}px, ${travel / 2}px)`
        : `translateY(${travel}px)`;
      enter(target, [{ opacity: 1 - .44 * strength * motion, transform: from }, { opacity: 1, transform: "none" }],
        timing.content, compact ? 0 : index * timing.stagger);
    });
    if (departing) section.querySelectorAll<HTMLElement>(departing).forEach((target) => exit(target, strength, id === "about"));
  }

  const contactAtmosphere = page.querySelector<HTMLElement>(".contact-atmosphere");
  if (contactAtmosphere && !compact) enter(contactAtmosphere, [{ opacity: .4, transform: "translateY(8px)" },
    { opacity: 1, transform: "none" }], timing.title);
}
