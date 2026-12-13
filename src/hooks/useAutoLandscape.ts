import { useEffect, useState } from 'react';

interface ScreenOrientationWithLock {
  lock?: (orientation: 'landscape' | 'landscape-primary' | 'any') => Promise<void>;
}

function detectMobileOrTablet(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isMobileUa = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile|Tablet/i.test(ua);
  // Modern iPadOS reports MacIntel with multi-touch points
  const isIpadOs = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  const isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const shortEdge = Math.min(window.innerWidth, window.innerHeight);
  return isMobileUa || isIpadOs || (isCoarsePointer && shortEdge <= 1024);
}

function getViewportSize(): { width: number; height: number } {
  if (typeof window === 'undefined') return { width: 1280, height: 720 };
  const vv = window.visualViewport;
  return {
    width: Math.round(vv ? vv.width : window.innerWidth),
    height: Math.round(vv ? vv.height : window.innerHeight),
  };
}

function computeLandscapeState() {
  if (typeof window === 'undefined') {
    return {
      isRotatedLandscape: false,
      isCompactLandscape: false,
      stageWidth: 1280,
      stageHeight: 720,
    };
  }
  const mobileOrTablet = detectMobileOrTablet();
  const { width, height } = getViewportSize();
  const isRotatedLandscape = mobileOrTablet && height > width;
  const stageWidth = isRotatedLandscape ? height : width;
  const stageHeight = isRotatedLandscape ? width : height;
  // True for phone landscape (360–480px tall) in BOTH physical landscape & rotated portrait;
  // false for tablets (iPad ~768–834px tall) and desktops.
  const isCompactLandscape = stageHeight <= 520;
  return { isRotatedLandscape, isCompactLandscape, stageWidth, stageHeight };
}

/**
 * Automatically puts phones and tablets into full-screen landscape orientation:
 * 1. If held in portrait (height > width) on a mobile/tablet device, smoothly rotates
 *    the entire game stage 90° into landscape (works universally on iOS Safari, iPadOS,
 *    Android Chrome, WeChat, etc. immediately upon opening).
 * 2. When physically rotated to landscape, switches off CSS rotation seamlessly and
 *    syncs exact visualViewport pixels so mobile browser toolbars never clip the bottom.
 * 3. Exposes `isCompactLandscape` based on the true landscape stage height so phones
 *    always get spacious, unclipped framing in both orientations.
 */
export function useAutoLandscape(): {
  isRotatedLandscape: boolean;
  isCompactLandscape: boolean;
} {
  const [state, setState] = useState<{
    isRotatedLandscape: boolean;
    isCompactLandscape: boolean;
  }>(() => {
    const initial = computeLandscapeState();
    return {
      isRotatedLandscape: initial.isRotatedLandscape,
      isCompactLandscape: initial.isCompactLandscape,
    };
  });

  useEffect(() => {
    const syncOrientation = () => {
      const next = computeLandscapeState();
      const rootEl = document.documentElement;
      rootEl.style.setProperty('--stage-w', `${next.stageWidth}px`);
      rootEl.style.setProperty('--stage-h', `${next.stageHeight}px`);

      setState((prev) =>
        prev.isRotatedLandscape === next.isRotatedLandscape &&
        prev.isCompactLandscape === next.isCompactLandscape
          ? prev
          : {
              isRotatedLandscape: next.isRotatedLandscape,
              isCompactLandscape: next.isCompactLandscape,
            },
      );
    };

    const tryNativeLandscapeLock = () => {
      if (!detectMobileOrTablet()) return;
      try {
        const orientation = screen.orientation as ScreenOrientationWithLock | undefined;
        orientation?.lock?.('landscape')?.catch(() => {
          // Browsers like iOS Safari or non-fullscreen tabs reject silently; CSS rotation handles them.
        });
      } catch {
        // Ignore unsupported orientation lock errors
      }
    };

    syncOrientation();
    tryNativeLandscapeLock();

    const onFirstInteraction = () => {
      tryNativeLandscapeLock();
    };

    window.addEventListener('resize', syncOrientation);
    window.addEventListener('orientationchange', syncOrientation);
    window.visualViewport?.addEventListener('resize', syncOrientation);
    window.visualViewport?.addEventListener('scroll', syncOrientation);
    window.addEventListener('pointerdown', onFirstInteraction, { once: true, passive: true });

    return () => {
      window.removeEventListener('resize', syncOrientation);
      window.removeEventListener('orientationchange', syncOrientation);
      window.visualViewport?.removeEventListener('resize', syncOrientation);
      window.visualViewport?.removeEventListener('scroll', syncOrientation);
      window.removeEventListener('pointerdown', onFirstInteraction);
    };
  }, []);

  return state;
}
