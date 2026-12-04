"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";

type AnalyticsSnapCarouselProps = {
  "aria-label": string;
  children: ReactNode[];
  testId?: string;
  slideClassName?: string;
};

export function AnalyticsSnapCarousel({
  "aria-label": ariaLabel,
  children,
  testId,
  slideClassName = "w-[min(88vw,22rem)]",
}: AnalyticsSnapCarouselProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const regionId = useId();
  const slideCount = children.length;

  const syncIndexFromScroll = useCallback(() => {
    const node = scrollerRef.current;
    if (!node || slideCount === 0) return;
    const center = node.scrollLeft + node.clientWidth / 2;
  let best = 0;
  let bestDistance = Number.POSITIVE_INFINITY;
    const slides = node.querySelectorAll<HTMLElement>("[data-carousel-slide]");
    slides.forEach((slide, index) => {
      const slideCenter = slide.offsetLeft + slide.offsetWidth / 2;
      const distance = Math.abs(slideCenter - center);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = index;
      }
    });
    setActiveIndex(best);
  }, [slideCount]);

  useEffect(() => {
    const node = scrollerRef.current;
    if (!node) return;
    const onScroll = () => {
      window.requestAnimationFrame(syncIndexFromScroll);
    };
    node.addEventListener("scroll", onScroll, { passive: true });
    syncIndexFromScroll();
    return () => node.removeEventListener("scroll", onScroll);
  }, [syncIndexFromScroll]);

  function scrollToIndex(index: number) {
    const node = scrollerRef.current;
    if (!node) return;
    const target = node.querySelector<HTMLElement>(`[data-carousel-slide="${index}"]`);
    target?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    setActiveIndex(index);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      scrollToIndex(Math.min(activeIndex + 1, slideCount - 1));
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      scrollToIndex(Math.max(activeIndex - 1, 0));
    }
  }

  return (
    <div className="space-y-3" data-testid={testId}>
      <div
        id={regionId}
        ref={scrollerRef}
        role="region"
        aria-roledescription="carrossel"
        aria-label={ariaLabel}
        tabIndex={0}
        onKeyDown={onKeyDown}
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [touch-action:pan-x_pan-y] [-webkit-overflow-scrolling:touch] [&::-webkit-scrollbar]:hidden"
      >
        {children.map((child, index) => (
          <article
            key={index}
            data-carousel-slide={index}
            aria-label={`Painel ${index + 1} de ${slideCount}`}
            className={`${slideClassName} shrink-0 snap-center`}
          >
            {child}
          </article>
        ))}
      </div>
      <div className="flex items-center justify-center gap-2">
        {children.map((_, index) => (
          <button
            key={index}
            type="button"
            aria-label={`Ir para o painel ${index + 1}`}
            aria-current={activeIndex === index ? "true" : undefined}
            onClick={() => scrollToIndex(index)}
            className="flex h-11 w-11 items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <span
              className={`block h-2.5 w-2.5 rounded-full ${
                activeIndex === index ? "bg-blue-600" : "bg-slate-300 dark:bg-slate-600"
              }`}
            />
          </button>
        ))}
      </div>
      <p className="sr-only" aria-live="polite">
        Painel {activeIndex + 1} de {slideCount}
      </p>
    </div>
  );
}
