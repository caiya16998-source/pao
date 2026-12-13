import {
  FolderSync,
  Image as ImageIcon,
  Link2,
  Music,
  RotateCcw,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { type GameSettings } from '../data/storage';
import { SPRITE_SLOTS, type SpriteSlotId } from '../engine25d/spriteManifest';
import { spriteRegistry, type SpriteSourceKind } from '../engine25d/spriteProcessor';

interface SettingsModalProps {
  open: boolean;
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onReplayIntro: () => void;
  onResetProgress: () => void;
  onClose: () => void;
}

type SettingsTab = 'general' | 'sprites';

function sourceLabel(kind: SpriteSourceKind | undefined): string {
  if (kind === 'custom') return '自定义替换';
  if (kind === 'public_png') return '目录 WebP';
  return '内置绘本立绘';
}

export function SettingsModal({
  open,
  settings,
  onUpdateSettings,
  onReplayIntro,
  onResetProgress,
  onClose,
}: SettingsModalProps) {
  const [tab, setTab] = useState<SettingsTab>('general');
  const [confirmClear, setConfirmClear] = useState(false);
  const [spriteTick, setSpriteTick] = useState(0);
  const [editingPathId, setEditingPathId] = useState<SpriteSlotId | null>(null);
  const [pathDraft, setPathDraft] = useState('');

  useEffect(() => {
    if (!open) return;
    spriteRegistry.ensureInitialized();
    if (tab === 'sprites') {
      spriteRegistry.preloadManagerSprites();
    }
    const unsub = spriteRegistry.subscribe(() => setSpriteTick((n) => n + 1));
    return unsub;
  }, [open, tab]);

  if (!open) return null;

  const overrides = spriteRegistry.getAllOverrides();
  // Read spriteTick so React re-renders previews whenever sprites finish processing
  void spriteTick;

  const handleFileUpload = (slotId: SpriteSlotId, file: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : null;
      if (result) {
        void spriteRegistry.setOverride(slotId, result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="游戏设置"
    >
      <div className="flex max-h-[90%] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-amber-900/15 bg-[#fffdf7] shadow-2xl">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-emerald-900/10 px-6 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <h2 className="font-display text-xl font-bold text-emerald-950 whitespace-nowrap shrink-0">
              游戏设置
            </h2>
            {/* Segmented Tab Switcher */}
            <div className="flex items-center gap-1 rounded-xl bg-emerald-950/6 p-1">
              <button
                type="button"
                onClick={() => setTab('general')}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === 'general'
                    ? 'bg-white text-emerald-950 shadow-sm'
                    : 'text-emerald-900/70 hover:text-emerald-950'
                }`}
              >
                音频与进度
              </button>
              <button
                type="button"
                onClick={() => setTab('sprites')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === 'sprites'
                    ? 'bg-white text-emerald-950 shadow-sm'
                    : 'text-emerald-900/70 hover:text-emerald-950'
                }`}
              >
                <ImageIcon className="h-3.5 w-3.5" />
                立绘素材
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="关闭设置"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-900/12 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        {tab === 'general' ? (
          <div className="flex-1 space-y-5 overflow-y-auto p-6">
            {/* BGM Toggle */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Music className="h-5 w-5 text-emerald-700" />
                <div>
                  <div className="text-sm font-bold text-emerald-950">背景音乐</div>
                  <div className="text-xs text-emerald-900/60">欢快的动物园与草原奔跑旋律</div>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.bgmEnabled}
                onClick={() => onUpdateSettings({ ...settings, bgmEnabled: !settings.bgmEnabled })}
                className={`relative h-7 w-12 rounded-full transition-colors cursor-pointer ${
                  settings.bgmEnabled ? 'bg-emerald-600' : 'bg-stone-300'
                }`}
              >
                <span
                  className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    settings.bgmEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* SFX Toggle */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Volume2 className="h-5 w-5 text-emerald-700" />
                <div>
                  <div className="text-sm font-bold text-emerald-950">互动音效</div>
                  <div className="text-xs text-emerald-900/60">吃草声、水花涟漪、冰鼓与庆祝星光</div>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.sfxEnabled}
                onClick={() => onUpdateSettings({ ...settings, sfxEnabled: !settings.sfxEnabled })}
                className={`relative h-7 w-12 rounded-full transition-colors cursor-pointer ${
                  settings.sfxEnabled ? 'bg-emerald-600' : 'bg-stone-300'
                }`}
              >
                <span
                  className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    settings.sfxEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Master Volume */}
            <div>
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="font-bold text-emerald-950">主音量</span>
                <span className="tabular-nums font-semibold text-emerald-800">
                  {Math.round(settings.volume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(settings.volume * 100)}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    volume: Number(e.target.value) / 100,
                  })
                }
                className="h-2 w-full cursor-pointer accent-emerald-700"
              />
            </div>

            {/* Extra actions */}
            <div className="space-y-2.5 border-t border-emerald-900/10 pt-4">
              <button
                type="button"
                onClick={() => {
                  onReplayIntro();
                  onClose();
                }}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-emerald-900/15 bg-emerald-50 text-sm font-semibold text-emerald-900 hover:bg-emerald-100 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                返回动物园地图
              </button>

              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 text-sm font-semibold text-rose-800 hover:bg-rose-100 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                  清空图鉴进度
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetProgress();
                      setConfirmClear(false);
                    }}
                    className="flex h-11 flex-1 items-center justify-center rounded-xl bg-rose-600 text-sm font-bold text-white hover:bg-rose-700 cursor-pointer"
                  >
                    确认清空
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="flex h-11 flex-1 items-center justify-center rounded-xl border border-stone-300 bg-white text-sm font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer"
                  >
                    取消
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex-1 space-y-4 overflow-y-auto p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900/75">
              <p className="leading-relaxed">
                将 PNG 放入 <code className="font-mono text-emerald-900">public/assets/sprites/</code>{' '}
                自动生效，或直接上传本地图片（纯白底将自动智能抠图透明化）。
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void spriteRegistry.reloadPublicSprites()}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-emerald-900/15 bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 whitespace-nowrap cursor-pointer"
                >
                  <FolderSync className="h-3.5 w-3.5" />
                  重新扫描目录
                </button>
                {Object.keys(overrides).length > 0 && (
                  <button
                    type="button"
                    onClick={() => void spriteRegistry.resetAllOverrides()}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-xs font-semibold text-rose-800 hover:bg-rose-100 whitespace-nowrap cursor-pointer"
                  >
                    恢复全部默认
                  </button>
                )}
              </div>
            </div>

            <div className="divide-y divide-emerald-900/10 border-t border-emerald-900/10">
              {SPRITE_SLOTS.filter((slot) => slot.showInManager).map((slot) => {
                const loaded = spriteRegistry.getSprite(slot.id);
                const hasOverride = Boolean(overrides[slot.id]);
                const isEditing = editingPathId === slot.id;

                return (
                  <div key={slot.id} className="py-3">
                    <div className="flex items-center gap-3">
                      {/* Transparent-checkerboard sprite thumbnail preview */}
                      <div
                        className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-emerald-900/12 bg-[repeating-conic-gradient(#e7e5e4_0%_25%,#fafaf9_0%_50%)] bg-[length:10px_10px] p-1"
                        title={slot.publicFileName}
                      >
                        {loaded?.previewUrl ? (
                          <img
                            src={loaded.previewUrl}
                            alt={slot.label}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="max-h-full max-w-full object-contain"
                          />
                        ) : (
                          <ImageIcon className="h-5 w-5 text-emerald-900/35" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-bold text-emerald-950">{slot.label}</div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-emerald-900/60">
                          <span className="font-mono text-[11px] text-emerald-900/80">
                            {slot.publicFileName}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{sourceLabel(loaded?.sourceKind)}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <label className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-700 px-2.5 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap cursor-pointer">
                          <Upload className="h-3.5 w-3.5" />
                          上传
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/svg+xml"
                            className="hidden"
                            onChange={(e) => {
                              handleFileUpload(slot.id, e.target.files?.[0] ?? null);
                              e.target.value = '';
                            }}
                          />
                        </label>

                        <button
                          type="button"
                          title="自定义图片路径"
                          onClick={() => {
                            if (isEditing) {
                              setEditingPathId(null);
                            } else {
                              setEditingPathId(slot.id);
                              setPathDraft(overrides[slot.id] ?? slot.publicUrl);
                            }
                          }}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-900/15 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 cursor-pointer"
                        >
                          <Link2 className="h-3.5 w-3.5" />
                        </button>

                        {hasOverride && (
                          <button
                            type="button"
                            title="恢复默认立绘"
                            onClick={() => void spriteRegistry.setOverride(slot.id, null)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {isEditing && (
                      <div className="mt-2.5 flex items-center gap-2 pl-[68px]">
                        <input
                          type="text"
                          value={pathDraft}
                          onChange={(e) => setPathDraft(e.target.value)}
                          placeholder={`/assets/sprites/${slot.publicFileName}`}
                          className="h-8 flex-1 rounded-lg border border-emerald-900/20 bg-white px-2.5 font-mono text-xs text-emerald-950 focus:border-emerald-600 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            void spriteRegistry.setOverride(slot.id, pathDraft);
                            setEditingPathId(null);
                          }}
                          className="h-8 rounded-lg bg-emerald-700 px-3 text-xs font-bold text-white hover:bg-emerald-800 whitespace-nowrap cursor-pointer"
                        >
                          应用
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
