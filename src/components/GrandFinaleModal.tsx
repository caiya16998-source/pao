import { ArrowLeft, Sparkles, Trophy, X } from 'lucide-react';
import { GRAND_FINALE_REWARD_IMAGE } from '../data/mediaAssets';

interface GrandFinaleModalProps {
  open: boolean;
  onBackToMap: () => void;
  onClose: () => void;
}

export function GrandFinaleModal({ open, onBackToMap, onClose }: GrandFinaleModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="双主角完美通关终极奖励画面"
    >
      <div className="animate-photo-pop relative flex max-h-[96vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border-[4px] border-amber-300 bg-gradient-to-b from-[#fffaf0] via-[#fffdf7] to-[#fef3c7] shadow-[0_24px_80px_rgba(0,0,0,0.55)]">
        {/* Top Celebratory Strip */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-amber-400/35 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 px-4 py-2.5 text-white sm:px-6">
          <div className="flex items-center gap-2 min-w-0">
            <Trophy className="h-5 w-5 shrink-0 text-amber-200" />
            <span className="font-display truncate text-sm font-bold tracking-wide sm:text-base">
              双主角完美通关 · 终极奖励大合影
            </span>
            <Sparkles className="hidden h-4 w-4 shrink-0 text-amber-200 sm:block" />
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="关闭通关奖励画面"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/20 text-white hover:bg-white/30 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Full 16:9 Grand Finale Group Photo Showcase */}
        <div className="relative flex min-h-0 flex-1 items-center justify-center bg-[#1b2b1e] p-2 sm:p-3">
          <div className="relative flex max-h-full w-full items-center justify-center overflow-hidden rounded-2xl border-2 border-amber-300/70 shadow-xl">
            <img
              src={GRAND_FINALE_REWARD_IMAGE}
              alt="恭喜通关！泡泡与郎朗及所有动物园萌宠伙伴完美通关大合影"
              decoding="async"
              referrerPolicy="no-referrer"
              className="max-h-[68vh] w-full object-contain"
            />
          </div>
        </div>

        {/* Footer Congratulatory Message & Actions */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-amber-400/30 bg-[#fffdf7] px-4 py-3 sm:px-6">
          <p className="font-display text-xs font-bold text-amber-950 sm:text-sm">
            太棒啦！泡泡与郎朗都和全部 8 位萌宠伙伴成为了最好的朋友，收获这份珍贵的动物园终极大合影！
          </p>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onBackToMap}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-emerald-700 px-4 text-xs font-bold text-white shadow hover:bg-emerald-800 transition-colors whitespace-nowrap cursor-pointer sm:text-sm"
            >
              <ArrowLeft className="h-4 w-4" />
              返回动物园地图
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 items-center justify-center rounded-xl border border-amber-900/15 bg-amber-50 px-4 text-xs font-bold text-amber-950 hover:bg-amber-100 transition-colors whitespace-nowrap cursor-pointer sm:text-sm"
            >
              收下纪念照
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
