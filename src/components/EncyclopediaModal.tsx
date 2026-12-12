import { Award, CheckCircle2, Lock, X } from 'lucide-react';
import { useState } from 'react';
import { ANIMAL_LIST, BUBBLE_GALLERY_PHOTOS } from '../data/gameConfig';
import { type ZooProgress } from '../data/storage';

interface EncyclopediaModalProps {
  open: boolean;
  progress: ZooProgress;
  onClose: () => void;
}

export function EncyclopediaModal({ open, progress, onClose }: EncyclopediaModalProps) {
  const [tab, setTab] = useState<'animals' | 'gallery'>('animals');

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="萌宠图鉴"
    >
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-amber-900/15 bg-[#fffdf7] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-emerald-900/10 px-6 py-4">
          <div>
            <h2 className="font-display text-xl font-bold text-emerald-950">泡泡的萌宠图鉴</h2>
            <p className="text-xs text-emerald-900/65">
              已结交好朋友：{Object.values(progress.unlockedAnimals).filter(Boolean).length} / {ANIMAL_LIST.length}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭图鉴"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-900/12 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Segmented tabs */}
        <div className="flex items-center gap-2 border-b border-emerald-900/10 bg-emerald-50/50 px-6 py-2.5">
          <button
            type="button"
            onClick={() => setTab('animals')}
            className={`rounded-xl px-4 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'animals'
                ? 'bg-emerald-700 text-white shadow-sm'
                : 'text-emerald-900/75 hover:bg-emerald-100'
            }`}
          >
            动物伙伴档案
          </button>
          <button
            type="button"
            onClick={() => setTab('gallery')}
            className={`rounded-xl px-4 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'gallery'
                ? 'bg-emerald-700 text-white shadow-sm'
                : 'text-emerald-900/75 hover:bg-emerald-100'
            }`}
          >
            泡泡动物园相册
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'animals' ? (
            <div className="space-y-6">
              {ANIMAL_LIST.map((animal) => {
                const unlocked = progress.unlockedAnimals[animal.id];
                const successes = progress.successes[animal.id] ?? 0;

                return (
                  <section
                    key={animal.id}
                    className="rounded-2xl border border-emerald-900/12 bg-white p-5 shadow-sm"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row">
                      <img
                        src={animal.previewImage}
                        alt={animal.name}
                        referrerPolicy="no-referrer"
                        className="h-36 w-full shrink-0 rounded-xl object-cover sm:w-48"
                      />
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="font-display text-lg font-bold text-emerald-950">{animal.name}</h3>
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-semibold ${
                              unlocked ? 'text-emerald-700' : 'text-stone-500'
                            }`}
                          >
                            {unlocked ? (
                              <>
                                <CheckCircle2 className="h-4 w-4" />
                                已成为好朋友 · 成功 {successes} 次
                              </>
                            ) : (
                              <>
                                <Lock className="h-3.5 w-3.5" />
                                尚未解锁好友徽章
                              </>
                            )}
                          </span>
                        </div>

                        <p className="mt-1 text-xs text-emerald-900/65">
                          物种：{animal.encyclopedia.species} · 栖息地：{animal.encyclopedia.habitat} · 喜爱食物：
                          {animal.encyclopedia.favoriteFood}
                        </p>

                        <ul className="mt-3 space-y-1.5 text-sm text-emerald-950/80">
                          {animal.encyclopedia.funFacts.map((fact, idx) => (
                            <li key={idx} className="leading-relaxed">
                              {idx + 1}. {fact}
                            </li>
                          ))}
                        </ul>

                        <div className="mt-3 rounded-xl bg-amber-50/90 px-3.5 py-2.5 text-xs leading-relaxed text-amber-950">
                          <span className="inline-flex items-center gap-1 font-bold text-amber-800">
                            <Award className="h-3.5 w-3.5" />
                            互动小秘诀：
                          </span>{' '}
                          {unlocked
                            ? animal.encyclopedia.friendshipTip
                            : '在乐园中按正确顺序完成 3 个互动动作，即可解锁泡泡的专属互动秘诀！'}
                        </div>
                      </div>
                    </div>
                  </section>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {BUBBLE_GALLERY_PHOTOS.map((photo) => (
                <figure
                  key={photo.id}
                  className="overflow-hidden rounded-2xl border border-emerald-900/12 bg-white shadow-sm"
                >
                  <img
                    src={photo.src}
                    alt={photo.title}
                    referrerPolicy="no-referrer"
                    className="h-44 w-full object-cover"
                  />
                  <figcaption className="p-3.5">
                    <div className="font-display text-sm font-bold text-emerald-950">{photo.title}</div>
                    <p className="mt-0.5 text-xs text-emerald-900/70">{photo.caption}</p>
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
