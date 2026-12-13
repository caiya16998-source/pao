import { BookOpen, Check, CheckCircle2, Lock, Settings, Trophy, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  ANIMAL_LIST,
  ANIMALS,
  CHARACTER_LIST,
  CHARACTERS,
  type AnimalId,
  type CharacterId,
} from '../data/gameConfig';
import { getMapThumbImage } from '../data/mediaAssets';
import { getCharacterUnlockedCount, type ZooProgress } from '../data/storage';

interface StartScreenProps {
  progress: ZooProgress;
  selectedCharacter: CharacterId;
  bothCleared: boolean;
  compactLandscape: boolean;
  muted: boolean;
  onSelectCharacter: (characterId: CharacterId) => void;
  onSelectAnimal: (animalId: AnimalId) => void;
  onOpenEncyclopedia: () => void;
  onOpenGrandFinale: () => void;
  onOpenSettings: () => void;
  onToggleMute: () => void;
}

interface MapZone {
  id: string;
  name: string;
  open: boolean;
  animalId?: AnimalId;
  // Percentage coordinates on the 16:9 / full-viewport map canvas
  x: number;
  y: number;
  image?: string;
  imageCrop?: 'left' | 'right';
  accentBg: string;
  ringColor: string;
  landmarkEmoji: string;
}

const MAP_ZONES: MapZone[] = [
  {
    id: 'horse',
    name: '马儿乐园',
    open: true,
    animalId: 'horse',
    x: 24,
    y: 55,
    accentBg: 'from-amber-500 to-emerald-600',
    ringColor: 'border-amber-400',
    landmarkEmoji: '🐴',
  },
  {
    id: 'peacock',
    name: '孔雀花园',
    open: true,
    animalId: 'peacock',
    x: 55,
    y: 56,
    accentBg: 'from-teal-500 to-sky-600',
    ringColor: 'border-teal-400',
    landmarkEmoji: '🦚',
  },
  {
    id: 'panda',
    name: '熊猫竹林',
    open: true,
    animalId: 'panda',
    x: 20,
    y: 24,
    accentBg: 'from-emerald-600 to-green-800',
    ringColor: 'border-emerald-400',
    landmarkEmoji: '🐼',
  },
  {
    id: 'savanna',
    name: '大象草原',
    open: true,
    animalId: 'elephant',
    x: 44,
    y: 22,
    accentBg: 'from-amber-500 to-orange-600',
    ringColor: 'border-amber-400',
    landmarkEmoji: '🐘',
  },
  {
    id: 'arctic-bear',
    name: '熊熊出没',
    open: true,
    animalId: 'bear',
    x: 69,
    y: 21,
    accentBg: 'from-sky-400 to-blue-600',
    ringColor: 'border-sky-300',
    landmarkEmoji: '🐻‍❄️',
  },
  {
    id: 'arctic-wolf',
    name: '雪地狼王',
    open: true,
    animalId: 'wolf',
    x: 87,
    y: 24,
    accentBg: 'from-indigo-500 to-sky-600',
    ringColor: 'border-indigo-300',
    landmarkEmoji: '🐺',
  },
  {
    id: 'dolphin',
    name: '海豚表演',
    open: true,
    animalId: 'dolphin',
    x: 86,
    y: 54,
    accentBg: 'from-sky-500 to-blue-600',
    ringColor: 'border-sky-300',
    landmarkEmoji: '🐬',
  },
  {
    id: 'whale',
    name: '蓝鲸共舞',
    open: true,
    animalId: 'whale',
    x: 75,
    y: 78,
    accentBg: 'from-cyan-500 to-blue-700',
    ringColor: 'border-cyan-300',
    landmarkEmoji: '🐋',
  },
];

export function StartScreen({
  progress,
  selectedCharacter,
  bothCleared,
  compactLandscape,
  muted,
  onSelectCharacter,
  onSelectAnimal,
  onOpenEncyclopedia,
  onOpenGrandFinale,
  onOpenSettings,
  onToggleMute,
}: StartScreenProps) {
  const activeProfile = CHARACTERS[selectedCharacter];
  const [lockedNotice, setLockedNotice] = useState<string | null>(null);
  const [enteringZoneId, setEnteringZoneId] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const noticeTimerRef = useRef<number | null>(null);
  const enterTimerRef = useRef<number | null>(null);

  const unlockedCount = getCharacterUnlockedCount(progress, selectedCharacter);
  const activeCharacterUnlocks = progress.unlockedByCharacter[selectedCharacter];

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
      if (enterTimerRef.current !== null) {
        window.clearTimeout(enterTimerRef.current);
      }
    };
  }, []);

  const handleZoneClick = (zone: MapZone) => {
    if (zone.open && zone.animalId) {
      if (enteringZoneId) return;
      const targetAnimalId = zone.animalId;
      setEnteringZoneId(zone.id);
      enterTimerRef.current = window.setTimeout(() => {
        onSelectAnimal(targetAnimalId);
      }, 220);
      return;
    }
    setLockedNotice(`${zone.name}暂未开放，敬请期待！`);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setLockedNotice(null);
    }, 2200);
  };

  return (
    <div className="fixed inset-0 z-10 flex flex-col overflow-hidden bg-[#a7df9c]">
      {/* Illustrated Interactive Zoo Map Canvas (SVG Terrain + Landmarks) */}
      <div className="relative h-full w-full overflow-hidden">
        <svg
          viewBox="0 0 1600 900"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="meadowGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#9be082" />
              <stop offset="50%" stopColor="#7ecb6c" />
              <stop offset="100%" stopColor="#65b85c" />
            </linearGradient>
            <linearGradient id="arcticGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#eef8ff" />
              <stop offset="65%" stopColor="#cfeafb" />
              <stop offset="100%" stopColor="#a7dcf6" />
            </linearGradient>
            <linearGradient id="oceanGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="60%" stopColor="#0284c7" />
              <stop offset="100%" stopColor="#0369a1" />
            </linearGradient>
            <linearGradient id="savannaGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#e9d89a" />
              <stop offset="100%" stopColor="#c7cc74" />
            </linearGradient>
            <linearGradient id="flowerGardenGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#a8e69a" />
              <stop offset="100%" stopColor="#77cf88" />
            </linearGradient>
            <linearGradient id="bambooGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#62b563" />
              <stop offset="100%" stopColor="#469652" />
            </linearGradient>
          </defs>

          {/* Base lush zoo park terrain */}
          <rect width="1600" height="900" fill="url(#meadowGrad)" />

          {/* Top-left: Bamboo Grove Region (熊猫竹林 - Locked) */}
          <path
            d="M 0 0 L 530 0 C 505 165 455 280 355 320 C 235 365 100 345 0 305 Z"
            fill="url(#bambooGrad)"
            opacity="0.82"
          />

          {/* Top-center: Warm Savanna Plateau (大象草原 - Locked) */}
          <path
            d="M 480 0 L 935 0 C 925 160 875 280 740 305 C 600 330 505 255 480 118 Z"
            fill="url(#savannaGrad)"
            opacity="0.86"
          />

          {/* Top-right: Snowy Arctic Pavilion (极地冰雪馆 - 熊熊出没 & 雪地狼王, Locked) */}
          <path
            d="M 905 0 L 1600 0 L 1600 370 C 1410 365 1170 355 1030 305 C 915 260 885 130 905 0 Z"
            fill="url(#arcticGrad)"
          />
          {/* Stylized snow peaks */}
          <polygon points="1030,112 1105,34 1180,112" fill="#ffffff" opacity="0.85" />
          <polygon points="1220,122 1305,28 1395,122" fill="#f0f9ff" opacity="0.9" />
          <polygon points="1415,134 1495,55 1575,134" fill="#ffffff" opacity="0.82" />
          {/* Arctic Pavilion Region Label */}
          <text
            x="1560"
            y="342"
            textAnchor="end"
            fill="#0369a1"
            fontSize="24"
            fontWeight="800"
            fontFamily="Fredoka, sans-serif"
            opacity="0.72"
          >
            极地冰雪馆 · 开放中
          </text>

          {/* Bottom-right: Ocean Bay & Lagoon (蓝色海洋馆 - OPEN with 蓝鲸共舞 + 海豚表演!) */}
          <path
            d="M 1600 375 C 1385 385 1165 445 1085 590 C 1030 695 1045 815 1110 900 L 1600 900 Z"
            fill="url(#oceanGrad)"
          />
          {/* Sunlit cyan shoreline foam edge */}
          <path
            d="M 1595 385 C 1388 395 1175 454 1096 595 C 1043 696 1058 812 1122 896"
            stroke="#bae6fd"
            strokeWidth="7"
            strokeDasharray="16 14"
            strokeLinecap="round"
            fill="none"
            opacity="0.72"
          />
          {/* Gentle water shimmer waves */}
          <path
            d="M 1215 540 Q 1280 524 1345 540 T 1480 540"
            stroke="#bae6fd"
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
            opacity="0.55"
          />
          <path
            d="M 1145 685 Q 1225 668 1305 685 T 1475 685"
            stroke="#bae6fd"
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
            opacity="0.45"
          />
          <path
            d="M 1265 815 Q 1340 798 1425 815"
            stroke="#e0f2fe"
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
            opacity="0.45"
          />
          {/* Ocean Pavilion Region Watermark Label */}
          <text
            x="1485"
            y="865"
            textAnchor="end"
            fill="#e0f2fe"
            fontSize="26"
            fontWeight="800"
            fontFamily="Fredoka, sans-serif"
            opacity="0.82"
          >
            蓝色海洋馆 · 开放中
          </text>

          {/* Left-Center: Sunny Horse Prairie Paddock (马儿乐园 - Open!) */}
          <ellipse cx="385" cy="485" rx="280" ry="185" fill="#92dd73" stroke="#d9f99d" strokeWidth="6" strokeDasharray="16 12" />
          {/* Wooden paddock fence accent arcs */}
          <path
            d="M 165 445 Q 250 355 410 350 Q 540 350 615 430"
            stroke="#9a6434"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray="18 14"
            fill="none"
            opacity="0.72"
          />

          {/* Lower-Center-Right: Peacock Blooming Courtyard (孔雀花园 - Open!) */}
          <ellipse cx="905" cy="515" rx="185" ry="138" fill="url(#flowerGardenGrad)" stroke="#fef08a" strokeWidth="5" strokeDasharray="12 10" />
          {/* Decorative courtyard stone plaza */}
          <circle cx="905" cy="512" r="84" fill="#efe6d5" opacity="0.72" />

          {/* Winding Sandy Zoo Park Trails connecting Entrance -> Every Region */}
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            {/* Trail outer warm edge */}
            <path
              d="M 730 855 C 730 740 730 680 730 620
                 M 730 650 C 590 650 470 600 390 505
                 M 730 650 C 805 635 865 590 905 515
                 M 390 505 C 350 390 335 305 320 225
                 M 730 620 C 720 475 715 340 705 210
                 M 905 515 C 990 400 1050 300 1105 205
                 M 1105 205 C 1210 205 1300 212 1390 220
                 M 905 515 C 1085 505 1235 495 1365 495
                 M 905 515 C 1015 615 1100 675 1195 705"
              stroke="#d4b17b"
              strokeWidth="44"
            />
            {/* Trail inner sunny path */}
            <path
              d="M 730 855 C 730 740 730 680 730 620
                 M 730 650 C 590 650 470 600 390 505
                 M 730 650 C 805 635 865 590 905 515
                 M 390 505 C 350 390 335 305 320 225
                 M 730 620 C 720 475 715 340 705 210
                 M 905 515 C 990 400 1050 300 1105 205
                 M 1105 205 C 1210 205 1300 212 1390 220
                 M 905 515 C 1085 505 1235 495 1365 495
                 M 905 515 C 1015 615 1100 675 1195 705"
              stroke="#f5e3be"
              strokeWidth="30"
            />
            {/* Dashed trail centerline highlighting all open routes */}
            <path
              d="M 730 845 C 730 740 730 680 730 620
                 M 730 650 C 590 650 470 600 390 505
                 M 730 650 C 805 635 865 590 905 515
                 M 390 505 C 350 390 335 305 320 225
                 M 730 620 C 720 475 715 340 705 210
                 M 905 515 C 990 400 1050 300 1105 205
                 M 1105 205 C 1210 205 1300 212 1390 220
                 M 905 515 C 1085 505 1235 495 1365 495
                 M 905 515 C 1015 615 1100 675 1195 705"
              stroke="#d99f52"
              strokeWidth="4"
              strokeDasharray="10 14"
              opacity="0.72"
            />
          </g>

          {/* Decorative illustrated cartoon trees & flower clusters around the map */}
          {[
            [115, 385, 36, '#3d9946'],
            [155, 625, 42, '#4ba848'],
            [245, 725, 38, '#368a42'],
            [565, 385, 34, '#4ca94c'],
            [635, 730, 34, '#3e9644'],
            [865, 735, 36, '#4ca94c'],
            [1110, 415, 34, '#3b9648'],
            [105, 195, 38, '#2d7a42'],
            [185, 115, 32, '#358a4b'],
          ].map(([cx, cy, r, fill], idx) => (
            <g key={idx}>
              <ellipse cx={Number(cx) + 4} cy={Number(cy) + Number(r) * 0.65} rx={Number(r) * 0.72} ry={Number(r) * 0.3} fill="#2d6332" opacity="0.24" />
              <circle cx={Number(cx)} cy={Number(cy)} r={Number(r)} fill={String(fill)} />
              <circle cx={Number(cx) - Number(r) * 0.25} cy={Number(cy) - Number(r) * 0.22} r={Number(r) * 0.52} fill="#76d164" opacity="0.55" />
            </g>
          ))}

          {/* Blooming meadow & garden flowers */}
          {[
            [270, 585, '#f472b6'],
            [495, 595, '#fbbf24'],
            [525, 435, '#fb7185'],
            [865, 470, '#f472b6'],
            [1085, 595, '#c084fc'],
            [930, 645, '#fbbf24'],
            [1055, 455, '#fb7185'],
          ].map(([fx, fy, color], idx) => (
            <g key={idx}>
              <circle cx={Number(fx)} cy={Number(fy)} r="9" fill={String(color)} />
              <circle cx={Number(fx)} cy={Number(fy)} r="4" fill="#fef08a" />
            </g>
          ))}

          {/* Wooden ZOO Park Entrance Arch at Bottom Center */}
          <g transform="translate(620, 770)">
            <rect x="0" y="18" width="22" height="96" rx="8" fill="#8c5425" />
            <rect x="198" y="18" width="22" height="96" rx="8" fill="#8c5425" />
            <path d="M -12 36 Q 110 -22 232 36 L 222 64 Q 110 12 -2 64 Z" fill="#c78842" stroke="#7c471b" strokeWidth="5" />
            <text
              x="110"
              y="34"
              textAnchor="middle"
              fill="#4a260a"
              fontSize="26"
              fontWeight="800"
              fontFamily="Fredoka, sans-serif"
            >
              ZOO
            </text>
          </g>
        </svg>

        {/* Top Floating Minimal Header (Brand + Map Controls — zero text boxes!) */}
        <header
          className={`pointer-events-none absolute top-0 left-0 right-0 z-20 flex items-center justify-between gap-2 ${
            compactLandscape ? 'px-3 py-1.5' : 'gap-4 p-4 sm:px-6 sm:py-4'
          }`}
        >
          <div
            className={`pointer-events-auto flex items-center gap-2 rounded-2xl border border-amber-900/15 bg-[#fffdf7]/95 shadow-md ${
              compactLandscape ? 'px-3 py-1' : 'gap-3 px-4 py-2'
            }`}
          >
            <span
              className={`font-display font-bold tracking-tight text-emerald-950 whitespace-nowrap ${
                compactLandscape ? 'text-sm' : 'text-lg sm:text-xl'
              }`}
            >
              {activeProfile.zooTitle}
            </span>
            {!compactLandscape && (
              <span className="hidden text-xs font-semibold text-emerald-800/75 sm:inline whitespace-nowrap">
                · 点击开放展区开始探索
              </span>
            )}
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5 shrink-0 sm:gap-2">
            {bothCleared && (
              <button
                type="button"
                onClick={onOpenGrandFinale}
                className={`inline-flex items-center gap-1.5 rounded-xl border-2 border-amber-300 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 font-bold text-white shadow-md hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 transition-all whitespace-nowrap cursor-pointer ${
                  compactLandscape ? 'h-8 px-2.5 text-xs' : 'h-10 px-3.5 text-sm'
                }`}
              >
                <Trophy className={compactLandscape ? 'h-3.5 w-3.5 text-amber-200' : 'h-4 w-4 text-amber-200'} />
                通关大合影
              </button>
            )}
            <button
              type="button"
              onClick={onOpenEncyclopedia}
              className={`inline-flex items-center gap-1.5 rounded-xl border border-amber-900/15 bg-[#fffdf7]/95 font-bold text-emerald-950 shadow-md hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 transition-colors whitespace-nowrap cursor-pointer ${
                compactLandscape ? 'h-8 px-2.5 text-xs' : 'h-10 px-3.5 text-sm'
              }`}
            >
              <BookOpen className={compactLandscape ? 'h-3.5 w-3.5 text-emerald-700' : 'h-4 w-4 text-emerald-700'} />
              萌宠图鉴 ({unlockedCount}/{ANIMAL_LIST.length})
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? '开启声音' : '静音'}
              className={`inline-flex items-center justify-center rounded-xl border border-amber-900/15 bg-[#fffdf7]/95 text-emerald-950 shadow-md hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 transition-colors cursor-pointer ${
                compactLandscape ? 'h-8 w-8' : 'h-10 w-10'
              }`}
            >
              {muted ? (
                <VolumeX className={compactLandscape ? 'h-4 w-4' : 'h-5 w-5'} />
              ) : (
                <Volume2 className={compactLandscape ? 'h-4 w-4' : 'h-5 w-5'} />
              )}
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="游戏设置"
              className={`inline-flex items-center justify-center rounded-xl border border-amber-900/15 bg-[#fffdf7]/95 text-emerald-950 shadow-md hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 transition-colors cursor-pointer ${
                compactLandscape ? 'h-8 w-8' : 'h-10 w-10'
              }`}
            >
              <Settings className={compactLandscape ? 'h-4 w-4' : 'h-5 w-5'} />
            </button>
          </div>
        </header>

        {/* Interactive Map Landmarks / Zone Pins */}
        <nav aria-label="动物园地图导航" className="absolute inset-0 z-10">
          {MAP_ZONES.map((zone) => {
            const isFriend = zone.animalId ? activeCharacterUnlocks[zone.animalId] : false;
            const isEntering = enteringZoneId === zone.id;
            const zoneImage = zone.animalId
              ? getMapThumbImage(zone.animalId, selectedCharacter)
              : zone.image;
            const imgKey = `${selectedCharacter}-${zone.id}`;
            const imgBroken = brokenImages[imgKey];
            const animalInfo = zone.animalId ? ANIMALS[zone.animalId] : null;
            // On compact phone landscape (360–480px tall), gently pull top-row pins below header
            // and bottom-row pins above the lower safe edge so zero labels clip.
            const pinY = compactLandscape
              ? zone.y < 30
                ? zone.y + 6
                : zone.y > 72
                  ? zone.y - 4
                  : zone.y
              : zone.y;

            return (
              <button
                key={zone.id}
                type="button"
                onClick={() => handleZoneClick(zone)}
                style={{ left: `${zone.x}%`, top: `${pinY}%` }}
                aria-label={zone.open ? `进入${zone.name}` : `${zone.name}（未开放）`}
                className={`group absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 rounded-full transition-transform duration-200 ease-out cursor-pointer ${
                  zone.open
                    ? isEntering
                      ? 'scale-[1.35] z-40'
                      : 'hover:scale-110 active:scale-125 z-20'
                    : 'hover:scale-105 opacity-90 z-10'
                }`}
              >
                {/* Circular Map Diorama Medallion (scales down cleanly on phone landscape) */}
                <div
                  className={`relative overflow-hidden rounded-full shadow-xl transition-all duration-200 ${
                    compactLandscape
                      ? 'h-12 w-12 border-[3px]'
                      : 'h-16 w-16 sm:h-22 sm:w-22 border-4'
                  } ${
                    zone.open
                      ? `${zone.ringColor} ${compactLandscape ? 'ring-2' : 'ring-4'} ring-white/85 group-hover:shadow-2xl ${
                          isEntering ? 'shadow-2xl ring-amber-200' : ''
                        }`
                      : 'border-white/80 grayscale-[45%] brightness-95'
                  }`}
                >
                  {zoneImage && !imgBroken ? (
                    <img
                      key={imgKey}
                      src={zoneImage}
                      alt={`${activeProfile.name} · ${zone.name}`}
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() => setBrokenImages((prev) => ({ ...prev, [imgKey]: true }))}
                      className={
                        zone.imageCrop === 'left'
                          ? 'absolute top-0 left-0 h-full w-[206%] max-w-none object-cover object-center'
                          : zone.imageCrop === 'right'
                            ? 'absolute top-0 right-0 h-full w-[206%] max-w-none object-cover object-center'
                            : 'h-full w-full object-cover object-center'
                      }
                    />
                  ) : (
                    <div
                      className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${zone.accentBg} ${
                        compactLandscape ? 'text-xl' : 'text-2xl sm:text-3xl'
                      }`}
                    >
                      <span aria-hidden="true">{zone.landmarkEmoji}</span>
                    </div>
                  )}

                  {/* Subtle lock tint on unopened regions */}
                  {!zone.open && (
                    <div className="absolute inset-0 flex items-center justify-center bg-slate-900/35">
                      <Lock className="h-5 w-5 text-white drop-shadow sm:h-6 sm:w-6" />
                    </div>
                  )}
                </div>

                {/* Wooden / Signpost Landmark Label */}
                <div
                  className={`flex flex-col items-center rounded-xl border shadow-md whitespace-nowrap ${
                    compactLandscape ? 'mt-1 px-2 py-0.5' : 'mt-2 px-3 py-1'
                  } ${
                    zone.open
                      ? 'border-amber-700/30 bg-[#fffdf7] text-emerald-950'
                      : 'border-stone-400/40 bg-stone-100/92 text-stone-600'
                  }`}
                >
                  <div className="flex items-center gap-1">
                    <span
                      className={`font-display font-bold ${
                        compactLandscape
                          ? 'text-[11px] leading-tight'
                          : zone.open
                            ? 'text-sm sm:text-base'
                            : 'text-xs sm:text-sm'
                      }`}
                    >
                      {zone.name}
                    </span>
                    {isFriend && (
                      <CheckCircle2
                        className={`${compactLandscape ? 'h-3.5 w-3.5' : 'h-4 w-4'} text-emerald-600 shrink-0`}
                        aria-label="已结交好朋友"
                      />
                    )}
                  </div>
                  {!compactLandscape &&
                    (zone.open ? (
                      <span className="text-[11px] font-semibold text-emerald-700">
                        {animalInfo ? '点击进入' : '开放中'}
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold text-stone-500">未开放</span>
                    ))}
                </div>
              </button>
            );
          })}

          {/* Interactive Protagonist Switcher anchored safely above the bottom edge (泡泡 默认 / 郎朗) */}
          <div
            style={{ left: '46%' }}
            className={`pointer-events-auto absolute -translate-x-1/2 z-30 flex items-center rounded-2xl border-2 border-amber-700/25 bg-[#fffdf7]/95 shadow-xl ${
              compactLandscape
                ? 'bottom-2 gap-1.5 px-2.5 py-1'
                : 'bottom-4 gap-2 px-3 py-1.5 sm:bottom-6 sm:gap-3 sm:px-4 sm:py-2'
            }`}
            role="radiogroup"
            aria-label="选择游戏角色"
          >
            {!compactLandscape && (
              <span className="hidden text-xs font-bold text-emerald-900/75 sm:inline whitespace-nowrap">
                选择主角
              </span>
            )}
            <div className="flex items-center gap-1.5 sm:gap-2">
              {CHARACTER_LIST.map((character) => {
                const isSelected = selectedCharacter === character.id;
                const brokenKey = `char-${character.id}`;
                const charCount = getCharacterUnlockedCount(progress, character.id);
                const charDone = charCount >= ANIMAL_LIST.length;
                return (
                  <button
                    key={character.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => onSelectCharacter(character.id)}
                    className={`group flex items-center rounded-xl border-2 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 cursor-pointer whitespace-nowrap ${
                      compactLandscape ? 'gap-1.5 px-1.5 py-0.5' : 'gap-2 px-2 py-1'
                    } ${
                      isSelected
                        ? character.id === 'bubble'
                          ? 'border-rose-400 bg-rose-50 text-rose-950 shadow-sm scale-[1.03]'
                          : 'border-sky-500 bg-sky-50 text-sky-950 shadow-sm scale-[1.03]'
                        : 'border-transparent bg-stone-100/80 text-emerald-900/70 hover:bg-amber-50 hover:text-emerald-950'
                    }`}
                  >
                    <div
                      className={`relative shrink-0 overflow-hidden rounded-full border-2 ${
                        compactLandscape ? 'h-8 w-8' : 'h-10 w-10 sm:h-11 sm:w-11'
                      } ${
                        isSelected
                          ? character.id === 'bubble'
                            ? 'border-rose-400 ring-2 ring-rose-200'
                            : 'border-sky-500 ring-2 ring-sky-200'
                          : 'border-white'
                      }`}
                    >
                      {!brokenImages[brokenKey] ? (
                        <img
                          src={character.avatar}
                          alt={character.name}
                          decoding="async"
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((prev) => ({ ...prev, [brokenKey]: true }))
                          }
                          className="h-full w-full object-cover object-top"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-emerald-600 font-display text-xs font-bold text-white">
                          {character.name}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col items-start pr-1 text-left">
                      <span
                        className={`font-display flex items-center gap-1 font-bold ${
                          compactLandscape ? 'text-xs' : 'text-xs sm:text-sm'
                        }`}
                      >
                        {character.name}
                        {isSelected && <Check className="h-3.5 w-3.5 text-emerald-600" />}
                      </span>
                      <span
                        className={`text-[10px] font-semibold leading-tight ${
                          charDone ? 'text-amber-700' : 'opacity-75'
                        }`}
                      >
                        {charDone
                          ? '完美通关 ★'
                          : `已通关 ${charCount}/${ANIMAL_LIST.length}`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </nav>

        {/* Friendly transient toast when clicking an unopened region */}
        {lockedNotice && (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none absolute bottom-6 left-1/2 z-30 -translate-x-1/2 rounded-2xl border border-amber-900/15 bg-[#1b2e22]/92 px-5 py-2.5 text-sm font-semibold text-amber-100 shadow-xl whitespace-nowrap"
          >
            {lockedNotice}
          </div>
        )}
      </div>
    </div>
  );
}
