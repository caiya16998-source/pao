import {
  ArrowLeft,
  BookOpen,
  Camera,
  Check,
  Eye,
  Fish,
  Footprints,
  Hand,
  Megaphone,
  Music,
  RotateCcw,
  Settings,
  Sparkles,
  Sprout,
  Star,
  Volume2,
  VolumeX,
  Waves,
  Wheat,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { type ActionId, type AnimalActionConfig, type AnimalConfig } from '../data/gameConfig';
import { type JudgmentStatus } from '../logic/sequenceJudge';

interface GameplayHUDProps {
  animal: AnimalConfig;
  resetSignal: number;
  executedSequence: ActionId[];
  activeAction: AnimalActionConfig | null;
  judgmentStatus: JudgmentStatus;
  muted: boolean;
  onExecuteAction: (action: AnimalActionConfig) => void;
  onRetry: () => void;
  onBackToSelect: () => void;
  onOpenEncyclopedia: () => void;
  onOpenSettings: () => void;
  onToggleMute: () => void;
}

function ActionIcon({ iconKey }: { iconKey: AnimalActionConfig['iconKey'] }) {
  switch (iconKey) {
    case 'grass':
      return <Sprout className="h-4 w-4 shrink-0" />;
    case 'brush':
      return <Sparkles className="h-4 w-4 shrink-0" />;
    case 'walk':
      return <Footprints className="h-4 w-4 shrink-0" />;
    case 'hand':
    case 'wave':
      return <Hand className="h-4 w-4 shrink-0" />;
    case 'grain':
      return <Wheat className="h-4 w-4 shrink-0" />;
    case 'music':
      return <Music className="h-4 w-4 shrink-0" />;
    case 'fish':
      return <Fish className="h-4 w-4 shrink-0" />;
    case 'whistle':
      return <Megaphone className="h-4 w-4 shrink-0" />;
    case 'leap':
      return <Waves className="h-4 w-4 shrink-0" />;
  }
}

type CapturePhase = 'idle' | 'focusing' | 'flash' | 'photo';

/**
 * Returns a genuinely scrambled permutation of the 3 actions (never identical
 * to the animal's original correctSequence order) for Left, Top, Right slots.
 */
function shuffleActionsForRound(
  actions: readonly AnimalActionConfig[],
  correctSequence: readonly ActionId[],
): AnimalActionConfig[] {
  const pool = [...actions];
  for (let attempt = 0; attempt < 8; attempt++) {
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const matchesCorrect = pool.every((item, idx) => item.id === correctSequence[idx]);
    if (!matchesCorrect) return pool;
  }
  // Guaranteed fallback swap so order is always scrambled
  if (pool.length >= 2) {
    [pool[0], pool[1]] = [pool[1], pool[0]];
  }
  return pool;
}

const SLOT_POSITIONS = [
  'left-3 top-1/2 -translate-y-1/2 sm:left-5', // 左
  'top-[68px] left-1/2 -translate-x-1/2 sm:top-[74px]', // 上
  'right-3 top-1/2 -translate-y-1/2 sm:right-5', // 右
] as const;

export function GameplayHUD({
  animal,
  resetSignal,
  executedSequence,
  activeAction,
  judgmentStatus,
  muted,
  onExecuteAction,
  onRetry,
  onBackToSelect,
  onOpenEncyclopedia,
  onOpenSettings,
  onToggleMute,
}: GameplayHUDProps) {
  const [capturePhase, setCapturePhase] = useState<CapturePhase>('idle');
  const [photoVisible, setPhotoVisible] = useState(true);
  const [photoError, setPhotoError] = useState(false);

  // Re-shuffle the 3 interactive actions whenever switching animal or starting a new round
  const shuffledActions = useMemo(
    () => shuffleActionsForRound(animal.actions, animal.correctSequence),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [animal.id, resetSignal],
  );

  const isBusy = activeAction !== null;
  const isFinished = judgmentStatus === 'success' || judgmentStatus === 'failure';

  // Camera focus -> "咔嚓" flash -> souvenir photo reveal sequence on success
  useEffect(() => {
    if (judgmentStatus !== 'success') {
      setCapturePhase('idle');
      setPhotoVisible(true);
      setPhotoError(false);
      return;
    }

    setCapturePhase('focusing');
    setPhotoVisible(true);
    setPhotoError(false);

    const flashTimer = window.setTimeout(() => {
      soundEngine.playCameraShutter();
      setCapturePhase('flash');
    }, 950);

    const photoTimer = window.setTimeout(() => {
      setCapturePhase('photo');
    }, 1180);

    return () => {
      window.clearTimeout(flashTimer);
      window.clearTimeout(photoTimer);
    };
  }, [judgmentStatus, animal.id]);

  return (
    <div className="pointer-events-none fixed inset-0 z-10">
      {/* Compact Top Bar */}
      <header className="pointer-events-auto absolute top-3 left-3 right-3 z-30 mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-2xl border border-amber-900/12 bg-[#fffdf7]/92 px-3.5 py-2 shadow-md sm:top-4 sm:left-4 sm:right-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBackToSelect}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-emerald-900/12 bg-emerald-50 px-3 text-xs font-bold text-emerald-900 hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            返回地图
          </button>

          <h1 className="font-display truncate text-sm font-bold text-emerald-950 sm:text-base">
            {animal.name}
          </h1>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onRetry}
            disabled={isBusy}
            title="重新开始"
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-emerald-900/12 bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">重置</span>
          </button>
          <button
            type="button"
            onClick={onOpenEncyclopedia}
            aria-label="打开萌宠图鉴"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-900/12 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 transition-colors cursor-pointer"
          >
            <BookOpen className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? '开启声音' : '静音'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-900/12 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="打开游戏设置"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-900/12 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 transition-colors cursor-pointer"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* 3 Shuffled Compact Action Buttons Positioned at Left (左), Top (上), and Right (右) */}
      {!isFinished && (
        <nav aria-label="互动动作菜单">
          {shuffledActions.map((action, slotIdx) => {
            const stepIndex = executedSequence.indexOf(action.id);
            const alreadyDone = stepIndex !== -1;
            const isCurrentlyPlaying = activeAction?.id === action.id;
            const disabled = isBusy || alreadyDone;
            const posClass = SLOT_POSITIONS[slotIdx] ?? SLOT_POSITIONS[0];

            return (
              <button
                key={action.id}
                type="button"
                disabled={disabled}
                onClick={() => onExecuteAction(action)}
                className={`pointer-events-auto absolute z-20 flex h-11 min-w-[106px] items-center justify-center gap-2 rounded-2xl border px-3.5 shadow-lg transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 whitespace-nowrap sm:min-w-[118px] ${posClass} ${
                  isCurrentlyPlaying
                    ? 'border-amber-500 bg-amber-100 text-amber-950 scale-105'
                    : alreadyDone
                      ? 'border-emerald-900/15 bg-[#fffdf7]/88 text-emerald-900/55 cursor-default'
                      : isBusy
                        ? 'border-emerald-900/12 bg-[#fffdf7]/78 text-emerald-900/40 cursor-not-allowed'
                        : 'border-emerald-900/20 bg-emerald-700/95 text-white hover:bg-emerald-800 hover:scale-105 active:scale-95 cursor-pointer'
                }`}
              >
                {alreadyDone && !isCurrentlyPlaying ? (
                  <Check className="h-4 w-4 shrink-0 text-emerald-700" />
                ) : (
                  <ActionIcon iconKey={action.iconKey} />
                )}
                <span className="font-display text-sm font-bold">{action.name}</span>
                {alreadyDone && (
                  <span className="tabular-nums text-xs font-bold text-emerald-800/80">
                    {stepIndex + 1}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      )}

      {/* Camera Viewfinder Focusing Frame (Right before the "咔嚓" shutter!) */}
      {judgmentStatus === 'success' && capturePhase === 'focusing' && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center p-10 sm:p-16"
        >
          <div className="relative h-full max-h-[460px] w-full max-w-[740px]">
            {/* 4 crisp white viewfinder corners */}
            <div className="absolute top-0 left-0 h-10 w-10 border-t-4 border-l-4 border-white/90" />
            <div className="absolute top-0 right-0 h-10 w-10 border-t-4 border-r-4 border-white/90" />
            <div className="absolute bottom-0 left-0 h-10 w-10 border-b-4 border-l-4 border-white/90" />
            <div className="absolute bottom-0 right-0 h-10 w-10 border-b-4 border-r-4 border-white/90" />

            {/* Center camera focus reticle */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1.5 rounded-xl bg-black/45 px-4 py-2 text-white">
              <Camera className="h-6 w-6 text-amber-300" />
              <span className="font-display text-xs font-bold tracking-wider">
                准备拍照定格美好瞬间…
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Bright White Camera Shutter Flash Overlay ("咔嚓!") */}
      {judgmentStatus === 'success' && (capturePhase === 'flash' || capturePhase === 'photo') && (
        <div
          key={`flash-${animal.id}`}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-40 bg-white animate-camera-flash"
        />
      )}

      {/* Souvenir Framed Success Photo (Revealed right after "咔嚓!" shutter) */}
      {judgmentStatus === 'success' && capturePhase === 'photo' && photoVisible && (
        <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center px-4 pb-24 pt-16 sm:pb-28 sm:pt-20">
          <figure className="pointer-events-auto animate-photo-pop relative flex h-full max-h-[420px] max-w-[720px] items-center justify-center rounded-2xl border-[8px] border-[#fffdf7] bg-[#fffdf7] shadow-2xl sm:border-[10px]">
            <div className="relative aspect-[16/10] h-full max-w-full overflow-hidden rounded-lg bg-emerald-100">
              {!photoError ? (
                <img
                  src={animal.successPhoto}
                  alt={animal.successMessage}
                  referrerPolicy="no-referrer"
                  onError={() => setPhotoError(true)}
                  className="h-full w-full object-cover object-center"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-emerald-600 to-amber-500 font-display text-2xl font-bold text-white">
                  {animal.successMessage}
                </div>
              )}

              {/* Subtle top-left camera shutter souvenir stamp */}
              <div className="absolute top-3 left-3 flex items-center gap-1.5 rounded-lg bg-black/55 px-2.5 py-1 text-xs font-semibold text-amber-200">
                <Camera className="h-3.5 w-3.5" />
                <span>咔嚓 · 萌宠纪念照</span>
              </div>
            </div>
          </figure>
        </div>
      )}

      {/* Cinema-Style Bottom Subtitle Bar for Action Playback & Final Judgment Results */}
      <div className="pointer-events-none absolute bottom-4 left-4 right-4 z-30 flex flex-col items-center gap-2.5 sm:bottom-5">
        {/* Live action execution subtitle */}
        {activeAction && !isFinished && (
          <div
            role="status"
            aria-live="polite"
            className="max-w-2xl rounded-2xl bg-[#101c15]/84 px-5 py-2.5 text-center text-sm font-medium leading-relaxed text-white shadow-lg sm:text-base"
          >
            {activeAction.narration}
          </div>
        )}

        {/* Success Result Subtitle + Compact Controls */}
        {judgmentStatus === 'success' && (
          <div className="flex max-w-2xl flex-col items-center gap-2.5">
            <div
              role="status"
              aria-live="polite"
              className="rounded-2xl bg-[#101c15]/88 px-6 py-2.5 text-center shadow-xl"
            >
              <div className="flex items-center justify-center gap-2 text-amber-300">
                <Star className="h-4 w-4 fill-amber-300 shrink-0 animate-float-sparkle" />
                <span className="font-display text-base font-bold text-white sm:text-xl">
                  {animal.successMessage}
                </span>
                <Star className="h-4 w-4 fill-amber-300 shrink-0 animate-float-sparkle" />
              </div>
            </div>

            {capturePhase === 'photo' && (
              <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setPhotoVisible((v) => !v);
                  }}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-amber-300/50 bg-[#fffdf7]/95 px-4 text-xs font-bold text-emerald-950 shadow-md hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 transition-colors whitespace-nowrap cursor-pointer sm:text-sm"
                >
                  {photoVisible ? (
                    <>
                      <Eye className="h-4 w-4 text-emerald-700" />
                      欣赏 3D 动画
                    </>
                  ) : (
                    <>
                      <Camera className="h-4 w-4 text-amber-700" />
                      查看纪念照
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-emerald-700 px-4 text-xs font-bold text-white shadow-md hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 transition-colors whitespace-nowrap cursor-pointer sm:text-sm"
                >
                  <RotateCcw className="h-4 w-4" />
                  再玩一次
                </button>
                <button
                  type="button"
                  onClick={onOpenEncyclopedia}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-amber-300/40 bg-[#fffdf7]/95 px-4 text-xs font-bold text-amber-950 shadow-md hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 transition-colors whitespace-nowrap cursor-pointer sm:text-sm"
                >
                  <BookOpen className="h-4 w-4 text-amber-700" />
                  萌宠图鉴
                </button>
                <button
                  type="button"
                  onClick={onBackToSelect}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-emerald-900/15 bg-[#fffdf7]/95 px-4 text-xs font-bold text-emerald-950 shadow-md hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 transition-colors whitespace-nowrap cursor-pointer sm:text-sm"
                >
                  返回动物园地图
                </button>
              </div>
            )}
          </div>
        )}

        {/* Failure Result Subtitle + Compact Retry Controls */}
        {judgmentStatus === 'failure' && (
          <div className="flex max-w-2xl flex-col items-center gap-2.5">
            <div
              role="status"
              aria-live="polite"
              className="rounded-2xl bg-[#101c15]/86 px-6 py-3 text-center shadow-xl"
            >
              <p className="font-display text-sm font-bold text-amber-300 sm:text-base">
                {animal.failureTitle}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-white/95 sm:text-sm">
                {animal.failureMessage}
              </p>
            </div>

            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-amber-500 px-5 text-xs font-bold text-amber-950 shadow-md hover:bg-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 transition-colors whitespace-nowrap cursor-pointer sm:text-sm"
              >
                <RotateCcw className="h-4 w-4" />
                重新挑战
              </button>
              <button
                type="button"
                onClick={onBackToSelect}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-emerald-900/15 bg-[#fffdf7]/95 px-4 text-xs font-bold text-emerald-950 shadow-md hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 transition-colors whitespace-nowrap cursor-pointer sm:text-sm"
              >
                返回动物园地图
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
