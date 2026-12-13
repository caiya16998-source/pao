import { type AnimalId } from './gameConfig';

export interface SceneBackdropSpec {
  src: string;
  alt: string;
  positionClass: string;
}

/**
 * Lightweight 16:9 WebP scenic backgrounds served directly from public/assets/backdrops/
 * without duplicating assets into the Vite JS bundle.
 */
export const SCENE_BACKDROPS: Record<AnimalId, SceneBackdropSpec> = {
  horse: {
    src: '/assets/backdrops/horse.webp',
    alt: '阳光牧场与木屋风车草地背景',
    positionClass: 'object-[center_58%]',
  },
  peacock: {
    src: '/assets/backdrops/peacock.webp',
    alt: '孔雀花园凉亭与绣球花庭院背景',
    positionClass: 'object-[center_55%]',
  },
  whale: {
    src: '/assets/backdrops/whale.webp',
    alt: '阳光海底珊瑚峡谷背景',
    positionClass: 'object-center',
  },
  dolphin: {
    src: '/assets/backdrops/dolphin.webp',
    alt: '热带瀑布与海洋馆海豚表演池背景',
    positionClass: 'object-[center_58%]',
  },
  panda: {
    src: '/assets/backdrops/panda.webp',
    alt: '翠绿竹林与清溪草地背景',
    positionClass: 'object-[center_62%]',
  },
  elephant: {
    src: '/assets/backdrops/elephant.webp',
    alt: '金色阳光非洲大草原与金合欢树背景',
    positionClass: 'object-[center_58%]',
  },
  bear: {
    src: '/assets/backdrops/bear.webp',
    alt: '极地冰雪馆蓝冰峡谷与冰池舞台背景',
    positionClass: 'object-[center_60%]',
  },
  wolf: {
    src: '/assets/backdrops/wolf.webp',
    alt: '阳光极地冰原与雪谷雪道背景',
    positionClass: 'object-[center_62%]',
  },
};
