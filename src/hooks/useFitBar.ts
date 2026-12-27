// ─────────────────────────────────────────────────────────────
// useFitBar — keeps a toolbar on one line by dropping text, step by step, only when it has to.
//
// Put the returned ref on the bar (class "fit-bar"). Its content is laid out on one line and
// the bar takes the first level at which it fits, as data-fit:
//   0  everything shown
//   1  minor button labels (.fit-label-minor) hidden; the main ones (.fit-label) stay
//   2  every button label hidden: icons only, with their tooltips (data-tip-label)
//   3  titles (.fit-title-text) hidden too
//   4  still too wide (a phone): the buttons wrap onto a second line under the title
// It measures again when the bar is resized or its buttons change (e.g. Upvote / Clone appear
// once a build is saved). The CSS for the levels is in index.css ("Fit bar").
// It is a callback ref, so it works when the bar mounts later (after a loading state).
// ─────────────────────────────────────────────────────────────
import { useCallback, useRef } from 'react';

const LEVELS = ['0', '1', '2', '3'] as const;

function watch(el: HTMLElement): () => void {
  let frame = 0;
  // While measuring, nothing grows (data-fit-measuring in the CSS), so the last item's right
  // edge is the width the content needs. Layout boxes, not scrollWidth: tooltips and
  // hover/scale transforms would count as overflow there.
  const fits = () => {
    const last = el.lastElementChild as HTMLElement | null;
    if (!last) return true;
    return last.offsetLeft + last.offsetWidth <= el.offsetLeft + el.clientWidth + 1;
  };
  const fit = () => {
    el.dataset.fitMeasuring = '';
    let level: string = '4';
    for (const l of LEVELS) {
      el.dataset.fit = l;
      if (fits()) {
        level = l;
        break;
      }
    }
    el.dataset.fit = level;
    delete el.dataset.fitMeasuring;
  };
  const schedule = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(fit);
  };
  fit();
  const ro = new ResizeObserver(schedule);
  ro.observe(el);
  const mo = new MutationObserver(schedule);
  mo.observe(el, { childList: true, subtree: true, characterData: true });
  // Web fonts change the text widths once they arrive
  document.fonts?.ready.then(schedule).catch(() => {});
  return () => {
    cancelAnimationFrame(frame);
    ro.disconnect();
    mo.disconnect();
  };
}

export function useFitBar<T extends HTMLElement>() {
  const stop = useRef<(() => void) | null>(null);
  return useCallback((el: T | null) => {
    stop.current?.();
    stop.current = el ? watch(el) : null;
  }, []);
}
