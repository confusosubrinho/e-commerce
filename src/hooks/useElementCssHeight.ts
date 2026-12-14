import { useLayoutEffect, type RefObject } from 'react';

/** Shares the measured height of a fixed/sticky element with the page layout. */
export function useElementCssHeight(ref: RefObject<HTMLElement>, property: string, active = true) {
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || !active) return;
    const root = document.documentElement;
    const update = () => root.style.setProperty(property, `${element.getBoundingClientRect().height}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => {
      observer.disconnect();
      root.style.removeProperty(property);
    };
  }, [ref, property, active]);
}
