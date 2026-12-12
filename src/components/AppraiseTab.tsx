import React, { useMemo, useState } from 'react';
import { Sparkles, Star, Eye, ShieldCheck, ScrollText, Coins, RefreshCw } from 'lucide-react';
import { CRAFT_META, GRADE_META, RARE_TITLE_BY_ID, TEMPLATE_BY_ID } from '../data/cards';
import {
  formatNumber,
  getAppraiseCostGold,
  getAppraiseSuccessChance,
  getCardAffixes,
  getCardEffectiveStats,
  getCardValuation,
  getReforgeAffixCostGold,
  getStarUpgradeCostSoul,
} from '../engine/economy';
import { sound } from '../engine/audio';
import { GameState, OwnedCard } from '../types';
import { CardVisual } from './CardVisual';
import { ImperialPlaque } from './GameChrome';

interface AppraiseTabProps {
  state: GameState;
  selectedUid: string | null;
  lastFeedback: { text: string; jackpot: boolean } | null;
  onSelectCard: (uid: string) => void;
  onAppraiseWithGold: (uid: string) => void;
  onAppraiseWithScroll: (uid: string) => void;
  onAppraiseWithAd: (uid: string) => void;
  onReforgeAffixes: (uid: string) => void;
  onUpgradeStar: (uid: string) => void;
  onInspectCard: (card: OwnedCard) => void;
}

export const AppraiseTab: React.FC<AppraiseTabProps> = ({
  state,
  selectedUid,
  lastFeedback,
  onSelectCard,
  onAppraiseWithGold,
  onAppraiseWithScroll,
  onAppraiseWithAd,
  onReforgeAffixes,
  onUpgradeStar,
  onInspectCard,
}) => {
  const [animating, setAnimating] = useState(false);

  const sortedCards = useMemo(
    () => [...state.cards].sort((a, b) => getCardValuation(b) - getCardValuation(a)),
    [state.cards]
  );

  const activeCard = useMemo(() => {
    if (selectedUid) {
      const found = state.cards.find((c) => c.uid === selectedUid);
      if (found) return found;
    }
    return sortedCards[0] ?? null;
  }, [state.cards, selectedUid, sortedCards]);

  const runWithForgeFx = (fn: () => void) => {
    setAnimating(true);
    sound.playSealStamp();
    setTimeout(() => {
      fn();
      setAnimating(false);
    }, 300);
  };

  if (!activeCard) {
    return (
      <ImperialPlaque style={{ textAlign: 'center', marginTop: 40 }}>
        暂无可精裱的名将卡，请先前往点将祭坛开包。
      </ImperialPlaque>
    );
  }

  const tpl = TEMPLATE_BY_ID[activeCard.templateId];
  const craftInfo = CRAFT_META[activeCard.craft];
  const nextCraftInfo =
    activeCard.craft < 4 ? CRAFT_META[(activeCard.craft + 1) as 1 | 2 | 3 | 4] : null;
  const gradeInfo = GRADE_META[activeCard.grade] ?? GRADE_META[7];
  const stats = getCardEffectiveStats(activeCard);
  const currentVal = getCardValuation(activeCard);
  const goldCost = getAppraiseCostGold(activeCard);
  const reforgeCost = getReforgeAffixCostGold(activeCard);
  const soulCost = getStarUpgradeCostSoul(activeCard);
  const successRate = Math.round(getAppraiseSuccessChance(activeCard, state.appraiseLevel) * 100);
  const isMaxCraftAndGrade = activeCard.craft === 4 && activeCard.grade === 10;
  const affixes = getCardAffixes(activeCard);
  const rareTitle = activeCard.rareTitleId ? RARE_TITLE_BY_ID[activeCard.rareTitleId] : undefined;

  return (
    <div className="stage-full-layout">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 4px' }}>
        <div>
          <div
            style={{
              fontFamily: 'var(--font-serif)',
              fontSize: 18,
              fontWeight: 900,
              letterSpacing: 1.5,
              color: '#f9ecc7',
              textShadow: '0 2px 8px #000',
            }}
          >
            精裱装潢台 · {tpl?.name}
          </div>
          <div style={{ fontSize: 11, color: '#dfc69c', textShadow: '0 2px 4px #000' }}>
            {isMaxCraftAndGrade
              ? '已臻极境：传世错金全息 · 拾分玉玺'
              : `冲刺【${nextCraftInfo ? nextCraftInfo.name : '拾分玉玺'}】· 跃迁率 ${successRate}%`}
          </div>
        </div>
        <div
          style={{
            padding: '4px 10px',
            borderRadius: 3,
            background: 'rgba(16, 16, 20, 0.9)',
            border: '1px solid rgba(224, 194, 132, 0.36)',
            fontFamily: 'var(--font-serif)',
            fontSize: 11.5,
            fontWeight: 800,
            color: '#f4f1ea',
          }}
        >
          精裱卷 ×{state.scrolls}
        </div>
      </div>

      {/* 中央神炉上方悬浮实体卡框精修大卡 */}
      <div
        style={{
          position: 'relative',
          flex: 1,
          minHeight: 266,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '6px 0 18px',
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 2,
            top: '30%',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            zIndex: 8,
          }}
        >
          <div
            style={{
              padding: '5px 8px',
              borderRadius: 3,
              background: 'rgba(14, 14, 18, 0.88)',
              borderLeft: `2px solid ${craftInfo.color}`,
              borderTop: '1px solid rgba(224, 194, 132, 0.16)',
              borderBottom: '1px solid rgba(224, 194, 132, 0.16)',
            }}
          >
            <div style={{ fontSize: 9, color: '#a89270' }}>当前工艺</div>
            <div style={{ fontFamily: 'var(--font-serif)', fontSize: 12, fontWeight: 900, color: craftInfo.color }}>
              {craftInfo.shortName}
            </div>
          </div>
          <div
            style={{
              padding: '5px 8px',
              borderRadius: 3,
              background: 'rgba(14, 14, 18, 0.88)',
              borderLeft: `2px solid ${gradeInfo.color}`,
              borderTop: '1px solid rgba(224, 194, 132, 0.16)',
              borderBottom: '1px solid rgba(224, 194, 132, 0.16)',
            }}
          >
            <div style={{ fontSize: 9, color: '#a89270' }}>玉玺鉴证</div>
            <div style={{ fontFamily: 'var(--font-serif)', fontSize: 12, fontWeight: 900, color: gradeInfo.color }}>
              {gradeInfo.cnScore}分·{gradeInfo.seal}
            </div>
          </div>
        </div>

        <div className={animating ? 'shake-stage' : 'float-hover'} style={{ width: 178, zIndex: 10 }}>
          <CardVisual card={activeCard} onClick={() => onInspectCard(activeCard)} />
        </div>

        <div
          style={{
            position: 'absolute',
            right: 2,
            top: '30%',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            zIndex: 8,
            textAlign: 'right',
          }}
        >
          <div
            style={{
              padding: '5px 8px',
              borderRadius: 3,
              background: 'rgba(14, 14, 18, 0.88)',
              borderRight: '2px solid #d8b46a',
              borderTop: '1px solid rgba(224, 194, 132, 0.16)',
              borderBottom: '1px solid rgba(224, 194, 132, 0.16)',
            }}
          >
            <div style={{ fontSize: 9, color: '#a89270' }}>星级战力</div>
            <div style={{ fontSize: 12, fontWeight: 900, color: '#f4c762' }}>
              {activeCard.stars}★ · {formatNumber(stats.power)}
            </div>
          </div>
          <div
            style={{
              padding: '5px 8px',
              borderRadius: 3,
              background: 'rgba(14, 14, 18, 0.88)',
              borderRight: '2px solid #72cfc1',
              borderTop: '1px solid rgba(224, 194, 132, 0.16)',
              borderBottom: '1px solid rgba(224, 194, 132, 0.16)',
            }}
          >
            <div style={{ fontSize: 9, color: '#a89270' }}>藏馆估值</div>
            <div style={{ fontSize: 12, fontWeight: 900, color: '#7adbc9' }}>
              {formatNumber(currentVal)}
            </div>
          </div>
        </div>
      </div>

      {/* 下半区：词条与称号直出展示 + 精裱/洗炼/升星操作 */}
      <div>
        {lastFeedback && (
          <div
            style={{
              marginBottom: 7,
              padding: '6px 12px',
              textAlign: 'center',
              fontFamily: 'var(--font-serif)',
              fontSize: 12.5,
              fontWeight: 800,
              background: lastFeedback.jackpot
                ? 'linear-gradient(90deg, rgba(118, 26, 18, 0.92), rgba(186, 118, 28, 0.94), rgba(118, 26, 18, 0.92))'
                : 'rgba(26, 18, 11, 0.92)',
              border: '1px solid #e6ba60',
              color: '#fff6da',
            }}
          >
            {lastFeedback.text}
          </div>
        )}

        <ImperialPlaque style={{ marginBottom: 8 }}>
          {/* 当前词条与觉醒称号一览 */}
          <div
            style={{
              marginBottom: 9,
              padding: '8px 9px',
              borderRadius: 4,
              background: 'rgba(18, 18, 23, 0.86)',
              border: '1px solid rgba(224, 194, 132, 0.18)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
              <span style={{ fontFamily: 'var(--font-serif)', fontSize: 12, fontWeight: 800, color: '#f3ddae' }}>
                称号：{rareTitle ? <strong style={{ color: rareTitle.color }}>【{rareTitle.name}】</strong> : '尚未觉醒（精裱或洗炼可觉醒）'}
              </span>
              {rareTitle && <span style={{ fontSize: 10, color: '#8ad8c8' }}>{rareTitle.desc}</span>}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
              {affixes.map((a) => (
                <span
                  key={a.id}
                  style={{
                    padding: '2px 6px',
                    fontSize: 10,
                    fontWeight: 700,
                    background:
                      a.tier === 'mythic'
                        ? 'rgba(200, 50, 38, 0.24)'
                        : a.tier === 'gold'
                        ? 'rgba(216, 180, 106, 0.14)'
                        : 'rgba(255, 255, 255, 0.05)',
                    border: `1px solid ${
                      a.tier === 'mythic' ? '#f3cb72' : a.tier === 'gold' ? 'rgba(216, 180, 106, 0.5)' : 'rgba(255, 255, 255, 0.14)'
                    }`,
                    borderRadius: 3,
                    color: '#f4f1ea',
                  }}
                >
                  {a.name} · {a.desc}
                </span>
              ))}
            </div>
          </div>

          {!isMaxCraftAndGrade ? (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
              <button
                className="seal-btn seal-btn-gold seal-btn-sm"
                style={{ padding: '9px 6px' }}
                disabled={state.gold < goldCost || animating}
                onClick={() => runWithForgeFx(() => onAppraiseWithGold(activeCard.uid))}
              >
                <Coins size={13} /> 铜钱精裱 {formatNumber(goldCost)}
              </button>
              <button
                className="seal-btn seal-btn-jade seal-btn-sm"
                style={{ padding: '9px 6px' }}
                disabled={state.scrolls < 1 || animating}
                onClick={() => runWithForgeFx(() => onAppraiseWithScroll(activeCard.uid))}
              >
                <ScrollText size={13} /> 精裱卷免费冲 ({state.scrolls})
              </button>
            </div>
          ) : (
            <div style={{ textAlign: 'center', color: '#f4c762', fontWeight: 800, fontSize: 12.5, padding: '4px 0 6px' }}>
              <ShieldCheck size={14} style={{ verticalAlign: -2 }} /> 已达巅峰工艺与拾分玉玺！可继续洗炼神话词条与升星
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6, marginTop: 7 }}>
            <button
              className="seal-btn seal-btn-bronze seal-btn-sm"
              style={{ padding: '8px 4px', fontSize: 10.5 }}
              disabled={state.gold < reforgeCost || animating}
              onClick={() => runWithForgeFx(() => onReforgeAffixes(activeCard.uid))}
            >
              <RefreshCw size={12} /> 洗词条 {formatNumber(reforgeCost)}
            </button>
            {!isMaxCraftAndGrade ? (
              <button
                className="seal-btn seal-btn-crimson seal-btn-sm"
                style={{ padding: '8px 4px', fontSize: 10.5 }}
                disabled={animating}
                onClick={() => onAppraiseWithAd(activeCard.uid)}
              >
                <Eye size={12} /> 免费重鉴
              </button>
            ) : (
              <button
                className="seal-btn seal-btn-gold seal-btn-sm"
                style={{ padding: '8px 4px', fontSize: 10.5 }}
                disabled={state.gold < reforgeCost || animating}
                onClick={() => runWithForgeFx(() => onReforgeAffixes(activeCard.uid))}
              >
                <Sparkles size={12} /> 追神话词条
              </button>
            )}
            <button
              className="seal-btn seal-btn-bronze seal-btn-sm"
              style={{ padding: '8px 4px', fontSize: 10.5 }}
              disabled={activeCard.stars >= 5 || state.soul < soulCost}
              onClick={() => runWithForgeFx(() => onUpgradeStar(activeCard.uid))}
            >
              <Star size={11} color="#f2c45a" fill="#f2c45a" />
              {activeCard.stars >= 5 ? '已满5★' : `升星 ${formatNumber(soulCost)}`}
            </button>
          </div>
        </ImperialPlaque>

        {/* 横向漆木选卡卷轴 */}
        <div
          style={{
            display: 'flex',
            gap: 8,
            overflowX: 'auto',
            padding: '4px 4px 2px',
            scrollbarWidth: 'none',
          }}
        >
          {sortedCards.map((c) => {
            const selected = c.uid === activeCard.uid;
            return (
              <div
                key={c.uid}
                style={{
                  width: 72,
                  flexShrink: 0,
                  padding: selected ? 2 : 0,
                  background: selected ? '#e6ba5e' : 'transparent',
                  transform: selected ? 'translateY(-3px)' : 'none',
                  transition: 'transform 0.16s ease',
                }}
              >
                <CardVisual
                  card={c}
                  compact
                  interactive={false}
                  onClick={() => {
                    sound.playTap();
                    onSelectCard(c.uid);
                  }}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
