import React, { useEffect, useState } from 'react';
import { Clock, Eye, Sparkles, X, Download, Lock, Unlock, Coins, Crown, Frame } from 'lucide-react';
import {
  CRAFT_META,
  DYNASTY_META,
  FRAME_SKIN_BY_ID,
  FRAME_SKIN_DEFINITIONS,
  GRADE_META,
  PACK_BY_ID,
  RARE_TITLE_BY_ID,
  TEMPLATE_BY_ID,
} from '../data/cards';
import {
  formatDuration,
  formatNumber,
  getCardAffixes,
  getCardEffectiveStats,
  getCardValuation,
} from '../engine/economy';
import { AdRequestMeta } from '../engine/adService';
import { FrameSkinId, MarketTrend, OfflineSummary, OwnedCard, PackId } from '../types';
import { CardVisual } from './CardVisual';

interface OfflineModalProps {
  summary: OfflineSummary;
  onClaim: (doubled: boolean) => void;
}

export const OfflineModal: React.FC<OfflineModalProps> = ({ summary, onClaim }) => {
  const packList = (Object.entries(summary.packsEarned) as [PackId, number][]).filter(([, c]) => c > 0);

  return (
    <div className="modal-backdrop">
      <div className="modal-card">
        <div className="modal-card-body" style={{ textAlign: 'center' }}>
          <div
            style={{
              width: 48,
              height: 48,
              margin: '0 auto 10px',
              background: 'linear-gradient(145deg, #c23123, #7a160e)',
              border: '1.5px solid #f2cc76',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff3d4',
            }}
          >
            <Clock size={22} />
          </div>
          <h2 className="panel-title" style={{ justifyContent: 'center', fontSize: 19 }}>
            离线挂机丰收 · 满载而归
          </h2>
          <div className="panel-sub" style={{ marginTop: 4 }}>
            主公离开 {formatDuration(summary.elapsedSeconds)}，展柜与并发战区持续运转不停
          </div>

          <div
            style={{
              marginTop: 14,
              padding: 12,
              background: 'rgba(11, 8, 5, 0.82)',
              border: '1px solid rgba(214, 170, 92, 0.42)',
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 10,
            }}
          >
            <div>
              <div style={{ fontSize: 11, color: '#a99372' }}>离线铜钱</div>
              <div style={{ fontSize: 18, fontWeight: 900, color: '#f4c762', marginTop: 2 }}>
                +{formatNumber(summary.goldEarned)}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 11, color: '#a99372' }}>将魂玄铁</div>
              <div style={{ fontSize: 18, fontWeight: 900, color: '#8ad8ce', marginTop: 2 }}>
                +{formatNumber(summary.soulEarned)}
              </div>
            </div>
            {packList.map(([packId, count]) => (
              <div key={packId}>
                <div style={{ fontSize: 11, color: '#a99372' }}>{PACK_BY_ID[packId].name}</div>
                <div style={{ fontSize: 16, fontWeight: 900, color: '#f09e54', marginTop: 2 }}>
                  +{count} 包
                </div>
              </div>
            ))}
            {summary.scrollsEarned > 0 && (
              <div>
                <div style={{ fontSize: 11, color: '#a99372' }}>精裱鉴宝卷</div>
                <div style={{ fontSize: 16, fontWeight: 900, color: '#78d8c4', marginTop: 2 }}>
                  +{summary.scrollsEarned} 卷
                </div>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 16 }}>
            <button className="seal-btn seal-btn-gold seal-btn-full" onClick={() => onClaim(true)}>
              <Eye size={15} /> 激励双倍领取 (×2)
            </button>
            <button className="seal-btn seal-btn-bronze seal-btn-full" onClick={() => onClaim(false)}>
              直接领取原额收益
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface AdModalProps {
  meta: AdRequestMeta;
  onComplete: () => void;
  onCancel: () => void;
}

export const AdRewardModal: React.FC<AdModalProps> = ({ meta, onComplete, onCancel }) => {
  const [sec, setSec] = useState(3);

  useEffect(() => {
    if (sec <= 0) return;
    const t = setTimeout(() => setSec((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [sec]);

  return (
    <div className="modal-backdrop">
      <div className="modal-card">
        <div className="modal-card-body" style={{ textAlign: 'center' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 12px',
              background: 'rgba(136, 26, 18, 0.85)',
              border: '1px solid #e6ba60',
              color: '#fff2d0',
              fontSize: 11,
              fontWeight: 800,
              marginBottom: 10,
            }}
          >
            <Sparkles size={13} /> TapTap 激励视频通道（演示闭环）
          </div>
          <h3 className="panel-title" style={{ justifyContent: 'center', fontSize: 17 }}>
            {meta.title}
          </h3>
          <div style={{ fontSize: 12.5, color: '#d7c099', marginTop: 6 }}>{meta.rewardDesc}</div>

          <div
            style={{
              margin: '16px 0',
              padding: 18,
              background: 'rgba(14, 10, 7, 0.85)',
              border: '1px solid rgba(214, 170, 92, 0.38)',
            }}
          >
            <Crown size={32} color="#f0be59" style={{ marginBottom: 6 }} />
            <div style={{ fontSize: 12, color: '#f3dfb8' }}>
              {sec > 0 ? `正在发放激励奖励 (${sec}s)...` : '激励已达成，点击立即领奖！'}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button className="seal-btn seal-btn-bronze seal-btn-sm" onClick={onCancel}>
              暂不领取
            </button>
            <button
              className="seal-btn seal-btn-gold seal-btn-full seal-btn-sm"
              style={{ padding: '10px' }}
              disabled={sec > 0}
              onClick={onComplete}
            >
              {sec > 0 ? `请稍候 ${sec}s` : '领取奖励并累进保底神匣'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface CardInspectModalProps {
  card: OwnedCard;
  trend: MarketTrend;
  isOwned: boolean;
  unlockedFrames: FrameSkinId[];
  onClose: () => void;
  onToggleLock?: (uid: string) => void;
  onGoAppraise?: (uid: string) => void;
  onEquipFrame?: (uid: string, frameId: FrameSkinId) => void;
}

export const CardInspectModal: React.FC<CardInspectModalProps> = ({
  card,
  trend,
  isOwned,
  unlockedFrames,
  onClose,
  onToggleLock,
  onGoAppraise,
  onEquipFrame,
}) => {
  const tpl = TEMPLATE_BY_ID[card.templateId];
  const [posterTip, setPosterTip] = useState('');
  if (!tpl) return null;

  const craftInfo = CRAFT_META[card.craft];
  const gradeInfo = GRADE_META[card.grade] ?? GRADE_META[7];
  const dynastyInfo = DYNASTY_META[tpl.dynasty];
  const stats = getCardEffectiveStats(card);
  const val = getCardValuation(card, trend);
  const affixes = getCardAffixes(card);
  const rareTitle = card.rareTitleId ? RARE_TITLE_BY_ID[card.rareTitleId] : undefined;
  const currentSkinId: FrameSkinId = card.frameSkinId ?? 'filament';
  const currentSkin = FRAME_SKIN_BY_ID[currentSkinId] ?? FRAME_SKIN_BY_ID.filament;

  const handleExportPoster = () => {
    const artImg = new Image();
    artImg.crossOrigin = 'anonymous';
    artImg.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 600;
      canvas.height = 880;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // 高奢深炭黑海报底板
      ctx.fillStyle = '#09090c';
      ctx.fillRect(0, 0, 600, 880);
      // 95% 全画幅立绘
      ctx.drawImage(artImg, 24, 24, 552, 736);

      // 方案 A 极简金丝·不对称榫卯建筑框线（同步皮肤主题色）
      const lineColor = currentSkin.accentColor || craftInfo.color;
      ctx.strokeStyle = lineColor;
      ctx.lineWidth = 2;
      ctx.strokeRect(24, 24, 552, 736);

      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(42, 134);
      ctx.lineTo(42, 42);
      ctx.lineTo(154, 42);
      ctx.moveTo(558, 636);
      ctx.lineTo(558, 742);
      ctx.lineTo(426, 742);
      ctx.stroke();

      // 左上朱砂方印
      ctx.fillStyle = '#c83226';
      ctx.fillRect(62, 62, 34, 34);
      ctx.fillStyle = '#fff6ea';
      ctx.font = 'bold 20px serif';
      ctx.fillText(dynastyInfo.seal, 69, 86);

      // 底部极简信息区
      ctx.fillStyle = '#f4f1ea';
      ctx.font = 'bold 34px serif';
      ctx.fillText(
        `${rareTitle ? `【${rareTitle.name}】` : ''}${tpl.name} · ${dynastyInfo.name}`,
        30,
        812
      );
      ctx.fillStyle = '#d8b46a';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(
        `${currentSkin.name.split('·')[0]} · ${craftInfo.name} | ${gradeInfo.label} | 估值 ${formatNumber(val)}`,
        30,
        848
      );

      const link = document.createElement('a');
      link.download = `华夏将星录_${tpl.name}_${craftInfo.shortName}_${card.grade}分.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      setPosterTip('黑金典藏晒卡海报已合成下载！');
    };
    artImg.src = tpl.image;
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 382 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-card-body">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ fontFamily: 'var(--font-serif)', fontSize: 13, color: '#e6cf9e', fontWeight: 800 }}>
              {dynastyInfo.name} · {tpl.name}（滑动赏鉴 3D 釉光）
            </span>
            <button className="chamfer-chip-btn dark" onClick={onClose}>
              <X size={14} />
            </button>
          </div>

          <div style={{ width: 242, margin: '6px auto 12px' }}>
            <CardVisual card={card} interactive showValue trend={trend} />
          </div>

            <div
              style={{
                padding: 10,
                borderRadius: 4,
                background: 'rgba(18, 18, 22, 0.9)',
                border: '1px solid rgba(224, 194, 132, 0.22)',
                fontSize: 11.5,
              }}
            >
            <div style={{ fontFamily: 'var(--font-serif)', color: '#f3dfb8', marginBottom: 6 }}>
              「{tpl.quote}」
            </div>
            {rareTitle && (
              <div style={{ color: rareTitle.color, fontWeight: 800, marginBottom: 5 }}>
                觉醒称号：【{rareTitle.name}】 {rareTitle.desc}
              </div>
            )}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 6 }}>
              {affixes.map((a) => (
                <span
                  key={a.id}
                  style={{
                    padding: '2px 6px',
                    fontSize: 10,
                      background:
                        a.tier === 'mythic'
                          ? 'rgba(200, 50, 38, 0.24)'
                          : a.tier === 'gold'
                          ? 'rgba(216, 180, 106, 0.14)'
                          : 'rgba(255, 255, 255, 0.05)',
                      border: `1px solid ${
                        a.tier === 'mythic' ? '#f3cb72' : a.tier === 'gold' ? 'rgba(216, 180, 106, 0.52)' : 'rgba(255, 255, 255, 0.14)'
                      }`,
                      color: '#f4f1ea',
                  }}
                >
                  {a.name}：{a.desc}
                </span>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#ead8b8' }}>
              <span>
                武勇 {stats.might} · 智谋 {stats.intellect} · 政务 {stats.politics}
              </span>
              <strong style={{ color: '#f4c762', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                <Coins size={12} /> {formatNumber(val)}
              </strong>
            </div>

            {isOwned && onEquipFrame && (
              <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                  <span style={{ fontSize: 10.5, color: '#d8b46a', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Frame size={11} /> 自由换装卡框皮肤
                  </span>
                  <span style={{ fontSize: 9.5, color: '#9c9890' }}>{currentSkin.name}</span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                  {FRAME_SKIN_DEFINITIONS.map((skin) => {
                    const owned = unlockedFrames.includes(skin.id);
                    const equipped = currentSkinId === skin.id;
                    return (
                      <button
                        key={skin.id}
                        disabled={!owned}
                        onClick={() => onEquipFrame(card.uid, skin.id)}
                        style={{
                          padding: '3px 7px',
                          borderRadius: 3,
                          fontSize: 10,
                          fontWeight: 700,
                          cursor: owned ? 'pointer' : 'not-allowed',
                          opacity: owned ? 1 : 0.42,
                          background: equipped
                            ? 'rgba(216, 180, 106, 0.22)'
                            : 'rgba(24, 24, 30, 0.9)',
                          border: `1px solid ${
                            equipped ? skin.accentColor : 'rgba(255, 255, 255, 0.14)'
                          }`,
                          color: equipped ? '#f6e7c1' : '#d2cdc2',
                        }}
                      >
                        {!owned && '🔒'}
                        {skin.name.split('·')[0]}
                        {skin.valueBonus > 0 ? ` +${Math.round(skin.valueBonus * 100)}%` : ''}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {posterTip && (
            <div style={{ marginTop: 8, textAlign: 'center', fontSize: 11, color: '#78d8c4', fontWeight: 700 }}>
              {posterTip}
            </div>
          )}

          <div style={{ display: 'flex', gap: 7, marginTop: 12 }}>
            <button className="seal-btn seal-btn-bronze seal-btn-sm" onClick={handleExportPoster}>
              <Download size={13} /> 晒卡海报
            </button>
            {isOwned && onToggleLock && (
              <button className="seal-btn seal-btn-bronze seal-btn-sm" onClick={() => onToggleLock(card.uid)}>
                {card.locked ? <Unlock size={13} /> : <Lock size={13} />}
                {card.locked ? '解锁' : '锁卡'}
              </button>
            )}
            {isOwned && onGoAppraise && (
              <button
                className="seal-btn seal-btn-gold seal-btn-sm"
                style={{ flex: 1 }}
                onClick={() => {
                  onClose();
                  onGoAppraise(card.uid);
                }}
              >
                <Sparkles size={13} /> 精裱 / 洗词条
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
