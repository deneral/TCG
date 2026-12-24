'use client';

import { useEffect, useState } from 'react';

// ============================================================
// useLayoutMode — responsive device class for the match UI.
//
//   'wide'      iPad / desktop landscape (the default, richest layout)
//   'portrait'  any portrait orientation (dedicated arrangement)
//   'phone-land' iPhone-class landscape: wide but SHORT
//               (≤ 480 CSS px tall) — compact layout + magnify
//
// iPhone landscape viewports: 568×320 (SE) … 932×430 (Pro Max);
// every iPad keeps ≥ 768 px height in landscape, so the height cap
// cleanly separates phones from tablets. Pure media queries would
// be enough for CSS, but the components also need the mode in JS
// (card sizing, enabling hold-to-magnify).
// ============================================================

export type LayoutMode = 'wide' | 'portrait' | 'phone-land';

const PHONE_LAND_QUERY = '(orientation: landscape) and (max-height: 480px)';
const PORTRAIT_QUERY = '(orientation: portrait)';

export function useLayoutMode(): LayoutMode {
  const [mode, setMode] = useState<LayoutMode>('wide');

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const phoneMq = window.matchMedia(PHONE_LAND_QUERY);
    const portraitMq = window.matchMedia(PORTRAIT_QUERY);
    const update = () => {
      setMode(phoneMq.matches ? 'phone-land' : portraitMq.matches ? 'portrait' : 'wide');
    };
    update();
    const mqs = [phoneMq, portraitMq];
    for (const mq of mqs) mq.addEventListener('change', update);
    return () => {
      for (const mq of mqs) mq.removeEventListener('change', update);
    };
  }, []);

  return mode;
}
