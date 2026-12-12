import React, { useMemo, useState } from 'react';
import { Coins, Crown, Flame, Lock, Plus, TrendingUp, Eye, Sparkles } from 'lucide-react';
import { TEMPLATE_BY_ID } from '../data/cards';
import {
  formatDuration,
  formatNumber,
  getCardValuation,
  getShowcaseExpandCost,
  getShowcaseGoldPerSec,
  isCardMatchingTrend,
} from '../engine/economy';
import { sound } from '../engine/audio';
import { GameState, OwnedCard } from '../types';
import { CardVisual } from './CardVisual';
import { ImperialPlaque, SilkScrollBanner } from './GameChrome';

interface ShowcaseTabProps {
  state: GameState;
  now: number;
  onToggleShowcase: (uid: string) => void;
  onAutoFillShowcase: () => void;
  onExpandShowcase: () => void;
  onSellCard: (uid: string, doubled?: boolean) => void;
  onSellAllNonShowcaseLow: () => void;
  onWatchSellDouble: (card: OwnedCard) => void;
  onInspectCard: (card: OwnedCard) => void;
}

export const ShowcaseTab: React.FC<ShowcaseTabProps> = ({
  state,
  now,
  onToggleShowcase,
  onAutoFillShowcase,
  onExpandShowcase,
  onSellCard,
  onSellAllNonShowcaseLow,
  onWatchSellDouble,
  onInspectCard,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'trend' | 'idle'>('all');
  const cardMap = useMemo(() => new Map(state.cards.map((c) => [c.uid, c])), [state.cards]);
  const showcaseSet = useMemo(() => new Set(state.showcaseUids), [state.showcaseUids]);

  const busyCampaignSet = useMemo(() => {
    const s = new Set<string>();
    Object.values(state.campaigns).forEach((c) => c.assignedUids.forEach((u) => s.add(u)));
    return s;
  }, [state.campaigns]);

  const goldPerMin = getShowcaseGoldPerSec(state, now) * 60;
  const expandCost = getShowcaseExpandCost(state.showcaseSlots);
  const trendSecondsLeft = Math.max(0, Math.floor((state.marketTrend.expiresAt - now) / 1000));

  const sortedCards = useMemo(() => {
    return [...state.cards]
      .filter((c) => {
        if (filterMode === 'trend') return isCardMatchingTrend(c, state.marketTrend);
        if (filterMode === 'idle') return !showcaseSet.has(c.uid) && !busyCampaignSet.has(c.uid);
        return true;
      })
      .sort(
        (a, b) =>
          getCardValuation(b, state.marketTrend) - getCardValuation(a, state.marketTrend)
      );
  }, [state.cards, state.marketTrend, filterMode, showcaseSet, busyCampaignSet]);

  const sellableLowCards = useMemo(() => {
    return state.cards.filter(
      (c) =>
        !showcaseSet.has(c.uid) &&
        !busyCampaignSet.has(c.uid) &&
        !c.locked &&
        TEMPLATE_BY_ID[c.templateId]?.rarity === 'R' &&
        c.craft <= 1 &&
        c.grade <= 8
    );
  }, [state.cards, showcaseSet, busyCampaignSet]);

  const sellableLowGold = useMemo(
    () => sellableLowCards.reduce((s, c) => s + getCardValuation(c, state.marketTrend), 0),
    [sellableLowCards, state.marketTrend]
  );

  const vipOfferCard = useMemo(() => {
    const candidates = state.cards.filter(
      (c) => !showcaseSet.has(c.uid) && !busyCampaignSet.has(c.uid) && !c.locked
    );
    if (candidates.length === 0) return null;
    return candidates.sort(
      (a, b) => getCardValuation(b, state.marketTrend) - getCardValuation(a, state.marketTrend)
    )[0];
  }, [state.cards, showcaseSet, busyCampaignSet, state.marketTrend]);

  const renderShelfRow = (rowStart: number) => (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        gap: 8,
        padding: '10px 10px 12px',
        background:
          'linear-gradient(180deg, rgba(14, 14, 18, 0.62) 0%, rgba(12, 12, 16, 0.88) 88%, rgba(22, 22, 28, 0.96) 100%)',
        borderBottom: '1px solid rgba(224, 194, 132, 0.3)',
        boxShadow: 'inset 0 10px 22px -12px rgba(246, 231, 193, 0.14)',
      }}
    >
      {[0, 1, 2, 3].map((offset) => {
        const idx = rowStart + offset;
        const unlocked = idx < state.showcaseSlots;
        const uid = unlocked ? state.showcaseUids[idx] : undefined;
        const card = uid ? cardMap.get(uid) : undefined;

        if (!unlocked) {
          return (
            <button
              key={`locked_${idx}`}
              disabled={state.gold < expandCost}
              onClick={onExpandShowcase}
              style={{
                aspectRatio: '3 / 4',
                borderRadius: 6,
                border: '1px dashed rgba(224, 194, 132, 0.28)',
                background: 'rgba(14, 14, 18, 0.72)',
                color: '#9c9890',
                fontSize: 9.5,
                fontWeight: 700,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
                cursor: state.gold >= expandCost ? 'pointer' : 'not-allowed',
              }}
            >
              <Plus size={14} color="#e8b85c" />
              <span>扩位</span>
              <span style={{ color: '#ffd46b', fontSize: 9 }}>{formatNumber(expandCost)}</span>
            </button>
          );
        }

        if (card) {
          return (
            <div key={card.uid}>
              <CardVisual card={card} compact onClick={() => onInspectCard(card)} />
              <button
                onClick={() => {
                  sound.playTap();
                  onToggleShowcase(card.uid);
                }}
                style={{
                  width: '100%',
                  marginTop: 4,
                  padding: '2.5px 0',
                  borderRadius: 3,
                  border: '1px solid rgba(224, 194, 132, 0.28)',
                  background: 'rgba(16, 16, 20, 0.9)',
                  color: '#cfc9be',
                  fontSize: 9.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                撤下
              </button>
            </div>
          );
        }

        return (
          <div
            key={`empty_${idx}`}
            style={{
              aspectRatio: '3 / 4',
              borderRadius: 6,
              border: '1px dashed rgba(224, 194, 132, 0.28)',
              background: 'rgba(16, 16, 20, 0.65)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#8f8b84',
              fontSize: 10,
            }}
          >
            <Crown size={15} opacity={0.55} />
            <span style={{ marginTop: 4 }}>空展位</span>
          </div>
        );
      })}
    </div>
  );

  return (
    <div>
      {/* 顶部古风朱砂双轴卷轴行情诏书 */}
      <SilkScrollBanner
        icon={<TrendingUp size={15} color="#ffd56b" />}
        title={state.marketTrend.title}
        subtitle={state.marketTrend.desc}
        rightText={`${formatDuration(trendSecondsLeft)} 换市`}
        tone="crimson"
      />

      {/* 多宝阁实景木架展台（无厚重圆角框，卡牌直接摆在实景木架与暖射灯下！） */}
      <div style={{ marginBottom: 10 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '6px 11px',
            borderTopLeftRadius: 4,
            borderTopRightRadius: 4,
            background: 'rgba(15, 15, 19, 0.92)',
            borderTop: '1px solid rgba(224, 194, 132, 0.32)',
            borderBottom: '1px solid rgba(224, 194, 132, 0.18)',
          }}
        >
          <div>
            <span
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: 14,
                fontWeight: 900,
                color: '#f4f1ea',
              }}
            >
              黑曜藏宝展柜 ({state.showcaseUids.length}/{state.showcaseSlots})
            </span>
            <span style={{ marginLeft: 8, fontSize: 11, color: '#68eeb9', fontWeight: 800 }}>
              +{formatNumber(goldPerMin)} 铜钱/分
            </span>
          </div>
          <button className="seal-btn seal-btn-gold seal-btn-sm" onClick={onAutoFillShowcase}>
            <Sparkles size={11} /> 最优上架
          </button>
        </div>

        {/* 上层木架（展位 1~4） */}
        {renderShelfRow(0)}
        {/* 下层木架（展位 5~8，含直观扩位点） */}
        {renderShelfRow(4)}
      </div>

      {/* 诸侯特使求购牌匾 */}
      {vipOfferCard && (
        <ImperialPlaque tone="crimson">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 66, flexShrink: 0 }}>
              <CardVisual
                card={vipOfferCard}
                compact
                interactive={false}
                onClick={() => onInspectCard(vipOfferCard)}
              />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <Flame size={14} color="#ff8152" />
                <span
                  style={{
                    fontFamily: 'var(--font-serif)',
                    fontSize: 14,
                    fontWeight: 900,
                    color: '#fff1c8',
                  }}
                >
                  诸侯特使求购 · {TEMPLATE_BY_ID[vipOfferCard.templateId]?.name}
                </span>
              </div>
              <div style={{ fontSize: 11, color: '#e6c8a0', marginTop: 3 }}>
                现价{' '}
                <strong style={{ color: '#ffd566' }}>
                  {formatNumber(getCardValuation(vipOfferCard, state.marketTrend))} 铜钱
                </strong>
                {isCardMatchingTrend(vipOfferCard, state.marketTrend) && (
                  <span style={{ color: '#ff9668', marginLeft: 4 }}>（命中热门溢价）</span>
                )}
              </div>
              <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                <button
                  className="seal-btn seal-btn-bronze seal-btn-sm"
                  onClick={() => onSellCard(vipOfferCard.uid, false)}
                >
                  <Coins size={12} /> 卖出
                </button>
                <button
                  className="seal-btn seal-btn-gold seal-btn-sm"
                  onClick={() => onWatchSellDouble(vipOfferCard)}
                >
                  <Eye size={12} /> 翻倍卖 ({formatNumber(getCardValuation(vipOfferCard, state.marketTrend) * 2)})
                </button>
              </div>
            </div>
          </div>
        </ImperialPlaque>
      )}

      {/* 藏馆名将总库存牌匾 */}
      <ImperialPlaque>
        <div className="panel-header">
          <div>
            <h3 className="panel-title">藏经阁名将录 ({state.cards.length} 张)</h3>
            <div className="panel-sub">点卡 3D 赏鉴，或一键陈列/挂牌售卖</div>
          </div>
          {sellableLowCards.length > 0 && (
            <button className="seal-btn seal-btn-crimson seal-btn-sm" onClick={onSellAllNonShowcaseLow}>
              速卖{sellableLowCards.length}张 (+{formatNumber(sellableLowGold)})
            </button>
          )}
        </div>

        <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
          {[
            { id: 'all' as const, label: '全部名将' },
            { id: 'trend' as const, label: '行情溢价' },
            { id: 'idle' as const, label: '闲置未上阵' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                sound.playTap();
                setFilterMode(tab.id);
              }}
              className={
                filterMode === tab.id
                  ? 'seal-btn seal-btn-gold seal-btn-sm'
                  : 'seal-btn seal-btn-bronze seal-btn-sm'
              }
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
          {sortedCards.map((card) => {
            const inShowcase = showcaseSet.has(card.uid);
            const inCampaign = busyCampaignSet.has(card.uid);
            const matching = isCardMatchingTrend(card, state.marketTrend);
            const val = getCardValuation(card, state.marketTrend);
            return (
              <div key={card.uid} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <CardVisual
                  card={card}
                  compact
                  showValue
                  trend={state.marketTrend}
                  badgeOverlay={
                    inShowcase
                      ? '展柜生财'
                      : inCampaign
                      ? '战区驻守'
                      : matching
                      ? '热门溢价'
                      : undefined
                  }
                  onClick={() => onInspectCard(card)}
                />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
                  <button
                    className={
                      inShowcase
                        ? 'seal-btn seal-btn-bronze seal-btn-sm'
                        : 'seal-btn seal-btn-jade seal-btn-sm'
                    }
                    style={{ padding: '4px 2px', fontSize: 10 }}
                    onClick={() => {
                      sound.playTap();
                      onToggleShowcase(card.uid);
                    }}
                  >
                    {inShowcase ? '撤展' : '陈列'}
                  </button>
                  <button
                    className="seal-btn seal-btn-bronze seal-btn-sm"
                    style={{ padding: '4px 2px', fontSize: 10 }}
                    disabled={inShowcase || inCampaign || card.locked}
                    onClick={() => onSellCard(card.uid, false)}
                  >
                    {card.locked ? <Lock size={10} /> : `卖${formatNumber(val)}`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </ImperialPlaque>
    </div>
  );
};
