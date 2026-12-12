import { Music, RotateCcw, Trash2, Volume2, X } from 'lucide-react';
import { useState } from 'react';
import { type GameSettings } from '../data/storage';

interface SettingsModalProps {
  open: boolean;
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onReplayIntro: () => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export function SettingsModal({
  open,
  settings,
  onUpdateSettings,
  onReplayIntro,
  onResetProgress,
  onClose,
}: SettingsModalProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="游戏设置"
    >
      <div className="flex max-h-[90%] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-amber-900/15 bg-[#fffdf7] shadow-2xl">
        <div className="flex shrink-0 items-center justify-between border-b border-emerald-900/10 px-6 py-4">
          <h2 className="font-display text-xl font-bold text-emerald-950">游戏设置</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭设置"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-900/12 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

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
                <div className="text-xs text-emerald-900/60">吃草声、马蹄声、音乐播放器与庆祝星光</div>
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
      </div>
    </div>
  );
}
