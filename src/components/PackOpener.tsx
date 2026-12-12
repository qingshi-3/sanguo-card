import React, { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Coins,
  Eye,
  Zap,
  Crown,
  ArrowUpCircle,
  Frame,
} from 'lucide-react';
import {
  CRAFT_META,
  FRAME_SKIN_BY_ID,
  PACK_BY_ID,
  PACK_DEFINITIONS,
  TEMPLATE_BY_ID,
} from '../data/cards';
import {
  formatDuration,
  formatNumber,
  getAltarUpgradeCost,
  getCardValuation,
  isAutoOpenActive,
  isLuckyBuffActive,
} from '../engine/economy';
import { sound } from '../engine/audio';
import { FrameDropResult, GameState, OwnedCard, PackId } from '../types';
import { CardVisual } from './CardVisual';
import { ImperialPlaque, SideMedallion } from './GameChrome';

interface PackOpenerProps {
  state: GameState;
  now: number;
  pendingCards: OwnedCard[] | null;
  pendingNewIds: Set<string>;
  pendingFrameDrop: FrameDropResult | null;
  selectedPack: PackId;
  onSelectPack: (id: PackId) => void;
  onBuyAndOpen: (packId: PackId, count: number, useInventory?: boolean) => void;
  onFinishReveal: (sellLowValue: boolean) => void;
  onInspectCard: (card: OwnedCard) => void;
  onGoFrameWorkshop: () => void;
  onUpgradeAltar: () => void;
  onWatchLuckyBuff: () => void;
  onWatchFreeGoldPack: () => void;
  onWatchAutoOpen: () => void;
}

export const PackOpener: React.FC<PackOpenerProps> = ({
  state,
  now,
  pendingCards,
  pendingNewIds,
  pendingFrameDrop,
  selectedPack,
  onSelectPack,
  onBuyAndOpen,
  onFinishReveal,
  onInspectCard,
  onGoFrameWorkshop,
  onUpgradeAltar,
  onWatchLuckyBuff,
  onWatchFreeGoldPack,
  onWatchAutoOpen,
}) => {
  const packIndex = PACK_DEFINITIONS.findIndex((p) => p.id === selectedPack);
  const packDef = PACK_BY_ID[selectedPack];
  const invCount = state.packInventory[selectedPack] ?? 0;
  const luckyLeft = Math.max(0, Math.floor((state.adStats.luckyBuffUntil - now) / 1000));
  const autoLeft = Math.max(0, Math.floor((state.adStats.autoOpenUntil - now) / 1000));
  const freePackCooldown = Math.max(
    0,
    Math.floor((state.adStats.freeGoldPackReadyAt - now) / 1000)
  );
  const altarCost = getAltarUpgradeCost(state.altarLevel);

  const [tearProgress, setTearProgress] = useState(0);
  const [isTearing, setIsTearing] = useState(false);
  const [burstActive, setBurstActive] = useState(false);
  const tearTrackRef = useRef<HTMLDivElement>(null);
  const burstCanvasRef = useRef<HTMLCanvasElement>(null);
  const [revealedSet, setRevealedSet] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (pendingCards && pendingCards.length > 0) {
      setRevealedSet(new Set());
      setBurstActive(true);
      const t = setTimeout(() => setBurstActive(false), 950);
      return () => clearTimeout(t);
    }
  }, [pendingCards]);

  useEffect(() => {
    if (!burstActive) return;
    const canvas = burstCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = (canvas.width = 420);
    const h = (canvas.height = 420);
    const cx = w / 2;
    const cy = h / 2;
    const sparks = Array.from({ length: 72 }, () => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 3 + Math.random() * 8;
      return {
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: 1.5 + Math.random() * 3.4,
        life: 1,
        hue: 34 + Math.random() * 26,
      };
    });

    let raf = 0;
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      let alive = false;
      for (const s of sparks) {
        if (s.life <= 0) continue;
        alive = true;
        s.x += s.vx;
        s.y += s.vy;
        s.vx *= 0.96;
        s.vy *= 0.96;
        s.life -= 0.024;
        ctx.beginPath();
        ctx.fillStyle = `hsla(${s.hue}, 100%, 74%, ${Math.max(0, s.life)})`;
        ctx.arc(s.x, s.y, s.r * s.life, 0, Math.PI * 2);
        ctx.fill();
      }
      if (alive) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [burstActive]);

  const cyclePack = (dir: -1 | 1) => {
    sound.playTap();
    const nextIdx = (packIndex + dir + PACK_DEFINITIONS.length) % PACK_DEFINITIONS.length;
    onSelectPack(PACK_DEFINITIONS[nextIdx].id);
  };

  const triggerSinglePack = () => {
    sound.playPackTear();
    setTearProgress(0);
    setIsTearing(false);
    if (invCount > 0) {
      onBuyAndOpen(selectedPack, 1, true);
    } else if (state.gold >= packDef.costGold) {
      onBuyAndOpen(selectedPack, 1, false);
    }
  };

  const handleTearPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isTearing || !tearTrackRef.current) return;
    const rect = tearTrackRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setTearProgress(ratio);
    if (ratio >= 0.78) triggerSinglePack();
  };

  const handleRevealCard = (card: OwnedCard) => {
    if (revealedSet.has(card.uid)) {
      onInspectCard(card);
      return;
    }
    const tpl = TEMPLATE_BY_ID[card.templateId];
    sound.playCardReveal(tpl?.rarity === 'SSR', card.craft >= 3 || card.grade === 10);
    setRevealedSet((prev) => new Set(prev).add(card.uid));
  };

  const handleRevealAll = () => {
    if (!pendingCards) return;
    let hasSSR = false;
    let hasHolo = false;
    const next = new Set<string>();
    for (const c of pendingCards) {
      next.add(c.uid);
      if (TEMPLATE_BY_ID[c.templateId]?.rarity === 'SSR') hasSSR = true;
      if (c.craft >= 3 || c.grade === 10) hasHolo = true;
    }
    sound.playCardReveal(hasSSR, hasHolo);
    setRevealedSet(next);
  };

  /* ===== 开包揭晓态：全祭坛沉浸翻牌 ===== */
  if (pendingCards && pendingCards.length > 0) {
    const allRevealed = revealedSet.size >= pendingCards.length;
    const totalBatchValue = pendingCards.reduce(
      (sum, c) => sum + getCardValuation(c, state.marketTrend),
      0
    );
    const lowCards = pendingCards.filter(
      (c) => TEMPLATE_BY_ID[c.templateId]?.rarity === 'R' && c.craft === 0 && c.grade <= 8
    );
    const lowGold = lowCards.reduce(
      (sum, c) => sum + getCardValuation(c, state.marketTrend),
      0
    );

    return (
      <div className="stage-full-layout" style={{ position: 'relative' }}>
        <canvas
          ref={burstCanvasRef}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            zIndex: 30,
          }}
        />

        <ImperialPlaque>
          <div className="panel-header">
            <div>
              <h2 className="panel-title">
                <Sparkles size={16} color="#ffd56b" /> 金封已破 · 翻阅将星
              </h2>
              <div className="panel-sub">
                共 {pendingCards.length} 张 · 估值{' '}
                <strong style={{ color: '#ffd66d' }}>{formatNumber(totalBatchValue)} 铜钱</strong>
              </div>
            </div>
            {!allRevealed && (
              <button className="seal-btn seal-btn-gold seal-btn-sm" onClick={handleRevealAll}>
                一键全翻
              </button>
            )}
          </div>

          {pendingFrameDrop && (
            <div
              style={{
                marginBottom: 10,
                padding: '8px 10px',
                borderRadius: 4,
                background: 'linear-gradient(90deg, rgba(200, 50, 38, 0.22), rgba(216, 180, 106, 0.16))',
                border: `1px solid ${FRAME_SKIN_BY_ID[pendingFrameDrop.frameId].accentColor}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontFamily: 'var(--font-serif)', fontSize: 12.5, fontWeight: 900, color: '#f6e7c1', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Frame size={13} color={FRAME_SKIN_BY_ID[pendingFrameDrop.frameId].accentColor} />
                  {pendingFrameDrop.isDuplicate
                    ? `卡框彩蛋【${FRAME_SKIN_BY_ID[pendingFrameDrop.frameId].name}】重复折算`
                    : `彩蛋解锁限定卡框【${FRAME_SKIN_BY_ID[pendingFrameDrop.frameId].name}】！`}
                </div>
                <div style={{ fontSize: 10.5, color: '#d0cbc0', marginTop: 2 }}>
                  {pendingFrameDrop.isDuplicate
                    ? `自动返还 +${pendingFrameDrop.refundScrolls} 精裱卷 · +${formatNumber(pendingFrameDrop.refundGold)} 铜钱`
                    : `已入卡框工坊（全卡无限复用 · 估值+${Math.round(FRAME_SKIN_BY_ID[pendingFrameDrop.frameId].valueBonus * 100)}%）`}
                </div>
              </div>
              {!pendingFrameDrop.isDuplicate && (
                <button
                  className="seal-btn seal-btn-gold seal-btn-sm"
                  style={{ whiteSpace: 'nowrap', padding: '5px 8px' }}
                  onClick={() => {
                    onFinishReveal(false);
                    onGoFrameWorkshop();
                  }}
                >
                  去换装
                </button>
              )}
            </div>
          )}

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: pendingCards.length <= 4 ? 'repeat(2, 1fr)' : 'repeat(3, 1fr)',
              gap: 10,
              marginBottom: 14,
            }}
          >
            {pendingCards.map((card) => {
              const isRevealed = revealedSet.has(card.uid);
              const tpl = TEMPLATE_BY_ID[card.templateId];
              const previewClass =
                card.craft === 4
                  ? 'preview-holo'
                  : tpl?.rarity === 'SSR' || card.craft === 3
                  ? 'preview-ssr'
                  : tpl?.rarity === 'SR'
                  ? 'preview-sr'
                  : '';

              return (
                <div key={card.uid} className="flip-slot">
                  <div className={`flip-inner ${isRevealed ? 'revealed' : ''}`}>
                    <div
                      className={`flip-face flip-back ${previewClass}`}
                      onClick={() => handleRevealCard(card)}
                    >
                      <div
                        style={{
                          width: 48,
                          height: 48,
                          border: '1.5px solid #ecc474',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background:
                            'linear-gradient(155deg, rgba(176, 40, 28, 0.92), rgba(92, 18, 12, 0.96))',
                          boxShadow:
                            'inset 0 0 0 2px rgba(255, 224, 168, 0.28), 0 0 18px rgba(212, 58, 38, 0.42)',
                        }}
                      >
                        <span
                          style={{
                            fontFamily: 'var(--font-serif)',
                            fontSize: 22,
                            fontWeight: 900,
                            color: '#fff2d2',
                          }}
                        >
                          玺
                        </span>
                      </div>
                      <div style={{ marginTop: 12, fontSize: 11, color: '#e6c88c', fontWeight: 800 }}>
                        {card.craft === 4
                          ? '全息异象！'
                          : tpl?.rarity === 'SSR'
                          ? '金光冲霄！'
                          : '点击揭晓'}
                      </div>
                    </div>
                    <div className="flip-face flip-front">
                      <CardVisual
                        card={card}
                        compact={pendingCards.length > 4}
                        showValue
                        trend={state.marketTrend}
                        badgeOverlay={pendingNewIds.has(card.templateId) ? '新收录' : undefined}
                        onClick={() => onInspectCard(card)}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className="seal-btn seal-btn-gold seal-btn-full"
              onClick={() => {
                if (!allRevealed) handleRevealAll();
                else onFinishReveal(false);
              }}
            >
              {allRevealed ? '全部收入藏经阁' : '立即揭晓全部将星'}
            </button>
            {allRevealed && lowCards.length > 0 && (
              <button
                className="seal-btn seal-btn-crimson seal-btn-sm"
                style={{ whiteSpace: 'nowrap', padding: '0 12px' }}
                onClick={() => onFinishReveal(true)}
              >
                <Coins size={13} /> 速卖低品 +{formatNumber(lowGold)}
              </button>
            )}
          </div>
        </ImperialPlaque>
      </div>
    );
  }

  /* ===== 主祭坛全景舞台（无笨重方框，卡包悬浮八卦石台上 + 右侧手游雕金挂件） ===== */
  const canAffordSingle = invCount > 0 || state.gold >= packDef.costGold;
  const canAffordFive = invCount >= 5 || state.gold >= packDef.costGold * 5;

  const ssrRate = Math.min(
    85,
    Math.round(
      packDef.rarityWeights.SSR *
        (1 + (state.altarLevel - 1) * 0.14 + (isLuckyBuffActive(state, now) ? 0.5 : 0))
    )
  );
  const holoRate = (
    packDef.craftWeights[4] *
    (1 + (state.altarLevel - 1) * 0.7 + (isLuckyBuffActive(state, now) ? 0.8 : 0))
  ).toFixed(1);

  return (
    <div className="stage-full-layout" style={{ position: 'relative', minHeight: '100%' }}>
      {/* 顶部悬浮三档卡包古籍书签切换条 */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginTop: 2 }}>
        {PACK_DEFINITIONS.map((p) => {
          const active = p.id === selectedPack;
          const stock = state.packInventory[p.id] ?? 0;
          return (
            <button
              key={p.id}
              onClick={() => {
                sound.playTap();
                onSelectPack(p.id);
              }}
              style={{
                position: 'relative',
                border: active
                  ? '1px solid #f4dfa8'
                  : '1px solid rgba(224, 194, 132, 0.22)',
                borderRadius: 3,
                padding: '5px 12px',
                cursor: 'pointer',
                fontFamily: 'var(--font-serif)',
                fontSize: 12,
                fontWeight: 900,
                letterSpacing: 1,
                color: active ? '#101014' : '#cfc9be',
                background: active
                  ? 'linear-gradient(135deg, #f6e6be, #cfa350)'
                  : 'rgba(16, 16, 20, 0.88)',
                boxShadow: active ? '0 4px 14px rgba(216, 180, 106, 0.24)' : 'none',
              }}
            >
              {p.name.replace('秘宝包', '包')}
              {stock > 0 && (
                <span
                  style={{
                    marginLeft: 4,
                    color: active ? '#9e190d' : '#f29b64',
                    fontFamily: 'var(--font-sans)',
                    fontSize: 10.5,
                  }}
                >
                  ×{stock}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 中央全景实景舞台：真透明抠图卡包凌空浮于八卦石台之上 + 右侧垂直雕金挂件 */}
      <div
        style={{
          position: 'relative',
          flex: 1,
          minHeight: 280,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          paddingRight: 48,
        }}
      >
        {/* 左侧翻包古铜窗格按钮 */}
        <button
          onClick={() => cyclePack(-1)}
          aria-label="上一档卡包"
          style={{
            position: 'absolute',
            left: 4,
            top: '44%',
            transform: 'translateY(-50%)',
            width: 30,
            height: 42,
            border: '1px solid rgba(224, 194, 132, 0.32)',
            borderRadius: 3,
            background: 'rgba(15, 15, 19, 0.88)',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.5)',
            color: '#e8cc8c',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 12,
          }}
        >
          <ChevronLeft size={16} />
        </button>

        {/* 中央凌空悬浮真透明 3D 实体卡包 */}
        <div
          className="float-hover"
          onClick={() => {
            if (canAffordSingle) triggerSinglePack();
          }}
          style={{
            position: 'relative',
            width: 176,
            textAlign: 'center',
            cursor: canAffordSingle ? 'pointer' : 'default',
            zIndex: 8,
          }}
        >
          {/* 柔和八卦神光背晕 */}
          <div
            style={{
              position: 'absolute',
              inset: -24,
              borderRadius: '50%',
              background:
                selectedPack === 'imperial'
                  ? 'radial-gradient(circle, rgba(255, 198, 72, 0.42), transparent 64%)'
                  : selectedPack === 'royal'
                  ? 'radial-gradient(circle, rgba(188, 118, 255, 0.36), transparent 64%)'
                  : 'radial-gradient(circle, rgba(84, 212, 182, 0.3), transparent 64%)',
              pointerEvents: 'none',
            }}
          />
          <img
            src={packDef.image}
            alt={packDef.name}
            draggable={false}
            style={{
              position: 'relative',
              width: '100%',
              maxHeight: 246,
              height: 'auto',
              objectFit: 'contain',
              display: 'block',
              margin: '0 auto',
              filter:
                selectedPack === 'imperial'
                  ? 'drop-shadow(0 18px 20px rgba(0, 0, 0, 0.92)) drop-shadow(0 0 18px rgba(255, 198, 72, 0.45))'
                  : selectedPack === 'royal'
                  ? 'drop-shadow(0 18px 20px rgba(0, 0, 0, 0.92)) drop-shadow(0 0 18px rgba(190, 120, 255, 0.42))'
                  : 'drop-shadow(0 18px 20px rgba(0, 0, 0, 0.92)) drop-shadow(0 0 14px rgba(110, 216, 186, 0.32))',
              transform: isTearing
                ? `scale(${1 + tearProgress * 0.08}) rotate(${(tearProgress - 0.3) * 6}deg)`
                : 'none',
              transition: isTearing ? 'none' : 'transform 0.22s ease',
            }}
          />

          {/* 卡包名号与爆率浮空金签（紧贴卡包下方，悬于八卦石台上空） */}
          <div style={{ marginTop: 8, position: 'relative', zIndex: 4 }}>
            <div
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: 19,
                fontWeight: 900,
                letterSpacing: 2,
                background: 'linear-gradient(180deg, #fff8de 0%, #f0c25d 60%, #b87c20 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                filter: 'drop-shadow(0 3px 6px rgba(0, 0, 0, 0.98))',
              }}
            >
              {packDef.name}
            </div>
            <div
              style={{
                marginTop: 2,
                fontSize: 11,
                fontWeight: 700,
                color: '#f2dbb0',
                textShadow: '0 2px 6px #000',
                whiteSpace: 'nowrap',
              }}
            >
              {packDef.cardsPerPack}张/包 · SSR <span style={{ color: '#ffd562' }}>{ssrRate}%</span> · 全息{' '}
              <span style={{ color: '#ff8ee8' }}>{holoRate}%</span>
            </div>
          </div>
        </div>

        {/* 右侧翻包古铜窗格按钮 */}
        <button
          onClick={() => cyclePack(1)}
          aria-label="下一档卡包"
          style={{
            position: 'absolute',
            right: 58,
            top: '44%',
            transform: 'translateY(-50%)',
            width: 30,
            height: 42,
            border: '1px solid rgba(224, 194, 132, 0.32)',
            borderRadius: 3,
            background: 'rgba(15, 15, 19, 0.88)',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.5)',
            color: '#e8cc8c',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 12,
          }}
        >
          <ChevronRight size={16} />
        </button>

        {/* 右边缘：成熟商业手游标志性垂直悬浮雕金挂件列 */}
        <div
          style={{
            position: 'absolute',
            right: 2,
            top: '50%',
            transform: 'translateY(-50%)',
            display: 'flex',
            flexDirection: 'column',
            gap: 11,
            zIndex: 14,
          }}
        >
          <SideMedallion
            label="天降金包"
            sublabel={freePackCooldown > 0 ? formatDuration(freePackCooldown) : '免费白嫖'}
            icon={<Eye size={19} />}
            tone="crimson"
            dot={freePackCooldown === 0}
            disabled={freePackCooldown > 0}
            onClick={onWatchFreeGoldPack}
          />
          <SideMedallion
            label="天运暴击"
            sublabel={luckyLeft > 0 ? formatDuration(luckyLeft) : '爆率+50%'}
            icon={<Sparkles size={19} />}
            tone="gold"
            active={luckyLeft > 0}
            onClick={onWatchLuckyBuff}
          />
          <SideMedallion
            label="自动连拆"
            sublabel={autoLeft > 0 ? formatDuration(autoLeft) : '15分狂撕'}
            icon={<Zap size={19} />}
            tone="jade"
            active={autoLeft > 0}
            onClick={onWatchAutoOpen}
          />
          <SideMedallion
            label={`点将Lv.${state.altarLevel}`}
            sublabel={`${formatNumber(altarCost)}钱`}
            icon={<ArrowUpCircle size={19} />}
            tone="violet"
            dot={state.gold >= altarCost}
            disabled={state.gold < altarCost}
            onClick={onUpgradeAltar}
          />
        </div>
      </div>

      {/* 底部紧贴祭坛台阶：物理撕封金条 + 雕金虎符双大印按钮 */}
      <div style={{ paddingTop: 4 }}>
        {isAutoOpenActive(state, now) && (
          <div
            style={{
              marginBottom: 8,
              padding: '5px 12px',
              border: '1px solid #6ec4b6',
              background: 'linear-gradient(90deg, rgba(16, 62, 52, 0.9), rgba(26, 98, 82, 0.94), rgba(16, 62, 52, 0.9))',
              fontFamily: 'var(--font-serif)',
              fontSize: 11,
              fontWeight: 800,
              color: '#dcfff6',
              textAlign: 'center',
            }}
          >
            自动连拆机运转中：每 4 秒自动启封留金、速卖低品卡
          </div>
        )}

        {/* 朱砂封条启封滑轨（宣纸漆木双边轨道 + 朱砂方印拉环） */}
        <div
          ref={tearTrackRef}
          onPointerDown={(e) => {
            if (!canAffordSingle) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            setIsTearing(true);
            setTearProgress(0.08);
          }}
          onPointerMove={handleTearPointerMove}
          onPointerUp={() => {
            setIsTearing(false);
            setTearProgress(0);
          }}
          onPointerCancel={() => {
            setIsTearing(false);
            setTearProgress(0);
          }}
          style={{
            position: 'relative',
            height: 42,
            marginBottom: 9,
            borderRadius: 4,
            background: 'rgba(14, 14, 18, 0.94)',
            border: '1px solid rgba(224, 194, 132, 0.42)',
            boxShadow: '0 8px 20px rgba(0, 0, 0, 0.6)',
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            touchAction: 'none',
            opacity: canAffordSingle ? 1 : 0.45,
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: `${Math.max(12, tearProgress * 100)}%`,
              background: 'linear-gradient(90deg, rgba(200, 50, 38, 0.42), rgba(229, 200, 138, 0.65))',
              pointerEvents: 'none',
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: `calc(${tearProgress * 82}% + 5px)`,
              width: 32,
              height: 32,
              borderRadius: 3,
              background: '#c83226',
              border: '1px solid rgba(246, 231, 193, 0.72)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 12px rgba(200, 50, 38, 0.5)',
              pointerEvents: 'none',
              fontFamily: 'var(--font-serif)',
              fontSize: 14,
              fontWeight: 900,
              color: '#fff6ea',
            }}
          >
            启
          </div>
          <span
            style={{
              fontFamily: 'var(--font-serif)',
              fontSize: 13,
              fontWeight: 900,
              letterSpacing: 1.5,
              color: '#fff1c8',
              textShadow: '0 2px 4px #000',
              pointerEvents: 'none',
              paddingLeft: 18,
            }}
          >
            {invCount > 0
              ? `右滑启封库存锦囊（存 ${invCount} 包）`
              : `右滑启封锦囊 · ${formatNumber(packDef.costGold)} 铜钱`}
          </span>
        </div>

        {/* 双雕塑大印按钮 */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.3fr', gap: 8 }}>
          <button
            className="seal-btn seal-btn-bronze"
            disabled={!canAffordSingle}
            onClick={triggerSinglePack}
          >
            <Sparkles size={14} color="#ffd56b" />
            {invCount > 0 ? '单拆库存' : `单抽 ${formatNumber(packDef.costGold)}`}
          </button>
          <button
            className="seal-btn seal-btn-gold"
            disabled={!canAffordFive}
            onClick={() => {
              sound.playPackTear();
              onBuyAndOpen(selectedPack, 5, invCount >= 5);
            }}
          >
            <Crown size={15} />
            {invCount >= 5 ? '畅爽五连拆库存' : `五连狂撕 · ${formatNumber(packDef.costGold * 5)}`}
          </button>
        </div>

        {/* 五档工艺身价倍率底纹小条 */}
        <div
          style={{
            marginTop: 8,
            display: 'flex',
            justifyContent: 'space-between',
            padding: '4px 10px',
            borderRadius: 3,
            background: 'rgba(13, 13, 17, 0.82)',
            border: '1px solid rgba(255, 255, 255, 0.06)',
            fontSize: 10,
          }}
        >
          {([0, 1, 2, 3, 4] as const).map((tier) => (
            <span key={tier} style={{ color: CRAFT_META[tier].color, fontWeight: 800 }}>
              {CRAFT_META[tier].shortName}×{CRAFT_META[tier].valueMult}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};
