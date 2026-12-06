"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { ChevronDown } from "lucide-react";

export type CaseChapter = { id: string; label: string };

export function CaseChapters({ chapters, label }: { chapters: CaseChapter[]; label: string }) {
  const [active, setActive] = useState(chapters[0].id);
  const links = useRef<HTMLOListElement>(null);
  const disclosure = useRef<HTMLDetailsElement>(null);
  const pending = useRef<string | null>(null);
  const release = useRef<(() => void) | null>(null);

  useEffect(() => {
    const sections = chapters.flatMap(({ id }) => {
      const section = document.getElementById(id);
      return section ? [section] : [];
    });
    if (!sections.length) return;
    const readingOrder = [...sections].reverse();

    let frame = 0;
    let settle: ReturnType<typeof setTimeout>;

    const update = (destination?: string | null) => {
      frame = 0;
      if (pending.current) return;
      const offset = Number.parseFloat(getComputedStyle(sections[0]).scrollMarginTop) + 8;
      const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      // A short page can prevent the requested chapter from reaching the sticky-header offset.
      if (atEnd && destination) {
        const top = document.getElementById(destination)?.getBoundingClientRect().top;
        if (top !== undefined && top >= offset - 8 && top < window.innerHeight) return;
      }
      const chapter = atEnd ? readingOrder[0] : readingOrder.find((section) => section.getBoundingClientRect().top <= offset);
      setActive((chapter ?? sections[0]).id);
    };
    const follow = () => { if (!frame) frame = requestAnimationFrame(() => update()); };
    const settleNavigation = () => {
      clearTimeout(settle);
      settle = setTimeout(() => {
        const destination = pending.current;
        pending.current = null;
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => update(destination));
      }, 160);
    };
    release.current = settleNavigation;
    const onScroll = () => {
      if (pending.current) settleNavigation();
      else follow();
    };
    const interruptNavigation = () => {
      if (!pending.current) return;
      pending.current = null;
      clearTimeout(settle);
      follow();
    };
    const onFragment = () => {
      const id = location.hash.slice(1);
      if (sections.some((section) => section.id === id)) {
        pending.current = id;
        setActive(id);
        settleNavigation();
      } else {
        pending.current = null;
        clearTimeout(settle);
        follow();
      }
    };

    onFragment();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", follow);
    window.addEventListener("hashchange", onFragment);
    window.addEventListener("wheel", interruptNavigation, { passive: true });
    window.addEventListener("touchstart", interruptNavigation, { passive: true });

    const revealed = sections.flatMap((section) => [
      section,
      ...section.querySelectorAll<HTMLElement>(".case-decision"),
    ]);
    const observer = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        if (entry.boundingClientRect.top > 96) (entry.target as HTMLElement).dataset.entered = "";
        observer?.unobserve(entry.target);
      }
    }, { rootMargin: "0px 0px -48px" }) : null;
    revealed.forEach((node) => observer?.observe(node));

    return () => {
      release.current = null;
      pending.current = null;
      cancelAnimationFrame(frame);
      clearTimeout(settle);
      observer?.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", follow);
      window.removeEventListener("hashchange", onFragment);
      window.removeEventListener("wheel", interruptNavigation);
      window.removeEventListener("touchstart", interruptNavigation);
    };
  }, [chapters]);

  useEffect(() => {
    const list = links.current;
    const current = list?.querySelector<HTMLElement>('[aria-current="location"]');
    if (!list || !current) return;
    const position = () => list.style.setProperty("--chapter-y", `${current.offsetTop + (current.offsetHeight - 18) / 2}px`);
    position();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(position) : null;
    observer?.observe(list);
    observer?.observe(current);
    return () => observer?.disconnect();
  }, [active]);

  function select(event: MouseEvent<HTMLAnchorElement>, id: string) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    pending.current = id;
    release.current?.();
    setActive(id);
    if (disclosure.current?.open) disclosure.current.open = false;
    document.getElementById(id)?.focus({ preventScroll: true });
  }

  const items = chapters.map(({ id, label }) => (
    <li key={id}>
      <a href={`#${id}`} aria-current={active === id ? "location" : undefined} onClick={(event) => select(event, id)}>{label}</a>
    </li>
  ));

  return (
    <aside className="case-chapters">
      <nav className="case-chapters-desktop" aria-label={label}>
        <p>{label}</p>
        <ol ref={links}>{items}</ol>
      </nav>
      <details className="case-chapters-mobile" ref={disclosure}>
        <summary>{label}<ChevronDown size={16} aria-hidden="true" /></summary>
        <nav aria-label={label}><ol>{items}</ol></nav>
      </details>
    </aside>
  );
}
