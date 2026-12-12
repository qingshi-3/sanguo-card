import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Sparkles,
  Crown,
  Flame,
  Swords,
  BookOpen,
  Volume2,
  VolumeX,
  Clock,
  Coins,
  Package,
  Gem,
  Frame,
} from 'lucide-react';
import {
  AFFIX_BY_ID,
  CAMPAIGN_BY_ID,
  CAMPAIGN_ZONES,
  CODEX_MILESTONES,
  CRAFT_META,
  FRAME_SKIN_BY_ID,
  PACK_BY_ID,
  RARE_TITLE_BY_ID,
  TEMPLATE_BY_ID,
} from './data/cards';
import {
  buildOfflineSummary,
  computeIdleDelta,
  formatDuration,
  formatNumber,
  generateMarketTrend,
  getAltarUpgradeCost,
  getAppraiseCostGold,
  getCampaignRates,
  getCardValuation,
  getMaxConcurrentCampaigns,
  getReforgeAffixCostGold,
  getShowcaseExpandCost,
  getStarUpgradeCostSoul,
  getTotalRatesPerMin,
  isAutoOpenActive,
  performAppraise,
  performReforgeAffixes,
  rollFrameBoxReward,
  rollPackCards,
  rollPackFrameDrop,
} from './engine/economy';
import { adService, AdRequestMeta } from './engine/adService';
import { sound } from './engine/audio';
import { loadGameState, saveGameState } from './engine/storage';
import {
  CampaignId,
  FrameDropResult,
  FrameSkinId,
  GameState,
  OfflineSummary,
  OwnedCard,
  PackId,
  TabId,
} from './types';
import { AmbientGoldDust } from './components/GameChrome';
import { PackOpener } from './components/PackOpener';
import { ShowcaseTab } from './components/ShowcaseTab';
import { AppraiseTab } from './components/AppraiseTab';
import { CampaignTab } from './components/CampaignTab';
import { CodexTab } from './components/CodexTab';
import { AdRewardModal, CardInspectModal, OfflineModal } from './components/Modals';

const STAGE_BG_BY_TAB: Record<TabId, string> = {
  summon: './assets/stages/stage_altar.jpg',
  hall: './assets/stages/stage_cabinet.jpg',
  appraise: './assets/stages/stage_furnace.jpg',
  campaign: './assets/stages/stage_map.jpg',
  codex: './assets/bg/hall_bg.jpg',
};

export const App: React.FC = () => {
  const [state, setState] = useState<GameState>(() => loadGameState());
  const [now, setNow] = useState<number>(() => Date.now());
  const [activeTab, setActiveTab] = useState<TabId>('summon');
  const [selectedPack, setSelectedPack] = useState<PackId>('bronze');

  const [pendingCards, setPendingCards] = useState<OwnedCard[] | null>(null);
  const [pendingNewIds, setPendingNewIds] = useState<Set<string>>(new Set());
  const [pendingFrameDrop, setPendingFrameDrop] = useState<FrameDropResult | null>(null);

  const [appraiseUid, setAppraiseUid] = useState<string | null>(null);
  const [appraiseFeedback, setAppraiseFeedback] = useState<{
    text: string;
    jackpot: boolean;
  } | null>(null);

  const [offlineSummary, setOfflineSummary] = useState<OfflineSummary | null>(null);
  const [adModal, setAdModal] = useState<{
    meta: AdRequestMeta;
    onReward: () => void;
  } | null>(null);
  const [inspectCard, setInspectCard] = useState<OwnedCard | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [shaking, setShaking] = useState(false);

  const stateRef = useRef(state);
  stateRef.current = state;
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const triggerShake = useCallback(() => {
    setShaking(true);
    window.setTimeout(() => setShaking(false), 380);
  }, []);

  useEffect(() => {
    sound.enabled = state.soundEnabled;
  }, [state.soundEnabled]);

  useEffect(() => {
    adService.init((meta, onReward) => {
      setAdModal({ meta, onReward });
    });
  }, []);

  useEffect(() => {
    const currentNow = Date.now();
    const elapsedSec = Math.floor((currentNow - stateRef.current.lastActiveAt) / 1000);
    const summary = buildOfflineSummary(stateRef.current, elapsedSec, currentNow);
    if (summary) setOfflineSummary(summary);
  }, []);

  useEffect(() => {
    let ticks = 0;
    const timer = window.setInterval(() => {
      const t = Date.now();
      setNow(t);
      ticks += 1;

      setState((prev) => {
        const delta = computeIdleDelta(prev, 1, t);
        const nextInv = { ...prev.packInventory };
        (Object.entries(delta.packsDelta) as [PackId, number][]).forEach(([pid, cnt]) => {
          if (cnt > 0) nextInv[pid] = (nextInv[pid] ?? 0) + cnt;
        });

        const maxC = getMaxConcurrentCampaigns(prev, t);
        const nextCampaigns = { ...delta.nextCampaigns };
        const activeIds = CAMPAIGN_ZONES.filter((z) => nextCampaigns[z.id].active).map(
          (z) => z.id
        );
        if (activeIds.length > maxC) {
          const toPause = activeIds[activeIds.length - 1];
          nextCampaigns[toPause] = { ...nextCampaigns[toPause], active: false };
        }

        const nextTrend =
          t >= prev.marketTrend.expiresAt ? generateMarketTrend(t) : prev.marketTrend;

        const updated: GameState = {
          ...prev,
          gold: prev.gold + delta.goldDelta,
          soul: prev.soul + delta.soulDelta,
          scrolls: prev.scrolls + delta.scrollsDelta,
          packInventory: nextInv,
          campaigns: nextCampaigns,
          marketTrend: nextTrend,
          stats: {
            ...prev.stats,
            totalGoldEarned: prev.stats.totalGoldEarned + delta.goldDelta,
          },
          lastActiveAt: t,
        };

        if (ticks % 4 === 0) saveGameState(updated);
        return updated;
      });
    }, 1000);

    const handleBeforeUnload = () => {
      saveGameState({ ...stateRef.current, lastActiveAt: Date.now() });
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        saveGameState({ ...stateRef.current, lastActiveAt: Date.now() });
      } else if (document.visibilityState === 'visible') {
        const curNow = Date.now();
        const elapsed = Math.floor((curNow - stateRef.current.lastActiveAt) / 1000);
        const sum = buildOfflineSummary(stateRef.current, elapsed, curNow);
        if (sum) setOfflineSummary(sum);
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  useEffect(() => {
    if (!isAutoOpenActive(state, now)) return;
    const interval = window.setInterval(() => {
      const cur = stateRef.current;
      const curNow = Date.now();
      if (!isAutoOpenActive(cur, curNow)) return;
      const packDef = PACK_BY_ID[selectedPack];
      const hasStock = (cur.packInventory[selectedPack] ?? 0) > 0;
      if (!hasStock && cur.gold < packDef.costGold) return;

      const rolled = rollPackCards(selectedPack, cur, curNow, false);
      const keepCards: OwnedCard[] = [];
      let autoSellGold = 0;
      let soldCount = 0;

      for (const c of rolled) {
        const tpl = TEMPLATE_BY_ID[c.templateId];
        const isKeep = tpl?.rarity !== 'R' || c.craft >= 2 || c.grade >= 9;
        if (isKeep) keepCards.push(c);
        else {
          autoSellGold += getCardValuation(c, cur.marketTrend);
          soldCount += 1;
        }
      }

      setState((prev) => {
        const nextCodex = { ...prev.codex };
        let bestVal = prev.stats.highestCardValue;
        for (const c of rolled) {
          const entry = nextCodex[c.templateId] ?? {
            discovered: false,
            maxCraft: 0,
            maxGrade: 0,
            countObtained: 0,
          };
          nextCodex[c.templateId] = {
            discovered: true,
            maxCraft: Math.max(entry.maxCraft, c.craft) as 0 | 1 | 2 | 3 | 4,
            maxGrade: Math.max(entry.maxGrade, c.grade),
            countObtained: entry.countObtained + 1,
          };
          bestVal = Math.max(bestVal, getCardValuation(c));
        }

        const useStock = (prev.packInventory[selectedPack] ?? 0) > 0;
        const nextInv = { ...prev.packInventory };
        if (useStock) nextInv[selectedPack] = Math.max(0, nextInv[selectedPack] - 1);

        return {
          ...prev,
          gold: prev.gold - (useStock ? 0 : packDef.costGold) + autoSellGold,
          packInventory: nextInv,
          cards: [...keepCards, ...prev.cards].slice(0, 120),
          codex: nextCodex,
          stats: {
            ...prev.stats,
            packsOpened: prev.stats.packsOpened + 1,
            cardsSold: prev.stats.cardsSold + soldCount,
            totalGoldEarned: prev.stats.totalGoldEarned + autoSellGold,
            highestCardValue: bestVal,
          },
        };
      });

      const jackpot = keepCards.find(
        (c) => c.craft >= 3 || TEMPLATE_BY_ID[c.templateId]?.rarity === 'SSR'
      );
      if (jackpot) {
        const tName = TEMPLATE_BY_ID[jackpot.templateId]?.name ?? '名将';
        sound.playCardReveal(true, jackpot.craft >= 3);
        showToast(
          `自动连拆爆出 ${CRAFT_META[jackpot.craft].shortName}·${tName}（${jackpot.grade}分）！`
        );
      }
    }, 4000);
    return () => window.clearInterval(interval);
  }, [state.adStats.autoOpenUntil, selectedPack, now, showToast]);

  const openPacksToStage = useCallback(
    (packId: PackId, count: number, useInventory = false, guaranteedHigh = false) => {
      const cur = stateRef.current;
      const curNow = Date.now();
      const packDef = PACK_BY_ID[packId];

      if (!guaranteedHigh) {
        if (useInventory && (cur.packInventory[packId] ?? 0) < count) return;
        if (!useInventory && cur.gold < packDef.costGold * count) {
          showToast('铜钱不足，可去藏馆卖卡或点右上角【离线+2h】领收益！');
          return;
        }
      }

      const allRolled: OwnedCard[] = [];
      for (let i = 0; i < count; i += 1) {
        allRolled.push(
          ...rollPackCards(packId, cur, curNow + i * 20, guaranteedHigh && i === count - 1)
        );
      }

      const newIds = new Set<string>();
      for (const c of allRolled) {
        if (!cur.codex[c.templateId]?.discovered) newIds.add(c.templateId);
      }
      const frameDrop = rollPackFrameDrop(packId, count, cur.unlockedFrames);

      setState((prev) => {
        const nextInv = { ...prev.packInventory };
        if (!guaranteedHigh && useInventory) {
          nextInv[packId] = Math.max(0, (nextInv[packId] ?? 0) - count);
        }
        const nextCodex = { ...prev.codex };
        let bestVal = prev.stats.highestCardValue;
        for (const c of allRolled) {
          const entry = nextCodex[c.templateId] ?? {
            discovered: false,
            maxCraft: 0,
            maxGrade: 0,
            countObtained: 0,
          };
          nextCodex[c.templateId] = {
            discovered: true,
            maxCraft: Math.max(entry.maxCraft, c.craft) as 0 | 1 | 2 | 3 | 4,
            maxGrade: Math.max(entry.maxGrade, c.grade),
            countObtained: entry.countObtained + 1,
          };
          bestVal = Math.max(bestVal, getCardValuation(c));
        }

        const nextUnlockedFrames =
          frameDrop && !prev.unlockedFrames.includes(frameDrop.frameId)
            ? [...prev.unlockedFrames, frameDrop.frameId]
            : prev.unlockedFrames;
        const refundGold = frameDrop?.refundGold ?? 0;
        const refundScrolls = frameDrop?.refundScrolls ?? 0;

        const next: GameState = {
          ...prev,
          gold:
            (guaranteedHigh || useInventory ? prev.gold : prev.gold - packDef.costGold * count) +
            refundGold,
          scrolls: prev.scrolls + refundScrolls,
          packInventory: nextInv,
          unlockedFrames: nextUnlockedFrames,
          codex: nextCodex,
          stats: {
            ...prev.stats,
            packsOpened: prev.stats.packsOpened + count,
            totalGoldEarned: prev.stats.totalGoldEarned + refundGold,
            highestCardValue: bestVal,
          },
        };
        saveGameState(next);
        return next;
      });

      setPendingNewIds(newIds);
      setPendingFrameDrop(frameDrop);
      setPendingCards(allRolled);
      if (
        frameDrop ||
        allRolled.some((c) => c.craft >= 3 || TEMPLATE_BY_ID[c.templateId]?.rarity === 'SSR')
      ) {
        triggerShake();
      }
    },
    [showToast, triggerShake]
  );

  const requestRewardedAd = useCallback(
    (meta: AdRequestMeta, onGrant: () => void) => {
      adService.showRewardedVideo(meta, () => {
        onGrant();
        let hitMilestone = false;
        setState((prev) => {
          const nextWatched = prev.adStats.totalWatched + 1;
          let nextProg = prev.adStats.milestoneProgress + 1;
          if (nextProg >= 3) {
            hitMilestone = true;
            nextProg = 0;
          }
          const updated: GameState = {
            ...prev,
            adStats: {
              ...prev.adStats,
              totalWatched: nextWatched,
              milestoneProgress: nextProg,
              permanentThirdSlot: prev.adStats.permanentThirdSlot || nextWatched >= 3,
            },
          };
          saveGameState(updated);
          return updated;
        });

        if (hitMilestone) {
          window.setTimeout(() => {
            sound.playCardReveal(true, true);
            setActiveTab('summon');
            openPacksToStage('imperial', 1, false, true);
            showToast('保底里程碑达成！天赐【鎏金/全息 SSR 秘宝匣】已开启！');
          }, 350);
        }
      });
    },
    [openPacksToStage, showToast]
  );

  const handleFinishReveal = (sellLow: boolean) => {
    if (!pendingCards) return;
    let soldGold = 0;
    let soldCnt = 0;
    const kept: OwnedCard[] = [];

    for (const c of pendingCards) {
      const isLow =
        sellLow &&
        TEMPLATE_BY_ID[c.templateId]?.rarity === 'R' &&
        c.craft === 0 &&
        c.grade <= 8;
      if (isLow) {
        soldGold += getCardValuation(c, state.marketTrend);
        soldCnt += 1;
      } else {
        kept.push(c);
      }
    }

    setState((prev) => {
      const updated: GameState = {
        ...prev,
        gold: prev.gold + soldGold,
        cards: [...kept, ...prev.cards].slice(0, 120),
        stats: {
          ...prev.stats,
          cardsSold: prev.stats.cardsSold + soldCnt,
          totalGoldEarned: prev.stats.totalGoldEarned + soldGold,
        },
      };
      saveGameState(updated);
      return updated;
    });

    if (soldCnt > 0) {
      sound.playCoin();
      showToast(`收入 ${kept.length} 张名将，速卖 ${soldCnt} 张低品卡进账 +${formatNumber(soldGold)} 铜钱`);
    } else {
      sound.playTap();
      showToast(`已收录 ${kept.length} 张名将至藏经阁`);
    }
    setPendingCards(null);
    setPendingFrameDrop(null);
  };

  const handleClaimOffline = (doubled: boolean) => {
    if (!offlineSummary) return;
    const applyGrant = (mult: number) => {
      const goldGain = Math.round(offlineSummary.goldEarned * mult);
      const soulGain = Math.round(offlineSummary.soulEarned * mult);
      const scrollGain = Math.round(offlineSummary.scrollsEarned * mult);
      setState((prev) => {
        const nextInv = { ...prev.packInventory };
        (Object.entries(offlineSummary.packsEarned) as [PackId, number][]).forEach(([pid, cnt]) => {
          if (cnt > 0) nextInv[pid] = (nextInv[pid] ?? 0) + cnt * mult;
        });
        const updated: GameState = {
          ...prev,
          gold: prev.gold + goldGain,
          soul: prev.soul + soulGain,
          scrolls: prev.scrolls + scrollGain,
          packInventory: nextInv,
          lastActiveAt: Date.now(),
          stats: { ...prev.stats, totalGoldEarned: prev.stats.totalGoldEarned + goldGain },
        };
        saveGameState(updated);
        return updated;
      });
      sound.playCoin();
      setOfflineSummary(null);
      showToast(
        mult === 2
          ? `双倍离线暴富！+${formatNumber(goldGain)} 铜钱 · +${formatNumber(soulGain)} 将魂`
          : `离线收益已入库 +${formatNumber(goldGain)} 铜钱`
      );
    };

    if (doubled) {
      requestRewardedAd(
        {
          scene: 'offline_double',
          title: '离线挂机收益双倍领取',
          rewardDesc: `翻倍获得 ${formatNumber(offlineSummary.goldEarned * 2)} 铜钱与双倍离线卡包`,
        },
        () => applyGrant(2)
      );
    } else {
      applyGrant(1);
    }
  };

  const handleToggleShowcase = (uid: string) => {
    setState((prev) => {
      if (prev.showcaseUids.includes(uid)) {
        return { ...prev, showcaseUids: prev.showcaseUids.filter((id) => id !== uid) };
      }
      if (prev.showcaseUids.length >= prev.showcaseSlots) {
        showToast(`多宝阁展位已满 (${prev.showcaseSlots}格)，请先撤下或扩位`);
        return prev;
      }
      return { ...prev, showcaseUids: [...prev.showcaseUids, uid] };
    });
  };

  const handleAutoFillShowcase = () => {
    sound.playCoin();
    setState((prev) => {
      const topUids = [...prev.cards]
        .sort((a, b) => getCardValuation(b) - getCardValuation(a))
        .slice(0, prev.showcaseSlots)
        .map((c) => c.uid);
      return { ...prev, showcaseUids: topUids };
    });
    showToast('已按最高身价陈列镇阁神卡！');
  };

  const handleExpandShowcase = () => {
    const cost = getShowcaseExpandCost(state.showcaseSlots);
    if (state.gold < cost || state.showcaseSlots >= 8) return;
    sound.playSealStamp();
    setState((prev) => ({
      ...prev,
      gold: prev.gold - cost,
      showcaseSlots: Math.min(8, prev.showcaseSlots + 1),
    }));
    showToast(`多宝阁已扩建至 ${state.showcaseSlots + 1} 展位！`);
  };

  const handleSellCard = (uid: string, doubled = false) => {
    const target = stateRef.current.cards.find((c) => c.uid === uid);
    if (!target || target.locked) return;
    const gain = getCardValuation(target, stateRef.current.marketTrend) * (doubled ? 2 : 1);
    sound.playCoin();
    setState((prev) => ({
      ...prev,
      gold: prev.gold + gain,
      cards: prev.cards.filter((c) => c.uid !== uid),
      showcaseUids: prev.showcaseUids.filter((id) => id !== uid),
      stats: {
        ...prev.stats,
        cardsSold: prev.stats.cardsSold + 1,
        totalGoldEarned: prev.stats.totalGoldEarned + gain,
      },
    }));
    showToast(`售出 ${TEMPLATE_BY_ID[target.templateId]?.name} 进账 +${formatNumber(gain)} 铜钱`);
  };

  const handleSellAllLow = () => {
    const showcaseSet = new Set(state.showcaseUids);
    const busySet = new Set<string>();
    Object.values(state.campaigns).forEach((c) => c.assignedUids.forEach((u) => busySet.add(u)));
    let gain = 0;
    let cnt = 0;
    const remain: OwnedCard[] = [];
    for (const c of state.cards) {
      const canSell =
        !showcaseSet.has(c.uid) &&
        !busySet.has(c.uid) &&
        !c.locked &&
        TEMPLATE_BY_ID[c.templateId]?.rarity === 'R' &&
        c.craft <= 1 &&
        c.grade <= 8;
      if (canSell) {
        gain += getCardValuation(c, state.marketTrend);
        cnt += 1;
      } else {
        remain.push(c);
      }
    }
    if (cnt === 0) return;
    sound.playCoin();
    setState((prev) => ({
      ...prev,
      gold: prev.gold + gain,
      cards: remain,
      stats: {
        ...prev.stats,
        cardsSold: prev.stats.cardsSold + cnt,
        totalGoldEarned: prev.stats.totalGoldEarned + gain,
      },
    }));
    showToast(`速卖 ${cnt} 张闲置低品卡，进账 +${formatNumber(gain)} 铜钱`);
  };

  const executeAppraise = (uid: string, mode: 'gold' | 'scroll' | 'ad') => {
    const target = stateRef.current.cards.find((c) => c.uid === uid);
    if (!target) return;
    const cost = getAppraiseCostGold(target);
    if (mode === 'gold' && stateRef.current.gold < cost) return;
    if (mode === 'scroll' && stateRef.current.scrolls < 1) return;

    const result = performAppraise(target, stateRef.current.appraiseLevel);
    const tplName = TEMPLATE_BY_ID[target.templateId]?.name ?? '将星';

    setState((prev) => {
      const nextCodex = { ...prev.codex };
      const entry = nextCodex[result.updated.templateId];
      if (entry) {
        nextCodex[result.updated.templateId] = {
          ...entry,
          maxCraft: Math.max(entry.maxCraft, result.updated.craft) as 0 | 1 | 2 | 3 | 4,
          maxGrade: Math.max(entry.maxGrade, result.updated.grade),
        };
      }
      const next: GameState = {
        ...prev,
        gold: mode === 'gold' ? prev.gold - cost : prev.gold,
        scrolls: mode === 'scroll' ? prev.scrolls - 1 : prev.scrolls,
        cards: prev.cards.map((c) => (c.uid === uid ? result.updated : c)),
        codex: nextCodex,
        stats: {
          ...prev.stats,
          highestCardValue: Math.max(prev.stats.highestCardValue, getCardValuation(result.updated)),
        },
      };
      saveGameState(next);
      return next;
    });

    if (result.craftUp || result.gradeUp || result.titleAwakened) {
      sound.playCardReveal(result.craftUp || result.titleAwakened, result.isJackpot);
      if (result.isJackpot) triggerShake();
      const parts: string[] = [];
      if (result.craftUp) parts.push(`工艺跃迁【${CRAFT_META[result.updated.craft].name}】`);
      if (result.gradeUp) parts.push(`品相升至【${result.updated.grade}分】`);
      if (result.titleAwakened && result.updated.rareTitleId) {
        const titleName = RARE_TITLE_BY_ID[result.updated.rareTitleId]?.name;
        if (titleName) parts.push(`觉醒称号【${titleName}】`);
      }
      setAppraiseFeedback({
        text: `神迹！${tplName} ${parts.join(' + ')}`,
        jackpot: result.isJackpot,
      });
    } else {
      setAppraiseFeedback({
        text: `炉火未成，${tplName} 完好无损，可再次精裱！`,
        jackpot: false,
      });
    }
  };

  const handleReforgeAffixes = (uid: string) => {
    const target = stateRef.current.cards.find((c) => c.uid === uid);
    if (!target) return;
    const cost = getReforgeAffixCostGold(target);
    if (stateRef.current.gold < cost) return;

    const result = performReforgeAffixes(target);
    const tplName = TEMPLATE_BY_ID[target.templateId]?.name ?? '名将';

    setState((prev) => {
      const next: GameState = {
        ...prev,
        gold: prev.gold - cost,
        cards: prev.cards.map((c) => (c.uid === uid ? result.updated : c)),
        stats: {
          ...prev.stats,
          highestCardValue: Math.max(prev.stats.highestCardValue, getCardValuation(result.updated)),
        },
      };
      saveGameState(next);
      return next;
    });

    const affixNames = result.updated.affixIds
      .map((id) => AFFIX_BY_ID[id]?.name)
      .filter(Boolean)
      .join(' / ');
    const titleName = result.updated.rareTitleId
      ? RARE_TITLE_BY_ID[result.updated.rareTitleId]?.name
      : undefined;

    if (result.awakenedTitle || result.hasMythic) {
      sound.playCardReveal(true, result.awakenedTitle);
      triggerShake();
    } else {
      sound.playSealStamp();
    }

    setAppraiseFeedback({
      text: `${tplName} 洗出词条【${affixNames}】${
        result.awakenedTitle && titleName ? ` · 觉醒【${titleName}】！` : ''
      }`,
      jackpot: result.awakenedTitle || result.hasMythic,
    });
  };

  const handleUpgradeStar = (uid: string) => {
    const target = stateRef.current.cards.find((c) => c.uid === uid);
    if (!target || target.stars >= 5) return;
    const cost = getStarUpgradeCostSoul(target);
    if (stateRef.current.soul < cost) return;
    sound.playCardReveal(true, false);
    setState((prev) => ({
      ...prev,
      soul: prev.soul - cost,
      cards: prev.cards.map((c) => (c.uid === uid ? { ...c, stars: c.stars + 1 } : c)),
    }));
    setAppraiseFeedback({
      text: `${TEMPLATE_BY_ID[target.templateId]?.name} 升星突破至 ${target.stars + 1}★！`,
      jackpot: true,
    });
  };

  const handleToggleZoneActive = (zoneId: CampaignId) => {
    setState((prev) => {
      const current = prev.campaigns[zoneId];
      if (current.active) {
        return {
          ...prev,
          campaigns: { ...prev.campaigns, [zoneId]: { ...current, active: false } },
        };
      }
      const maxC = getMaxConcurrentCampaigns(prev);
      const activeCount = CAMPAIGN_ZONES.filter((z) => prev.campaigns[z.id].active).length;
      if (activeCount >= maxC) {
        showToast(`当前最多并发 ${maxC} 线，可暂停他线或点右上角解锁 3 线并发`);
        return prev;
      }
      return {
        ...prev,
        campaigns: { ...prev.campaigns, [zoneId]: { ...current, active: true } },
      };
    });
  };

  const handleAssignCardToZone = (zoneId: CampaignId, uid: string) => {
    setState((prev) => {
      const nextCampaigns = {
        hulao: { ...prev.campaigns.hulao },
        guandu: { ...prev.campaigns.guandu },
        chibi: { ...prev.campaigns.chibi },
      };
      for (const z of CAMPAIGN_ZONES) {
        nextCampaigns[z.id].assignedUids = nextCampaigns[z.id].assignedUids.filter(
          (id) => id !== uid
        );
      }
      const targetList = nextCampaigns[zoneId].assignedUids;
      if (targetList.length >= 2) targetList.shift();
      targetList.push(uid);
      return { ...prev, campaigns: nextCampaigns };
    });
  };

  const handleRemoveCardFromZone = (zoneId: CampaignId, uid: string) => {
    setState((prev) => ({
      ...prev,
      campaigns: {
        ...prev.campaigns,
        [zoneId]: {
          ...prev.campaigns[zoneId],
          assignedUids: prev.campaigns[zoneId].assignedUids.filter((id) => id !== uid),
        },
      },
    }));
  };

  const handleChallengeBoss = (zoneId: CampaignId) => {
    const cur = stateRef.current;
    const rates = getCampaignRates(cur, zoneId);
    const victory = rates.teamPower >= rates.bossPower;
    const def = CAMPAIGN_BY_ID[zoneId];
    const level = cur.campaigns[zoneId].level;
    const rewardGold = Math.round(def.baseGoldPerMin * 16 * Math.pow(1.45, level - 1));
    const rewardSoul = Math.round(def.baseSoulPerMin * 8 * Math.pow(1.35, level - 1));

    if (victory) {
      const unlockEmber = !cur.unlockedFrames.includes('ember');
      setState((prev) => ({
        ...prev,
        gold: prev.gold + rewardGold,
        soul: prev.soul + rewardSoul,
        unlockedFrames: unlockEmber ? [...prev.unlockedFrames, 'ember'] : prev.unlockedFrames,
        campaigns: {
          ...prev.campaigns,
          [zoneId]: { ...prev.campaigns[zoneId], level: prev.campaigns[zoneId].level + 1 },
        },
        stats: {
          ...prev.stats,
          bossDefeats: prev.stats.bossDefeats + 1,
          totalGoldEarned: prev.stats.totalGoldEarned + rewardGold,
        },
      }));
      if (unlockEmber) {
        showToast('首破镇关 Boss！额外解锁传世卡框【熔金玄火·黑曜裂纹】！');
      }
    }
    return { victory, rewardGold, rewardSoul };
  };

  const handleClaimMilestone = (milestoneId: string) => {
    const m = CODEX_MILESTONES.find((x) => x.id === milestoneId);
    if (!m || state.claimedMilestones.includes(milestoneId)) return;
    const unlockPalace = milestoneId === 'collect_8' && !state.unlockedFrames.includes('palace');
    sound.playCardReveal(true, unlockPalace);
    setState((prev) => ({
      ...prev,
      gold: prev.gold + m.rewardGold,
      scrolls: prev.scrolls + m.rewardScrolls,
      unlockedFrames: unlockPalace ? [...prev.unlockedFrames, 'palace'] : prev.unlockedFrames,
      claimedMilestones: [...prev.claimedMilestones, milestoneId],
    }));
    showToast(
      unlockPalace
        ? `御玺里程碑【${m.title}】已领！并获赠传世卡框【故宫朱漆·现代藻井】！`
        : `御玺里程碑【${m.title}】已领！+${formatNumber(m.rewardGold)} 铜钱 · +${m.rewardScrolls} 精裱卷`
    );
  };

  const handleUnlockFrame = (frameId: FrameSkinId) => {
    const def = FRAME_SKIN_BY_ID[frameId];
    if (!def || stateRef.current.unlockedFrames.includes(frameId)) return;
    if (def.unlockCostGold !== undefined && stateRef.current.gold < def.unlockCostGold) {
      showToast('铜钱不足，可先挂机收钱或去开【秘藏框匣】免费抽框！');
      return;
    }
    if (def.unlockCostSoul !== undefined && stateRef.current.soul < def.unlockCostSoul) {
      showToast('将魂不足，可在舆图战区挂机或破关获取将魂！');
      return;
    }
    sound.playCardReveal(true, def.rarity === 'SSR');
    triggerShake();
    setState((prev) => {
      const next: GameState = {
        ...prev,
        gold: prev.gold - (def.unlockCostGold ?? 0),
        soul: prev.soul - (def.unlockCostSoul ?? 0),
        unlockedFrames: [...prev.unlockedFrames, frameId],
      };
      saveGameState(next);
      return next;
    });
    showToast(`已收藏卡框【${def.name}】！名下任意名将均可无限装裱`);
  };

  const handleEquipFrameToCard = (cardUid: string, frameId: FrameSkinId) => {
    const def = FRAME_SKIN_BY_ID[frameId];
    if (!def || !stateRef.current.unlockedFrames.includes(frameId)) return;
    sound.playSealStamp();
    setState((prev) => {
      const nextCards = prev.cards.map((c) =>
        c.uid === cardUid ? { ...c, frameSkinId: frameId } : c
      );
      const updatedCard = nextCards.find((c) => c.uid === cardUid);
      const next: GameState = {
        ...prev,
        cards: nextCards,
        stats: {
          ...prev.stats,
          highestCardValue: Math.max(
            prev.stats.highestCardValue,
            updatedCard ? getCardValuation(updatedCard) : 0
          ),
        },
      };
      saveGameState(next);
      return next;
    });
    const card = stateRef.current.cards.find((c) => c.uid === cardUid);
    const heroName = card ? TEMPLATE_BY_ID[card.templateId]?.name : '名将';
    showToast(`已为 ${heroName} 装裱【${def.name.split('·')[0]}】卡框！`);
  };

  const handleEquipFrameToShowcase = (frameId: FrameSkinId) => {
    const def = FRAME_SKIN_BY_ID[frameId];
    if (!def || !stateRef.current.unlockedFrames.includes(frameId)) return;
    const showcaseSet = new Set(stateRef.current.showcaseUids);
    if (showcaseSet.size === 0) return;
    sound.playCardReveal(true, false);
    setState((prev) => {
      const next: GameState = {
        ...prev,
        cards: prev.cards.map((c) =>
          showcaseSet.has(c.uid) ? { ...c, frameSkinId: frameId } : c
        ),
      };
      saveGameState(next);
      return next;
    });
    showToast(`展柜 ${showcaseSet.size} 位镇馆名将已统一换装【${def.name.split('·')[0]}】！`);
  };

  const handleWatchFrameBox = () => {
    requestRewardedAd(
      {
        scene: 'free_frame_box',
        title: '开启【新国潮秘藏框匣】',
        rewardDesc: '必出 1 款限定卡框皮肤（未集齐优先必出新框，重复自动折算精裱卷与铜钱）',
      },
      () => {
        const res = rollFrameBoxReward(stateRef.current.unlockedFrames);
        const def = FRAME_SKIN_BY_ID[res.frameId];
        sound.playCardReveal(true, !res.isDuplicate);
        triggerShake();
        setState((prev) => {
          const next: GameState = {
            ...prev,
            gold: prev.gold + res.refundGold,
            scrolls: prev.scrolls + res.refundScrolls,
            unlockedFrames: prev.unlockedFrames.includes(res.frameId)
              ? prev.unlockedFrames
              : [...prev.unlockedFrames, res.frameId],
            adStats: {
              ...prev.adStats,
              freeFrameBoxReadyAt: Date.now() + 8 * 60 * 1000,
            },
          };
          saveGameState(next);
          return next;
        });
        showToast(
          res.isDuplicate
            ? `框匣开出【${def.name}】重复折算 +${res.refundScrolls} 精裱卷 · +${formatNumber(res.refundGold)} 铜钱`
            : `秘藏框匣大吉！解锁限定卡框【${def.name}】！`
        );
      }
    );
  };

  const ratesTotal = useMemo(() => getTotalRatesPerMin(state, now), [state, now]);
  const totalPackStock =
    (state.packInventory.bronze ?? 0) +
    (state.packInventory.royal ?? 0) +
    (state.packInventory.imperial ?? 0);
  const luckyLeft = Math.max(0, Math.floor((state.adStats.luckyBuffUntil - now) / 1000));

  const dockItems: { id: TabId; label: string; icon: typeof Sparkles; badge: number; center?: boolean }[] = [
    { id: 'hall', label: '藏馆', icon: Crown, badge: 0 },
    { id: 'appraise', label: '鉴宝', icon: Flame, badge: state.scrolls },
    { id: 'summon', label: '点将', icon: Sparkles, badge: totalPackStock, center: true },
    { id: 'campaign', label: '舆图', icon: Swords, badge: 0 },
    { id: 'codex', label: '典籍', icon: BookOpen, badge: 0 },
  ];

  return (
    <div className="app-viewport">
      <div className={`phone-shell ${shaking ? 'shake-stage' : ''}`}>
        {/* 专属全屏实景商业原画 + 轻微景深暗角 + 全屏飘浮金尘粒子 */}
        <div
          className="scene-stage-bg"
          style={{ backgroundImage: `url(${STAGE_BG_BY_TAB[activeTab]})` }}
        />
        <div className="scene-stage-overlay" />
        <AmbientGoldDust />

        {/* 顶部宣墨宋版资源栏 */}
        <header className="imperial-top-hud">
          <div className="hud-top-row">
            <div className="hud-emblem">
              <div className="hud-seal-diamond">
                <span>玺</span>
              </div>
              <span className="hud-game-title">华夏将星录</span>
            </div>
            <div className="hud-mini-actions">
              <button
                className="chamfer-chip-btn dark"
                onClick={() => {
                  sound.playTap();
                  setActiveTab('codex');
                }}
              >
                <Frame size={12} /> 卡框
              </button>
              <button
                className="chamfer-chip-btn"
                onClick={() => {
                  sound.playTap();
                  const sim = buildOfflineSummary(state, 2 * 3600, Date.now());
                  if (sim) setOfflineSummary(sim);
                }}
              >
                <Clock size={12} /> 离线+2h
              </button>
              <button
                className="chamfer-chip-btn dark"
                onClick={() => setState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))}
                aria-label="音效开关"
              >
                {state.soundEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
              </button>
            </div>
          </div>

          <div className="currency-strip">
            <div className="currency-token">
              <div className="currency-token-in">
                <span className="currency-token-lbl">
                  <Coins size={12} color="#ffd566" /> 铜钱
                </span>
                <div>
                  <div className="currency-token-val">{formatNumber(state.gold)}</div>
                  <span className="currency-token-rate">+{formatNumber(ratesTotal.goldPerMin)}/分</span>
                </div>
              </div>
            </div>
            <div className="currency-token">
              <div className="currency-token-in">
                <span className="currency-token-lbl">
                  <Gem size={12} color="#ce94ff" /> 将魂
                </span>
                <div>
                  <div className="currency-token-val" style={{ color: '#e6c8ff' }}>
                    {formatNumber(state.soul)}
                  </div>
                  <span className="currency-token-rate">+{Math.round(ratesTotal.soulPerMin)}/分</span>
                </div>
              </div>
            </div>
            <div className="currency-token">
              <div className="currency-token-in">
                <span className="currency-token-lbl">
                  <Package size={12} color="#ff9f66" /> 卡包
                </span>
                <div>
                  <div className="currency-token-val" style={{ color: '#ffd2a3' }}>
                    {totalPackStock} 包
                  </div>
                  <span className="currency-token-rate">+{ratesTotal.packPerHour.toFixed(1)}/时</span>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* 保底全息神匣微光绶带 */}
        <div className="fate-ribbon">
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <span style={{ color: '#e2c99a', fontWeight: 700 }}>全息神匣保底</span>
            <span className="fate-orbs">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className={`fate-orb ${i < state.adStats.milestoneProgress ? 'lit' : ''}`}
                />
              ))}
            </span>
            <strong style={{ color: '#ffd56a' }}>{state.adStats.milestoneProgress}/3</strong>
          </div>
          {luckyLeft > 0 ? (
            <span className="buff-banner-tag">天运暴击 ×2 · {formatDuration(luckyLeft)}</span>
          ) : (
            <span style={{ color: '#bda47d', fontSize: 10 }}>
              已启 {state.stats.packsOpened} 包 · 藏将 {state.cards.length}
            </span>
          )}
        </div>

        {toast && <div className="toast-banner">{toast}</div>}

        <main className="main-stage">
          {activeTab === 'summon' && (
            <PackOpener
              state={state}
              now={now}
              pendingCards={pendingCards}
              pendingNewIds={pendingNewIds}
              pendingFrameDrop={pendingFrameDrop}
              selectedPack={selectedPack}
              onSelectPack={setSelectedPack}
              onBuyAndOpen={(pid, cnt, useInv) => openPacksToStage(pid, cnt, useInv, false)}
              onFinishReveal={handleFinishReveal}
              onInspectCard={setInspectCard}
              onGoFrameWorkshop={() => setActiveTab('codex')}
              onUpgradeAltar={() => {
                const cost = getAltarUpgradeCost(state.altarLevel);
                if (state.gold < cost) return;
                sound.playSealStamp();
                setState((prev) => ({
                  ...prev,
                  gold: prev.gold - cost,
                  altarLevel: prev.altarLevel + 1,
                }));
                showToast(`点将台晋升 Lv.${state.altarLevel + 1}，爆率与展柜产出永久提升！`);
              }}
              onWatchLuckyBuff={() =>
                requestRewardedAd(
                  {
                    scene: 'lucky_buff',
                    title: '开启 10 分钟天运暴击',
                    rewardDesc: 'SSR 爆率 +50% · 暗金全息 +80% · 全局挂机产速 ×2',
                  },
                  () => {
                    sound.playCardReveal(true, false);
                    setState((prev) => ({
                      ...prev,
                      adStats: {
                        ...prev.adStats,
                        luckyBuffUntil:
                          Math.max(Date.now(), prev.adStats.luckyBuffUntil) + 10 * 60 * 1000,
                      },
                    }));
                    showToast('10 分钟天运暴击已激活！');
                  }
                )
              }
              onWatchFreeGoldPack={() =>
                requestRewardedAd(
                  {
                    scene: 'free_gold_pack',
                    title: '领取天降华夏风华包',
                    rewardDesc: '免费获赠 1 包高阶【华夏风华包】并立刻启封！',
                  },
                  () => {
                    setState((prev) => ({
                      ...prev,
                      adStats: {
                        ...prev.adStats,
                        freeGoldPackReadyAt: Date.now() + 12 * 60 * 1000,
                      },
                    }));
                    openPacksToStage('royal', 1, false, false);
                  }
                )
              }
              onWatchAutoOpen={() =>
                requestRewardedAd(
                  {
                    scene: 'auto_open',
                    title: '启动自动高速连拆机',
                    rewardDesc: '15 分钟自动撕包，自动保留绝品/神品并速卖低品卡',
                  },
                  () => {
                    sound.playSealStamp();
                    setState((prev) => ({
                      ...prev,
                      adStats: {
                        ...prev.adStats,
                        autoOpenUntil:
                          Math.max(Date.now(), prev.adStats.autoOpenUntil) + 15 * 60 * 1000,
                      },
                    }));
                    showToast('自动高速连拆机已轰鸣启动！');
                  }
                )
              }
            />
          )}

          {activeTab === 'hall' && (
            <ShowcaseTab
              state={state}
              now={now}
              onToggleShowcase={handleToggleShowcase}
              onAutoFillShowcase={handleAutoFillShowcase}
              onExpandShowcase={handleExpandShowcase}
              onSellCard={handleSellCard}
              onSellAllNonShowcaseLow={handleSellAllLow}
              onWatchSellDouble={(card) =>
                requestRewardedAd(
                  {
                    scene: 'sell_double',
                    title: '诸侯特使溢价翻倍收购',
                    rewardDesc: `以双倍高价 ${formatNumber(
                      getCardValuation(card, state.marketTrend) * 2
                    )} 铜钱售出 ${TEMPLATE_BY_ID[card.templateId]?.name}`,
                  },
                  () => handleSellCard(card.uid, true)
                )
              }
              onInspectCard={setInspectCard}
            />
          )}

          {activeTab === 'appraise' && (
            <AppraiseTab
              state={state}
              selectedUid={appraiseUid}
              lastFeedback={appraiseFeedback}
              onSelectCard={(uid) => {
                setAppraiseUid(uid);
                setAppraiseFeedback(null);
              }}
              onAppraiseWithGold={(uid) => executeAppraise(uid, 'gold')}
              onAppraiseWithScroll={(uid) => executeAppraise(uid, 'scroll')}
              onAppraiseWithAd={(uid) =>
                requestRewardedAd(
                  {
                    scene: 'appraise_free',
                    title: '精裱台免费重鉴',
                    rewardDesc: '不消耗铜钱与精裱卷，直接冲击高阶工艺与拾分玉玺！',
                  },
                  () => executeAppraise(uid, 'ad')
                )
              }
              onReforgeAffixes={handleReforgeAffixes}
              onUpgradeStar={handleUpgradeStar}
              onInspectCard={setInspectCard}
            />
          )}

          {activeTab === 'campaign' && (
            <CampaignTab
              state={state}
              now={now}
              onToggleZoneActive={handleToggleZoneActive}
              onAssignCardToZone={handleAssignCardToZone}
              onRemoveCardFromZone={handleRemoveCardFromZone}
              onChallengeBoss={handleChallengeBoss}
              onWatchUnlockThirdSlot={() =>
                requestRewardedAd(
                  {
                    scene: 'unlock_third_campaign',
                    title: '开启第 3 条战区并发挂机线',
                    rewardDesc: '立即解锁 3 线并发 4 小时（累计 3 次激励将永久解锁 3 线并发）',
                  },
                  () => {
                    sound.playSealStamp();
                    setState((prev) => ({
                      ...prev,
                      adStats: { ...prev.adStats, extraSlotUntil: Date.now() + 4 * 3600 * 1000 },
                      campaigns: {
                        ...prev.campaigns,
                        chibi: { ...prev.campaigns.chibi, active: true },
                      },
                    }));
                    showToast('第 3 并发战线【赤壁诗台】已全速启动！');
                  }
                )
              }
            />
          )}

          {activeTab === 'codex' && (
            <CodexTab
              state={state}
              now={now}
              onClaimMilestone={handleClaimMilestone}
              onInspectCard={setInspectCard}
              onUnlockFrame={handleUnlockFrame}
              onEquipFrameToCard={handleEquipFrameToCard}
              onEquipFrameToShowcase={handleEquipFrameToShowcase}
              onWatchFrameBox={handleWatchFrameBox}
            />
          )}
        </main>

        {/* 商业级飞檐中央凸起龙纹罗盘底栏 */}
        <nav className="imperial-dock">
          {dockItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                className={`dock-tab ${active ? 'active' : ''} ${item.center ? 'center-hero' : ''}`}
                onClick={() => {
                  sound.playTap();
                  setActiveTab(item.id);
                }}
              >
                <span className="dock-socket">
                  <Icon size={item.center ? 24 : 17} strokeWidth={active ? 2.4 : 1.9} />
                </span>
                <span>{item.label}</span>
                {item.badge > 0 && (
                  <span className="dock-badge">{item.badge > 99 ? '99+' : item.badge}</span>
                )}
              </button>
            );
          })}
        </nav>

        {offlineSummary && (
          <OfflineModal summary={offlineSummary} onClaim={handleClaimOffline} />
        )}

        {adModal && (
          <AdRewardModal
            meta={adModal.meta}
            onComplete={() => {
              const fn = adModal.onReward;
              setAdModal(null);
              fn();
            }}
            onCancel={() => setAdModal(null)}
          />
        )}

        {inspectCard && (
          <CardInspectModal
            card={state.cards.find((c) => c.uid === inspectCard.uid) ?? inspectCard}
            trend={state.marketTrend}
            isOwned={state.cards.some((c) => c.uid === inspectCard.uid)}
            unlockedFrames={state.unlockedFrames}
            onClose={() => setInspectCard(null)}
            onToggleLock={(uid) => {
              sound.playTap();
              setState((prev) => ({
                ...prev,
                cards: prev.cards.map((c) =>
                  c.uid === uid ? { ...c, locked: !c.locked } : c
                ),
              }));
            }}
            onEquipFrame={handleEquipFrameToCard}
            onGoAppraise={(uid) => {
              setAppraiseUid(uid);
              setAppraiseFeedback(null);
              setActiveTab('appraise');
            }}
          />
        )}
      </div>
    </div>
  );
};

export default App;
