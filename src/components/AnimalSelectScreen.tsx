import { ArrowLeft, BookOpen, CheckCircle2, ChevronRight, Settings, Volume2, VolumeX } from 'lucide-react';
import { useState } from 'react';
import { ANIMAL_LIST, type AnimalId } from '../data/gameConfig';
import { type ZooProgress } from '../data/storage';

interface AnimalSelectScreenProps {
  progress: ZooProgress;
  muted: boolean;
  onSelectAnimal: (animalId: AnimalId) => void;
  onBackToStart: () => void;
  onOpenEncyclopedia: () => void;
  onOpenSettings: () => void;
  onToggleMute: () => void;
}

export function AnimalSelectScreen({
  progress,
  muted,
  onSelectAnimal,
  onBackToStart,
  onOpenEncyclopedia,
  onOpenSettings,
  onToggleMute,
}: AnimalSelectScreenProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const unlockedCount = Object.values(progress.unlockedAnimals).filter(Boolean).length;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 sm:p-6">
      {/* Top Bar */}
      <header className="pointer-events-auto mx-auto flex w-full max-w-5xl items-center justify-between gap-4 rounded-2xl border border-amber-900/12 bg-[#fffdf7]/95 px-5 py-3 shadow-md">
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onBackToStart}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-emerald-900/12 bg-emerald-50 px-3.5 text-sm font-semibold text-emerald-900 hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            返回片头
          </button>
          <span className="font-display hidden text-lg font-bold text-emerald-950 sm:inline whitespace-nowrap">
            选择萌宠展区
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenEncyclopedia}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-emerald-900/12 bg-emerald-50 px-3.5 text-sm font-semibold text-emerald-900 hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="h-4 w-4" />
            图鉴 {unlockedCount}/2
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? '开启声音' : '静音'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-900/12 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="游戏设置"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-900/12 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 transition-colors cursor-pointer"
          >
            <Settings className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Bottom selection deck leaving upper/middle 3D zoo visible */}
      <div className="pointer-events-auto mx-auto mb-2 w-full max-w-4xl">
        <div className="mb-3 text-center">
          <span className="inline-block rounded-xl bg-[#fffdf7]/95 px-4 py-1.5 text-sm font-semibold text-emerald-950 shadow-sm">
            今天泡泡先去照顾哪位动物小伙伴呢？
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {ANIMAL_LIST.map((animal) => {
            const isFriend = progress.unlockedAnimals[animal.id];
            const imgBroken = failedImages[animal.id];

            return (
              <button
                key={animal.id}
                type="button"
                onClick={() => onSelectAnimal(animal.id)}
                className="group flex flex-col overflow-hidden rounded-3xl border border-amber-900/15 bg-[#fffdf7]/95 text-left shadow-lg transition-transform duration-150 hover:-translate-y-1 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 cursor-pointer"
              >
                <div className="relative h-36 w-full overflow-hidden bg-emerald-100 sm:h-40">
                  {!imgBroken ? (
                    <img
                      src={animal.previewImage}
                      alt={animal.name}
                      referrerPolicy="no-referrer"
                      onError={() => setFailedImages((prev) => ({ ...prev, [animal.id]: true }))}
                      className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div
                      className="flex h-full w-full items-center justify-center font-display text-2xl font-bold text-white"
                      style={{ backgroundColor: animal.previewFallbackAccent }}
                    >
                      {animal.name}
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between text-white">
                    <div>
                      <p className="text-xs font-medium text-amber-200">{animal.subtitle}</p>
                      <h2 className="font-display text-2xl font-bold leading-tight">{animal.name}</h2>
                    </div>
                    {isFriend && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-200 whitespace-nowrap">
                        <CheckCircle2 className="h-4 w-4" />
                        已成为好友
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                  <p className="text-sm leading-relaxed text-emerald-950/80">{animal.description}</p>
                  <div className="mt-4 flex items-center justify-between border-t border-emerald-900/10 pt-3">
                    <span className="text-xs font-medium text-emerald-900/65">
                      {animal.actions.map((a) => a.name).join(' · ')}
                    </span>
                    <span className="inline-flex items-center gap-1 text-sm font-bold text-emerald-700 group-hover:text-emerald-900 whitespace-nowrap shrink-0">
                      进入展区
                      <ChevronRight className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
