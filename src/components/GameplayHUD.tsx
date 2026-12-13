import {
  ArrowLeft,
  Bell,
  BookOpen,
  Camera,
  Check,
  Compass,
  Drum,
  Droplets,
  Eye,
  Fish,
  Flame,
  Footprints,
  Hand,
  Megaphone,
  Music,
  Rainbow,
  RefreshCw,
  RotateCcw,
  Settings,
  Snowflake,
  Sparkles,
  Sprout,
  Star,
  Trees,
  Trophy,
  Volume2,
  VolumeX,
  Waves,
  Wheat,
  Wind,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import {
  CHARACTERS,
  localizeCharacterCopy,
  type ActionId,
  type AnimalActionConfig,
  type AnimalConfig,
  type CharacterId,
} from '../data/gameConfig';
import { getAnimalSuccessPhoto } from '../data/mediaAssets';
import { type JudgmentStatus } from '../logic/sequenceJudge';

export interface MoodFeedback {
  kind: 'up' | 'down';
  delta: number;
  message: string;
  nonce: number;
}

interface GameplayHUDProps {
  animal: AnimalConfig;
  characterId: CharacterId;
  resetSignal: number;
  mood: number;
  maxMood: number;
  moodFeedback: MoodFeedback | null;
  activeAction: AnimalActionConfig | null;
  judgmentStatus: JudgmentStatus;
  bothCleared: boolean;
  compactLandscape: boolean;
  muted: boolean;
  onExecuteAction: (action: AnimalActionConfig) => void;
  onRetry: () => void;
  onBackToSelect: () => void;
  onOpenEncyclopedia: () => void;
  onOpenGrandFinale: () => void;
  onOpenSettings: () => void;
  onToggleMute: () => void;
}

function ActionIcon({ iconKey }: { iconKey: AnimalActionConfig['iconKey'] }) {
  switch (iconKey) {
    case 'grass':
      return <Sprout className="h-4 w-4 shrink-0" />;
    case 'brush':
    case 'bubbles':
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
    case 'howl':
      return <Megaphone className="h-4 w-4 shrink-0" />;
    case 'leap':
      return <Waves className="h-4 w-4 shrink-0" />;
    case 'bamboo':
      return <Trees className="h-4 w-4 shrink-0" />;
    case 'barrel':
      return <RefreshCw className="h-4 w-4 shrink-0" />;
    case 'bell':
      return <Bell className="h-4 w-4 shrink-0" />;
    case 'mud':
      return <Droplets className="h-4 w-4 shrink-0" />;
    case 'rainbow':
      return <Rainbow className="h-4 w-4 shrink-0" />;
    case 'scarf':
      return <Wind className="h-4 w-4 shrink-0" />;
    case 'snowball':
      return <Snowflake className="h-4 w-4 shrink-0" />;
    case 'drum':
      return <Drum className="h-4 w-4 shrink-0" />;
    case 'lantern':
      return <Flame className="h-4 w-4 shrink-0" />;
    case 'sled':
      return <Compass className="h-4 w-4 shrink-0" />;
  }
}

/**
 * Custom Torn & Aching Blue Heart Icon ("撕裂痛苦的蓝色♥")
 */
function TornBlueHeartIcon({ aching, compact }: { aching: boolean; compact?: boolean }) {
  return (
    <div
      className={`relative flex shrink-0 items-center justify-center ${
        compact ? 'h-7 w-7' : 'h-10 w-10 sm:h-11 sm:w-11'
      } ${aching ? 'animate-heart-ache' : ''}`}
      aria-hidden="true"
    >
      {aching && (
        <span className="absolute inset-0 rounded-full bg-sky-400/45 blur-md" />
      )}
      <svg
        viewBox="0 0 48 48"
        className="relative h-full w-full drop-shadow-[0_2px_6px_rgba(37,99,235,0.65)]"
      >
        <defs>
          <linearGradient id="tornBlueGradL" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#93c5fd" />
            <stop offset="55%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor="#1d4ed8" />
          </linearGradient>
          <linearGradient id="tornBlueGradR" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#60a5fa" />
            <stop offset="60%" stopColor="#2563eb" />
            <stop offset="100%" stopColor="#1e3a8a" />
          </linearGradient>
        </defs>
        {/* Left torn half shifted slightly left & tilted */}
        <path
          d="M22.5 13.5 C19 8.2 11 8.5 7.6 13.8 C4.5 18.8 6.4 25.5 11.4 30.2 L21.4 39.2 L20.4 31.6 L24.2 26.8 L19.8 21.4 L23.1 16.5 Z"
          fill="url(#tornBlueGradL)"
          stroke="#e0f2fe"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* Right torn half shifted slightly right & tilted */}
        <path
          d="M26.5 14.5 L23.5 17.6 L27.6 22.8 L23.8 27.6 L25.6 32.8 L24.6 39.6 L36.6 30.2 C41.6 25.5 43.5 18.8 40.4 13.8 C37 8.5 29.8 8.4 26.5 14.5 Z"
          fill="url(#tornBlueGradR)"
          stroke="#e0f2fe"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* Glossy icy highlight & little blue teardrop */}
        <ellipse cx="12.8" cy="15.5" rx="2.4" ry="1.3" transform="rotate(-30 12.8 15.5)" fill="#ffffff" opacity="0.65" />
        <path
          d="M8.5 34.5 C8.5 34.5 6 37.8 6 39.5 C6 40.9 7.1 42 8.5 42 C9.9 42 11 40.9 11 39.5 C11 37.8 8.5 34.5 8.5 34.5 Z"
          fill="#7dd3fc"
          stroke="#ffffff"
          strokeWidth="1"
        />
      </svg>
    </div>
  );
}

/**
 * Custom Thumping Glossy Red Heart Icon ("咚咚跳动的红色的♥")
 */
function BeatingRedHeartIcon({ excited, compact }: { excited: boolean; compact?: boolean }) {
  return (
    <div
      className={`relative flex shrink-0 items-center justify-center ${
        compact ? 'h-7 w-7' : 'h-10 w-10 sm:h-11 sm:w-11'
      } ${excited ? 'animate-heart-beat-fast' : 'animate-heart-beat'}`}
      aria-hidden="true"
    >
      <span
        className={`absolute inset-0 rounded-full blur-md transition-opacity duration-300 ${
          excited ? 'bg-red-500/65 opacity-100' : 'bg-rose-500/40 opacity-85'
        }`}
      />
      <svg
        viewBox="0 0 48 48"
        className="relative h-full w-full drop-shadow-[0_2px_8px_rgba(239,68,68,0.75)]"
      >
        <defs>
          <radialGradient id="beatingRedGrad" cx="35%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#ff94a8" />
            <stop offset="42%" stopColor="#ef4444" />
            <stop offset="100%" stopColor="#b91c1c" />
          </radialGradient>
        </defs>
        <path
          d="M24 41.2 L10.2 29.4 C4.6 24.4 4.2 16 9.1 11.1 C13.5 6.7 20.6 7.4 24 12.6 C27.4 7.4 34.5 6.7 38.9 11.1 C43.8 16 43.4 24.4 37.8 29.4 Z"
          fill="url(#beatingRedGrad)"
          stroke="#ffe4e6"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Crisp glossy heart reflection */}
        <ellipse
          cx="15.2"
          cy="15.6"
          rx="3.6"
          ry="2"
          transform="rotate(-32 15.2 15.6)"
          fill="#ffffff"
          opacity="0.72"
        />
        <circle cx="19.8" cy="13.2" r="1.1" fill="#ffffff" opacity="0.75" />
      </svg>
    </div>
  );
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

const COMPACT_SLOT_POSITIONS = [
  'left-2.5 top-1/2 -translate-y-1/2', // 左
  'top-[50px] left-1/2 -translate-x-1/2', // 上
  'right-2.5 top-1/2 -translate-y-1/2', // 右
] as const;

export function GameplayHUD({
  animal,
  characterId,
  resetSignal,
  mood,
  maxMood,
  moodFeedback,
  activeAction,
  judgmentStatus,
  bothCleared,
  compactLandscape,
  muted,
  onExecuteAction,
  onRetry,
  onBackToSelect,
  onOpenEncyclopedia,
  onOpenGrandFinale,
  onOpenSettings,
  onToggleMute,
}: GameplayHUDProps) {
  const heroProfile = CHARACTERS[characterId];
  const localizedSuccessMessage = localizeCharacterCopy(animal.successMessage, characterId);
  const [capturePhase, setCapturePhase] = useState<CapturePhase>('idle');
  const [photoVisible, setPhotoVisible] = useState(true);
  const [photoError, setPhotoError] = useState(false);

  // Re-shuffle the 3 interactive actions whenever switching animal or starting a new round
  const shuffledActions = useMemo(
    () => shuffleActionsForRound(animal.actions, animal.correctSequence),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [animal.id, resetSignal],
  );

  // Actions already earned up to the current mood level (reverts cleanly if mood drops!)
  const earnedActions = useMemo(
    () => animal.correctSequence.slice(0, mood),
    [animal.correctSequence, mood],
  );

  const isBusy = activeAction !== null;
  const isSuccess = judgmentStatus === 'success';
  const showEmotionBar = !isSuccess || capturePhase !== 'photo';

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
      <header
        className={`pointer-events-auto absolute z-30 mx-auto flex max-w-6xl items-center justify-between gap-2 rounded-2xl border border-amber-900/12 bg-[#fffdf7]/92 shadow-md ${
          compactLandscape
            ? 'top-1.5 left-2.5 right-2.5 px-2.5 py-1'
            : 'top-3 left-3 right-3 gap-3 px-3.5 py-2 sm:top-4 sm:left-4 sm:right-4'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBackToSelect}
            className={`inline-flex items-center gap-1 rounded-xl border border-emerald-900/12 bg-emerald-50 font-bold text-emerald-900 hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              compactLandscape ? 'h-7 px-2 text-xs' : 'h-9 gap-1.5 px-3 text-xs sm:text-sm'
            }`}
          >
            <ArrowLeft className={compactLandscape ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
            返回地图
          </button>

          <h1
            className={`font-display truncate font-bold text-emerald-950 ${
              compactLandscape ? 'text-xs' : 'text-sm sm:text-base'
            }`}
          >
            {animal.name}
          </h1>
          <div className="hidden items-center gap-1.5 text-xs font-semibold text-emerald-900/75 sm:flex whitespace-nowrap shrink-0">
            <span aria-hidden="true">·</span>
            <img
              src={heroProfile.avatar}
              alt={heroProfile.name}
              referrerPolicy="no-referrer"
              className={`${compactLandscape ? 'h-5 w-5' : 'h-6 w-6'} rounded-full border border-amber-400 object-cover object-top`}
            />
            <span>{heroProfile.name}</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onRetry}
            disabled={isBusy}
            title="重新开始"
            className={`inline-flex items-center gap-1 rounded-xl border border-emerald-900/12 bg-emerald-50 font-semibold text-emerald-900 hover:bg-emerald-100 disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed ${
              compactLandscape ? 'h-7 px-2 text-xs' : 'h-9 px-2.5 text-xs'
            }`}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">重置</span>
          </button>
          <button
            type="button"
            onClick={onOpenEncyclopedia}
            aria-label="打开萌宠图鉴"
            className={`inline-flex items-center justify-center rounded-xl border border-emerald-900/12 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 transition-colors cursor-pointer ${
              compactLandscape ? 'h-7 w-7' : 'h-9 w-9'
            }`}
          >
            <BookOpen className={compactLandscape ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? '开启声音' : '静音'}
            className={`inline-flex items-center justify-center rounded-xl border border-emerald-900/12 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 transition-colors cursor-pointer ${
              compactLandscape ? 'h-7 w-7' : 'h-9 w-9'
            }`}
          >
            {muted ? (
              <VolumeX className={compactLandscape ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
            ) : (
              <Volume2 className={compactLandscape ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
            )}
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="打开游戏设置"
            className={`inline-flex items-center justify-center rounded-xl border border-emerald-900/12 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 transition-colors cursor-pointer ${
              compactLandscape ? 'h-7 w-7' : 'h-9 w-9'
            }`}
          >
            <Settings className={compactLandscape ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
          </button>
        </div>
      </header>

      {/* 3 Shuffled Compact Action Buttons Positioned at Left (左), Top (上), and Right (右) */}
      {!isSuccess && (
        <nav aria-label="互动动作菜单">
          {shuffledActions.map((action, slotIdx) => {
            const isCurrentlyPlaying = activeAction?.id === action.id;
            const isEarned = earnedActions.includes(action.id);
            const slots = compactLandscape ? COMPACT_SLOT_POSITIONS : SLOT_POSITIONS;
            const posClass = slots[slotIdx] ?? slots[0];

            return (
              <button
                key={action.id}
                type="button"
                disabled={isBusy}
                onClick={() => onExecuteAction(action)}
                className={`pointer-events-auto absolute z-20 flex items-center justify-center gap-1.5 rounded-2xl border shadow-lg transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 whitespace-nowrap ${
                  compactLandscape
                    ? 'h-9 min-w-[92px] px-2.5'
                    : 'h-11 min-w-[106px] gap-2 px-3.5 sm:min-w-[118px]'
                } ${posClass} ${
                  isCurrentlyPlaying
                    ? 'border-amber-500 bg-amber-100 text-amber-950 scale-105'
                    : isBusy
                      ? 'border-emerald-900/12 bg-[#fffdf7]/78 text-emerald-900/45 cursor-not-allowed'
                      : isEarned
                        ? 'border-rose-300/80 bg-[#fffdf7]/95 text-emerald-950 hover:bg-rose-50 hover:scale-105 active:scale-95 cursor-pointer'
                        : 'border-emerald-900/20 bg-emerald-700/95 text-white hover:bg-emerald-800 hover:scale-105 active:scale-95 cursor-pointer'
                }`}
              >
                {isEarned && !isCurrentlyPlaying ? (
                  <Check className="h-4 w-4 shrink-0 text-rose-500" />
                ) : (
                  <ActionIcon iconKey={action.iconKey} />
                )}
                <span className={`font-display font-bold ${compactLandscape ? 'text-xs' : 'text-sm'}`}>
                  {action.name}
                </span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Camera Viewfinder Focusing Frame (Right before the "咔嚓" shutter!) */}
      {isSuccess && capturePhase === 'focusing' && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center p-10 sm:p-16"
        >
          <div className="relative h-full max-h-[460px] w-full max-w-[740px]">
            <div className="absolute top-0 left-0 h-10 w-10 border-t-4 border-l-4 border-white/90" />
            <div className="absolute top-0 right-0 h-10 w-10 border-t-4 border-r-4 border-white/90" />
            <div className="absolute bottom-0 left-0 h-10 w-10 border-b-4 border-l-4 border-white/90" />
            <div className="absolute bottom-0 right-0 h-10 w-10 border-b-4 border-r-4 border-white/90" />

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
      {isSuccess && (capturePhase === 'flash' || capturePhase === 'photo') && (
        <div
          key={`flash-${animal.id}`}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-40 bg-white animate-camera-flash"
        />
      )}

      {/* Souvenir Framed Success Photo (Revealed right after "咔嚓!" shutter) */}
      {isSuccess && capturePhase === 'photo' && photoVisible && (
        <div
          className={`pointer-events-none fixed inset-0 z-20 flex items-center justify-center px-4 ${
            compactLandscape ? 'pt-11 pb-24' : 'pb-24 pt-16 sm:pb-28 sm:pt-20'
          }`}
        >
          <figure
            className={`pointer-events-auto animate-photo-pop relative flex h-full items-center justify-center rounded-2xl border-[#fffdf7] bg-[#fffdf7] shadow-2xl ${
              compactLandscape
                ? 'max-h-[245px] max-w-[440px] border-[6px]'
                : 'max-h-[420px] max-w-[720px] border-[8px] sm:border-[10px]'
            }`}
          >
            <div className="relative aspect-[16/10] h-full max-w-full overflow-hidden rounded-lg bg-emerald-100">
              {!photoError ? (
                <img
                  src={getAnimalSuccessPhoto(animal.id, characterId)}
                  alt={localizeCharacterCopy(animal.successMessage, characterId)}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => setPhotoError(true)}
                  className="h-full w-full object-cover object-center"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-emerald-600 to-amber-500 font-display text-2xl font-bold text-white">
                  {localizeCharacterCopy(animal.successMessage, characterId)}
                </div>
              )}

              <div className="absolute top-2 left-2 flex items-center gap-1 rounded-lg bg-black/55 px-2 py-0.5 text-[11px] font-semibold text-amber-200 sm:top-3 sm:left-3 sm:px-2.5 sm:py-1 sm:text-xs">
                <Camera className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                <span>咔嚓 · 萌宠纪念照</span>
              </div>
            </div>
          </figure>
        </div>
      )}

      {/* Bottom Stack: Cinema Subtitles + Animal Red Emotion Meter Bar */}
      <div
        className={`pointer-events-none absolute left-4 right-4 z-30 flex flex-col items-center ${
          compactLandscape ? 'bottom-1.5 gap-1' : 'bottom-3 gap-2 sm:bottom-4 sm:gap-2.5'
        }`}
      >
        {/* Live Action Narration Subtitle */}
        {activeAction && !isSuccess && (
          <div
            role="status"
            aria-live="polite"
            className={`max-w-2xl rounded-2xl bg-[#101c15]/84 text-center font-medium leading-snug text-white shadow-lg ${
              compactLandscape ? 'px-3.5 py-1 text-xs' : 'px-5 py-2 text-sm sm:text-base'
            }`}
          >
            {localizeCharacterCopy(activeAction.narration, characterId)}
          </div>
        )}

        {/* Step Emotion Result Subtitle (Correct +1 / Wrong -1) */}
        {!activeAction && !isSuccess && moodFeedback && (
          <div
            key={moodFeedback.nonce}
            role="status"
            aria-live="polite"
            className={`max-w-2xl rounded-2xl text-center font-semibold leading-snug shadow-lg ${
              compactLandscape ? 'px-3.5 py-1 text-xs' : 'px-5 py-2 text-sm sm:text-base'
            } ${
              moodFeedback.kind === 'up'
                ? 'bg-rose-950/86 text-rose-100 border border-rose-400/40'
                : 'bg-slate-900/86 text-sky-100 border border-sky-400/40'
            }`}
          >
            {moodFeedback.message}
          </div>
        )}

        {/* Animal Red Emotion Meter Bar (Torn Blue Heart Left <-> 3-Segment Red Bar <-> Beating Red Heart Right) */}
        {showEmotionBar && (
          <div
            role="progressbar"
            aria-label="动物情绪条"
            aria-valuemin={0}
            aria-valuemax={maxMood}
            aria-valuenow={mood}
            className={`relative flex items-center rounded-2xl border border-white/40 bg-[#140e12]/74 shadow-xl backdrop-blur-sm ${
              compactLandscape
                ? 'gap-2 px-3 py-1'
                : 'gap-2.5 px-3.5 py-1.5 sm:gap-3.5 sm:px-5 sm:py-2'
            }`}
          >
            {/* Floating +1 / -1 Delta Feedback Pop */}
            {moodFeedback && !activeAction && (
              <span
                key={`delta-${moodFeedback.nonce}`}
                className={`animate-mood-pop font-display pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 rounded-xl px-2.5 py-0.5 text-xs font-extrabold shadow-md whitespace-nowrap sm:text-sm ${
                  moodFeedback.kind === 'up'
                    ? 'bg-red-500 text-white'
                    : 'bg-sky-500 text-white'
                }`}
              >
                {moodFeedback.kind === 'up' ? '情绪 +1 ♥' : '情绪 -1 💔'}
              </span>
            )}

            {/* Left: Torn Aching Blue Heart ("撕裂痛苦的蓝色♥") */}
            <TornBlueHeartIcon
              aching={moodFeedback?.kind === 'down' && !activeAction}
              compact={compactLandscape}
            />

            {/* Middle: 3-Segment Glowing Red Emotion Bar */}
            <div
              className={
                compactLandscape
                  ? 'flex items-center gap-2'
                  : 'flex flex-col items-center gap-1'
              }
            >
              <div
                className={`relative flex items-center gap-1.5 rounded-xl border-2 border-white/75 bg-black/45 p-1 shadow-inner ${
                  compactLandscape ? 'h-4 w-36' : 'h-5 w-44 sm:h-6 sm:w-64'
                }`}
              >
                {Array.from({ length: maxMood }).map((_, idx) => {
                  const filled = idx < mood;
                  return (
                    <div
                      key={idx}
                      className="relative h-full flex-1 overflow-hidden rounded-md bg-white/15"
                    >
                      <div
                        className={`h-full w-full rounded-md bg-gradient-to-r from-red-600 via-rose-500 to-red-400 shadow-[0_0_12px_rgba(239,68,68,0.85)] transition-all duration-500 ease-out ${
                          filled ? 'opacity-100 scale-x-100' : 'opacity-0 scale-x-0'
                        } origin-left`}
                      >
                        {/* Glossy highlight strip on top of red segment */}
                        <div className="h-[38%] w-full rounded-t-md bg-white/35" />
                      </div>
                    </div>
                  );
                })}
              </div>
              <span
                className={`font-display font-bold tracking-wide text-rose-100/95 tabular-nums whitespace-nowrap ${
                  compactLandscape ? 'text-[11px]' : 'text-[11px] sm:text-xs'
                }`}
              >
                {compactLandscape ? `${mood}/${maxMood}` : `动物情绪 ${mood} / ${maxMood}`}
              </span>
            </div>

            {/* Right: Thumping Beating Red Heart ("咚咚跳动的红色的♥") */}
            <BeatingRedHeartIcon
              excited={mood >= maxMood - 1 || moodFeedback?.kind === 'up'}
              compact={compactLandscape}
            />
          </div>
        )}

        {/* Success Result Subtitle + Compact Controls */}
        {isSuccess && (
          <div className={`flex max-w-2xl flex-col items-center ${compactLandscape ? 'gap-1.5' : 'gap-2.5'}`}>
            <div
              role="status"
              aria-live="polite"
              className={`rounded-2xl bg-[#101c15]/88 text-center shadow-xl ${
                compactLandscape ? 'px-4 py-1.5' : 'px-6 py-2.5'
              }`}
            >
              <div className="flex items-center justify-center gap-2 text-amber-300">
                <Star className="h-4 w-4 fill-amber-300 shrink-0 animate-float-sparkle" />
                <span
                  className={`font-display font-bold text-white ${
                    compactLandscape ? 'text-xs' : 'text-base sm:text-xl'
                  }`}
                >
                  {localizedSuccessMessage}
                </span>
                <Star className="h-4 w-4 fill-amber-300 shrink-0 animate-float-sparkle" />
              </div>
            </div>

            {capturePhase === 'photo' && (
              <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
                {bothCleared && (
                  <button
                    type="button"
                    onClick={onOpenGrandFinale}
                    className={`inline-flex items-center gap-1.5 rounded-xl border-2 border-amber-300 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 font-bold text-white shadow-md hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 transition-all whitespace-nowrap cursor-pointer ${
                      compactLandscape ? 'h-8 px-3 text-xs' : 'h-10 px-4 text-xs sm:text-sm'
                    }`}
                  >
                    <Trophy className="h-3.5 w-3.5 text-amber-200 sm:h-4 sm:w-4" />
                    终极通关大合影
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setPhotoVisible((v) => !v);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-xl border border-amber-300/50 bg-[#fffdf7]/95 font-bold text-emerald-950 shadow-md hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 transition-colors whitespace-nowrap cursor-pointer ${
                    compactLandscape ? 'h-8 px-3 text-xs' : 'h-10 px-4 text-xs sm:text-sm'
                  }`}
                >
                  {photoVisible ? (
                    <>
                      <Eye className="h-3.5 w-3.5 text-emerald-700 sm:h-4 sm:w-4" />
                      欣赏互动动画
                    </>
                  ) : (
                    <>
                      <Camera className="h-3.5 w-3.5 text-amber-700 sm:h-4 sm:w-4" />
                      查看纪念照
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={onRetry}
                  className={`inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 font-bold text-white shadow-md hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 transition-colors whitespace-nowrap cursor-pointer ${
                    compactLandscape ? 'h-8 px-3 text-xs' : 'h-10 px-4 text-xs sm:text-sm'
                  }`}
                >
                  <RotateCcw className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  再玩一次
                </button>
                <button
                  type="button"
                  onClick={onOpenEncyclopedia}
                  className={`inline-flex items-center gap-1.5 rounded-xl border border-amber-300/40 bg-[#fffdf7]/95 font-bold text-amber-950 shadow-md hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 transition-colors whitespace-nowrap cursor-pointer ${
                    compactLandscape ? 'h-8 px-3 text-xs' : 'h-10 px-4 text-xs sm:text-sm'
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5 text-amber-700 sm:h-4 sm:w-4" />
                  萌宠图鉴
                </button>
                <button
                  type="button"
                  onClick={onBackToSelect}
                  className={`inline-flex items-center gap-1.5 rounded-xl border border-emerald-900/15 bg-[#fffdf7]/95 font-bold text-emerald-950 shadow-md hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 transition-colors whitespace-nowrap cursor-pointer ${
                    compactLandscape ? 'h-8 px-3 text-xs' : 'h-10 px-4 text-xs sm:text-sm'
                  }`}
                >
                  返回动物园地图
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
