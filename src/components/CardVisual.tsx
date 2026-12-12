import React, { useEffect, useRef, useState } from 'react';
import {
  CRAFT_META,
  DYNASTY_META,
  FRAME_SKIN_BY_ID,
  GRADE_META,
  RARE_TITLE_BY_ID,
  RARITY_META,
  TEMPLATE_BY_ID,
} from '../data/cards';
import {
  formatNumber,
  getCardAffixes,
  getCardEffectiveStats,
  getCardValuation,
} from '../engine/economy';
import { FrameSkinId, MarketTrend, OwnedCard } from '../types';
import { CardFrameSvg } from './CardFrameSvg';

interface CardVisualProps {
  card: OwnedCard;
  compact?: boolean;
  interactive?: boolean;
  showValue?: boolean;
  trend?: MarketTrend;
  badgeOverlay?: string;
  /** 可选覆盖卡框皮肤，用于卡框工坊实时试穿 6 款新国潮皮肤 */
  frameSkinOverride?: FrameSkinId;
  /** 可选隐藏人物底图，纯赏极简金丝建筑窗棂卡框与光学材质 */
  frameOnlyPreview?: boolean;
  onClick?: () => void;
}

const SKIN_TACTILE_OVERLAY: Partial<Record<FrameSkinId, string>> = {
  inkblade: './assets/frames/tex_inkblade.png',
  ember: './assets/frames/tex_ember.png',
  celadon: './assets/frames/tex_celadon.png',
};

export const CardVisual: React.FC<CardVisualProps> = ({
  card,
  compact = false,
  interactive = true,
  showValue = false,
  trend,
  badgeOverlay,
  frameSkinOverride,
  frameOnlyPreview = false,
  onClick,
}) => {
  const tpl = TEMPLATE_BY_ID[card.templateId];
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [interacting, setInteracting] = useState(false);

  // 鎏金 (3) 与 错金全息 (4) 极细微金尘/珠光浮尘
  useEffect(() => {
    if (card.craft < 3) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = (canvas.width = compact ? 150 : 240);
    const h = (canvas.height = compact ? 200 : 320);
    const isHolo = card.craft === 4;
    const count = compact ? (isHolo ? 12 : 8) : isHolo ? 22 : 14;

    const particles = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * (isHolo ? 1.7 : 1.4) + 0.45,
      vy: -(Math.random() * 0.48 + 0.16),
      vx: (Math.random() - 0.5) * 0.24,
      alpha: Math.random() * 0.62 + 0.18,
      hue: isHolo ? (Math.random() < 0.5 ? 42 : 172) : 40 + Math.random() * 10,
      phase: Math.random() * Math.PI * 2,
    }));

    let rafId = 0;
    const loop = () => {
      ctx.clearRect(0, 0, w, h);
      for (const p of particles) {
        p.y += p.vy;
        p.x += p.vx + Math.sin(p.phase) * 0.14;
        p.phase += 0.032;
        if (p.y < -6) {
          p.y = h + 6;
          p.x = Math.random() * w;
        }
        const flicker = 0.5 + 0.5 * Math.sin(p.phase * 1.6);
        ctx.beginPath();
        ctx.fillStyle = `hsla(${p.hue}, 82%, 76%, ${p.alpha * flicker})`;
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [card.craft, compact]);

  if (!tpl) return null;

  const rarityInfo = RARITY_META[tpl.rarity];
  const dynastyInfo = DYNASTY_META[tpl.dynasty];
  const craftInfo = CRAFT_META[card.craft];
  const gradeInfo = GRADE_META[card.grade] ?? GRADE_META[7];
  const stats = getCardEffectiveStats(card);
  const val = getCardValuation(card, trend);
  const affixes = getCardAffixes(card);
  const topAffix =
    affixes.find((a) => a.tier === 'mythic') ??
    affixes.find((a) => a.tier === 'gold') ??
    affixes[0];
  const rareTitle = card.rareTitleId ? RARE_TITLE_BY_ID[card.rareTitleId] : undefined;
  const effectiveSkin: FrameSkinId = frameSkinOverride ?? card.frameSkinId ?? 'filament';
  const skinMeta = FRAME_SKIN_BY_ID[effectiveSkin] ?? FRAME_SKIN_BY_ID.filament;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || !rootRef.current) return;
    const rect = rootRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    const maxTilt = card.craft >= 2 ? 12 : 7;
    const ry = (nx - 0.5) * maxTilt * 2;
    const rx = (0.5 - ny) * maxTilt * 2;
    const px = (nx - 0.5) * -7;
    const py = (ny - 0.5) * -7;

    rootRef.current.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
    rootRef.current.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
    rootRef.current.style.setProperty('--mx', `${(nx * 100).toFixed(1)}%`);
    rootRef.current.style.setProperty('--my', `${(ny * 100).toFixed(1)}%`);
    rootRef.current.style.setProperty('--px', `${px.toFixed(1)}px`);
    rootRef.current.style.setProperty('--py', `${py.toFixed(1)}px`);
  };

  const handlePointerLeave = () => {
    setInteracting(false);
    if (!rootRef.current) return;
    rootRef.current.style.setProperty('--rx', '0deg');
    rootRef.current.style.setProperty('--ry', '0deg');
    rootRef.current.style.setProperty('--mx', '50%');
    rootRef.current.style.setProperty('--my', '50%');
    rootRef.current.style.setProperty('--px', '0px');
    rootRef.current.style.setProperty('--py', '0px');
  };

  return (
    <div className="sg-card-perspective" onClick={onClick}>
      <div
        ref={rootRef}
        className={`sg-card-root craft-${card.craft} skin-${effectiveSkin} ${
          frameOnlyPreview ? 'frame-only' : ''
        } ${card.grade === 10 ? 'grade-10' : ''} ${compact ? 'compact' : ''} ${
          interacting ? 'interacting' : ''
        }`}
        onPointerMove={handlePointerMove}
        onPointerEnter={() => interactive && setInteracting(true)}
        onPointerLeave={handlePointerLeave}
      >
        {/* Layer 1：100% 全画幅独立卡图层（零重影，纯卡框模式隐藏底图） */}
        <div className="sg-art-window">
          {!frameOnlyPreview && (
            <img
              src={tpl.image}
              alt={tpl.name}
              className="sg-card-art-layer"
              draggable={false}
            />
          )}
          <div className="sg-art-ink-mask" />
          {card.craft >= 1 && <div className="sg-card-glare" />}
          {card.craft === 3 && <div className="sg-card-gold-sweep" />}
          {card.craft === 4 && <div className="sg-card-holo-foil" />}
          {card.craft >= 3 && <canvas ref={canvasRef} className="sg-card-particles" />}
        </div>

        {/* Layer 2A：真透明程序化高定肌理贴片（水墨飞白 / 黑曜熔金碎甲 / 汝窑天青金缮） */}
        {SKIN_TACTILE_OVERLAY[effectiveSkin] && (
          <img
            src={SKIN_TACTILE_OVERLAY[effectiveSkin]}
            alt=""
            className="sg-painted-overlay"
            draggable={false}
          />
        )}

        {/* Layer 2B：6 款新国潮重剪影矢量骨架与活体动效层 */}
        <CardFrameSvg
          frameSkin={effectiveSkin}
          craft={card.craft}
          dynastySeal={dynastyInfo.seal}
          grade={card.grade}
          compact={compact}
        />

        {/* 纯卡框鉴赏模式下的极简水印说明 */}
        {frameOnlyPreview && (
          <div className="sg-frame-only-center">
            <div className="sg-frame-only-seal">{dynastyInfo.seal}</div>
            <div className="sg-frame-only-title">{skinMeta.name.split('·')[0]}</div>
            <div className="sg-frame-only-sub">
              {craftInfo.shortName} · {skinMeta.rarityLabel}
            </div>
          </div>
        )}

        {/* Layer 3：高定杂志感信息层（左上朱砂微印+竖排姓名 / 右上极简品阶 / 底部磨砂黑曜石条） */}
        <div className="sg-signature-col">
          <span className="sg-dynasty-seal">{dynastyInfo.seal}</span>
          {!frameOnlyPreview && <span className="sg-vertical-name">{tpl.name}</span>}
        </div>

        <div className="sg-right-tags">
          <span className={`sg-grade-pill ${card.grade === 10 ? 'perfect' : ''}`}>
            <span style={{ color: card.grade === 10 ? '#fff5dc' : rarityInfo.color }}>
              {rarityInfo.short}
            </span>
            <span style={{ opacity: 0.45 }}>|</span>
            <span>{gradeInfo.cnScore}分</span>
          </span>
          {!frameOnlyPreview && rareTitle && (
            <span className="sg-rare-title-tag">{rareTitle.name}</span>
          )}
          {card.serialNo && !compact && (
            <span className="sg-serial-plate">{card.serialNo}</span>
          )}
          {!frameOnlyPreview && badgeOverlay && (
            <span className="sg-overlay-badge">{badgeOverlay}</span>
          )}
        </div>

        <div className="sg-obsidian-footer">
          <div className="sg-footer-top">
            {frameOnlyPreview ? (
              <span className="sg-card-affix-chip gold">
                {skinMeta.valueBonus > 0
                  ? `估值+${Math.round(skinMeta.valueBonus * 100)}%`
                  : '经典百搭款'}
              </span>
            ) : topAffix ? (
              <span className={`sg-card-affix-chip ${topAffix.tier}`}>
                {topAffix.name}
                {affixes.length > 1 ? ` +${affixes.length - 1}` : ''}
              </span>
            ) : (
              <span className="sg-card-affix-chip">{craftInfo.shortName}</span>
            )}
            <span className="sg-card-stars">{'★'.repeat(card.stars)}</span>
          </div>
          <div className="sg-footer-stats">
            <span>武 {stats.might}</span>
            <span>智 {stats.intellect}</span>
            <span>政 {stats.politics}</span>
            {showValue && (
              <span style={{ color: '#e8cc8c', fontWeight: 800 }}>
                {formatNumber(val)}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
