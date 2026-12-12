import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Gift,
  CheckCircle2,
  Trophy,
  Frame,
  Layers,
  Lock,
  Sparkles,
  Check,
  Crown,
  Eye,
  Coins,
  Gem,
} from 'lucide-react';
import {
  CARD_TEMPLATES,
  CODEX_MILESTONES,
  CRAFT_META,
  DYNASTY_META,
  FRAME_SKIN_BY_ID,
  FRAME_SKIN_DEFINITIONS,
  RARITY_META,
  TEMPLATE_BY_ID,
} from '../data/cards';
import { formatDuration, formatNumber, getTotalGalleryValue } from '../engine/economy';
import { sound } from '../engine/audio';
import { CardSeriesId, CraftTier, FrameSkinId, GameState, OwnedCard } from '../types';
import { CardVisual } from './CardVisual';
import { ImperialPlaque, SilkScrollBanner } from './GameChrome';

interface CodexTabProps {
  state: GameState;
  now: number;
  onClaimMilestone: (id: string) => void;
  onInspectCard: (card: OwnedCard) => void;
  onUnlockFrame: (frameId: FrameSkinId) => void;
  onEquipFrameToCard: (cardUid: string, frameId: FrameSkinId) => void;
  onEquipFrameToShowcase: (frameId: FrameSkinId) => void;
  onWatchFrameBox: () => void;
}

export const CodexTab: React.FC<CodexTabProps> = ({
  state,
  now,
  onClaimMilestone,
  onInspectCard,
  onUnlockFrame,
  onEquipFrameToCard,
  onEquipFrameToShowcase,
  onWatchFrameBox,
}) => {
  const [series, setSeries] = useState<'all' | CardSeriesId>('all');
  const [frameOnlyMode, setFrameOnlyMode] = useState(true);
  const [activeFrameId, setActiveFrameId] = useState<FrameSkinId>('inkblade');
  const [previewCraft, setPreviewCraft] = useState<CraftTier>(3);
  const [targetCardUid, setTargetCardUid] = useState<string | null>(null);

  const discoveredCount = CARD_TEMPLATES.filter((t) => state.codex[t.id]?.discovered).length;
  const totalGalleryValue = getTotalGalleryValue(state);
  const filtered = CARD_TEMPLATES.filter((t) => (series === 'all' ? true : t.series === series));

  const unlockedSet = useMemo(() => new Set(state.unlockedFrames), [state.unlockedFrames]);
  const activeFrame = FRAME_SKIN_BY_ID[activeFrameId] ?? FRAME_SKIN_DEFINITIONS[0];
  const isUnlocked = unlockedSet.has(activeFrame.id);
  const hasLockedFrames = state.unlockedFrames.length < FRAME_SKIN_DEFINITIONS.length;
  const frameBoxCooldown = Math.max(
    0,
    Math.floor(((state.adStats.freeFrameBoxReadyAt ?? 0) - now) / 1000)
  );

  const selectedOwnedCard = useMemo(() => {
    if (targetCardUid) {
      const hit = state.cards.find((c) => c.uid === targetCardUid);
      if (hit) return hit;
    }
    return state.cards[0] ?? null;
  }, [state.cards, targetCardUid]);

  const stageDemoCard: OwnedCard = useMemo(() => {
    if (!frameOnlyMode && selectedOwnedCard) {
      return {
        ...selectedOwnedCard,
        craft: previewCraft,
        frameSkinId: activeFrame.id,
      };
    }
    return {
      uid: `frame_stage_${activeFrame.id}_${previewCraft}`,
      templateId: activeFrame.recommendedHeroId,
      craft: previewCraft,
      grade: previewCraft >= 3 ? 10 : previewCraft >= 1 ? 9 : 8,
      stars: Math.min(5, previewCraft + 1),
      affixIds: [previewCraft >= 3 ? 'myth_seal' : previewCraft >= 1 ? 'gold_mount' : 'ink_collect'],
      rareTitleId: previewCraft >= 3 ? 'emperor_star' : undefined,
      frameSkinId: activeFrame.id,
      serialNo: previewCraft === 4 ? 'NO.001 / 099' : undefined,
      obtainedAt: 0,
    };
  }, [frameOnlyMode, selectedOwnedCard, previewCraft, activeFrame]);

  const canAffordUnlock =
    !isUnlocked &&
    ((activeFrame.unlockCostGold !== undefined && state.gold >= activeFrame.unlockCostGold) ||
      (activeFrame.unlockCostSoul !== undefined && state.soul >= activeFrame.unlockCostSoul));

  const isTargetEquipped =
    Boolean(selectedOwnedCard) && (selectedOwnedCard?.frameSkinId ?? 'filament') === activeFrame.id;

  return (
    <div>
      <SilkScrollBanner
        icon={<BookOpen size={15} color="#d8b46a" />}
        title={`华夏将星典藏与卡框工坊 (${state.unlockedFrames.length}/${FRAME_SKIN_DEFINITIONS.length} 框)`}
        subtitle="6 款新国潮皮肤框 × 5 档工艺叠层 = 30 种高定组合 · 解锁无限复用"
        rightText={`估值 ${formatNumber(totalGalleryValue)}`}
        tone="gold"
      />

      {/* 新国潮 6 款卡框皮肤收藏工坊与自由装裱台 */}
      <ImperialPlaque>
        <div className="panel-header" style={{ marginBottom: 8 }}>
          <div>
            <h3 className="panel-title">
              <Frame size={15} color="#d8b46a" /> 卡框皮肤工坊 ({state.unlockedFrames.length}/{FRAME_SKIN_DEFINITIONS.length})
            </h3>
            <div className="panel-sub">免费试穿全部 6 款卡框，解锁后任意名将无限自由搭配</div>
          </div>
          <div style={{ display: 'flex', gap: 5 }}>
            <button
              className="seal-btn seal-btn-bronze seal-btn-sm"
              style={{ padding: '5px 8px' }}
              onClick={() => {
                sound.playTap();
                setFrameOnlyMode((v) => !v);
              }}
            >
              <Layers size={12} /> {frameOnlyMode ? '套图试穿' : '仅看纯框'}
            </button>
            <button
              className="seal-btn seal-btn-crimson seal-btn-sm"
              style={{ padding: '5px 8px' }}
              disabled={frameBoxCooldown > 0}
              onClick={onWatchFrameBox}
            >
              <Eye size={12} />{' '}
              {frameBoxCooldown > 0
                ? formatDuration(frameBoxCooldown)
                : hasLockedFrames
                ? '秘藏框匣'
                : '重抽框匣'}
            </button>
          </div>
        </div>

        {/* 6 款卡框 3×2 直观对比陈列墙（点击即可上大台试穿） */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 7, marginBottom: 10 }}>
          {FRAME_SKIN_DEFINITIONS.map((skin) => {
            const owned = unlockedSet.has(skin.id);
            const selected = skin.id === activeFrame.id;
            const thumbCard: OwnedCard = {
              uid: `skin_thumb_${skin.id}`,
              templateId: skin.recommendedHeroId,
              craft: previewCraft,
              grade: skin.rarity === 'SSR' ? 10 : 8,
              stars: skin.rarity === 'SSR' ? 4 : 2,
              affixIds: ['gold_mount'],
              frameSkinId: skin.id,
              obtainedAt: 0,
            };
            return (
              <div
                key={skin.id}
                onClick={() => {
                  sound.playTap();
                  setActiveFrameId(skin.id);
                }}
                style={{
                  position: 'relative',
                  padding: 4,
                  borderRadius: 5,
                  cursor: 'pointer',
                  border: selected
                    ? `1.5px solid ${skin.accentColor}`
                    : '1px solid rgba(255, 255, 255, 0.08)',
                  background: selected ? 'rgba(216, 180, 106, 0.12)' : 'rgba(13, 13, 17, 0.78)',
                }}
              >
                <div style={{ position: 'relative' }}>
                  <CardVisual
                    card={thumbCard}
                    compact
                    interactive={false}
                    frameSkinOverride={skin.id}
                    frameOnlyPreview={frameOnlyMode}
                  />
                  <span
                    style={{
                      position: 'absolute',
                      top: 4,
                      right: 4,
                      zIndex: 18,
                      padding: '1px 4px',
                      borderRadius: 2,
                      fontSize: 8,
                      fontWeight: 800,
                      background: owned ? 'rgba(31, 100, 90, 0.92)' : 'rgba(12, 12, 16, 0.86)',
                      border: `1px solid ${owned ? '#72cfc1' : 'rgba(224, 194, 132, 0.35)'}`,
                      color: owned ? '#dcfff9' : '#c8c3b8',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 2,
                    }}
                  >
                    {owned ? (
                      <>
                        <Check size={8} /> 已藏
                      </>
                    ) : (
                      <>
                        <Lock size={8} /> 待得
                      </>
                    )}
                  </span>
                </div>
                <div
                  style={{
                    marginTop: 4,
                    textAlign: 'center',
                    fontFamily: 'var(--font-serif)',
                    fontSize: 10.5,
                    fontWeight: 800,
                    color: selected ? '#f6e7c1' : '#dcd7cc',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {skin.name.split('·')[0]}
                </div>
                <div style={{ textAlign: 'center', fontSize: 8.5, color: skin.accentColor, fontWeight: 700 }}>
                  {skin.valueBonus > 0
                    ? `估值+${Math.round(skin.valueBonus * 100)}%`
                    : '默认经典'}
                </div>
              </div>
            );
          })}
        </div>

        {/* 大样 3D 换装台（支持 6 框 × 5 档工艺 × 任意持有名将实时试装） */}
        <div
          style={{
            padding: '12px 10px',
            borderRadius: 5,
            background:
              'radial-gradient(circle at 50% 38%, rgba(216, 180, 106, 0.09), rgba(8, 8, 11, 0.95) 72%)',
            border: '1px solid rgba(224, 194, 132, 0.22)',
          }}
        >
          {/* 5 档工艺叠层预览切换 */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 4, marginBottom: 10 }}>
            {([0, 1, 2, 3, 4] as const).map((tier) => {
              const active = previewCraft === tier;
              return (
                <button
                  key={tier}
                  onClick={() => {
                    sound.playTap();
                    setPreviewCraft(tier);
                  }}
                  style={{
                    padding: '4px 2px',
                    borderRadius: 3,
                    border: active
                      ? `1px solid ${CRAFT_META[tier].color}`
                      : '1px solid rgba(255, 255, 255, 0.08)',
                    background: active ? 'rgba(216, 180, 106, 0.14)' : 'rgba(18, 18, 23, 0.85)',
                    color: active ? '#f6e7c1' : '#85817a',
                    fontSize: 9.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {CRAFT_META[tier].shortName}
                </button>
              );
            })}
          </div>

          <div style={{ width: 212, margin: '0 auto' }}>
            <CardVisual
              card={stageDemoCard}
              interactive
              frameSkinOverride={activeFrame.id}
              frameOnlyPreview={frameOnlyMode}
            />
          </div>

          {/* 皮肤信息与数值加成标签 */}
          <div style={{ marginTop: 10, textAlign: 'center' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span
                style={{
                  padding: '1px 6px',
                  borderRadius: 2,
                  fontSize: 9.5,
                  fontWeight: 800,
                  background: 'rgba(200, 50, 38, 0.22)',
                  border: `1px solid ${activeFrame.accentColor}`,
                  color: activeFrame.accentColor,
                }}
              >
                {activeFrame.rarityLabel}
              </span>
              <span style={{ fontFamily: 'var(--font-serif)', fontSize: 15, fontWeight: 900, color: '#f4f1ea', letterSpacing: 1 }}>
                {activeFrame.name}
              </span>
            </div>
            <div style={{ fontSize: 10.5, color: '#9e9a92', marginTop: 3 }}>{activeFrame.desc}</div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 6, fontSize: 10, fontWeight: 700 }}>
              <span style={{ color: '#e8cc8c' }}>
                藏馆估值 +{Math.round(activeFrame.valueBonus * 100)}%
              </span>
              <span style={{ color: '#72cfc1' }}>
                展柜产金 +{Math.round(activeFrame.hallBonus * 100)}%
              </span>
              <span style={{ color: '#a8a49c' }}>叠加工艺流光</span>
            </div>
          </div>

          {/* 套图试穿或装裱目标名将选择条 */}
          {state.cards.length > 0 && (
            <div style={{ marginTop: 10 }}>
              <div style={{ fontSize: 10, color: '#96928a', marginBottom: 4 }}>
                选择要试穿 / 装裱的名将：
              </div>
              <div style={{ display: 'flex', gap: 5, overflowX: 'auto', paddingBottom: 2, scrollbarWidth: 'none' }}>
                {state.cards.slice(0, 12).map((c) => {
                  const t = TEMPLATE_BY_ID[c.templateId];
                  const isSel = selectedOwnedCard?.uid === c.uid;
                  const equippedHere = (c.frameSkinId ?? 'filament') === activeFrame.id;
                  return (
                    <button
                      key={c.uid}
                      onClick={() => {
                        sound.playTap();
                        setTargetCardUid(c.uid);
                        if (frameOnlyMode) setFrameOnlyMode(false);
                      }}
                      style={{
                        flexShrink: 0,
                        padding: '4px 8px',
                        borderRadius: 3,
                        border: isSel
                          ? '1px solid #d8b46a'
                          : '1px solid rgba(255, 255, 255, 0.1)',
                        background: isSel ? 'rgba(216, 180, 106, 0.16)' : 'rgba(18, 18, 22, 0.88)',
                        color: isSel ? '#f6e7c1' : '#bdb8ae',
                        fontSize: 10.5,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {t?.name}
                      {equippedHere && <span style={{ color: '#72cfc1', marginLeft: 3 }}>✓</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 解锁 / 装裱操作按钮组 */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7, marginTop: 10 }}>
            {isUnlocked ? (
              <>
                <button
                  className="seal-btn seal-btn-gold seal-btn-sm"
                  style={{ padding: '9px 6px' }}
                  disabled={!selectedOwnedCard || isTargetEquipped}
                  onClick={() => {
                    if (selectedOwnedCard) onEquipFrameToCard(selectedOwnedCard.uid, activeFrame.id);
                  }}
                >
                  <Sparkles size={13} />
                  {isTargetEquipped
                    ? '当前名将已装裱'
                    : `装裱给${TEMPLATE_BY_ID[selectedOwnedCard?.templateId ?? '']?.name ?? '名将'}`}
                </button>
                <button
                  className="seal-btn seal-btn-jade seal-btn-sm"
                  style={{ padding: '9px 6px' }}
                  disabled={state.showcaseUids.length === 0}
                  onClick={() => onEquipFrameToShowcase(activeFrame.id)}
                >
                  <Crown size={13} /> 展柜全员换装
                </button>
              </>
            ) : (
              <>
                <button
                  className="seal-btn seal-btn-gold seal-btn-sm"
                  style={{ padding: '9px 6px' }}
                  disabled={!canAffordUnlock}
                  onClick={() => onUnlockFrame(activeFrame.id)}
                >
                  {activeFrame.unlockCostSoul ? (
                    <>
                      <Gem size={13} /> {formatNumber(activeFrame.unlockCostSoul)} 将魂解锁
                    </>
                  ) : (
                    <>
                      <Coins size={13} /> {formatNumber(activeFrame.unlockCostGold ?? 0)} 铜钱解锁
                    </>
                  )}
                </button>
                <button
                  className="seal-btn seal-btn-crimson seal-btn-sm"
                  style={{ padding: '9px 6px' }}
                  disabled={frameBoxCooldown > 0}
                  onClick={onWatchFrameBox}
                >
                  <Eye size={13} />{' '}
                  {frameBoxCooldown > 0 ? `冷却 ${formatDuration(frameBoxCooldown)}` : '秘藏框匣必出新框'}
                </button>
              </>
            )}
          </div>
          {!isUnlocked && (
            <div style={{ marginTop: 6, textAlign: 'center', fontSize: 10, color: '#8f8b84' }}>
              获取途径：{activeFrame.unlockHint}
            </div>
          )}
        </div>
      </ImperialPlaque>

      {/* 三枚典藏功勋里程碑 */}
      <ImperialPlaque>
        <div className="panel-header" style={{ marginBottom: 8 }}>
          <h3 className="panel-title">
            <Trophy size={15} color="#d8b46a" /> 典藏功勋御玺
          </h3>
          <span className="panel-sub">集齐 8 位额外赠送「故宫朱漆」限定卡框</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 7 }}>
          {CODEX_MILESTONES.map((m) => {
            const claimed = state.claimedMilestones.includes(m.id);
            const ready = discoveredCount >= m.reqCount && !claimed;
            return (
              <div
                key={m.id}
                style={{
                  padding: '8px 6px',
                  borderRadius: 4,
                  background: claimed
                    ? 'rgba(31, 100, 90, 0.2)'
                    : ready
                    ? 'rgba(216, 180, 106, 0.14)'
                    : 'rgba(18, 18, 23, 0.85)',
                  border: claimed
                    ? '1px solid rgba(114, 207, 193, 0.5)'
                    : ready
                    ? '1px solid rgba(216, 180, 106, 0.72)'
                    : '1px solid rgba(255, 255, 255, 0.08)',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontFamily: 'var(--font-serif)', fontSize: 12.5, fontWeight: 900, color: '#f4f1ea' }}>
                  {m.title}
                </div>
                <div style={{ fontSize: 9.5, color: '#a8a49c', marginTop: 2 }}>集齐 {m.reqCount} 位传奇</div>
                <div style={{ fontSize: 9.5, color: '#72cfc1', marginTop: 2 }}>{m.bonusLabel}</div>
                <button
                  className={
                    ready
                      ? 'seal-btn seal-btn-gold seal-btn-sm seal-btn-full'
                      : 'seal-btn seal-btn-bronze seal-btn-sm seal-btn-full'
                  }
                  style={{ marginTop: 6, padding: '4px 4px', fontSize: 10 }}
                  disabled={!ready}
                  onClick={() => onClaimMilestone(m.id)}
                >
                  {claimed ? (
                    <>
                      <CheckCircle2 size={11} /> 已领
                    </>
                  ) : ready ? (
                    <>
                      <Gift size={11} /> 领赏
                    </>
                  ) : (
                    `${discoveredCount}/${m.reqCount}`
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </ImperialPlaque>

      {/* 分卷典藏名录 */}
      <ImperialPlaque>
        <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
          {[
            { id: 'all' as const, label: '全部卷册' },
            { id: 's1' as const, label: '第一卷 · 三国群英' },
            { id: 's2' as const, label: '第二卷 · 华夏神韵' },
          ].map((t) => (
            <button
              key={t.id}
              className={
                series === t.id
                  ? 'seal-btn seal-btn-gold seal-btn-sm'
                  : 'seal-btn seal-btn-bronze seal-btn-sm'
              }
              onClick={() => {
                sound.playTap();
                setSeries(t.id);
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 9 }}>
          {filtered.map((tpl) => {
            const entry = state.codex[tpl.id];
            const discovered = Boolean(entry?.discovered);
            const previewCard: OwnedCard = {
              uid: `codex_${tpl.id}`,
              templateId: tpl.id,
              craft: discovered ? entry.maxCraft : 0,
              grade: discovered ? Math.max(6, entry.maxGrade) : 7,
              stars: 1,
              affixIds: ['ink_collect'],
              frameSkinId: 'filament',
              obtainedAt: 0,
            };

            if (!discovered) {
              return (
                <div
                  key={tpl.id}
                  style={{
                    aspectRatio: '3 / 4',
                    position: 'relative',
                    overflow: 'hidden',
                    borderRadius: 6,
                    border: '1px solid rgba(224, 194, 132, 0.2)',
                    background: '#0d0d10',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: 8,
                    textAlign: 'center',
                  }}
                >
                  <img
                    src={tpl.image}
                    alt=""
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      filter: 'brightness(0.14) grayscale(1) blur(2px)',
                    }}
                  />
                  <div style={{ position: 'relative', zIndex: 2 }}>
                    <div style={{ fontSize: 10, fontWeight: 800, color: RARITY_META[tpl.rarity].color }}>
                      {DYNASTY_META[tpl.dynasty].name} · {RARITY_META[tpl.rarity].short}
                    </div>
                    <div style={{ fontFamily: 'var(--font-serif)', fontSize: 15, fontWeight: 900, color: '#d8d4cc', marginTop: 4 }}>
                      {tpl.name}
                    </div>
                    <div style={{ fontSize: 9.5, color: '#7e7a72', marginTop: 4 }}>
                      {tpl.series === 's2' ? '华夏风华/玉玺包' : '群英及以上卡包'}
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <div key={tpl.id}>
                <CardVisual card={previewCard} compact onClick={() => onInspectCard(previewCard)} />
                <div
                  style={{
                    marginTop: 4,
                    textAlign: 'center',
                    fontSize: 9.5,
                    color: CRAFT_META[entry.maxCraft].color,
                    fontWeight: 700,
                  }}
                >
                  最高 {CRAFT_META[entry.maxCraft].shortName} · {entry.maxGrade}分
                </div>
              </div>
            );
          })}
        </div>
      </ImperialPlaque>
    </div>
  );
};
