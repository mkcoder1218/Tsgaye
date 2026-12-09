"use client";

import { useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export function PortfolioMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const host = root.current;
    if (!host || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Reveal the actual editorial content, without changing the transforms
    // used by the cinematic hero, poster fan or moving artwork mosaic.
    const revealSelectors = [
      ".js-hero-item",
      ".expertise-heading",
      ".expertise-mosaic-viewport",
      ".work-poster-heading",
      ".work-poster-deck",
      ".about-gallery-index",
      ".about-gallery-copy",
      ".about-gallery-portrait",
      ".about-gallery-experience",
      ".js-reveal",
      ".section-heading",
      ".expertise-card",
      ".work-card",
    ];

    const revealItems = Array.from(
      host.querySelectorAll<HTMLElement>(revealSelectors.join(", ")),
    ).filter((element) => !element.parentElement?.closest(revealSelectors.join(", ")));

    revealItems.forEach((element) => {
      gsap.fromTo(
        element,
        { opacity: 0, filter: "blur(10px)" },
        {
          opacity: 1,
          filter: "blur(0px)",
          duration: 0.85,
          ease: "power3.out",
          clearProps: "opacity,filter",
          scrollTrigger: {
            trigger: element,
            start: "top 92%",
            once: true,
          },
        },
      );
    });

    // Smooth continuous wheel scrolling. Touch, keyboard, scrollbar dragging,
    // hash links and browser history retain their native behavior.
    let targetY = window.scrollY;
    let lastWrittenY = window.scrollY;
    let scrollTween: gsap.core.Tween | null = null;
    const position = { y: window.scrollY };

    const clampScroll = (value: number) =>
      gsap.utils.clamp(0, Math.max(0, document.documentElement.scrollHeight - window.innerHeight), value);

    const stopScroll = () => {
      scrollTween?.kill();
      scrollTween = null;
      targetY = position.y = lastWrittenY = window.scrollY;
    };

    const isPageLocked = () =>
      Boolean(host.querySelector(".work-detail-overlay")) ||
      document.body.style.overflow === "hidden";

    const hasNestedScroller = (target: EventTarget | null) => {
      let element = target instanceof Element ? target : null;
      while (element && element !== document.body && element !== document.documentElement) {
        const { overflowY } = window.getComputedStyle(element);
        if (
          (overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay") &&
          element.scrollHeight > element.clientHeight + 1
        ) {
          return true;
        }
        element = element.parentElement;
      }
      return false;
    };

    const onWheel = (event: WheelEvent) => {
      if (
        event.defaultPrevented || !event.cancelable ||
        event.ctrlKey || event.metaKey || event.shiftKey ||
        Math.abs(event.deltaX) > Math.abs(event.deltaY) ||
        hasNestedScroller(event.target) || isPageLocked()
      ) {
        stopScroll();
        return;
      }

      const delta = event.deltaMode === 1 ? event.deltaY * 16
        : event.deltaMode === 2 ? event.deltaY * window.innerHeight : event.deltaY;
      if (!delta) return;

      event.preventDefault();

      if (!scrollTween || Math.abs(window.scrollY - lastWrittenY) > 2) {
        stopScroll();
      }

      // Reverse immediately when the user changes direction, rather than
      // finishing a previous gesture before allowing the next one.
      if ((targetY - window.scrollY) * delta < 0) targetY = window.scrollY;
      targetY = clampScroll(targetY + delta);
      scrollTween?.kill();
      position.y = window.scrollY;

      scrollTween = gsap.to(position, {
        y: targetY,
        duration: 0.45,
        ease: "power2.out",
        overwrite: true,
        onUpdate: () => {
          if (isPageLocked()) {
            stopScroll();
            return;
          }
          // Bypass CSS smooth behavior for each animation frame; GSAP already
          // supplies the easing. Native smooth scrolling still handles anchors.
          window.scrollTo({ top: clampScroll(position.y), behavior: "instant" });
          lastWrittenY = window.scrollY;
        },
        onComplete: () => {
          scrollTween = null;
          targetY = position.y = lastWrittenY = window.scrollY;
        },
      });
    };

    const onNativeScroll = () => {
      if (scrollTween && Math.abs(window.scrollY - lastWrittenY) > 2) {
        stopScroll();
      } else if (!scrollTween) {
        targetY = position.y = lastWrittenY = window.scrollY;
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "].includes(event.key)) {
        stopScroll();
      }
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("scroll", onNativeScroll, { passive: true });
    window.addEventListener("touchstart", stopScroll, { passive: true });
    window.addEventListener("pointerdown", stopScroll, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", stopScroll);
    window.addEventListener("hashchange", stopScroll);
    window.addEventListener("popstate", stopScroll);
    ScrollTrigger.refresh();

    return () => {
      stopScroll();
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("scroll", onNativeScroll);
      window.removeEventListener("touchstart", stopScroll);
      window.removeEventListener("pointerdown", stopScroll);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", stopScroll);
      window.removeEventListener("hashchange", stopScroll);
      window.removeEventListener("popstate", stopScroll);
    };
  }, { scope: root });

  return <div ref={root}>{children}</div>;
}
