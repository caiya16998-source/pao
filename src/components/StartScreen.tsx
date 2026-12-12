import { BookOpen, CheckCircle2, Lock, Settings, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import arcticPolarBearImg from '../assets/images/arctic_polar_bear_1797082619565.jpg';
import arcticSnowWolfImg from '../assets/images/arctic_snow_wolf_1797082620207.jpg';
import peacockGardenImg from '../assets/images/peacock_garden_bubble_1797080787913.jpg';
import { ANIMAL_LIST, ANIMALS, type AnimalId } from '../data/gameConfig';
import { type ZooProgress } from '../data/storage';

interface StartScreenProps {
  progress: ZooProgress;
  muted: boolean;
  onSelectAnimal: (animalId: AnimalId) => void;
  onOpenEncyclopedia: () => void;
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
    image: '/assets/aistudio/___________f5d69279.png',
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
    image: peacockGardenImg,
    accentBg: 'from-teal-500 to-sky-600',
    ringColor: 'border-teal-400',
    landmarkEmoji: '🦚',
  },
  {
    id: 'panda',
    name: '熊猫竹林',
    open: false,
    x: 20,
    y: 24,
    image: '/assets/aistudio/image_e140093f.png',
    imageCrop: 'right',
    accentBg: 'from-emerald-700 to-emerald-900',
    ringColor: 'border-stone-300',
    landmarkEmoji: '🐼',
  },
  {
    id: 'savanna',
    name: '大象草原',
    open: false,
    x: 44,
    y: 22,
    image: '/assets/aistudio/image_e140093f.png',
    imageCrop: 'left',
    accentBg: 'from-amber-600 to-orange-700',
    ringColor: 'border-amber-200',
    landmarkEmoji: '🐘',
  },
  {
    id: 'arctic-bear',
    name: '熊熊出没',
    open: false,
    x: 69,
    y: 21,
    image: arcticPolarBearImg,
    accentBg: 'from-sky-400 to-blue-600',
    ringColor: 'border-sky-200',
    landmarkEmoji: '🐻‍❄️',
  },
  {
    id: 'arctic-wolf',
    name: '雪地狼王',
    open: false,
    x: 87,
    y: 24,
    image: arcticSnowWolfImg,
    accentBg: 'from-sky-500 to-indigo-600',
    ringColor: 'border-sky-200',
    landmarkEmoji: '🐺',
  },
  {
    id: 'dolphin',
    name: '海豚表演',
    open: true,
    animalId: 'dolphin',
    x: 86,
    y: 54,
    image: '/assets/aistudio/image_bf3bc065.png',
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
    image: '/assets/aistudio/image_d1992a8c.png',
    accentBg: 'from-cyan-500 to-blue-700',
    ringColor: 'border-cyan-300',
    landmarkEmoji: '🐋',
  },
];

export function StartScreen({
  progress,
  muted,
  onSelectAnimal,
  onOpenEncyclopedia,
  onOpenSettings,
  onToggleMute,
}: StartScreenProps) {
  const [lockedNotice, setLockedNotice] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const noticeTimerRef = useRef<number | null>(null);

  const unlockedCount = Object.values(progress.unlockedAnimals).filter(Boolean).length;

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  const handleZoneClick = (zone: MapZone) => {
    if (zone.open && zone.animalId) {
      onSelectAnimal(zone.animalId);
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
            极地冰雪馆 · 未开放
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
            {/* Dashed trail centerline highlighting open routes */}
            <path
              d="M 730 845 C 730 740 730 680 730 620
                 M 730 650 C 590 650 470 600 390 505
                 M 730 650 C 805 635 865 590 905 515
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
        <header className="pointer-events-none absolute top-0 left-0 right-0 z-20 flex items-center justify-between gap-4 p-4 sm:px-6 sm:py-4">
          <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-amber-900/15 bg-[#fffdf7]/95 px-4 py-2 shadow-md">
            <span className="font-display text-lg font-bold tracking-tight text-emerald-950 sm:text-xl whitespace-nowrap">
              泡泡的萌宠动物园
            </span>
            <span className="hidden text-xs font-semibold text-emerald-800/75 sm:inline whitespace-nowrap">
              · 点击开放展区开始探索
            </span>
          </div>

          <div className="pointer-events-auto flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenEncyclopedia}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-amber-900/15 bg-[#fffdf7]/95 px-3.5 text-sm font-bold text-emerald-950 shadow-md hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 transition-colors whitespace-nowrap cursor-pointer"
            >
              <BookOpen className="h-4 w-4 text-emerald-700" />
              萌宠图鉴 ({unlockedCount}/{ANIMAL_LIST.length})
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? '开启声音' : '静音'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-amber-900/15 bg-[#fffdf7]/95 text-emerald-950 shadow-md hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 transition-colors cursor-pointer"
            >
              {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="游戏设置"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-amber-900/15 bg-[#fffdf7]/95 text-emerald-950 shadow-md hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 transition-colors cursor-pointer"
            >
              <Settings className="h-5 w-5" />
            </button>
          </div>
        </header>

        {/* Interactive Map Landmarks / Zone Pins */}
        <nav aria-label="动物园地图导航" className="absolute inset-0 z-10">
          {MAP_ZONES.map((zone) => {
            const isFriend = zone.animalId ? progress.unlockedAnimals[zone.animalId] : false;
            const imgBroken = brokenImages[zone.id];
            const animalInfo = zone.animalId ? ANIMALS[zone.animalId] : null;

            return (
              <button
                key={zone.id}
                type="button"
                onClick={() => handleZoneClick(zone)}
                style={{ left: `${zone.x}%`, top: `${zone.y}%` }}
                aria-label={zone.open ? `进入${zone.name}` : `${zone.name}（未开放）`}
                className={`group absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 rounded-full transition-transform duration-200 cursor-pointer ${
                  zone.open ? 'hover:scale-110 active:scale-95 z-20' : 'hover:scale-105 opacity-90 z-10'
                }`}
              >
                {/* Circular Map Diorama Medallion */}
                <div
                  className={`relative overflow-hidden rounded-full border-4 shadow-xl transition-shadow ${
                    zone.open
                      ? `h-24 w-24 sm:h-32 sm:w-32 ${zone.ringColor} ring-4 ring-white/85 group-hover:shadow-2xl`
                      : `h-16 w-16 sm:h-22 sm:w-22 border-white/80 grayscale-[45%] brightness-95`
                  }`}
                >
                  {zone.image && !imgBroken ? (
                    <img
                      src={zone.image}
                      alt={zone.name}
                      referrerPolicy="no-referrer"
                      onError={() => setBrokenImages((prev) => ({ ...prev, [zone.id]: true }))}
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
                        zone.open ? 'text-4xl sm:text-5xl' : 'text-2xl sm:text-3xl'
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

                {/* Wooden / Signpost Landmark Label (no bulky text box) */}
                <div
                  className={`mt-2 flex flex-col items-center rounded-xl border px-3 py-1 shadow-md whitespace-nowrap ${
                    zone.open
                      ? 'border-amber-700/30 bg-[#fffdf7] text-emerald-950'
                      : 'border-stone-400/40 bg-stone-100/92 text-stone-600'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className={`font-display font-bold ${zone.open ? 'text-sm sm:text-base' : 'text-xs sm:text-sm'}`}>
                      {zone.name}
                    </span>
                    {isFriend && (
                      <CheckCircle2
                        className="h-4 w-4 text-emerald-600 shrink-0"
                        aria-label="已结交好朋友"
                      />
                    )}
                  </div>
                  {zone.open ? (
                    <span className="text-[11px] font-semibold text-emerald-700">
                      {animalInfo ? '点击进入' : '开放中'}
                    </span>
                  ) : (
                    <span className="text-[11px] font-semibold text-stone-500">未开放</span>
                  )}
                </div>
              </button>
            );
          })}

          {/* Bubble Guide Marker standing at the ZOO Entrance Gate (Bottom-Center) */}
          <div
            style={{ left: '46%', top: '86%' }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-20 flex items-center gap-2.5"
          >
            <div className="h-14 w-14 overflow-hidden rounded-full border-3 border-amber-400 bg-amber-100 shadow-lg sm:h-16 sm:w-16">
              {!brokenImages['bubble-guide'] ? (
                <img
                  src="/assets/aistudio/_________0dea077a.png"
                  alt="泡泡导游"
                  referrerPolicy="no-referrer"
                  onError={() => setBrokenImages((prev) => ({ ...prev, 'bubble-guide': true }))}
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-emerald-600 font-display text-sm font-bold text-white">
                  泡泡
                </div>
              )}
            </div>
            <span className="font-display rounded-xl border border-amber-700/25 bg-[#fffdf7]/95 px-3 py-1 text-xs font-bold text-amber-950 shadow-md sm:text-sm whitespace-nowrap">
              动物园入口 · 泡泡在这里
            </span>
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
