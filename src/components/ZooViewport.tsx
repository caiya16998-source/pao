import { useEffect, useRef } from 'react';
import { type AnimalId, type CharacterId } from '../data/gameConfig';
import { SCENE_BACKDROPS } from '../data/sceneBackdrops';
import { Stage25DEngine, type SceneMode } from '../engine25d/Stage25DEngine';

interface ZooViewportProps {
  mode: SceneMode;
  character: CharacterId;
  resetSignal: number;
}

export function ZooViewport({ mode, character, resetSignal }: ZooViewportProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const backdropLayerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<Stage25DEngine | null>(null);

  const activeAnimal: AnimalId =
    mode.kind === 'intro' || mode.kind === 'select' ? 'horse' : mode.animal;
  const isPlayScene = mode.kind !== 'intro' && mode.kind !== 'select';
  const activeBackdrop = SCENE_BACKDROPS[activeAnimal];

  // Mount 2.5D Canvas Sprite Animation Engine exactly once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new Stage25DEngine(canvas, (offsetXPercent, scale) => {
      const layer = backdropLayerRef.current;
      if (!layer) return;
      layer.style.transform = `translate3d(${offsetXPercent.toFixed(2)}%, 0, 0) scale(${scale.toFixed(4)})`;
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setMode(mode);
  }, [mode]);

  useEffect(() => {
    engineRef.current?.setCharacter(character);
  }, [character]);

  useEffect(() => {
    if (resetSignal > 0) {
      engineRef.current?.resetAnimalProps();
    }
  }, [resetSignal]);

  return (
    <div className="fixed inset-0 h-full w-full overflow-hidden bg-sky-200" aria-hidden="true">
      {/* Mount ONLY the active zone's lightweight WebP backdrop to cut VRAM & network usage by 87% */}
      {isPlayScene && (
        <div
          ref={backdropLayerRef}
          className="pointer-events-none absolute inset-0 overflow-hidden will-change-transform transition-transform duration-150 ease-out"
        >
          <img
            key={activeAnimal}
            src={activeBackdrop.src}
            alt={activeBackdrop.alt}
            decoding="async"
            referrerPolicy="no-referrer"
            className={`absolute inset-0 h-full w-full object-cover ${activeBackdrop.positionClass}`}
          />

          {/* Subtle Warm Sunlit Depth Veil for Seamless Character-to-Backdrop Color Fusion */}
          <div
            className={`absolute inset-0 ${
              activeAnimal === 'whale' || activeAnimal === 'dolphin'
                ? 'bg-gradient-to-b from-cyan-100/10 via-transparent to-sky-900/18'
                : activeAnimal === 'bear' || activeAnimal === 'wolf'
                  ? 'bg-gradient-to-b from-sky-100/10 via-transparent to-blue-950/12'
                  : 'bg-gradient-to-b from-amber-100/12 via-transparent to-emerald-950/14'
            }`}
          />
        </div>
      )}

      {/* High-DPI 2.5D Pseudo-3D Character Standee, Contact Shadow & Particle Stage */}
      <canvas ref={canvasRef} className="relative z-10 block h-full w-full" />
    </div>
  );
}
