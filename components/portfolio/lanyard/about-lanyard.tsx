"use client";

import { useEffect, useRef, type RefObject } from "react";
import type { mountLanyard } from "./scene";

type Scene = ReturnType<typeof mountLanyard>;
type Assets = [typeof import("./scene"), HTMLImageElement, HTMLImageElement, HTMLImageElement];

const textures = new Map<string, Promise<HTMLImageElement>>();

function loadTexture(src: string, priority: "high" | "low") {
  const url = new URL(src, document.baseURI).href;
  const cached = textures.get(url);
  if (cached) return cached;

  const image = new Image();
  image.fetchPriority = priority;
  image.src = url;
  const decoded = image.decode().then(() => image).catch((error: unknown) => {
    textures.delete(url);
    throw error;
  });
  textures.set(url, decoded);
  return decoded;
}

function supportsLanyard() {
  const device = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };

  return (
    typeof WebGL2RenderingContext !== "undefined" &&
    typeof IntersectionObserver !== "undefined" &&
    typeof ResizeObserver !== "undefined" &&
    !device.connection?.saveData &&
    (device.deviceMemory ?? Infinity) > 2 &&
    (device.hardwareConcurrency || Infinity) > 2
  );
}

function attachLanyard(layer: HTMLDivElement, poster: HTMLImageElement, label: string) {
  const controller = new AbortController();
  const { signal } = controller;
  let projectsVisible = false;
  let near = false;
  let visible = false;
  let preloading = false;
  let hasBeenActive = false;
  let firstFrame = 0;
  let assets: Assets | undefined;
  let surface: { canvas: HTMLCanvasElement; context: WebGL2RenderingContext } | undefined;
  let scene: Scene | undefined;

  function stop() {
    if (signal.aborted) return;
    controller.abort();
    projectsObserver.disconnect();
    approachObserver.disconnect();
    viewportObserver.disconnect();
    cancelAnimationFrame(firstFrame);
    if (scene) scene.dispose();
    else surface?.context.getExtension("WEBGL_lose_context")?.loseContext();
    surface?.canvas.remove();
    layer.removeAttribute("data-ready");
    layer.removeAttribute("data-crossfade");
    layer.dataset.stage = "deferred";
  }

  function preload(urgent: boolean) {
    const canvas = document.createElement("canvas");
    let context: WebGL2RenderingContext | null;
    try {
      context = canvas.getContext("webgl2", {
        alpha: true,
        antialias: true,
        // The canvas paints once before entering the viewport and again on demand.
        preserveDrawingBuffer: true,
        powerPreference: "low-power",
        failIfMajorPerformanceCaveat: true,
      });
    } catch {
      stop();
      return;
    }
    if (!context) {
      stop();
      return;
    }
    surface = { canvas, context };
    canvas.addEventListener("webglcontextlost", stop, { signal });

    preloading = true;
    layer.dataset.stage = "preloading";
    projectsObserver.disconnect();
    const priority = urgent ? "high" : "low";
    // The responsive poster can change sources while the scene is loading.
    const loadPoster = () => loadTexture(poster.currentSrc || poster.src, priority);
    const portrait = window.devicePixelRatio >= 1.5
      ? loadTexture("/assets/about-1071.webp", priority).catch(loadPoster)
      : loadPoster();

    // The model, strap and physics are procedural and arrive with the lazy scene module.
    Promise.all([
      import("./scene"),
      portrait,
      loadTexture("/gn-shiplap.svg", priority),
      loadTexture("/assets/about-studio.png", priority),
    ]).then((loaded) => {
      if (signal.aborted) return;
      assets = loaded;
      sync();
    }, stop);
  }

  function initialize() {
    firstFrame = 0;
    if (signal.aborted || document.hidden || (!near && !visible) || !assets || !surface ||
      !layer.clientWidth || !layer.clientHeight) return;

    layer.dataset.stage = "initializing";
    const [{ mountLanyard }, portrait, logo, studio] = assets;
    const { canvas, context } = surface;
    canvas.tabIndex = 0;
    canvas.setAttribute("role", "button");
    canvas.setAttribute("aria-label", label);
    canvas.setAttribute("aria-pressed", "false");
    layer.append(canvas);
    try {
      scene = mountLanyard(canvas, context, portrait, logo, studio, stop);
      if (!scene.prepareFirstFrame()) {
        stop();
        return;
      }
    } catch {
      stop();
      return;
    }

    approachObserver.disconnect();
    const bounds = poster.getBoundingClientRect();
    const fallbackVisible = poster.complete && poster.naturalWidth > 0 && !poster.hidden &&
      bounds.bottom > 0 && bounds.top < window.innerHeight;
    layer.toggleAttribute("data-crossfade", fallbackVisible);
    layer.setAttribute("data-ready", "");
    layer.dataset.stage = "first-frame-ready";
    sync();
  }

  function sync() {
    if (signal.aborted) return;
    if (scene) {
      const active = visible && !document.hidden;
      scene.setActive(active);
      if (active) {
        hasBeenActive = true;
        layer.dataset.stage = "active";
      } else if (hasBeenActive) {
        layer.dataset.stage = "suspended";
      }
      return;
    }
    if (document.hidden) {
      cancelAnimationFrame(firstFrame);
      firstFrame = 0;
      return;
    }

    const urgent = visible || location.hash === "#about";
    if (!preloading && (urgent || (document.readyState === "complete" && (projectsVisible || near)))) {
      preload(urgent);
    }
    if (assets && (near || visible) && !firstFrame) firstFrame = requestAnimationFrame(initialize);
  }

  const projectsObserver = new IntersectionObserver(([entry]) => {
    projectsVisible = entry.intersectionRatio > 0;
    sync();
  }, { threshold: 0.01 });
  const approachObserver = new IntersectionObserver(([entry]) => {
    near = entry.isIntersecting;
    sync();
  }, { rootMargin: "1000px 0px" });
  const viewportObserver = new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio > 0;
    sync();
  }, { threshold: 0.01 });
  const projects = document.getElementById("work");
  if (projects) projectsObserver.observe(projects);
  approachObserver.observe(layer);
  viewportObserver.observe(layer);
  document.addEventListener("visibilitychange", sync, { signal });
  window.addEventListener("load", sync, { signal, once: true });
  window.addEventListener("hashchange", sync, { signal });
  sync();

  return stop;
}

export default function AboutLanyard({ photo, label }: {
  photo: RefObject<HTMLImageElement | null>;
  label: string;
}) {
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    const poster = photo.current;
    if (!layer || !poster || !supportsLanyard() ||
      matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    return attachLanyard(layer, poster, label);
  }, [photo, label]);

  return <div className="about-lanyard" ref={layerRef} data-stage="deferred" />;
}
