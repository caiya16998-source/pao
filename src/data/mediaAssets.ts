import { localizeCharacterCopy, type AnimalId, type CharacterId } from './gameConfig';

/**
 * Character-aware lightweight WebP URL maps served directly from public/assets/
 * with zero Vite bundle duplication:
 * - `thumbs/` (200x200, ~5-8 KB each): instant Start Screen circular map medallions
 * - `photos/` (<=960px, ~50-120 KB each): crisp full souvenir photos & encyclopedia cards
 */
export const MAP_THUMB_IMAGES_BY_CHARACTER: Record<CharacterId, Record<AnimalId, string>> = {
  bubble: {
    horse: '/assets/thumbs/bubble_horse.webp',
    peacock: '/assets/thumbs/bubble_peacock.webp',
    whale: '/assets/thumbs/bubble_whale.webp',
    dolphin: '/assets/thumbs/bubble_dolphin.webp',
    panda: '/assets/thumbs/bubble_panda.webp',
    elephant: '/assets/thumbs/bubble_elephant.webp',
    bear: '/assets/thumbs/bubble_bear.webp',
    wolf: '/assets/thumbs/bubble_wolf.webp',
  },
  langlang: {
    horse: '/assets/thumbs/langlang_horse.webp',
    peacock: '/assets/thumbs/langlang_peacock.webp',
    whale: '/assets/thumbs/langlang_whale.webp',
    dolphin: '/assets/thumbs/langlang_dolphin.webp',
    panda: '/assets/thumbs/langlang_panda.webp',
    elephant: '/assets/thumbs/langlang_elephant.webp',
    bear: '/assets/thumbs/langlang_bear.webp',
    wolf: '/assets/thumbs/langlang_wolf.webp',
  },
};

export const ANIMAL_PREVIEW_IMAGES_BY_CHARACTER: Record<CharacterId, Record<AnimalId, string>> = {
  bubble: {
    horse: '/assets/photos/horse_preview.webp',
    peacock: '/assets/photos/peacock_preview.webp',
    whale: '/assets/photos/whale.webp',
    dolphin: '/assets/photos/dolphin.webp',
    panda: '/assets/photos/panda.webp',
    elephant: '/assets/photos/elephant.webp',
    bear: '/assets/photos/bear.webp',
    wolf: '/assets/photos/wolf.webp',
  },
  langlang: {
    horse: '/assets/photos/langlang_horse.webp',
    peacock: '/assets/photos/langlang_peacock.webp',
    whale: '/assets/photos/langlang_whale.webp',
    dolphin: '/assets/photos/langlang_dolphin.webp',
    panda: '/assets/photos/langlang_panda.webp',
    elephant: '/assets/photos/langlang_elephant.webp',
    bear: '/assets/photos/langlang_bear.webp',
    wolf: '/assets/photos/langlang_wolf.webp',
  },
};

export const ANIMAL_SUCCESS_PHOTOS_BY_CHARACTER: Record<CharacterId, Record<AnimalId, string>> = {
  bubble: {
    horse: '/assets/photos/horse_success.webp',
    peacock: '/assets/photos/peacock_success.webp',
    whale: '/assets/photos/whale.webp',
    dolphin: '/assets/photos/dolphin.webp',
    panda: '/assets/photos/panda.webp',
    elephant: '/assets/photos/elephant.webp',
    bear: '/assets/photos/bear.webp',
    wolf: '/assets/photos/wolf.webp',
  },
  langlang: {
    horse: '/assets/photos/langlang_horse.webp',
    peacock: '/assets/photos/langlang_peacock.webp',
    whale: '/assets/photos/langlang_whale.webp',
    dolphin: '/assets/photos/langlang_dolphin.webp',
    panda: '/assets/photos/langlang_panda.webp',
    elephant: '/assets/photos/langlang_elephant.webp',
    bear: '/assets/photos/langlang_bear.webp',
    wolf: '/assets/photos/langlang_wolf.webp',
  },
};

export function getMapThumbImage(animalId: AnimalId, characterId: CharacterId): string {
  return MAP_THUMB_IMAGES_BY_CHARACTER[characterId][animalId];
}

export function getAnimalPreviewImage(animalId: AnimalId, characterId: CharacterId): string {
  return ANIMAL_PREVIEW_IMAGES_BY_CHARACTER[characterId][animalId];
}

export const GRAND_FINALE_REWARD_IMAGE = '/assets/photos/grand_finale_reward.webp';

export function getAnimalSuccessPhoto(animalId: AnimalId, characterId: CharacterId): string {
  return ANIMAL_SUCCESS_PHOTOS_BY_CHARACTER[characterId][animalId];
}

interface GalleryPhotoMeta {
  id: string;
  animalId: AnimalId;
  title: string;
  caption: string;
}

const GALLERY_META: GalleryPhotoMeta[] = [
  {
    id: 'horse-riding-photo',
    animalId: 'horse',
    title: '草原马术纪念照',
    caption: '泡泡穿着深蓝马术服和棕色骏马在阳光草原自由奔跑',
  },
  {
    id: 'peacock-garden-photo',
    animalId: 'peacock',
    title: '孔雀开屏纪念照',
    caption: '泡泡在孔雀花园张开双臂，与华丽开屏的蓝孔雀合影',
  },
  {
    id: 'whale-dance-photo',
    animalId: 'whale',
    title: '海底蓝鲸共舞',
    caption: '泡泡穿着蓝色潜水服，在珊瑚海底与大蓝鲸快乐畅游',
  },
  {
    id: 'dolphin-show-photo',
    animalId: 'dolphin',
    title: '海洋馆海豚表演',
    caption: '泡泡挥手指挥两只小海豚同步跃出水面，水花飞溅',
  },
  {
    id: 'panda-bamboo-photo',
    animalId: 'panda',
    title: '竹林滚滚泡泡派对',
    caption: '泡泡在翠绿竹林中和圆滚滚的大熊猫一起追逐七彩泡泡',
  },
  {
    id: 'elephant-rainbow-photo',
    animalId: 'elephant',
    title: '草原大象彩虹泉',
    caption: '大象扬起长鼻子喷出绚丽彩虹水柱，泡泡在彩虹下欢呼跳跃',
  },
  {
    id: 'arctic-bear-photo',
    animalId: 'bear',
    title: '冰川北极熊欢舞',
    caption: '泡泡穿着蓝白防寒雪服，与系着蓝围巾的北极熊在极地剧场欢呼',
  },
  {
    id: 'arctic-wolf-photo',
    animalId: 'wolf',
    title: '雪原狼王雪橇飞驰',
    caption: '泡泡坐上挂着暖灯的木雪橇，与雪地狼王迎风飞驰在冰雪峡谷',
  },
];

export function getGalleryPhotos(characterId: CharacterId) {
  return GALLERY_META.map((item) => ({
    id: `${characterId}-${item.id}`,
    title: item.title,
    caption: localizeCharacterCopy(item.caption, characterId),
    src: getAnimalSuccessPhoto(item.animalId, characterId),
  }));
}
