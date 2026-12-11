'use client';

import { useEffect } from 'react';

/**
 * Launch screen for the installed app (owner 2026-12-11: "it takes time and nothing was shown").
 *
 * The splash itself is plain HTML in the root layout (BOOT_SPLASH_HTML), so it paints with the very
 * first bytes, before any JavaScript. It only shows when the app is opened from the home screen
 * (html.nh-standalone, set by BOOT_SPLASH_SCRIPT). This component fades it out the moment the app
 * is running; a CSS fallback hides it after 8 s even if the code never loads.
 */
export function BootSplashDone() {
  useEffect(() => {
    const root = document.documentElement;
    const id = requestAnimationFrame(() => {
      root.classList.add('nh-booted');
      // Hidden, not removed: React owns the element (removing it could upset later renders).
      window.setTimeout(() => root.classList.add('nh-boot-gone'), 450);
    });
    return () => cancelAnimationFrame(id);
  }, []);
  return null;
}

/** Runs in <head>: marks the home-screen app so only it shows the launch screen. */
export const BOOT_SPLASH_SCRIPT = `(function(){try{var s=window.navigator.standalone===true||(window.matchMedia&&(matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches));if(s)document.documentElement.classList.add('nh-standalone');}catch(e){}})();`;

/** The official logo (public/brand/neyborhuud-mark.svg, unchanged) and the word logo. */
export const BOOT_SPLASH_HTML = `<div class="nh-boot-in"><div class="nh-boot-pin"><svg viewBox="0 0 1024 1024" width="96" height="96" aria-hidden="true"><path fill="#1EC83C" d="M266 630 A330 330 0 1 1 758 630 L532 880 Q512 904 492 880 Z"/><circle cx="512" cy="410" r="222" fill="#1414E6"/><path fill="#1EC83C" d="M512 280 L622 375 L622 520 L402 520 L402 375 Z" stroke="#1EC83C" stroke-width="14" stroke-linejoin="round"/><g fill="#1414E6"><rect x="454" y="392" width="36" height="116" rx="3"/><rect x="534" y="392" width="36" height="116" rx="3"/><rect x="454" y="434" width="116" height="32"/></g></svg></div><span class="nh-boot-shadow"></span><div class="nh-boot-word"><span class="nh-boot-ney">Neybor</span><span class="nh-boot-huud">Huud</span></div><span class="nh-boot-bar"><span></span></span></div>`;
