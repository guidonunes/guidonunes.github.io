import { useEffect, useState, type RefObject } from "react";
import { homeNavigation, type HomeSection } from "@/lib/portfolio/navigation";

const heroPosition = { content: false, scrolled: false, active: null as HomeSection | null };
const scrollKeys = ["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "];

export function useHomeNavigation(header: RefObject<HTMLElement | null>, enabled: boolean) {
  const [position, setPosition] = useState(heroPosition);

  useEffect(() => {
    const main = document.getElementById("main");
    const hero = main?.querySelector(".hero-stage");
    const bar = header.current;
    if (!enabled || !main || !hero || !bar) return;

    const sections = [...homeNavigation].reverse().flatMap(({ id }) => {
      const node = document.getElementById(id);
      return node ? [{ id, node }] : [];
    });
    if (!sections.length) return;

    const isNavigationHash = (hash: string) =>
      hash === "#top" || sections.some(({ id }) => hash === `#${id}`);
    const getAnchorOffset = () => Number.parseFloat(getComputedStyle(sections[0].node).scrollMarginTop) || bar.offsetHeight;

    let current = heroPosition;
    let frame = 0;
    let pending = false;
    let idle: ReturnType<typeof setTimeout>;
    let headerHeight = bar.offsetHeight;
    let anchorOffset = getAnchorOffset();
    const scroller = document.scrollingElement ?? document.documentElement;

    const measure = () => {
      frame = 0;
      const height = window.innerHeight;
      const readingLine = headerHeight + Math.max(24, Math.min(64, height * 0.12));
      const heroEdge = anchorOffset + (current.content ? 5 : 1);
      const scrollTop = scroller.scrollTop;
      const scrolled = scrollTop > 0;
      const end = scroller.scrollHeight - scroller.clientHeight;
      const atEnd = end > 0 && scrollTop >= end - 2;
      const content = atEnd || hero.getBoundingClientRect().bottom <= heroEdge;
      let active = content ? current.active : null;
      if (content && !pending) {
        const section = atEnd ? sections[0] : sections.find(({ id, node }) =>
          node.getBoundingClientRect().top <= readingLine + (current.active === id ? 4 : 0),
        );
        active = section?.id ?? null;
      }

      if (current.content === content && current.scrolled === scrolled && current.active === active) return;
      current = { content, scrolled, active };
      setPosition(current);
    };

    function schedule() {
      if (!frame) frame = requestAnimationFrame(measure);
    }

    function release() {
      if (!pending) return;
      clearTimeout(idle);
      pending = false;
      schedule();
    }

    function waitForScroll() {
      pending = true;
      clearTimeout(idle);
      idle = setTimeout(release, 130);
    }

    function onScroll() {
      if (pending) waitForScroll();
      schedule();
    }

    function onFragment() {
      if (isNavigationHash(location.hash) || !location.hash) waitForScroll();
      else release();
      schedule();
    }

    // Native fragment links own scrolling, focus, and the history entry.
    function onClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element).closest<HTMLAnchorElement>("a[href]");
      if (!link || link.target || link.hasAttribute("download")) return;
      if (link.origin === location.origin && link.pathname === location.pathname &&
          link.search === location.search && isNavigationHash(link.hash)) waitForScroll();
    }

    function onKeyDown(event: KeyboardEvent) {
      if (!event.defaultPrevented && scrollKeys.includes(event.key)) release();
    }

    const onLayout = () => {
      headerHeight = bar.offsetHeight;
      anchorOffset = getAnchorOffset();
      schedule();
    };

    const controller = new AbortController();
    const { signal } = controller;
    const passive = { passive: true, signal };
    window.addEventListener("scroll", onScroll, passive);
    window.addEventListener("scrollend", release, { signal });
    window.addEventListener("wheel", release, passive);
    window.addEventListener("touchmove", release, passive);
    window.addEventListener("keydown", onKeyDown, { signal });
    window.addEventListener("hashchange", onFragment, { signal });
    window.addEventListener("popstate", onFragment, { signal });
    window.addEventListener("pageshow", schedule, { signal });
    window.addEventListener("resize", onLayout, { signal });
    document.addEventListener("click", onClick, { signal });

    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(onLayout);
    observer?.observe(bar);
    observer?.observe(hero);
    sections.forEach(({ node }) => observer?.observe(node));
    measure();

    return () => {
      controller.abort();
      observer?.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(idle);
    };
  }, [enabled, header]);

  return position;
}
