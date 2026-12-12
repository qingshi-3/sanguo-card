export type Rarity = 'R' | 'SR' | 'SSR';

export type Dynasty = 'sanguo' | 'qinhan' | 'tang' | 'myth' | 'north';

/**
 * 0: 素宣墨稿 | 1: 工笔重彩 | 2: 灵动景深 | 3: 御制鎏金 | 4: 螺钿全息
 */
export type CraftTier = 0 | 1 | 2 | 3 | 4;

export type CardSeriesId = 's1' | 's2';

export type PackId = 'bronze' | 'royal' | 'imperial';

export type CampaignId = 'hulao' | 'guandu' | 'chibi';

export type StatKey = 'might' | 'intellect' | 'politics';

export type TabId = 'summon' | 'hall' | 'appraise' | 'campaign' | 'codex';

export type FrameSkinId =
  | 'filament'
  | 'inkblade'
  | 'celadon'
  | 'celestial'
  | 'palace'
  | 'ember';

export interface FrameSkinDef {
  id: FrameSkinId;
  name: string;
  subtitle: string;
  rarity: Rarity;
  rarityLabel: string;
  accentColor: string;
  valueBonus: number;       // 轻度估值加成，如 0.18 => +18%
  hallBonus: number;        // 轻度展柜收益加成，如 0.15 => +15%
  unlockCostGold?: number;  // 铜钱定向解锁价
  unlockCostSoul?: number;  // 将魂定向解锁价
  unlockHint: string;
  desc: string;
  recommendedHeroId: string;
}

export interface FrameDropResult {
  frameId: FrameSkinId;
  isDuplicate: boolean;
  refundGold: number;
  refundScrolls: number;
}

export type AffixTier = 'ink' | 'gold' | 'mythic';

export interface AffixDef {
  id: string;
  name: string;
  tier: AffixTier;
  desc: string;
  valueBonus?: number;       // 估值加成比例，例如 0.45 => +45%
  hallGoldBonus?: number;    // 展柜印钞加成
  mightBonus?: number;       // 武勇与破关加成
  intellectBonus?: number;   // 智谋加成
  politicsBonus?: number;    // 政务加成
  packSpeedBonus?: number;   // 挂机产包加速
  soulBonus?: number;        // 将魂加成
  trendExtraBonus?: number;  // 命中行情额外溢价
}

export interface RareTitleDef {
  id: string;
  name: string;
  desc: string;
  valueBonus: number;
  hallBonus?: number;
  statBonus?: number;
  packSpeedBonus?: number;
  color: string;
}

export interface CardTemplate {
  id: string;
  name: string;
  courtesy: string;
  title: string;
  rarity: Rarity;
  dynasty: Dynasty;
  series: CardSeriesId;
  image: string;
  accentColor: string;
  stats: {
    might: number;
    intellect: number;
    politics: number;
  };
  baseValue: number;
  quote: string;
  skillName: string;
  skillDesc: string;
}

export interface OwnedCard {
  uid: string;
  templateId: string;
  craft: CraftTier;
  grade: number;            // 6 ~ 10 品相玉玺分
  stars: number;            // 1 ~ 5 升星
  affixIds: string[];       // 随机词条 (1~3 条)
  rareTitleId?: string;     // 稀有觉醒称号
  frameSkinId?: FrameSkinId;// 自由装裱卡框皮肤（默认 filament）
  serialNo?: string;        // 螺钿全息专属限量编号
  obtainedAt: number;
  locked?: boolean;
}

export interface PackDefinition {
  id: PackId;
  name: string;
  subtitle: string;
  costGold: number;
  cardsPerPack: number;
  image: string;
  seriesPool: CardSeriesId[];
  unlockReputation: number;
  rarityWeights: Record<Rarity, number>;
  craftWeights: Record<CraftTier, number>;
  gradeWeights: Record<number, number>;
  badgeText: string;
}

export interface CampaignZoneDef {
  id: CampaignId;
  name: string;
  subtitle: string;
  primaryStat: StatKey;
  statLabel: string;
  rewardLabel: string;
  bossName: string;
  bossTitle: string;
  bossTemplateId: string;
  baseBossPower: number;
  baseGoldPerMin: number;
  baseSoulPerMin: number;
  packRewardId: PackId;
  packMinutesBase: number;
  scrollMinutesBase?: number;
  accentColor: string;
}

export interface CampaignState {
  level: number;
  assignedUids: string[];
  active: boolean;
  packProgress: number;
  scrollProgress: number;
}

export interface MarketTrend {
  id: string;
  title: string;
  desc: string;
  multiplier: number;
  matchDynasty?: Dynasty;
  matchMinCraft?: CraftTier;
  matchMinGrade?: number;
  matchHasTitle?: boolean;
  expiresAt: number;
}

export interface CodexEntry {
  discovered: boolean;
  maxCraft: CraftTier;
  maxGrade: number;
  countObtained: number;
}

export interface OfflineSummary {
  elapsedSeconds: number;
  cappedSeconds: number;
  goldEarned: number;
  soulEarned: number;
  packsEarned: Partial<Record<PackId, number>>;
  scrollsEarned: number;
  claimed: boolean;
}

export interface AdStats {
  totalWatched: number;
  milestoneProgress: number;
  luckyBuffUntil: number;
  autoOpenUntil: number;
  extraSlotUntil: number;
  permanentThirdSlot: boolean;
  freeGoldPackReadyAt: number;
  freeFrameBoxReadyAt: number;
}

export interface GameState {
  version: number;
  gold: number;
  soul: number;
  scrolls: number;
  packInventory: Record<PackId, number>;
  cards: OwnedCard[];
  unlockedFrames: FrameSkinId[];
  showcaseUids: string[];
  showcaseSlots: number;
  altarLevel: number;
  appraiseLevel: number;
  campaigns: Record<CampaignId, CampaignState>;
  codex: Record<string, CodexEntry>;
  claimedMilestones: string[];
  marketTrend: MarketTrend;
  adStats: AdStats;
  stats: {
    packsOpened: number;
    cardsSold: number;
    totalGoldEarned: number;
    highestCardValue: number;
    bossDefeats: number;
  };
  soundEnabled: boolean;
  lastActiveAt: number;
  createdAt: number;
}
