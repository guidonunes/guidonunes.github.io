// Restrained comic-panel motion layered over React-owned, server-rendered content.
export function installPageMotion(reduced: boolean) {
  const controller = new AbortController();
  const { signal } = controller;
  const media = { matches: reduced };
  const active = new Set<Animation>();
  const disclosureStates = new Map<
    HTMLDetailsElement,
    {
      expand: boolean;
      animation: Animation;
      contentAnimation: Animation | null;
    }
  >();
  const ease = "cubic-bezier(0.22, 1, 0.36, 1)";

  function play(
    element: HTMLElement | null,
    frames: Keyframe[],
    options: KeyframeAnimationOptions = {},
  ) {
    if (media.matches || !element?.animate) return null;
    const animation = element.animate(frames, {
      duration: 280,
      easing: ease,
      ...options,
    });
    active.add(animation);
    animation.finished.then(
      () => active.delete(animation),
      () => active.delete(animation),
    );
    return animation;
  }

  // Restrained CSS .reveal transitions (opacity + translateY(12px) -> 0 over 280ms)
  const reveals = [...document.querySelectorAll<HTMLElement>(".reveal")];
  let observer: IntersectionObserver | null = null;
  if (!media.matches && "IntersectionObserver" in window) {
    reveals.forEach((element) => {
      if (element.getBoundingClientRect().top > window.innerHeight * 0.92) {
        element.classList.add("pending");
      }
    });
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.remove("pending");
          observer!.unobserve(entry.target);
        }
      },
      { threshold: 0.1 },
    );
    reveals.forEach((element) => {
      if (element.classList.contains("pending")) observer!.observe(element);
    });
  } else {
    reveals.forEach((element) => element.classList.remove("pending"));
  }

  // Accessible in-page section navigation with focus management.
  const sectionIds = new Set(["home", "work", "about", "contact"]);
  for (const link of document.querySelectorAll<HTMLAnchorElement>(
    'a[href^="#"]',
  )) {
    const id = link.getAttribute("href")!.slice(1);
    if (!sectionIds.has(id)) continue;
    link.addEventListener(
      "click",
      (event) => {
        if (
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        )
          return;
        const section = document.getElementById(id);
        if (!section) return;
        event.preventDefault();
        const top = Math.max(
          0,
          section.getBoundingClientRect().top + window.scrollY - 88,
        );
        window.scrollTo({
          top,
          behavior: media.matches ? "instant" : "smooth",
        });
        if (window.location.hash !== `#${id}`) {
          history.pushState(null, "", `#${id}`);
        }
        section.querySelectorAll(".reveal.pending").forEach((el) => {
          el.classList.remove("pending");
        });
        section.setAttribute("tabindex", "-1");
        section.focus({ preventScroll: true });
      },
      { signal },
    );
  }

  // Smooth disclosure height animation for <details> accordions.
  for (const details of document.querySelectorAll<HTMLDetailsElement>(
    ".expertise details",
  )) {
    const summary = details.querySelector("summary")!;
    const content = details.querySelector("div")!;
    summary.addEventListener(
      "click",
      (event) => {
        event.preventDefault();
        const prior = disclosureStates.get(details);
        const expand = !(prior ? prior.expand : details.open);
        const start = details.getBoundingClientRect().height;
        prior?.animation.cancel();
        prior?.contentAnimation?.cancel();
        if (media.matches || !details.animate) {
          details.open = expand;
          details.style.overflow = "";
          delete details.dataset.expanded;
          disclosureStates.delete(details);
          return;
        }
        details.open = true;
        const full = details.getBoundingClientRect().height;
        const collapsed = summary.getBoundingClientRect().height + 2;
        details.style.overflow = "hidden";
        details.dataset.expanded = String(expand);
        const animation = play(
          details,
          [
            { height: `${start}px` },
            { height: `${expand ? full : collapsed}px` },
          ],
          { duration: 240, fill: "both" },
        )!;
        const contentAnimation = play(
          content,
          expand
            ? [
                { opacity: 0, transform: "translateY(-6px)" },
                { opacity: 1, transform: "translateY(0)" },
              ]
            : [{ opacity: 1 }, { opacity: 0 }],
          { duration: expand ? 220 : 140, fill: "both" },
        );
        const state = { expand, animation, contentAnimation };
        disclosureStates.set(details, state);
        animation.finished.then(
          () => {
            if (disclosureStates.get(details) !== state) return;
            details.open = expand;
            animation.cancel();
            contentAnimation?.cancel();
            details.style.overflow = "";
            delete details.dataset.expanded;
            disclosureStates.delete(details);
          },
          () => {},
        );
      },
      { signal },
    );
  }

  return () => {
    controller.abort();
    observer?.disconnect();
    reveals.forEach((element) => element.classList.remove("pending"));
    for (const [details, state] of disclosureStates) {
      state.animation.cancel();
      state.contentAnimation?.cancel();
      details.open = state.expand;
      details.style.overflow = "";
      delete details.dataset.expanded;
    }
    for (const animation of active) animation.cancel();
  };
}
