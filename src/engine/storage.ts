import { FRAME_SKIN_BY_ID, TEMPLATE_BY_ID } from '../data/cards';
import { FrameSkinId, GameState, OwnedCard } from '../types';
import { createInitialGameState, generateMarketTrend, rollAffixesForCard } from './economy';

const STORAGE_KEY = 'huaxia_jiangxing_card_hall_v2';

interface TapCloudBridge {
  save?: (key: string, value: string) => Promise<void>;
  load?: (key: string) => Promise<string | null>;
}

function getTapCloud(): TapCloudBridge | null {
  const w = window as unknown as { tap?: { cloudSave?: TapCloudBridge } };
  return w.tap?.cloudSave ?? null;
}

export function loadGameState(): GameState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialGameState();
    const parsed = JSON.parse(raw) as Partial<GameState>;
    const fresh = createInitialGameState();
    if (!parsed || typeof parsed.gold !== 'number' || !Array.isArray(parsed.cards)) {
      return fresh;
    }

    // 过滤失效模板并确保每张卡具备词条数组与有效卡框皮肤
    const validCards: OwnedCard[] = parsed.cards
      .filter((c) => Boolean(TEMPLATE_BY_ID[c.templateId]))
      .map((c) => ({
        ...c,
        frameSkinId:
          c.frameSkinId && FRAME_SKIN_BY_ID[c.frameSkinId] ? c.frameSkinId : 'filament',
        affixIds:
          Array.isArray(c.affixIds) && c.affixIds.length > 0
            ? c.affixIds
            : rollAffixesForCard(TEMPLATE_BY_ID[c.templateId].rarity, c.craft),
      }));

    if (validCards.length === 0) return fresh;
    const validUidSet = new Set(validCards.map((c) => c.uid));

    const savedFrames = Array.isArray(parsed.unlockedFrames)
      ? parsed.unlockedFrames.filter((id): id is FrameSkinId => Boolean(FRAME_SKIN_BY_ID[id]))
      : [];
    const unlockedFrames: FrameSkinId[] = Array.from(new Set<FrameSkinId>(['filament', ...savedFrames]));

    const trend = parsed.marketTrend && parsed.marketTrend.expiresAt > Date.now()
      ? parsed.marketTrend
      : generateMarketTrend();

    return {
      ...fresh,
      ...parsed,
      cards: validCards,
      unlockedFrames,
      showcaseUids: (parsed.showcaseUids ?? []).filter((id) => validUidSet.has(id)),
      packInventory: { ...fresh.packInventory, ...(parsed.packInventory ?? {}) },
      campaigns: {
        hulao: {
          ...fresh.campaigns.hulao,
          ...(parsed.campaigns?.hulao ?? {}),
          assignedUids: (parsed.campaigns?.hulao?.assignedUids ?? []).filter((id) => validUidSet.has(id)),
        },
        guandu: {
          ...fresh.campaigns.guandu,
          ...(parsed.campaigns?.guandu ?? {}),
          assignedUids: (parsed.campaigns?.guandu?.assignedUids ?? []).filter((id) => validUidSet.has(id)),
        },
        chibi: {
          ...fresh.campaigns.chibi,
          ...(parsed.campaigns?.chibi ?? {}),
          assignedUids: (parsed.campaigns?.chibi?.assignedUids ?? []).filter((id) => validUidSet.has(id)),
        },
      },
      codex: { ...fresh.codex, ...(parsed.codex ?? {}) },
      marketTrend: trend,
      adStats: { ...fresh.adStats, ...(parsed.adStats ?? {}) },
      stats: { ...fresh.stats, ...(parsed.stats ?? {}) },
    };
  } catch {
    return createInitialGameState();
  }
}

export function saveGameState(state: GameState): void {
  try {
    const serialized = JSON.stringify(state);
    localStorage.setItem(STORAGE_KEY, serialized);
    const cloud = getTapCloud();
    if (cloud?.save) {
      cloud.save(STORAGE_KEY, serialized).catch(() => {});
    }
  } catch {
    // ignore storage errors
  }
}
