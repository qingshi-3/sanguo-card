import {
  AffixDef,
  CampaignId,
  CampaignZoneDef,
  CardTemplate,
  CraftTier,
  Dynasty,
  FrameSkinDef,
  FrameSkinId,
  PackDefinition,
  PackId,
  RareTitleDef,
  Rarity,
} from '../types';

export const DYNASTY_META: Record<
  Dynasty,
  { name: string; seal: string; color: string; bg: string }
> = {
  sanguo: { name: '三国', seal: '汉', color: '#e6be6c', bg: '#7a2319' },
  qinhan: { name: '秦汉', seal: '秦', color: '#f3d078', bg: '#4e1d16' },
  tang: { name: '盛唐', seal: '唐', color: '#8ad8ce', bg: '#1c4d4a' },
  myth: { name: '山海神话', seal: '神', color: '#ffb566', bg: '#8a2b14' },
  north: { name: '巾帼传奇', seal: '烈', color: '#f0a69e', bg: '#6e2024' },
};

export const RARITY_META: Record<
  Rarity,
  { label: string; short: string; color: string; glow: string; powerMult: number }
> = {
  R: { label: '珍品 · 良将', short: '珍', color: '#78b8ad', glow: 'rgba(92, 168, 154, 0.4)', powerMult: 1.15 },
  SR: { label: '绝品 · 豪杰', short: '绝', color: '#d7a959', glow: 'rgba(215, 169, 89, 0.55)', powerMult: 1.9 },
  SSR: { label: '传世 · 神品', short: '神', color: '#e85b42', glow: 'rgba(232, 91, 66, 0.72)', powerMult: 3.4 },
};

export const CRAFT_META: Record<
  CraftTier,
  {
    name: string;
    shortName: string;
    valueMult: number;
    statMult: number;
    color: string;
    frameImg: string;
    desc: string;
  }
> = {
  0: {
    name: '冷银细丝',
    shortName: '冷银',
    valueMult: 1.0,
    statMult: 1.0,
    color: '#c8cdd6',
    frameImg: './assets/ui/frame_bronze.png',
    desc: '95% 全画幅冷银建筑细丝，克制通透',
  },
  1: {
    name: '香槟金丝',
    shortName: '香槟金',
    valueMult: 1.9,
    statMult: 1.28,
    color: '#e5c88a',
    frameImg: './assets/ui/frame_jade.png',
    desc: '拉丝香槟金双阶榫卯折角，镜面轻反光',
  },
  2: {
    name: '冰玉螺钿',
    shortName: '螺钿',
    valueMult: 3.8,
    statMult: 1.68,
    color: '#82ddd0',
    frameImg: './assets/ui/frame_jade.png',
    desc: '青金螺钿流光丝线、制表微刻与 3D 景深',
  },
  3: {
    name: '赤金篆印',
    shortName: '鎏金',
    valueMult: 8.6,
    statMult: 2.35,
    color: '#f3cb72',
    frameImg: './assets/ui/frame_imperial.png',
    desc: '24K 赤金复轨窗棂、半透朝代大篆水印与金尘',
  },
  4: {
    name: '黑金错金全息',
    shortName: '错金全息',
    valueMult: 25.0,
    statMult: 3.7,
    color: '#ffab85',
    frameImg: './assets/ui/frame_imperial.png',
    desc: '万里挑一黑金虹彩全息错金线，附独立限量钢印号',
  },
};

export const GRADE_META: Record<
  number,
  { label: string; seal: string; cnScore: string; mult: number; color: string }
> = {
  6: { label: '陆分 · 良材', seal: '丙', cnScore: '陆', mult: 0.88, color: '#a89f92' },
  7: { label: '柒分 · 精品', seal: '乙', cnScore: '柒', mult: 1.05, color: '#78b8ad' },
  8: { label: '捌分 · 珍藏', seal: '甲', cnScore: '捌', mult: 1.45, color: '#86c5d8' },
  9: { label: '玖分 · 御赏', seal: '御', cnScore: '玖', mult: 2.35, color: '#f0be59' },
  10: { label: '拾分 · 传国玉玺', seal: '玺', cnScore: '拾', mult: 5.0, color: '#eb4d3d' },
};

/* ==================== 随机词条池（凡/金/朱砂神话三阶） ==================== */
export const AFFIX_POOL: AffixDef[] = [
  { id: 'ink_valor', name: '锐不可当', tier: 'ink', desc: '武勇与破关战力 +18%', mightBonus: 0.18 },
  { id: 'ink_wisdom', name: '竹林清谈', tier: 'ink', desc: '智谋挂机效率 +18%', intellectBonus: 0.18 },
  { id: 'ink_steward', name: '治世理政', tier: 'ink', desc: '政务铜钱产出 +20%', politicsBonus: 0.2 },
  { id: 'ink_collect', name: '古玩雅藏', tier: 'ink', desc: '藏馆身价估值 +25%', valueBonus: 0.25 },

  { id: 'gold_mount', name: '名家装裱', tier: 'gold', desc: '展柜挂机印钞 +38%', hallGoldBonus: 0.38 },
  { id: 'gold_speed', name: '八百里加急', tier: 'gold', desc: '战区挂机出包加速 +28%', packSpeedBonus: 0.28 },
  { id: 'gold_soul', name: '英魂长存', tier: 'gold', desc: '战区将魂获取 +35%', soulBonus: 0.35 },
  { id: 'gold_rare', name: '千金难求', tier: 'gold', desc: '身价 +45% · 行情额外溢价 +40%', valueBonus: 0.45, trendExtraBonus: 0.4 },
  { id: 'gold_poetry', name: '诗剑双绝', tier: 'gold', desc: '武勇与智谋同时 +26%', mightBonus: 0.26, intellectBonus: 0.26 },

  { id: 'myth_seal', name: '御笔题跋', tier: 'mythic', desc: '身价暴涨 +95% · 展柜收益 +45%', valueBonus: 0.95, hallGoldBonus: 0.45 },
  { id: 'myth_mandate', name: '天命所归', tier: 'mythic', desc: '全三维 +32% · 身价 +75%', mightBonus: 0.32, intellectBonus: 0.32, politicsBonus: 0.32, valueBonus: 0.75 },
  { id: 'myth_unmatched', name: '破军无双', tier: 'mythic', desc: '武勇 +52% · 产包加速 +25%', mightBonus: 0.52, packSpeedBonus: 0.25 },
];

export const AFFIX_BY_ID: Record<string, AffixDef> = Object.fromEntries(
  AFFIX_POOL.map((a) => [a.id, a])
);

/* ==================== 稀有觉醒称号池 ==================== */
export const RARE_TITLE_POOL: RareTitleDef[] = [
  { id: 'emperor_star', name: '天命帝星', desc: '身价 +65% · 三维 +22%', valueBonus: 0.65, statBonus: 0.22, color: '#f5c762' },
  { id: 'eternal_verse', name: '千古绝唱', desc: '展柜印钞 +55% · 身价 +45%', valueBonus: 0.45, hallBonus: 0.55, color: '#7bd8c8' },
  { id: 'state_pillar', name: '镇国柱石', desc: '全战区产包 +26% · 三维 +20%', valueBonus: 0.4, statBonus: 0.2, packSpeedBonus: 0.26, color: '#f09e54' },
  { id: 'peerless_hero', name: '国士无双', desc: '三维 +30% · 身价 +50%', valueBonus: 0.5, statBonus: 0.3, color: '#eb5e48' },
  { id: 'sole_heirloom', name: '传世孤本', desc: '身价暴涨 +115%', valueBonus: 1.15, color: '#ff8a6b' },
];

export const RARE_TITLE_BY_ID: Record<string, RareTitleDef> = Object.fromEntries(
  RARE_TITLE_POOL.map((t) => [t.id, t])
);

/* ==================== 6 款新国潮可收集卡框皮肤（解锁无限复用 · 叠加工艺流光） ==================== */
export const FRAME_SKIN_DEFINITIONS: FrameSkinDef[] = [
  {
    id: 'filament',
    name: '极简金丝·建筑窗棂',
    subtitle: '默认典雅 · 宋式榫卯',
    rarity: 'R',
    rarityLabel: '经典',
    accentColor: '#d8b46a',
    valueBonus: 0,
    hallBonus: 0,
    unlockHint: '初始自带 · 无限复用',
    desc: '95% 全画幅通透，不对称极细拉丝金属边与宋代榫卯折角，百搭耐看',
    recommendedHeroId: 'zhaoyun',
  },
  {
    id: 'inkblade',
    name: '墨韵飞白·水墨锋芒',
    subtitle: '绝品武侠 · 银墨剑锋',
    rarity: 'SR',
    rarityLabel: '绝品',
    accentColor: '#e2e6ee',
    valueBonus: 0.18,
    hallBonus: 0.15,
    unlockCostGold: 1600,
    unlockHint: '铜钱 1,600 / 开包彩蛋 / 秘藏框匣',
    desc: '冷银剑锋斜切边线配边缘书法飞白扫墨与朱砂墨点，武侠与神话极酷绝配',
    recommendedHeroId: 'lvbu',
  },
  {
    id: 'celadon',
    name: '宋瓷冰裂·天青玉釉',
    subtitle: '绝品雅藏 · 汝窑金缮',
    rarity: 'SR',
    rarityLabel: '绝品',
    accentColor: '#7bd4c7',
    valueBonus: 0.22,
    hallBonus: 0.25,
    unlockCostGold: 3200,
    unlockHint: '铜钱 3,200 / 开包彩蛋 / 秘藏框匣',
    desc: '清冷天青玻璃细边、极细金缮冰裂微纹与宋式海棠微弧角，清雅通透',
    recommendedHeroId: 'libai',
  },
  {
    id: 'celestial',
    name: '太虚星轨·钦天监罗盘',
    subtitle: '绝品星象 · 二十八宿',
    rarity: 'SR',
    rarityLabel: '珍稀',
    accentColor: '#b9c8f0',
    valueBonus: 0.26,
    hallBonus: 0.2,
    unlockCostSoul: 260,
    unlockHint: '将魂 260 / 开包彩蛋 / 秘藏框匣',
    desc: '极细浑天仪星轨弧线、二十八宿精密分度微刻与星宿连线，神秘高定',
    recommendedHeroId: 'zhugeliang',
  },
  {
    id: 'palace',
    name: '故宫朱漆·现代藻井',
    subtitle: '传世尊贵 · 剔红鎏金',
    rarity: 'SSR',
    rarityLabel: '传世',
    accentColor: '#d9483b',
    valueBonus: 0.32,
    hallBonus: 0.3,
    unlockCostGold: 6800,
    unlockHint: '铜钱 6,800 / 图鉴里程碑 / 秘藏框匣',
    desc: '克制故宫正朱砂细线、四隅几何抽象藻井八角微饰与顶中帝王如意标尺',
    recommendedHeroId: 'qinshihuang',
  },
  {
    id: 'ember',
    name: '熔金玄火·黑曜裂纹',
    subtitle: '传世战意 · 熔岩错金',
    rarity: 'SSR',
    rarityLabel: '传世',
    accentColor: '#f29246',
    valueBonus: 0.38,
    hallBonus: 0.28,
    unlockCostGold: 9800,
    unlockHint: '铜钱 9,800 / 首破镇关Boss / 秘藏框匣',
    desc: '黑曜石锋刃角饰与角落透出熔金炽焰裂隙细丝，战神与齐天大圣专属气场',
    recommendedHeroId: 'sunwukong',
  },
];

export const FRAME_SKIN_BY_ID: Record<FrameSkinId, FrameSkinDef> = Object.fromEntries(
  FRAME_SKIN_DEFINITIONS.map((f) => [f.id, f])
) as Record<FrameSkinId, FrameSkinDef>;

/* ==================== 12 位中华传奇全明星人物（零杂兵！） ==================== */
export const CARD_TEMPLATES: CardTemplate[] = [
  // === 第二卷 · 华夏神韵（秦汉 · 盛唐 · 神话 · 巾帼）===
  {
    id: 'qinshihuang',
    name: '秦始皇',
    courtesy: '嬴政',
    title: '千古一帝',
    rarity: 'SSR',
    dynasty: 'qinhan',
    series: 's2',
    image: './assets/cards/qinshihuang.jpg',
    accentColor: '#e8b64d',
    stats: { might: 92, intellect: 95, politics: 100 },
    baseValue: 2300,
    quote: '受命于天，既寿永昌，六合之内皆为王土。',
    skillName: '书同文轨',
    skillDesc: '政务满值，坐镇官渡与展柜收益额外 +35%',
  },
  {
    id: 'sunwukong',
    name: '孙悟空',
    courtesy: '齐天',
    title: '齐天大圣',
    rarity: 'SSR',
    dynasty: 'myth',
    series: 's2',
    image: './assets/cards/sunwukong.jpg',
    accentColor: '#ff6938',
    stats: { might: 100, intellect: 88, politics: 52 },
    baseValue: 2400,
    quote: '金箍棒起震凌霄，踏碎南天不问仙！',
    skillName: '大闹天宫',
    skillDesc: '武勇登极，虎牢战区产包与破关战力 +40%',
  },
  {
    id: 'libai',
    name: '李白',
    courtesy: '太白',
    title: '青莲诗仙',
    rarity: 'SSR',
    dynasty: 'tang',
    series: 's2',
    image: './assets/cards/libai.jpg',
    accentColor: '#6ad2c8',
    stats: { might: 86, intellect: 99, politics: 82 },
    baseValue: 2200,
    quote: '十步杀一人，千里不留行，长风破浪会有时。',
    skillName: '绣口一吐',
    skillDesc: '赤壁智谋产出与藏馆声望双加成 +32%',
  },
  {
    id: 'huamulan',
    name: '花木兰',
    courtesy: '巾帼',
    title: '护国骁将',
    rarity: 'R',
    dynasty: 'north',
    series: 's2',
    image: './assets/cards/huamulan.jpg',
    accentColor: '#e06356',
    stats: { might: 87, intellect: 78, politics: 74 },
    baseValue: 420,
    quote: '万里赴戎机，关山度若飞，谁说女子不如男！',
    skillName: '朔气金柝',
    skillDesc: '三项均衡的巾帼良将，前期全战区万金油',
  },

  // === 第一卷 · 三国群英（8 位全名将，无杂兵）===
  {
    id: 'lvbu',
    name: '吕布',
    courtesy: '奉先',
    title: '无双飞将',
    rarity: 'SSR',
    dynasty: 'sanguo',
    series: 's1',
    image: './assets/cards/lvbu.jpg',
    accentColor: '#e8513c',
    stats: { might: 99, intellect: 48, politics: 40 },
    baseValue: 1850,
    quote: '人中吕布，马中赤兔，天下谁敢接吾一戟！',
    skillName: '无双焚天',
    skillDesc: '虎牢战区挂机与破关战力额外 +35%',
  },
  {
    id: 'guanyu',
    name: '关羽',
    courtesy: '云长',
    title: '武圣青龙',
    rarity: 'SSR',
    dynasty: 'sanguo',
    series: 's1',
    image: './assets/cards/guanyu.jpg',
    accentColor: '#3db88b',
    stats: { might: 96, intellect: 80, politics: 70 },
    baseValue: 1750,
    quote: '玉可碎而不可改其白，青龙所指，敌胆皆寒。',
    skillName: '威震华夏',
    skillDesc: '展柜镇馆声望产出 +28%，全战区武勇加持',
  },
  {
    id: 'zhugeliang',
    name: '诸葛亮',
    courtesy: '孔明',
    title: '卧龙星主',
    rarity: 'SSR',
    dynasty: 'sanguo',
    series: 's1',
    image: './assets/cards/zhugeliang.jpg',
    accentColor: '#66bad4',
    stats: { might: 50, intellect: 99, politics: 98 },
    baseValue: 1880,
    quote: '羽扇轻挥借东风，八阵星河定乾坤。',
    skillName: '奇门神算',
    skillDesc: '赤壁与官渡双战区产出效率 +30%',
  },
  {
    id: 'zhouyu',
    name: '周瑜',
    courtesy: '公瑾',
    title: '赤壁火神',
    rarity: 'SR',
    dynasty: 'sanguo',
    series: 's1',
    image: './assets/cards/zhouyu.jpg',
    accentColor: '#eb6c3d',
    stats: { might: 82, intellect: 96, politics: 86 },
    baseValue: 960,
    quote: '谈笑间，樯橹灰飞烟灭！',
    skillName: '火烧赤壁',
    skillDesc: '赤壁战区精裱卷与高阶包产速 +36%',
  },
  {
    id: 'diaochan',
    name: '貂蝉',
    courtesy: '闭月',
    title: '绝代芳华',
    rarity: 'SR',
    dynasty: 'sanguo',
    series: 's1',
    image: './assets/cards/diaochan.jpg',
    accentColor: '#e0758c',
    stats: { might: 58, intellect: 89, politics: 93 },
    baseValue: 1020,
    quote: '月落星沉舞红袖，连环一计倾霸图。',
    skillName: '闭月倾城',
    skillDesc: '陈列多宝阁时，藏馆全局铜钱收益 +35%',
  },
  {
    id: 'caocao',
    name: '曹操',
    courtesy: '孟德',
    title: '魏武枭雄',
    rarity: 'SR',
    dynasty: 'sanguo',
    series: 's1',
    image: './assets/cards/caocao.jpg',
    accentColor: '#b58d4c',
    stats: { might: 80, intellect: 93, politics: 96 },
    baseValue: 940,
    quote: '周公吐哺，天下归心。',
    skillName: '挟天子令',
    skillDesc: '官渡军屯政务收益与展柜铜钱显著提升',
  },
  {
    id: 'zhaoyun',
    name: '赵云',
    courtesy: '子龙',
    title: '常胜龙胆',
    rarity: 'R',
    dynasty: 'sanguo',
    series: 's1',
    image: './assets/cards/zhaoyun.jpg',
    accentColor: '#82c8d8',
    stats: { might: 93, intellect: 80, politics: 72 },
    baseValue: 440,
    quote: '长坂坡前七进出，浑身是胆护孤主！',
    skillName: '龙胆破围',
    skillDesc: '极易入手的高武常胜名将，前期破关核心',
  },
  {
    id: 'zhangfei',
    name: '张飞',
    courtesy: '翼德',
    title: '燕人猛将',
    rarity: 'R',
    dynasty: 'sanguo',
    series: 's1',
    image: './assets/cards/zhangfei.jpg',
    accentColor: '#de8c42',
    stats: { might: 95, intellect: 54, politics: 48 },
    baseValue: 410,
    quote: '燕人张翼德在此，谁敢与我决一死战！',
    skillName: '当阳怒雷',
    skillDesc: '虎牢雄关挂机产包加速 +25%',
  },
];

export const TEMPLATE_BY_ID: Record<string, CardTemplate> = Object.fromEntries(
  CARD_TEMPLATES.map((t) => [t.id, t])
);

export const PACK_DEFINITIONS: PackDefinition[] = [
  {
    id: 'bronze',
    name: '群英锦囊包',
    subtitle: '第一卷 · 三国群英全名将',
    costGold: 280,
    cardsPerPack: 3,
    image: './assets/packs/pack_bronze.png',
    seriesPool: ['s1'],
    unlockReputation: 0,
    rarityWeights: { R: 58, SR: 30, SSR: 12 },
    craftWeights: { 0: 62, 1: 25, 2: 9.5, 3: 2.9, 4: 0.6 },
    gradeWeights: { 6: 18, 7: 42, 8: 26, 9: 11, 10: 3 },
    badgeText: '开荒必选',
  },
  {
    id: 'royal',
    name: '华夏风华包',
    subtitle: '全卷 · 秦汉盛唐与三国齐聚',
    costGold: 1680,
    cardsPerPack: 4,
    image: './assets/packs/pack_royal.png',
    seriesPool: ['s1', 's2'],
    unlockReputation: 0,
    rarityWeights: { R: 30, SR: 46, SSR: 24 },
    craftWeights: { 0: 26, 1: 35, 2: 24, 3: 12, 4: 3 },
    gradeWeights: { 6: 8, 7: 26, 8: 36, 9: 22, 10: 8 },
    badgeText: '跨朝代高爆',
  },
  {
    id: 'imperial',
    name: '传国玉玺秘宝包',
    subtitle: '全卷至尊 · 神品、神话词条与错金全息',
    costGold: 8800,
    cardsPerPack: 5,
    image: './assets/packs/pack_imperial.png',
    seriesPool: ['s1', 's2'],
    unlockReputation: 0,
    rarityWeights: { R: 10, SR: 42, SSR: 48 },
    craftWeights: { 0: 6, 1: 20, 2: 33, 3: 29, 4: 12 },
    gradeWeights: { 6: 2, 7: 11, 8: 30, 9: 37, 10: 20 },
    badgeText: '全息神品 12%',
  },
];

export const PACK_BY_ID: Record<PackId, PackDefinition> = Object.fromEntries(
  PACK_DEFINITIONS.map((p) => [p.id, p])
) as Record<PackId, PackDefinition>;

export const CAMPAIGN_ZONES: CampaignZoneDef[] = [
  {
    id: 'hulao',
    name: '虎牢雄关',
    subtitle: '武勇攻坚 · 离线源源不断产名将卡包',
    primaryStat: 'might',
    statLabel: '武勇',
    rewardLabel: '群英/华夏卡包 + 将魂',
    bossName: '齐天大圣',
    bossTitle: '镇关绝世战神',
    bossTemplateId: 'sunwukong',
    baseBossPower: 250,
    baseGoldPerMin: 42,
    baseSoulPerMin: 14,
    packRewardId: 'bronze',
    packMinutesBase: 4.5,
    accentColor: '#e85b42',
  },
  {
    id: 'guandu',
    name: '咸阳军屯',
    subtitle: '政务生财 · 离线海量产铜钱与升星将魂',
    primaryStat: 'politics',
    statLabel: '政务',
    rewardLabel: '海量铜钱 + 将魂',
    bossName: '千古一帝',
    bossTitle: '咸阳御守帝星',
    bossTemplateId: 'qinshihuang',
    baseBossPower: 290,
    baseGoldPerMin: 110,
    baseSoulPerMin: 18,
    packRewardId: 'bronze',
    packMinutesBase: 8.5,
    accentColor: '#e8b64d',
  },
  {
    id: 'chibi',
    name: '赤壁诗台',
    subtitle: '智谋鉴宝 · 离线产精裱卷与高阶华夏包',
    primaryStat: 'intellect',
    statLabel: '智谋',
    rewardLabel: '精裱卷 + 华夏风华包',
    bossName: '青莲诗仙',
    bossTitle: '江月剑仙宗师',
    bossTemplateId: 'libai',
    baseBossPower: 360,
    baseGoldPerMin: 64,
    baseSoulPerMin: 20,
    packRewardId: 'royal',
    packMinutesBase: 13.5,
    scrollMinutesBase: 7.0,
    accentColor: '#6ec4b6',
  },
];

export const CAMPAIGN_BY_ID: Record<CampaignId, CampaignZoneDef> = Object.fromEntries(
  CAMPAIGN_ZONES.map((z) => [z.id, z])
) as Record<CampaignId, CampaignZoneDef>;

export const CODEX_MILESTONES = [
  { id: 'collect_4', title: '初聚群星', reqCount: 4, bonusLabel: '全馆挂机收益 +15%', rewardGold: 1500, rewardScrolls: 2 },
  { id: 'collect_8', title: '风华九州', reqCount: 8, bonusLabel: '全馆挂机收益 +35%', rewardGold: 5200, rewardScrolls: 4 },
  { id: 'collect_12', title: '华夏大一统', reqCount: 12, bonusLabel: '全馆收益 +60% · 神品爆率提升', rewardGold: 22000, rewardScrolls: 8 },
];
