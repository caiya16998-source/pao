export type AnimalId = 'horse' | 'peacock' | 'whale' | 'dolphin';

export type HorseActionId = 'feed' | 'brush' | 'walk';
export type PeacockActionId = 'touch' | 'feed' | 'music';
export type WhaleActionId = 'greet' | 'feed' | 'sing';
export type DolphinActionId = 'feed' | 'whistle' | 'leap';
export type ActionId = HorseActionId | PeacockActionId | WhaleActionId | DolphinActionId;

export type SuccessSceneId =
  | 'bubble_riding_horse'
  | 'peacock_tail_display'
  | 'bubble_whale_dance'
  | 'bubble_dolphin_show';
export type FailureSceneId =
  | 'horse_failure'
  | 'peacock_failure'
  | 'whale_failure'
  | 'dolphin_failure';

export interface AnimalActionConfig {
  id: ActionId;
  name: string;
  shortHint: string;
  narration: string;
  durationMs: number;
  iconKey:
    | 'grass'
    | 'brush'
    | 'walk'
    | 'hand'
    | 'grain'
    | 'music'
    | 'wave'
    | 'fish'
    | 'whistle'
    | 'leap';
}

export interface AnimalConfig {
  id: AnimalId;
  name: string;
  subtitle: string;
  habitatLabel: string;
  description: string;
  previewImage: string;
  successPhoto: string;
  previewFallbackAccent: string;
  actions: AnimalActionConfig[];
  correctSequence: ActionId[];
  successScene: SuccessSceneId;
  failureScene: FailureSceneId;
  successMessage: string;
  successSubtext: string;
  failureTitle: string;
  failureMessage: string;
  encyclopedia: {
    species: string;
    habitat: string;
    favoriteFood: string;
    funFacts: string[];
    friendshipTip: string;
  };
}

export const HORSE_CONFIG: AnimalConfig = {
  id: 'horse',
  name: '马儿乐园',
  subtitle: '阳光大草原牧场',
  habitatLabel: '草原牧场',
  description: '一匹温柔帅气的棕色骏马正在草坪上等泡泡呢！试试用正确的顺序照顾它，和它成为最好的朋友吧。',
  previewImage: '/assets/aistudio/___________f5d69279.png',
  successPhoto: '/assets/aistudio/image_fe1db619.png',
  previewFallbackAccent: '#8D5524',
  actions: [
    {
      id: 'feed',
      name: '喂草料',
      shortHint: '放进喂食槽',
      narration: '泡泡把一篮新鲜的青草放进专用喂食槽，马儿低头开心地咀嚼，耳朵和尾巴一晃一晃的！',
      durationMs: 3600,
      iconKey: 'grass',
    },
    {
      id: 'brush',
      name: '梳理鬃毛',
      shortHint: '用马刷轻梳',
      narration: '泡泡拿起专用马刷，轻轻梳理马儿的鬃毛和颈部，马儿舒服地闭上眼睛摇着尾巴！',
      durationMs: 3600,
      iconKey: 'brush',
    },
    {
      id: 'walk',
      name: '牵马散步',
      shortHint: '草坪悠闲走',
      narration: '泡泡牵着缰绳带马儿在绿色草坪上慢慢散步，马儿亲密地跟在泡泡身边，穿过鲜花与树林！',
      durationMs: 4200,
      iconKey: 'walk',
    },
  ],
  correctSequence: ['feed', 'brush', 'walk'],
  successScene: 'bubble_riding_horse',
  failureScene: 'horse_failure',
  successMessage: '太棒了！泡泡和马儿成为了最好的朋友！',
  successSubtext: '泡泡穿戴好专业儿童马术头盔与马术服，和棕色骏马以及草原上的马群一起迎风奔跑！',
  failureTitle: '再想想互动顺序哦',
  failureMessage: '马儿依然很温顺友好地看着泡泡，但好像还差一点点默契。想想看，先做什么、再做什么会让马儿更开心呢？',
  encyclopedia: {
    species: '温血棕色骏马',
    habitat: '开阔的阳光草原与牧场',
    favoriteFood: '新鲜青草、燕麦与胡萝卜',
    funFacts: [
      '马儿的耳朵可以灵活转动，开心放松时会轻轻摆动耳朵和尾巴。',
      '轻轻梳理鬃毛不仅能让毛发闪亮，还能迅速增进与马儿的信任感。',
      '小朋友骑马时，一定要规范佩戴专业马术头盔、马术服、马裤和马靴哦！',
    ],
    friendshipTip: '先用新鲜青草填饱肚子，再轻柔梳理鬃毛放松心情，最后牵着缰绳一起散步培养默契！',
  },
};

export const PEACOCK_CONFIG: AnimalConfig = {
  id: 'peacock',
  name: '孔雀花园',
  subtitle: '繁花阳光庭院',
  habitatLabel: '阳光花园',
  description: '一只高雅又爱美的蓝孔雀在花园里漫步！用温柔细心的顺序和它互动，看看它会不会展开绚丽的尾巴吧。',
  previewImage: '/src/assets/images/peacock_garden_bubble_1797080787913.jpg',
  successPhoto: '/assets/aistudio/image_6eb4077a.png',
  previewFallbackAccent: '#0E7490',
  actions: [
    {
      id: 'touch',
      name: '抚摸脑袋',
      shortHint: '温柔轻抚',
      narration: '泡泡慢慢靠近温顺的孔雀，轻轻抚摸它的脑袋，孔雀放松地眨眨眼睛，轻轻摆动脑袋！',
      durationMs: 3500,
      iconKey: 'hand',
    },
    {
      id: 'feed',
      name: '喂食谷物',
      shortHint: '倒入喂食区',
      narration: '泡泡把一小篮香甜的谷物倒入专用喂食区域，孔雀走过来开心地用嘴啄食谷物！',
      durationMs: 3600,
      iconKey: 'grain',
    },
    {
      id: 'music',
      name: '播放音乐',
      shortHint: '欢快起舞',
      narration: '泡泡拿出可爱的小型音乐播放器，欢快的旋律响起，孔雀左右摆动轻轻转身跳起了舞，泡泡开心地拍起手！',
      durationMs: 4000,
      iconKey: 'music',
    },
  ],
  correctSequence: ['touch', 'feed', 'music'],
  successScene: 'peacock_tail_display',
  failureScene: 'peacock_failure',
  successMessage: '太棒了！孔雀向泡泡展示了最漂亮的尾巴！',
  successSubtext: '蓝、绿、金交织的华丽尾羽在花园里盛放，孔雀在泡泡面前欢快地旋转展示！',
  failureTitle: '孔雀还没准备好开屏呢',
  failureMessage: '孔雀轻轻走到花园另一边，暂时没有展开尾羽。别灰心，泡泡再想想互动的先后顺序，重新挑战吧！',
  encyclopedia: {
    species: '蓝孔雀（印度孔雀）',
    habitat: '温暖繁花盛开的花园与林间草地',
    favoriteFood: '香甜谷物、嫩草芽与浆果',
    funFacts: [
      '孔雀开屏时展开的是长长的尾上覆羽，上面闪烁着蓝、绿、金色的“眼斑”。',
      '孔雀非常敏感温柔，先轻柔安抚能让它放下戒备、感到安心。',
      '愉悦放松的孔雀听到轻快旋律时，还会摇摆身体跳起优雅的小舞蹈。',
    ],
    friendshipTip: '先温柔抚摸脑袋建立信任，再喂食美味谷物，最后播放欢快音乐邀请它起舞！',
  },
};

export const WHALE_CONFIG: AnimalConfig = {
  id: 'whale',
  name: '蓝鲸共舞',
  subtitle: '蓝色海洋馆 · 珊瑚海湾',
  habitatLabel: '蓝色海洋馆',
  description: '温顺的大蓝鲸正在绚丽的珊瑚海底等待泡泡！穿好潜水服，用正确的顺序和它成为海底好伙伴吧。',
  previewImage: '/assets/aistudio/image_d1992a8c.png',
  successPhoto: '/assets/aistudio/image_d1992a8c.png',
  previewFallbackAccent: '#0284C7',
  actions: [
    {
      id: 'greet',
      name: '挥手问好',
      shortHint: '温柔招手',
      narration: '泡泡在澄澈的海水中微笑着向大蓝鲸招手问好，蓝鲸缓缓游近，友善地吐出一串晶莹的气泡！',
      durationMs: 3500,
      iconKey: 'wave',
    },
    {
      id: 'feed',
      name: '喂小磷虾',
      shortHint: '撒下美味',
      narration: '泡泡轻轻撒出一片鲜美的小磷虾，大蓝鲸开心地张开大嘴品尝，舒展着宽大的蓝色胸鳍！',
      durationMs: 3600,
      iconKey: 'fish',
    },
    {
      id: 'sing',
      name: '哼唱海歌',
      shortHint: '海底共舞',
      narration: '泡泡跟着海流轻哼起温柔的海底旋律，大蓝鲸发出悠扬的鲸歌回响，优雅地摆动尾鳍转起圈来！',
      durationMs: 4000,
      iconKey: 'music',
    },
  ],
  correctSequence: ['greet', 'feed', 'sing'],
  successScene: 'bubble_whale_dance',
  failureScene: 'whale_failure',
  successMessage: '太棒了！泡泡和蓝鲸在海底快乐共舞！',
  successSubtext: '在阳光洒落的珊瑚海底，泡泡与温顺的蓝鲸伴随着闪亮气泡和小丑鱼一起自由畅游！',
  failureTitle: '蓝鲸还有点害羞呢',
  failureMessage: '大蓝鲸温柔地吐出几颗气泡，慢慢游向珊瑚礁旁。想想看，先问好、再喂食、最后一起歌唱是不是更让它安心呢？',
  encyclopedia: {
    species: '蓝鲸（海洋温柔巨人）',
    habitat: '澄澈开阔的蔚蓝海洋与珊瑚礁水域',
    favoriteFood: '鲜美的小磷虾与浮游小鱼',
    funFacts: [
      '蓝鲸是地球上体型最大的动物，但性格却非常温和友善。',
      '蓝鲸会用悠扬低沉的“鲸歌”在深海中与伙伴交流。',
      '蓝鲸虽然生活在海里，但它和我们一样用肺呼吸，喜欢在阳光透亮的水面附近吐泡泡。',
    ],
    friendshipTip: '先温柔挥手问好拉近距离，再分享美味的小磷虾，最后哼唱海歌邀请蓝鲸共舞！',
  },
};

export const DOLPHIN_CONFIG: AnimalConfig = {
  id: 'dolphin',
  name: '海豚表演',
  subtitle: '蓝色海洋馆 · 阳光剧场',
  habitatLabel: '蓝色海洋馆',
  description: '两只聪明活泼的小海豚正在阳光泳池里跃跃欲试！帮泡泡用正确的顺序指挥它们完成精彩表演吧。',
  previewImage: '/assets/aistudio/image_bf3bc065.png',
  successPhoto: '/assets/aistudio/image_bf3bc065.png',
  previewFallbackAccent: '#0369A1',
  actions: [
    {
      id: 'feed',
      name: '喂小鱼',
      shortHint: '美味奖励',
      narration: '泡泡提着银色小鱼桶，把新鲜小鱼喂给两只小海豚，海豚开心地探出水面摇着尾巴品尝！',
      durationMs: 3500,
      iconKey: 'fish',
    },
    {
      id: 'whistle',
      name: '吹响口哨',
      shortHint: '发出信号',
      narration: '泡泡吹响胸前的金色口哨，清脆悦耳的哨声响起，两只小海豚立刻整齐地立起身体专注听令！',
      durationMs: 3500,
      iconKey: 'whistle',
    },
    {
      id: 'leap',
      name: '举手指挥',
      shortHint: '同步跃水',
      narration: '泡泡高高举起手臂发出精彩手势，两只小海豚默契十足地跃出蔚蓝水面，溅起漫天晶莹水花！',
      durationMs: 4000,
      iconKey: 'leap',
    },
  ],
  correctSequence: ['feed', 'whistle', 'leap'],
  successScene: 'bubble_dolphin_show',
  failureScene: 'dolphin_failure',
  successMessage: '太棒了！泡泡和海豚献上了最精彩的表演！',
  successSubtext: '在蓝色海洋馆阳光剧场中，两只小海豚听从泡泡的手势齐声跃出水面，赢得满场欢呼！',
  failureTitle: '海豚还没配合默契哦',
  failureMessage: '两只小海豚可爱地歪歪脑袋，在水面轻轻拍了拍尾巴。再想想喂食、哨声和手势指挥的顺序，重新挑战吧！',
  encyclopedia: {
    species: '宽吻海豚',
    habitat: '阳光明媚的海洋剧场与温暖近海',
    favoriteFood: '新鲜小海鱼与小鱿鱼',
    funFacts: [
      '海豚非常聪明，能听懂清脆的哨声信号，还能看懂饲养员温柔的手势！',
      '两只海豚特别喜欢结伴嬉戏，默契十足时可以同步跃出水面翻出漂亮弧线。',
      '温柔的奖励和清晰的哨声，是和海豚建立信任与默契的秘诀。',
    ],
    friendshipTip: '先用小鱼鼓励拉近默契，再吹响金色口哨集中注意，最后举手指挥同步飞跃！',
  },
};

export const ANIMALS: Record<AnimalId, AnimalConfig> = {
  horse: HORSE_CONFIG,
  peacock: PEACOCK_CONFIG,
  whale: WHALE_CONFIG,
  dolphin: DOLPHIN_CONFIG,
};

export const ANIMAL_LIST: AnimalConfig[] = [
  HORSE_CONFIG,
  PEACOCK_CONFIG,
  WHALE_CONFIG,
  DOLPHIN_CONFIG,
];

export const BUBBLE_GALLERY_PHOTOS = [
  {
    id: 'horse-riding-photo',
    title: '草原马术纪念照',
    caption: '泡泡穿着深蓝马术服和棕色骏马在阳光草原自由奔跑',
    src: '/assets/aistudio/image_fe1db619.png',
  },
  {
    id: 'peacock-garden-photo',
    title: '孔雀开屏纪念照',
    caption: '泡泡在孔雀花园张开双臂，与华丽开屏的蓝孔雀合影',
    src: '/assets/aistudio/image_6eb4077a.png',
  },
  {
    id: 'whale-dance-photo',
    title: '海底蓝鲸共舞',
    caption: '泡泡穿着蓝色潜水服，在珊瑚海底与大蓝鲸快乐畅游',
    src: '/assets/aistudio/image_d1992a8c.png',
  },
  {
    id: 'dolphin-show-photo',
    title: '海洋馆海豚表演',
    caption: '泡泡挥手指挥两只小海豚同步跃出水面，水花飞溅',
    src: '/assets/aistudio/image_bf3bc065.png',
  },
  {
    id: 'character-sheet',
    title: '3D 角色设定图鉴',
    caption: '泡泡、棕色骏马与蓝孔雀的三视图与生动表情设定',
    src: '/assets/aistudio/image_bfbabb89.png',
  },
  {
    id: 'zoo-gate',
    title: '萌宠动物园大门口',
    caption: '小小饲养员泡泡在 ZOO 大门前和大家打招呼',
    src: '/assets/aistudio/_________0dea077a.png',
  },
];
