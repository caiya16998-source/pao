export type CharacterId = 'bubble' | 'langlang';

export interface CharacterProfile {
  id: CharacterId;
  name: string;
  zooTitle: string;
  tagline: string;
  avatar: string;
}

export const CHARACTERS: Record<CharacterId, CharacterProfile> = {
  bubble: {
    id: 'bubble',
    name: '泡泡',
    zooTitle: '泡泡的萌宠动物园',
    tagline: '温柔细心的小小探险家',
    avatar: '/assets/sprites/avatar_bubble.webp',
  },
  langlang: {
    id: 'langlang',
    name: '郎朗',
    zooTitle: '郎朗的萌宠动物园',
    tagline: '勇敢机灵的小小管理员',
    avatar: '/assets/sprites/avatar_langlang.webp',
  },
};

export const CHARACTER_LIST: CharacterProfile[] = [CHARACTERS.bubble, CHARACTERS.langlang];

export function localizeCharacterCopy(text: string, characterId: CharacterId): string {
  if (characterId === 'bubble') return text;
  return text.replace(/泡泡/g, CHARACTERS[characterId].name);
}

export type AnimalId =
  | 'horse'
  | 'peacock'
  | 'whale'
  | 'dolphin'
  | 'panda'
  | 'elephant'
  | 'bear'
  | 'wolf';

export type HorseActionId = 'feed' | 'brush' | 'walk';
export type PeacockActionId = 'touch' | 'feed' | 'music';
export type WhaleActionId = 'greet' | 'feed' | 'sing';
export type DolphinActionId = 'feed' | 'whistle' | 'leap';
export type PandaActionId = 'shake_bamboo' | 'blow_bubbles' | 'roll_barrel';
export type ElephantActionId = 'ring_bell' | 'mud_spa' | 'water_rainbow';
export type BearActionId = 'tie_scarf' | 'snowball_toss' | 'ice_drum';
export type WolfActionId = 'light_lantern' | 'howl_duet' | 'pull_sled';

export type ActionId =
  | HorseActionId
  | PeacockActionId
  | WhaleActionId
  | DolphinActionId
  | PandaActionId
  | ElephantActionId
  | BearActionId
  | WolfActionId;

export type SuccessSceneId =
  | 'bubble_riding_horse'
  | 'peacock_tail_display'
  | 'bubble_whale_dance'
  | 'bubble_dolphin_show'
  | 'bubble_panda_party'
  | 'bubble_elephant_rainbow'
  | 'bubble_polar_bear_dance'
  | 'bubble_wolf_sled_dash';

export type FailureSceneId =
  | 'horse_failure'
  | 'peacock_failure'
  | 'whale_failure'
  | 'dolphin_failure'
  | 'panda_failure'
  | 'elephant_failure'
  | 'bear_failure'
  | 'wolf_failure';

export type ActionIconKey =
  | 'grass'
  | 'brush'
  | 'walk'
  | 'hand'
  | 'grain'
  | 'music'
  | 'wave'
  | 'fish'
  | 'whistle'
  | 'leap'
  | 'bamboo'
  | 'bubbles'
  | 'barrel'
  | 'bell'
  | 'mud'
  | 'rainbow'
  | 'scarf'
  | 'snowball'
  | 'drum'
  | 'lantern'
  | 'howl'
  | 'sled';

export interface AnimalActionConfig {
  id: ActionId;
  name: string;
  shortHint: string;
  narration: string;
  durationMs: number;
  iconKey: ActionIconKey;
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
  previewImage: '/assets/photos/horse_preview.webp',
  successPhoto: '/assets/photos/horse_success.webp',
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
  previewImage: '/assets/photos/peacock_preview.webp',
  successPhoto: '/assets/photos/peacock_success.webp',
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
  previewImage: '/assets/photos/whale.webp',
  successPhoto: '/assets/photos/whale.webp',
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
  previewImage: '/assets/photos/dolphin.webp',
  successPhoto: '/assets/photos/dolphin.webp',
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

export const PANDA_CONFIG: AnimalConfig = {
  id: 'panda',
  name: '熊猫竹林',
  subtitle: '翠绿清幽竹林乐园',
  habitatLabel: '翠绿竹林',
  description: '圆滚滚的大熊猫正在翠绿竹林里犯迷糊！快用新奇好玩的互动方式逗它开心，和滚滚一起翻跟头吧。',
  previewImage: '/assets/photos/panda.webp',
  successPhoto: '/assets/photos/panda.webp',
  previewFallbackAccent: '#15803D',
  actions: [
    {
      id: 'shake_bamboo',
      name: '摇竹露水',
      shortHint: '沙沙唤熊猫',
      narration: '泡泡轻轻摇晃身旁的翠绿嫩竹，晶莹的晨露和竹叶沙沙飘落，大熊猫揉揉黑眼圈好奇地抬头看过来！',
      durationMs: 3500,
      iconKey: 'bamboo',
    },
    {
      id: 'blow_bubbles',
      name: '吹彩泡泡',
      shortHint: '追逐七彩泡',
      narration: '泡泡举起彩虹泡泡棒吹出一大串闪亮泡泡，大熊猫摇摇晃晃伸出毛茸茸的熊掌扑向泡泡，乐得直拍圆肚皮！',
      durationMs: 3700,
      iconKey: 'bubbles',
    },
    {
      id: 'roll_barrel',
      name: '滚木打滚',
      shortHint: '咕噜翻跟头',
      narration: '泡泡笑着推起草地上的竹制滚筒，大熊猫立刻团成黑白毛球「咕噜噜」连翻跟头，玩得不亦乐乎！',
      durationMs: 3900,
      iconKey: 'barrel',
    },
  ],
  correctSequence: ['shake_bamboo', 'blow_bubbles', 'roll_barrel'],
  successScene: 'bubble_panda_party',
  failureScene: 'panda_failure',
  successMessage: '太棒了！泡泡和大熊猫在竹林里玩成一片！',
  successSubtext: '阳光穿透翠绿竹林，漫天七彩泡泡闪烁，圆滚滚的大熊猫在泡泡身旁开心欢呼打滚！',
  failureTitle: '大熊猫还在犯迷糊呢',
  failureMessage: '大熊猫挠了挠圆圆的脑袋一屁股坐回草地，再想想先唤醒它、再逗乐它、最后一起打滚的顺序吧！',
  encyclopedia: {
    species: '大熊猫（国宝滚滚）',
    habitat: '云雾缭绕的温润高山竹林',
    favoriteFood: '鲜嫩箭竹、竹笋与清甜苹果',
    funFacts: [
      '大熊猫虽然长得胖乎乎的，却是天生的“翻跟头高手”，开心时会顺着草坡咕噜噜打滚！',
      '大熊猫的腕骨里长有一根神奇的“伪拇指”，能像人类一样稳稳握住竹竿和玩具。',
      '飘浮的七彩泡泡和沙沙作响的竹叶，最能激起好奇滚滚的玩心。',
    ],
    friendshipTip: '先轻摇嫩竹落下晨露叫醒滚滚，再吹出七彩泡泡逗它开心，最后滚木打滚一起欢闹！',
  },
};

export const ELEPHANT_CONFIG: AnimalConfig = {
  id: 'elephant',
  name: '大象草原',
  subtitle: '金色阳光非洲草原',
  habitatLabel: '金色草原',
  description: '一只温厚爱笑的大象在金合欢树下摇晃着长鼻子！试试用别出心裁的草原互动让它为你喷出彩虹泉吧。',
  previewImage: '/assets/photos/elephant.webp',
  successPhoto: '/assets/photos/elephant.webp',
  previewFallbackAccent: '#D97706',
  actions: [
    {
      id: 'ring_bell',
      name: '摇铜铃铛',
      shortHint: '清脆唤大象',
      narration: '泡泡轻轻摇响金灿灿的草原小铜铃，清脆的叮当声随风飘扬，大象立刻扇动蒲扇般的大耳朵迈步走近！',
      durationMs: 3500,
      iconKey: 'bell',
    },
    {
      id: 'mud_spa',
      name: '拍泥巴浴',
      shortHint: '清凉防晒SPA',
      narration: '泡泡舀起清凉细腻的泥浆水为大象做草原防晒泥巴SPA，大象舒服地眯起眼睛，甩着长鼻子直呼痛快！',
      durationMs: 3600,
      iconKey: 'mud',
    },
    {
      id: 'water_rainbow',
      name: '鼻喷彩虹',
      shortHint: '阳光彩虹泉',
      narration: '泡泡举起彩虹小花洒发出信号，大象吸足池水高高扬起长鼻，在金色阳光下喷出一道绚丽的彩虹水柱！',
      durationMs: 4000,
      iconKey: 'rainbow',
    },
  ],
  correctSequence: ['ring_bell', 'mud_spa', 'water_rainbow'],
  successScene: 'bubble_elephant_rainbow',
  failureScene: 'elephant_failure',
  successMessage: '太棒了！大象为泡泡喷出了最美的彩虹泉！',
  successSubtext: '在金色阳光草原上，大象扬起长鼻子喷洒出璀璨彩虹水花，泡泡在彩虹下开心跳跃！',
  failureTitle: '大象轻轻晃了晃长鼻子',
  failureMessage: '大象温柔地拍了拍大耳朵，好像还没准备好喷彩虹呢。想想看先呼唤、再做SPA放松、最后喷水的顺序吧！',
  encyclopedia: {
    species: '非洲草原象',
    habitat: '广袤温暖的金合欢树草原与水潭边',
    favoriteFood: '嫩树叶、金合欢果与甘甜牧草',
    funFacts: [
      '泥巴浴是大象最爱的天然“防晒霜”，既能降温防晒，又能保护厚厚的皮肤不受蚊虫叮咬！',
      '大象的长鼻子非常灵巧，既能卷起小小的果子，又能一次吸起好多清水喷出壮观水花。',
      '大象的听觉超级敏锐，清脆悦耳的铜铃声能让它心情愉悦地循声而来。',
    ],
    friendshipTip: '先摇响草原铜铃友好呼唤，再帮它拍个清凉泥巴SPA，最后邀请它长鼻喷出彩虹泉！',
  },
};

export const BEAR_CONFIG: AnimalConfig = {
  id: 'bear',
  name: '熊熊出没',
  subtitle: '极地冰雪馆 · 冰川剧场',
  habitatLabel: '极地冰雪馆',
  description: '毛茸茸的大北极熊正在晶莹剔透的冰川舞台上向泡泡挥手！穿上防寒雪服，用奇妙的极地互动赢得它的拥抱吧。',
  previewImage: '/assets/photos/bear.webp',
  successPhoto: '/assets/photos/bear.webp',
  previewFallbackAccent: '#0284C7',
  actions: [
    {
      id: 'tie_scarf',
      name: '系蓝围巾',
      shortHint: '送上暖围巾',
      narration: '泡泡捧出一条印着可爱脚印的蓝色针织围巾递给北极熊系上，北极熊美滋滋地转了一圈展示漂亮新围巾！',
      durationMs: 3600,
      iconKey: 'scarf',
    },
    {
      id: 'snowball_toss',
      name: '抛滚雪球',
      shortHint: '杂技接雪球',
      narration: '泡泡团起一个圆溜溜的蓬松大雪球轻轻抛向空中，北极熊稳稳接住还用鼻尖顶着转圈，逗得泡泡哈哈大笑！',
      durationMs: 3700,
      iconKey: 'snowball',
    },
    {
      id: 'ice_drum',
      name: '敲冰块鼓',
      shortHint: '极地摇摆舞',
      narration: '泡泡拿起小木槌敲响晶莹的极地冰块鼓，叮咚清脆的节奏响起，北极熊站起身挥舞双掌跳起摇摆舞！',
      durationMs: 3900,
      iconKey: 'drum',
    },
  ],
  correctSequence: ['tie_scarf', 'snowball_toss', 'ice_drum'],
  successScene: 'bubble_polar_bear_dance',
  failureScene: 'bear_failure',
  successMessage: '太棒了！泡泡和北极熊在冰川舞台开心共舞！',
  successSubtext: '戴着蓝色脚印围巾的北极熊高举毛茸茸的大熊掌，和穿着蓝白雪服的泡泡在漫天雪花中欢呼！',
  failureTitle: '北极熊歪头挠了挠耳朵',
  failureMessage: '北极熊拍了拍肚皮有些疑惑，想想看先送暖心礼物、再抛雪球热身、最后敲鼓共舞的顺序吧！',
  encyclopedia: {
    species: '北极熊（极地雪白大力士）',
    habitat: '晶莹壮丽的北极冰川与冰海沿岸',
    favoriteFood: '极地鲜鱼与海藻冰果',
    funFacts: [
      '北极熊厚厚的白毛其实是中空透明的，能把阳光牢牢锁住保暖，所以不怕冰雪严寒！',
      '北极熊的大掌像天然雪地靴一样宽大防滑，玩抛接雪球和在冰上跳舞都稳稳当当。',
      '用晶莹的冰块当鼓敲击，会发出像风铃一样清澈悦耳的极地乐音！',
    ],
    friendshipTip: '先为北极熊系上蓝色脚印围巾，再抛滚雪球逗趣互动，最后敲响冰块鼓一起欢快起舞！',
  },
};

export const WOLF_CONFIG: AnimalConfig = {
  id: 'wolf',
  name: '雪地狼王',
  subtitle: '极地冰雪馆 · 冰原雪谷',
  habitatLabel: '极地冰雪馆',
  description: '威风凛凛又毛茸茸的雪地狼王正伫立在雪原尽头！用勇敢而温暖的特别方式与它结盟，驾着木雪橇飞驰吧。',
  previewImage: '/assets/photos/wolf.webp',
  successPhoto: '/assets/photos/wolf.webp',
  previewFallbackAccent: '#4F46E5',
  actions: [
    {
      id: 'light_lantern',
      name: '点雪提灯',
      shortHint: '温暖微光引路',
      narration: '泡泡点亮一盏暖黄色的雪地小提灯轻轻晃动，温柔的灯光照亮雪原，雪地狼王竖起耳朵好奇地迈步靠近！',
      durationMs: 3600,
      iconKey: 'lantern',
    },
    {
      id: 'howl_duet',
      name: '呜嗷对唱',
      shortHint: '伙伴暗号回响',
      narration: '泡泡双手拢在嘴边发出俏皮的「呜嗷～」呼唤，雪地狼王仰起雪白脖颈温柔回唱，大尾巴开心地摇成小风车！',
      durationMs: 3700,
      iconKey: 'howl',
    },
    {
      id: 'pull_sled',
      name: '驾雪橇冲',
      shortHint: '雪原风驰电掣',
      narration: '泡泡跳上挂着暖灯的木质雪橇轻拉缰绳，雪地狼王精神抖擞套上雪橇背带，扬起漫天晶莹雪雾向前飞驰！',
      durationMs: 4000,
      iconKey: 'sled',
    },
  ],
  correctSequence: ['light_lantern', 'howl_duet', 'pull_sled'],
  successScene: 'bubble_wolf_sled_dash',
  failureScene: 'wolf_failure',
  successMessage: '太棒了！泡泡驾着雪橇和雪地狼王雪原飞驰！',
  successSubtext: '在蔚蓝冰川雪谷间，温暖提灯照耀木雪橇，帅气的雪地狼王带着泡泡迎风疾驰、雪花飞扬！',
  failureTitle: '雪地狼王还在观察泡泡呢',
  failureMessage: '雪地狼王警觉地晃了晃毛茸茸的大尾巴。想想看，先点亮暖灯示好、再对唱暗号、最后驾雪橇出发吧！',
  encyclopedia: {
    species: '北极雪狼（雪原守护者）',
    habitat: '阳光闪耀的极地雪原与蓝冰峡谷',
    favoriteFood: '极地鲜肉干与能量肉条',
    funFacts: [
      '雪狼是极地里最讲义气、最重默契的伙伴，会用清越的“呜嗷”合唱来确认彼此的友谊！',
      '雪狼双层蓬松的银白皮毛能抵御零下几十度的寒风，奔跑时像一团轻盈的雪云。',
      '在漫天白雪中，一盏暖黄色的小提灯总能带来温暖、方向与信任感。',
    ],
    friendshipTip: '先点亮温暖雪地提灯吸引它靠近，再发出「呜嗷」暗号默契对唱，最后坐上雪橇一起飞驰！',
  },
};

export const ANIMALS: Record<AnimalId, AnimalConfig> = {
  horse: HORSE_CONFIG,
  peacock: PEACOCK_CONFIG,
  whale: WHALE_CONFIG,
  dolphin: DOLPHIN_CONFIG,
  panda: PANDA_CONFIG,
  elephant: ELEPHANT_CONFIG,
  bear: BEAR_CONFIG,
  wolf: WOLF_CONFIG,
};

export const ANIMAL_LIST: AnimalConfig[] = [
  HORSE_CONFIG,
  PEACOCK_CONFIG,
  WHALE_CONFIG,
  DOLPHIN_CONFIG,
  PANDA_CONFIG,
  ELEPHANT_CONFIG,
  BEAR_CONFIG,
  WOLF_CONFIG,
];
