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

/**
 * Automatically puts phones and tablets into full-screen landscape orientation:
 * 1. If held in portrait (height > width) on a mobile/tablet device, smoothly rotates
 *    the entire game stage 90° into landscape (works universally on iOS Safari, iPadOS,
 *    Android Chrome, WeChat, etc. immediately upon opening).
 * 2. When physically rotated to landscape, switches off CSS rotation seamlessly.
 * 3. Silently requests native ScreenOrientation landscape lock where supported.
 */
export function useAutoLandscape(): { isRotatedLandscape: boolean } {
  const [isRotatedLandscape, setIsRotatedLandscape] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const { width, height } = getViewportSize();
    return detectMobileOrTablet() && height > width;
  });

  useEffect(() => {
    const syncOrientation = () => {
      const mobileOrTablet = detectMobileOrTablet();
      const { width, height } = getViewportSize();
      const shouldRotate = mobileOrTablet && height > width;

      const rootEl = document.documentElement;
      if (shouldRotate) {
        rootEl.style.setProperty('--stage-w', `${height}px`);
        rootEl.style.setProperty('--stage-h', `${width}px`);
      } else {
        rootEl.style.removeProperty('--stage-w');
        rootEl.style.removeProperty('--stage-h');
      }

      setIsRotatedLandscape(shouldRotate);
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
    window.addEventListener('pointerdown', onFirstInteraction, { once: true, passive: true });

    return () => {
      window.removeEventListener('resize', syncOrientation);
      window.removeEventListener('orientationchange', syncOrientation);
      window.visualViewport?.removeEventListener('resize', syncOrientation);
      window.removeEventListener('pointerdown', onFirstInteraction);
    };
  }, []);

  return { isRotatedLandscape };
}
