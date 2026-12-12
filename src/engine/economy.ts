import {
  AFFIX_BY_ID,
  AFFIX_POOL,
  CAMPAIGN_BY_ID,
  CAMPAIGN_ZONES,
  CARD_TEMPLATES,
  CRAFT_META,
  FRAME_SKIN_BY_ID,
  FRAME_SKIN_DEFINITIONS,
  GRADE_META,
  PACK_BY_ID,
  RARE_TITLE_BY_ID,
  RARE_TITLE_POOL,
  RARITY_META,
  TEMPLATE_BY_ID,
} from '../data/cards';
import {
  AffixDef,
  CampaignId,
  CraftTier,
  FrameDropResult,
  FrameSkinDef,
  FrameSkinId,
  GameState,
  MarketTrend,
  OfflineSummary,
  OwnedCard,
  PackDefinition,
  PackId,
  Rarity,
} from '../types';

export const OFFLINE_CAP_SECONDS = 8 * 3600;
const SERIAL_PREFIXES = ['甲子', '玄龙', '御印', '赤霄', '天枢', '玉衡'];

let uidCounter = 0;
export function genUid(prefix = 'card'): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter.toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

export function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return '0';
  const abs = Math.abs(n);
  if (abs >= 1e8) return `${(n / 1e8).toFixed(2)}亿`;
  if (abs >= 1e4) return `${(n / 1e4).toFixed(1)}万`;
  return Math.floor(n).toLocaleString('zh-CN');
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}时${m}分`;
  if (m > 0) return `${m}分${sec}秒`;
  return `${sec}秒`;
}

export function getCardAffixes(card: OwnedCard): AffixDef[] {
  return (card.affixIds ?? [])
    .map((id) => AFFIX_BY_ID[id])
    .filter((a): a is AffixDef => Boolean(a));
}

export function getCardFrameSkin(card: OwnedCard): FrameSkinDef {
  return FRAME_SKIN_BY_ID[card.frameSkinId ?? 'filament'] ?? FRAME_SKIN_BY_ID.filament;
}

export function rollAffixesForCard(rarity: Rarity, craft: CraftTier, boosted = false): string[] {
  const count = Math.min(3, 1 + (rarity === 'SSR' ? 1 : 0) + (craft >= 2 ? 1 : 0));
  const chosen: string[] = [];
  const mythicChance = (craft >= 3 ? 0.24 : craft >= 1 ? 0.1 : 0.04) * (boosted ? 1.5 : 1);
  const goldChance = (craft >= 2 ? 0.5 : 0.3) * (boosted ? 1.25 : 1);

  for (let i = 0; i < count; i += 1) {
    const r = Math.random();
    const targetTier = r < mythicChance ? 'mythic' : r < mythicChance + goldChance ? 'gold' : 'ink';
    const pool = AFFIX_POOL.filter((a) => a.tier === targetTier && !chosen.includes(a.id));
    const fallback = AFFIX_POOL.filter((a) => !chosen.includes(a.id));
    const pickFrom = pool.length > 0 ? pool : fallback;
    if (pickFrom.length > 0) {
      chosen.push(pickFrom[Math.floor(Math.random() * pickFrom.length)].id);
    }
  }
  return chosen;
}

export function rollRareTitle(rarity: Rarity, craft: CraftTier, grade: number): string | undefined {
  let chance = 0.06;
  if (rarity === 'SSR') chance += 0.14;
  if (craft >= 2) chance += 0.14;
  if (craft >= 3) chance += 0.22;
  if (grade >= 9) chance += 0.16;
  if (craft === 4 || grade === 10) chance = Math.max(chance, 0.72);
  if (Math.random() < chance) {
    return RARE_TITLE_POOL[Math.floor(Math.random() * RARE_TITLE_POOL.length)].id;
  }
  return undefined;
}

export function getCardEffectiveStats(card: OwnedCard): {
  might: number;
  intellect: number;
  politics: number;
  power: number;
} {
  const tpl = TEMPLATE_BY_ID[card.templateId];
  if (!tpl) return { might: 20, intellect: 20, politics: 20, power: 60 };
  const craftMult = CRAFT_META[card.craft].statMult;
  const gradeMult = 0.86 + (card.grade - 6) * 0.14;
  const starMult = 1 + (card.stars - 1) * 0.35;
  const titleBonus = card.rareTitleId ? RARE_TITLE_BY_ID[card.rareTitleId]?.statBonus ?? 0 : 0;

  let mBonus = titleBonus;
  let iBonus = titleBonus;
  let pBonus = titleBonus;
  for (const a of getCardAffixes(card)) {
    if (a.mightBonus) mBonus += a.mightBonus;
    if (a.intellectBonus) iBonus += a.intellectBonus;
    if (a.politicsBonus) pBonus += a.politicsBonus;
  }

  const baseMult = craftMult * gradeMult * starMult;
  const might = Math.round(tpl.stats.might * baseMult * (1 + mBonus));
  const intellect = Math.round(tpl.stats.intellect * baseMult * (1 + iBonus));
  const politics = Math.round(tpl.stats.politics * baseMult * (1 + pBonus));
  const power = Math.round(
    (might + intellect + politics) * RARITY_META[tpl.rarity].powerMult * 0.55
  );
  return { might, intellect, politics, power };
}

export function getCardValuation(card: OwnedCard, trend?: MarketTrend): number {
  const tpl = TEMPLATE_BY_ID[card.templateId];
  if (!tpl) return 100;
  const craftMult = CRAFT_META[card.craft].valueMult;
  const gradeMult = GRADE_META[card.grade]?.mult ?? 1;
  const starMult = 1 + (card.stars - 1) * 0.45;

  let affixValBonus = 0;
  let extraTrendBonus = 0;
  for (const a of getCardAffixes(card)) {
    if (a.valueBonus) affixValBonus += a.valueBonus;
    if (a.trendExtraBonus) extraTrendBonus += a.trendExtraBonus;
  }
  const titleValBonus = card.rareTitleId ? RARE_TITLE_BY_ID[card.rareTitleId]?.valueBonus ?? 0 : 0;
  const frameValBonus = getCardFrameSkin(card).valueBonus;

  let val =
    tpl.baseValue *
    craftMult *
    gradeMult *
    starMult *
    (1 + affixValBonus + titleValBonus + frameValBonus);
  if (trend && isCardMatchingTrend(card, trend)) {
    val *= trend.multiplier + extraTrendBonus;
  }
  return Math.round(val);
}

export function isCardMatchingTrend(card: OwnedCard, trend: MarketTrend): boolean {
  const tpl = TEMPLATE_BY_ID[card.templateId];
  if (!tpl) return false;
  if (trend.matchDynasty && tpl.dynasty !== trend.matchDynasty) return false;
  if (trend.matchMinCraft !== undefined && card.craft < trend.matchMinCraft) return false;
  if (trend.matchMinGrade !== undefined && card.grade < trend.matchMinGrade) return false;
  if (trend.matchHasTitle && !card.rareTitleId) return false;
  return true;
}

export function getCodexBonusMultiplier(state: GameState): number {
  let bonus = 1;
  if (state.claimedMilestones.includes('collect_4')) bonus += 0.15;
  if (state.claimedMilestones.includes('collect_8')) bonus += 0.35;
  if (state.claimedMilestones.includes('collect_12')) bonus += 0.6;
  return bonus;
}

export function isLuckyBuffActive(state: GameState, now = Date.now()): boolean {
  return state.adStats.luckyBuffUntil > now;
}

export function isAutoOpenActive(state: GameState, now = Date.now()): boolean {
  return state.adStats.autoOpenUntil > now;
}

export function getMaxConcurrentCampaigns(state: GameState, now = Date.now()): number {
  if (state.adStats.permanentThirdSlot || state.adStats.extraSlotUntil > now) return 3;
  return 2;
}

export function getShowcaseGoldPerSec(state: GameState, now = Date.now()): number {
  const cardMap = new Map(state.cards.map((c) => [c.uid, c]));
  let basePerMin = 24;
  let globalHallBoost = 1;

  for (const uid of state.showcaseUids) {
    const card = cardMap.get(uid);
    if (!card) continue;
    const val = getCardValuation(card);
    let cardHallMult = 1;
    for (const a of getCardAffixes(card)) {
      if (a.hallGoldBonus) cardHallMult += a.hallGoldBonus;
    }
    if (card.rareTitleId && RARE_TITLE_BY_ID[card.rareTitleId]?.hallBonus) {
      cardHallMult += RARE_TITLE_BY_ID[card.rareTitleId].hallBonus!;
    }
    cardHallMult += getCardFrameSkin(card).hallBonus;
    basePerMin += val * 0.046 * cardHallMult;
    if (card.templateId === 'diaochan' || card.templateId === 'qinshihuang') globalHallBoost += 0.35;
    if (card.templateId === 'guanyu' || card.templateId === 'libai') globalHallBoost += 0.25;
  }

  const codexMult = getCodexBonusMultiplier(state);
  const altarMult = 1 + (state.altarLevel - 1) * 0.15;
  const luckyMult = isLuckyBuffActive(state, now) ? 2.0 : 1.0;

  return (basePerMin * globalHallBoost * codexMult * altarMult * luckyMult) / 60;
}

export function getCampaignRates(
  state: GameState,
  zoneId: CampaignId,
  now = Date.now(),
  previewUids?: string[]
): {
  goldPerMin: number;
  soulPerMin: number;
  packPerHour: number;
  scrollPerHour: number;
  fitPercent: number;
  teamPower: number;
  bossPower: number;
} {
  const def = CAMPAIGN_BY_ID[zoneId];
  const camp = state.campaigns[zoneId];
  const uids = previewUids ?? camp.assignedUids;
  const cardMap = new Map(state.cards.map((c) => [c.uid, c]));

  let statSum = 0;
  let teamPower = 0;
  let synergyMult = 1;
  let packSpeedBoost = 1;
  let soulBoost = 1;

  for (const uid of uids) {
    const card = cardMap.get(uid);
    if (!card) continue;
    const eff = getCardEffectiveStats(card);
    statSum += eff[def.primaryStat];
    teamPower += eff.power;

    for (const a of getCardAffixes(card)) {
      if (a.packSpeedBonus) packSpeedBoost += a.packSpeedBonus;
      if (a.soulBonus) soulBoost += a.soulBonus;
    }
    if (card.rareTitleId && RARE_TITLE_BY_ID[card.rareTitleId]?.packSpeedBonus) {
      packSpeedBoost += RARE_TITLE_BY_ID[card.rareTitleId].packSpeedBonus!;
    }

    if (
      zoneId === 'hulao' &&
      (card.templateId === 'sunwukong' || card.templateId === 'lvbu' || card.templateId === 'zhangfei')
    ) {
      synergyMult += 0.32;
    }
    if (
      zoneId === 'guandu' &&
      (card.templateId === 'qinshihuang' || card.templateId === 'caocao' || card.templateId === 'zhugeliang')
    ) {
      synergyMult += 0.32;
    }
    if (
      zoneId === 'chibi' &&
      (card.templateId === 'libai' || card.templateId === 'zhouyu' || card.templateId === 'zhugeliang')
    ) {
      synergyMult += 0.35;
    }
  }

  const statFactor = uids.length === 0 ? 0.35 : 0.78 + statSum / 145;
  const levelFactor = 1 + (camp.level - 1) * 0.48;
  const codexMult = getCodexBonusMultiplier(state);
  const luckyMult = isLuckyBuffActive(state, now) ? 2.0 : 1.0;
  const totalMult = statFactor * synergyMult * levelFactor * codexMult * luckyMult;

  const goldPerMin = def.baseGoldPerMin * totalMult;
  const soulPerMin = def.baseSoulPerMin * totalMult * soulBoost;
  const packPerHour = (60 / def.packMinutesBase) * Math.pow(totalMult, 0.72) * packSpeedBoost;
  const scrollPerHour = def.scrollMinutesBase
    ? (60 / def.scrollMinutesBase) * Math.pow(totalMult, 0.72)
    : 0;

  const fitPercent = Math.round(statFactor * synergyMult * 100);
  const bossPower = Math.round(def.baseBossPower * Math.pow(1.62, camp.level - 1));

  return { goldPerMin, soulPerMin, packPerHour, scrollPerHour, fitPercent, teamPower, bossPower };
}

export function getTotalRatesPerMin(state: GameState, now = Date.now()) {
  let goldPerMin = getShowcaseGoldPerSec(state, now) * 60;
  let soulPerMin = 0;
  let packPerHour = 0;

  for (const z of CAMPAIGN_ZONES) {
    if (!state.campaigns[z.id].active) continue;
    const r = getCampaignRates(state, z.id, now);
    goldPerMin += r.goldPerMin;
    soulPerMin += r.soulPerMin;
    packPerHour += r.packPerHour;
  }

  return { goldPerMin, soulPerMin, packPerHour };
}

function pickWeighted<T extends string | number>(weights: Record<T, number>): T {
  const entries = Object.entries(weights) as [string, number][];
  const total = entries.reduce((sum, [, w]) => sum + Math.max(0, w), 0);
  let r = Math.random() * total;
  for (const [k, w] of entries) {
    r -= Math.max(0, w);
    if (r <= 0) return (Number.isNaN(Number(k)) ? k : Number(k)) as T;
  }
  const last = entries[entries.length - 1][0];
  return (Number.isNaN(Number(last)) ? last : Number(last)) as T;
}

export function rollPackCards(
  packId: PackId,
  state: GameState,
  now = Date.now(),
  guaranteedHigh = false
): OwnedCard[] {
  const pack: PackDefinition = PACK_BY_ID[packId];
  const altarBoost = (state.altarLevel - 1) * 0.14;
  const luckyBoost = isLuckyBuffActive(state, now) ? 0.5 : 0;
  const codexBoost = state.claimedMilestones.includes('collect_12') ? 0.25 : 0;
  const ssrBoost = 1 + altarBoost + luckyBoost + codexBoost;

  const rarityWeights: Record<Rarity, number> = {
    R: Math.max(4, pack.rarityWeights.R / Math.sqrt(ssrBoost)),
    SR: pack.rarityWeights.SR,
    SSR: pack.rarityWeights.SSR * ssrBoost,
  };

  const craftWeights: Record<CraftTier, number> = {
    0: Math.max(2, pack.craftWeights[0] / (1 + altarBoost * 0.5)),
    1: pack.craftWeights[1],
    2: pack.craftWeights[2] * (1 + altarBoost * 0.3),
    3: pack.craftWeights[3] * (1 + altarBoost * 0.5 + luckyBoost * 0.4),
    4: pack.craftWeights[4] * (1 + altarBoost * 0.7 + luckyBoost * 0.8),
  };

  const results: OwnedCard[] = [];
  for (let i = 0; i < pack.cardsPerPack; i += 1) {
    const isLast = i === pack.cardsPerPack - 1;
    let rarity = pickWeighted(rarityWeights);
    let craft = pickWeighted(craftWeights);
    let grade = pickWeighted(pack.gradeWeights);

    if (guaranteedHigh && isLast) {
      rarity = 'SSR';
      craft = Math.random() < 0.45 ? 4 : 3;
      grade = Math.random() < 0.45 ? 10 : 9;
    } else if (isLast && packId !== 'bronze' && rarity === 'R') {
      rarity = 'SR';
    }

    const candidates = CARD_TEMPLATES.filter(
      (t) => t.rarity === rarity && pack.seriesPool.includes(t.series)
    );
    const pool =
      candidates.length > 0
        ? candidates
        : CARD_TEMPLATES.filter((t) => pack.seriesPool.includes(t.series));
    const tpl = pool[Math.floor(Math.random() * pool.length)];

    const affixIds = rollAffixesForCard(tpl.rarity, craft, guaranteedHigh || luckyBoost > 0);
    const rareTitleId =
      guaranteedHigh && isLast
        ? RARE_TITLE_POOL[Math.floor(Math.random() * RARE_TITLE_POOL.length)].id
        : rollRareTitle(tpl.rarity, craft, grade);

    const serialNo =
      craft === 4
        ? `${SERIAL_PREFIXES[Math.floor(Math.random() * SERIAL_PREFIXES.length)]}·No.${String(
            Math.floor(Math.random() * 99) + 1
          ).padStart(3, '0')}`
        : undefined;

    results.push({
      uid: genUid('hero'),
      templateId: tpl.id,
      craft,
      grade,
      stars: 1,
      affixIds,
      rareTitleId,
      serialNo,
      obtainedAt: now + i,
    });
  }

  return results;
}

export function generateMarketTrend(now = Date.now()): MarketTrend {
  const presets: Omit<MarketTrend, 'expiresAt'>[] = [
    {
      id: 'tang_boom',
      title: '长安诗会 · 盛唐神韵溢价',
      desc: '盛唐典藏人物收购价飙升 240%',
      multiplier: 2.4,
      matchDynasty: 'tang',
    },
    {
      id: 'myth_boom',
      title: '山海奇闻 · 神话异卷抢拍',
      desc: '山海神话人物收购价暴涨 250%',
      multiplier: 2.5,
      matchDynasty: 'myth',
    },
    {
      id: 'qinhan_boom',
      title: '咸阳寻鼎 · 秦汉帝将重赏',
      desc: '秦汉人物收购价提升 235%',
      multiplier: 2.35,
      matchDynasty: 'qinhan',
    },
    {
      id: 'sanguo_boom',
      title: '煮酒论英雄 · 三国名将热市',
      desc: '三国群英收购价提升 195%',
      multiplier: 1.95,
      matchDynasty: 'sanguo',
    },
    {
      id: 'title_hunt',
      title: '御赐称号 · 觉醒神卡特拍',
      desc: '带有稀有觉醒称号的人物卡溢价 240%',
      multiplier: 2.4,
      matchHasTitle: true,
    },
    {
      id: 'grade_hunt',
      title: '御玺鉴赏 · 极品满品溢价',
      desc: '玖分御赏与拾分玉玺满品溢价 250%',
      multiplier: 2.5,
      matchMinGrade: 9,
    },
  ];
  const pick = presets[Math.floor(Math.random() * presets.length)];
  return { ...pick, expiresAt: now + 20 * 60 * 1000 };
}

export function computeIdleDelta(
  state: GameState,
  deltaSeconds: number,
  now = Date.now()
): {
  goldDelta: number;
  soulDelta: number;
  packsDelta: Partial<Record<PackId, number>>;
  scrollsDelta: number;
  nextCampaigns: GameState['campaigns'];
} {
  const clamped = Math.max(0, Math.min(deltaSeconds, OFFLINE_CAP_SECONDS));
  let goldDelta = getShowcaseGoldPerSec(state, now) * clamped;
  let soulDelta = 0;
  const packsDelta: Partial<Record<PackId, number>> = {};
  let scrollsDelta = 0;

  const nextCampaigns: GameState['campaigns'] = {
    hulao: { ...state.campaigns.hulao },
    guandu: { ...state.campaigns.guandu },
    chibi: { ...state.campaigns.chibi },
  };

  for (const zone of CAMPAIGN_ZONES) {
    const c = nextCampaigns[zone.id];
    if (!c.active) continue;
    const rates = getCampaignRates(state, zone.id, now);
    goldDelta += (rates.goldPerMin / 60) * clamped;
    soulDelta += (rates.soulPerMin / 60) * clamped;

    const nextPackProg = c.packProgress + (rates.packPerHour / 3600) * clamped;
    const gainedPacks = Math.floor(nextPackProg);
    c.packProgress = nextPackProg - gainedPacks;
    if (gainedPacks > 0) {
      const packId: PackId = zone.id === 'hulao' && c.level >= 4 ? 'royal' : zone.packRewardId;
      packsDelta[packId] = (packsDelta[packId] ?? 0) + gainedPacks;
    }

    if (rates.scrollPerHour > 0) {
      const nextScrollProg = c.scrollProgress + (rates.scrollPerHour / 3600) * clamped;
      const gainedScrolls = Math.floor(nextScrollProg);
      c.scrollProgress = nextScrollProg - gainedScrolls;
      scrollsDelta += gainedScrolls;
    }
  }

  return { goldDelta, soulDelta, packsDelta, scrollsDelta, nextCampaigns };
}

export function buildOfflineSummary(
  state: GameState,
  elapsedSeconds: number,
  now = Date.now()
): OfflineSummary | null {
  if (elapsedSeconds < 45) return null;
  const capped = Math.min(elapsedSeconds, OFFLINE_CAP_SECONDS);
  const delta = computeIdleDelta(state, capped, now);
  return {
    elapsedSeconds,
    cappedSeconds: capped,
    goldEarned: Math.max(15, Math.round(delta.goldDelta)),
    soulEarned: Math.round(delta.soulDelta),
    packsEarned: delta.packsDelta,
    scrollsEarned: delta.scrollsDelta,
    claimed: false,
  };
}

export function getAppraiseCostGold(card: OwnedCard): number {
  const base = 360 * Math.pow(2.4, card.craft);
  const gradeFactor = 1 + (card.grade - 6) * 0.35;
  return Math.round(base * gradeFactor);
}

export function getReforgeAffixCostGold(card: OwnedCard): number {
  const tpl = TEMPLATE_BY_ID[card.templateId];
  const base = tpl?.rarity === 'SSR' ? 680 : tpl?.rarity === 'SR' ? 420 : 240;
  return Math.round(base * (1 + card.craft * 0.45));
}

export function getStarUpgradeCostSoul(card: OwnedCard): number {
  const tpl = TEMPLATE_BY_ID[card.templateId];
  const rarityBase = tpl?.rarity === 'SSR' ? 120 : tpl?.rarity === 'SR' ? 75 : 45;
  return Math.round(rarityBase * Math.pow(1.85, card.stars - 1));
}

export function getAltarUpgradeCost(level: number): number {
  return Math.round(800 * Math.pow(2.15, level - 1));
}

export function getShowcaseExpandCost(currentSlots: number): number {
  return Math.round(1200 * Math.pow(2.35, currentSlots - 4));
}

export function getAppraiseSuccessChance(card: OwnedCard, appraiseLevel: number): number {
  const baseByCraft: Record<CraftTier, number> = {
    0: 0.72,
    1: 0.56,
    2: 0.42,
    3: 0.28,
    4: 0.36,
  };
  return Math.min(0.92, baseByCraft[card.craft] + (appraiseLevel - 1) * 0.05);
}

export function performAppraise(
  card: OwnedCard,
  appraiseLevel: number
): {
  updated: OwnedCard;
  craftUp: boolean;
  gradeUp: boolean;
  titleAwakened: boolean;
  isJackpot: boolean;
} {
  const chance = getAppraiseSuccessChance(card, appraiseLevel);
  const roll = Math.random();
  let nextCraft = card.craft;
  let nextGrade = card.grade;
  let craftUp = false;
  let gradeUp = false;

  if (roll < chance) {
    if (card.craft < 4) {
      nextCraft = (card.craft + 1) as CraftTier;
      craftUp = true;
      if (card.grade < 10 && Math.random() < 0.38) {
        nextGrade = Math.min(10, card.grade + 1);
        gradeUp = true;
      }
    } else if (card.grade < 10) {
      nextGrade = Math.min(10, card.grade + 1);
      gradeUp = true;
    }
  } else if (card.grade < 10 && Math.random() < 0.45) {
    nextGrade = Math.min(10, card.grade + 1);
    gradeUp = true;
  }

  let rareTitleId = card.rareTitleId;
  let titleAwakened = false;
  if (!rareTitleId && (craftUp || gradeUp) && Math.random() < 0.32) {
    rareTitleId = RARE_TITLE_POOL[Math.floor(Math.random() * RARE_TITLE_POOL.length)].id;
    titleAwakened = true;
  }

  const serialNo =
    nextCraft === 4 && !card.serialNo
      ? `${SERIAL_PREFIXES[Math.floor(Math.random() * SERIAL_PREFIXES.length)]}·No.${String(
          Math.floor(Math.random() * 99) + 1
        ).padStart(3, '0')}`
      : card.serialNo;

  const tpl = TEMPLATE_BY_ID[card.templateId];
  let affixIds = [...(card.affixIds ?? [])];
  const targetSlots = Math.min(3, 1 + (tpl?.rarity === 'SSR' ? 1 : 0) + (nextCraft >= 2 ? 1 : 0));
  if (affixIds.length < targetSlots) {
    const extra = rollAffixesForCard(tpl?.rarity ?? 'R', nextCraft, true).find(
      (id) => !affixIds.includes(id)
    );
    if (extra) affixIds.push(extra);
  }

  const updated: OwnedCard = {
    ...card,
    craft: nextCraft,
    grade: nextGrade,
    affixIds,
    rareTitleId,
    serialNo,
  };
  const isJackpot = (craftUp && nextCraft >= 3) || (gradeUp && nextGrade === 10) || titleAwakened;
  return { updated, craftUp, gradeUp, titleAwakened, isJackpot };
}

/** 精裱炉词条重洗与称号觉醒 */
export function performReforgeAffixes(card: OwnedCard): {
  updated: OwnedCard;
  awakenedTitle: boolean;
  hasMythic: boolean;
} {
  const tpl = TEMPLATE_BY_ID[card.templateId];
  const nextAffixes = rollAffixesForCard(tpl?.rarity ?? 'R', card.craft, true);
  let rareTitleId = card.rareTitleId;
  let awakenedTitle = false;
  if (Math.random() < (rareTitleId ? 0.25 : 0.3)) {
    rareTitleId = RARE_TITLE_POOL[Math.floor(Math.random() * RARE_TITLE_POOL.length)].id;
    awakenedTitle = true;
  }
  const hasMythic = nextAffixes.some((id) => AFFIX_BY_ID[id]?.tier === 'mythic');
  return {
    updated: { ...card, affixIds: nextAffixes, rareTitleId },
    awakenedTitle,
    hasMythic,
  };
}

/** 撕包彩蛋掉落限定卡框（重复自动折算精裱卷与铜钱） */
export function rollPackFrameDrop(
  packId: PackId,
  count: number,
  unlockedFrames: FrameSkinId[]
): FrameDropResult | null {
  const perPackChance = packId === 'imperial' ? 0.36 : packId === 'royal' ? 0.18 : 0.08;
  const triggerChance = 1 - Math.pow(1 - perPackChance, Math.max(1, count));
  if (Math.random() > triggerChance) return null;

  const droppable = FRAME_SKIN_DEFINITIONS.filter((f) => f.id !== 'filament');
  const locked = droppable.filter((f) => !unlockedFrames.includes(f.id));
  const pickFrom = locked.length > 0 && Math.random() < 0.78 ? locked : droppable;
  const chosen = pickFrom[Math.floor(Math.random() * pickFrom.length)];
  const isDuplicate = unlockedFrames.includes(chosen.id);
  return {
    frameId: chosen.id,
    isDuplicate,
    refundGold: isDuplicate ? (chosen.rarity === 'SSR' ? 1600 : 880) : 0,
    refundScrolls: isDuplicate ? 1 : 0,
  };
}

/** 激励视频【秘藏框匣】100% 必出限定卡框（未集齐优先必出新框） */
export function rollFrameBoxReward(unlockedFrames: FrameSkinId[]): FrameDropResult {
  const droppable = FRAME_SKIN_DEFINITIONS.filter((f) => f.id !== 'filament');
  const locked = droppable.filter((f) => !unlockedFrames.includes(f.id));
  const pickFrom = locked.length > 0 ? locked : droppable;
  const chosen = pickFrom[Math.floor(Math.random() * pickFrom.length)];
  const isDuplicate = unlockedFrames.includes(chosen.id);
  return {
    frameId: chosen.id,
    isDuplicate,
    refundGold: isDuplicate ? 2200 : 0,
    refundScrolls: isDuplicate ? 2 : 0,
  };
}

export function getTotalGalleryValue(state: GameState): number {
  return state.cards.reduce((sum, c) => sum + getCardValuation(c), 0);
}

export function createInitialGameState(now = Date.now()): GameState {
  // 开局即赠赵云与花木兰两位传奇名将（彻底零杂兵！）+ 3包待撕卡包（含1包华夏风华包体验跨朝代）
  const starterZhaoYun: OwnedCard = {
    uid: genUid('starter'),
    templateId: 'zhaoyun',
    craft: 1,
    grade: 8,
    stars: 1,
    affixIds: ['gold_poetry', 'ink_valor'],
    rareTitleId: 'peerless_hero',
    obtainedAt: now,
  };
  const starterMulan: OwnedCard = {
    uid: genUid('starter'),
    templateId: 'huamulan',
    craft: 0,
    grade: 7,
    stars: 1,
    affixIds: ['ink_steward'],
    obtainedAt: now + 1,
  };

  const codex: GameState['codex'] = {};
  for (const tpl of CARD_TEMPLATES) {
    codex[tpl.id] = { discovered: false, maxCraft: 0, maxGrade: 0, countObtained: 0 };
  }
  codex.zhaoyun = { discovered: true, maxCraft: 1, maxGrade: 8, countObtained: 1 };
  codex.huamulan = { discovered: true, maxCraft: 0, maxGrade: 7, countObtained: 1 };

  return {
    version: 3,
    gold: 1800,
    soul: 100,
    scrolls: 3,
    packInventory: { bronze: 2, royal: 1, imperial: 0 },
    cards: [starterZhaoYun, starterMulan],
    unlockedFrames: ['filament'],
    showcaseUids: [starterZhaoYun.uid, starterMulan.uid],
    showcaseSlots: 4,
    altarLevel: 1,
    appraiseLevel: 1,
    campaigns: {
      hulao: { level: 1, assignedUids: [starterZhaoYun.uid], active: true, packProgress: 0.4, scrollProgress: 0 },
      guandu: { level: 1, assignedUids: [starterMulan.uid], active: true, packProgress: 0.25, scrollProgress: 0 },
      chibi: { level: 1, assignedUids: [], active: false, packProgress: 0, scrollProgress: 0 },
    },
    codex,
    claimedMilestones: [],
    marketTrend: generateMarketTrend(now),
    adStats: {
      totalWatched: 0,
      milestoneProgress: 0,
      luckyBuffUntil: 0,
      autoOpenUntil: 0,
      extraSlotUntil: 0,
      permanentThirdSlot: false,
      freeGoldPackReadyAt: 0,
      freeFrameBoxReadyAt: 0,
    },
    stats: {
      packsOpened: 0,
      cardsSold: 0,
      totalGoldEarned: 1200,
      highestCardValue: getCardValuation(starterZhaoYun),
      bossDefeats: 0,
    },
    soundEnabled: true,
    lastActiveAt: now,
    createdAt: now,
  };
}
