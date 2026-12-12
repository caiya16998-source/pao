import { useEffect, useRef, useState } from 'react';
import { ZooSceneController, type SceneMode } from '../three/ZooSceneController';

interface ZooViewportProps {
  mode: SceneMode;
  resetSignal: number;
}

export function ZooViewport({ mode, resetSignal }: ZooViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<ZooSceneController | null>(null);
  const [webglError, setWebglError] = useState(false);

  // Mount WebGL renderer exactly once
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    try {
      const controller = new ZooSceneController(el);
      controllerRef.current = controller;
      setWebglError(false);
      return () => {
        controller.dispose();
        controllerRef.current = null;
      };
    } catch {
      setWebglError(true);
      return undefined;
    }
  }, []);

  useEffect(() => {
    controllerRef.current?.setMode(mode);
  }, [mode]);

  useEffect(() => {
    if (resetSignal > 0) {
      controllerRef.current?.resetAnimalProps();
    }
  }, [resetSignal]);

  if (webglError) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-gradient-to-b from-sky-200 via-emerald-100 to-emerald-200 p-6">
        <div className="max-w-md rounded-2xl border border-emerald-900/15 bg-[#fffdf7] p-6 text-center shadow-lg">
          <img
            src="/assets/aistudio/_________0dea077a.png"
            alt="泡泡的萌宠动物园"
            referrerPolicy="no-referrer"
            className="mx-auto mb-4 h-44 w-full rounded-xl object-cover"
          />
          <h2 className="font-display text-xl font-bold text-emerald-950">泡泡的萌宠动物园</h2>
          <p className="mt-2 text-sm text-emerald-900/75">
            当前浏览器暂不支持 3D WebGL 画面，您仍可通过下方互动按钮体验完整玩法。
          </p>
        </div>
      </div>
    );
  }

  return <div ref={mountRef} className="fixed inset-0 h-full w-full overflow-hidden" aria-hidden="true" />;
}
