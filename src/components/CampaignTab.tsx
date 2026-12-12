import React, { useMemo, useState } from 'react';
import { Swords, Play, Pause, Eye, Zap, Shield, Crown, Check } from 'lucide-react';
import { CAMPAIGN_BY_ID, CAMPAIGN_ZONES, PACK_BY_ID, TEMPLATE_BY_ID } from '../data/cards';
import {
  formatDuration,
  formatNumber,
  getCampaignRates,
  getCardEffectiveStats,
  getMaxConcurrentCampaigns,
} from '../engine/economy';
import { sound } from '../engine/audio';
import { CampaignId, GameState, OwnedCard } from '../types';
import { CardVisual } from './CardVisual';
import { ImperialPlaque } from './GameChrome';

interface CampaignTabProps {
  state: GameState;
  now: number;
  onToggleZoneActive: (zoneId: CampaignId) => void;
  onAssignCardToZone: (zoneId: CampaignId, uid: string) => void;
  onRemoveCardFromZone: (zoneId: CampaignId, uid: string) => void;
  onChallengeBoss: (zoneId: CampaignId) => { victory: boolean; rewardGold: number; rewardSoul: number };
  onWatchUnlockThirdSlot: () => void;
}

const ZONE_MAP_COORDS: Record<CampaignId, { x: string; y: string }> = {
  hulao: { x: '44%', y: '25%' },
  guandu: { x: '66%', y: '50%' },
  chibi: { x: '48%', y: '76%' },
};

export const CampaignTab: React.FC<CampaignTabProps> = ({
  state,
  now,
  onToggleZoneActive,
  onAssignCardToZone,
  onRemoveCardFromZone,
  onChallengeBoss,
  onWatchUnlockThirdSlot,
}) => {
  const [selectedZone, setSelectedZone] = useState<CampaignId>('hulao');
  const [pickingZone, setPickingZone] = useState<CampaignId | null>(null);
  const [bossBattle, setBossBattle] = useState<{
    zoneId: CampaignId;
    phase: 'clash' | 'victory' | 'defeat';
    rewardGold: number;
    rewardSoul: number;
    bossHpPct: number;
  } | null>(null);

  const cardMap = useMemo(() => new Map(state.cards.map((c) => [c.uid, c])), [state.cards]);
  const maxConcurrent = getMaxConcurrentCampaigns(state, now);
  const activeCount = CAMPAIGN_ZONES.filter((z) => state.campaigns[z.id].active).length;
  const thirdSlotLeft = Math.max(0, Math.floor((state.adStats.extraSlotUntil - now) / 1000));

  const assignedZoneByUid = useMemo(() => {
    const map = new Map<string, CampaignId>();
    for (const z of CAMPAIGN_ZONES) {
      for (const uid of state.campaigns[z.id].assignedUids) {
        map.set(uid, z.id);
      }
    }
    return map;
  }, [state.campaigns]);

  const startBossSequence = (zoneId: CampaignId) => {
    sound.playClash();
    const res = onChallengeBoss(zoneId);
    setBossBattle({
      zoneId,
      phase: 'clash',
      rewardGold: res.rewardGold,
      rewardSoul: res.rewardSoul,
      bossHpPct: 100,
    });
    setTimeout(() => {
      sound.playClash();
      setBossBattle((prev) =>
        prev ? { ...prev, bossHpPct: res.victory ? 0 : 18 } : null
      );
    }, 650);
    setTimeout(() => {
      if (res.victory) sound.playCardReveal(true, false);
      setBossBattle((prev) =>
        prev ? { ...prev, phase: res.victory ? 'victory' : 'defeat' } : null
      );
    }, 1450);
  };

  const zone = CAMPAIGN_BY_ID[selectedZone];
  const cState = state.campaigns[selectedZone];
  const rates = getCampaignRates(state, selectedZone, now);
  const packDef =
    PACK_BY_ID[selectedZone === 'hulao' && cState.level >= 4 ? 'royal' : zone.packRewardId];
  const canWinBoss = rates.teamPower >= rates.bossPower;

  return (
    <div className="stage-full-layout">
      {/* 顶部浮空并发战线统帅栏 */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 2px' }}>
        <div>
          <div
            style={{
              fontFamily: 'var(--font-serif)',
              fontSize: 16,
              fontWeight: 900,
              letterSpacing: 1.2,
              color: '#fff2cc',
              textShadow: '0 2px 6px #000',
            }}
          >
            华夏舆图 · 并发挂机 ({activeCount}/{maxConcurrent})
          </div>
          <div style={{ fontSize: 10.5, color: '#dac39a', textShadow: '0 2px 4px #000' }}>
            点击舆图城关点选布阵，关屏离线照常产包
          </div>
        </div>
        {maxConcurrent < 3 ? (
          <button className="seal-btn seal-btn-gold seal-btn-sm" onClick={onWatchUnlockThirdSlot}>
            <Eye size={12} /> 解锁3线并发
          </button>
        ) : (
          <span
            style={{
              padding: '3px 9px',
              background: 'rgba(18, 82, 68, 0.92)',
              border: '1px solid #78d8c4',
              fontFamily: 'var(--font-serif)',
              fontSize: 10.5,
              fontWeight: 800,
              color: '#d8fff6',
            }}
          >
            {state.adStats.permanentThirdSlot ? '3线永久并发' : `3线 ${formatDuration(thirdSlotLeft)}`}
          </span>
        )}
      </div>

      {/* 上半全景交互式九州舆图：三座城关直接坐落在古地图山川江河之上 */}
      <div style={{ position: 'relative', flex: 1, minHeight: 278 }}>
        {/* 金色官道虚线连接三座城关 */}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
        >
          <path
            d="M44 25 Q58 36 66 50 T48 76"
            fill="none"
            stroke="rgba(255, 214, 114, 0.5)"
            strokeWidth="0.85"
            strokeDasharray="2.5 2"
          />
        </svg>

        {CAMPAIGN_ZONES.map((z) => {
          const zState = state.campaigns[z.id];
          const pos = ZONE_MAP_COORDS[z.id];
          const isSel = z.id === selectedZone;
          const zRates = getCampaignRates(state, z.id, now);
          const leadUid = zState.assignedUids[0];
          const leadTpl = leadUid ? TEMPLATE_BY_ID[cardMap.get(leadUid)?.templateId ?? ''] : null;

          return (
            <button
              key={z.id}
              className={`map-node-pin ${isSel ? 'selected' : ''} ${zState.active ? 'running' : ''}`}
              style={
                {
                  left: pos.x,
                  top: pos.y,
                  '--zone-color': z.accentColor,
                } as React.CSSProperties
              }
              onClick={() => {
                sound.playTap();
                setSelectedZone(z.id);
              }}
            >
              <div className="map-fort-crest">
                <div className="map-fort-ring" />
                {leadTpl ? (
                  <img
                    src={leadTpl.image}
                    alt={leadTpl.name}
                    style={{
                      position: 'relative',
                      width: 52,
                      height: 52,
                      borderRadius: '50%',
                      objectFit: 'cover',
                      objectPosition: 'center 18%',
                      border: '1.5px solid #ffe49c',
                    }}
                  />
                ) : (
                  <Swords size={22} color={z.accentColor} style={{ position: 'relative' }} />
                )}
                <span
                  style={{
                    position: 'absolute',
                    bottom: -2,
                    right: -4,
                    padding: '1px 5px',
                    background: '#160e08',
                    border: `1px solid ${z.accentColor}`,
                    fontSize: 9,
                    fontWeight: 900,
                    color: '#fff1c8',
                  }}
                >
                  Lv.{zState.level}
                </span>
              </div>
              <span className="map-fort-label">
                {z.name} · {z.statLabel}
              </span>
              <span
                style={{
                  marginTop: 2,
                  fontSize: 9.5,
                  fontWeight: 800,
                  color: zState.active ? '#7bf4c4' : '#b79f78',
                  textShadow: '0 1px 4px #000',
                }}
              >
                {zState.active
                  ? `挂机中 · ${zRates.packPerHour.toFixed(1)}包/时`
                  : '待启 · 点击调度'}
              </span>
            </button>
          );
        })}
      </div>

      {/* 下半固定：当前选中城关的玄铁军令牌匾 */}
      <ImperialPlaque style={{ marginBottom: 0 }}>
        <div className="panel-header" style={{ marginBottom: 8 }}>
          <div>
            <h3 className="panel-title">
              <span style={{ color: zone.accentColor }}>【{zone.statLabel}】</span>
              {zone.name} · 档位 Lv.{cState.level}
            </h3>
            <div className="panel-sub">
              契合 <strong style={{ color: '#ffd56a' }}>{rates.fitPercent}%</strong> · 产{' '}
              <strong style={{ color: '#78ebb9' }}>+{formatNumber(rates.goldPerMin)}钱/分</strong> ·{' '}
              <strong style={{ color: '#ffae6b' }}>{rates.packPerHour.toFixed(1)}包/时</strong>
            </div>
          </div>
          <button
            className={
              cState.active
                ? 'seal-btn seal-btn-jade seal-btn-sm'
                : 'seal-btn seal-btn-bronze seal-btn-sm'
            }
            onClick={() => {
              sound.playTap();
              onToggleZoneActive(zone.id);
            }}
          >
            {cState.active ? (
              <>
                <Pause size={11} /> 挂机中
              </>
            ) : (
              <>
                <Play size={11} /> 开启并发
              </>
            )}
          </button>
        </div>

        {/* 产包进度细条 */}
        <div style={{ marginBottom: 9 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#cfb892', marginBottom: 3 }}>
            <span>下一包【{packDef.name}】凝聚进度</span>
            <span>{Math.min(99, Math.round(cState.packProgress * 100))}%</span>
          </div>
          <div style={{ height: 6, background: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
            <div
              style={{
                height: '100%',
                width: `${Math.min(100, cState.packProgress * 100)}%`,
                background: `linear-gradient(90deg, ${zone.accentColor}, #ffe58e)`,
                transition: 'width 0.5s linear',
              }}
            />
          </div>
        </div>

        {/* 2 个驻守名将大卡位 + 镇关 Boss 决战令 */}
        <div style={{ display: 'flex', gap: 8, alignItems: 'stretch' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, width: 158, flexShrink: 0 }}>
            {[0, 1].map((slotIdx) => {
              const uid = cState.assignedUids[slotIdx];
              const card = uid ? cardMap.get(uid) : undefined;
              if (card) {
                return (
                  <div key={uid}>
                    <CardVisual
                      card={card}
                      compact
                      interactive={false}
                      onClick={() => setPickingZone(zone.id)}
                    />
                    <button
                      onClick={() => {
                        sound.playTap();
                        onRemoveCardFromZone(zone.id, uid);
                      }}
                      style={{
                        width: '100%',
                        marginTop: 3,
                        padding: '2px 0',
                        borderRadius: 3,
                        border: '1px solid rgba(224, 194, 132, 0.26)',
                        background: 'rgba(16, 16, 20, 0.92)',
                        color: '#cfc9be',
                        fontSize: 9,
                        cursor: 'pointer',
                      }}
                    >
                      调离
                    </button>
                  </div>
                );
              }
              return (
                <button
                  key={`slot_${slotIdx}`}
                  onClick={() => {
                    sound.playTap();
                    setPickingZone(zone.id);
                  }}
                  style={{
                    aspectRatio: '3 / 4',
                    borderRadius: 6,
                    border: `1px dashed ${zone.accentColor}66`,
                    background: 'rgba(14, 14, 18, 0.82)',
                    color: '#a8a49c',
                    fontSize: 10,
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 4,
                  }}
                >
                  <Zap size={14} color={zone.accentColor} />
                  <span>派驻名将</span>
                </button>
              );
            })}
          </div>

          <div
            style={{
              flex: 1,
              padding: '8px 10px',
              borderRadius: 4,
              background: 'rgba(18, 18, 22, 0.86)',
              border: '1px solid rgba(224, 194, 132, 0.2)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12.5, fontWeight: 900, color: '#ffe39b' }}>
                <Crown size={13} color="#ffbe4a" /> 镇关·{zone.bossName}
              </div>
              <div style={{ fontSize: 10, color: '#bca682', marginTop: 2 }}>
                破关后此线产出永久 +48%
              </div>
              <div style={{ marginTop: 8, fontSize: 10.5, display: 'flex', flexDirection: 'column', gap: 3 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#9c8668' }}>驻军战力</span>
                  <strong style={{ color: canWinBoss ? '#5ce6ae' : '#ff7b66' }}>
                    {formatNumber(rates.teamPower)}
                  </strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#9c8668' }}>破关战力</span>
                  <strong style={{ color: '#ffd06e' }}>{formatNumber(rates.bossPower)}</strong>
                </div>
              </div>
            </div>

            <button
              className={
                canWinBoss
                  ? 'seal-btn seal-btn-crimson seal-btn-sm seal-btn-full'
                  : 'seal-btn seal-btn-bronze seal-btn-sm seal-btn-full'
              }
              style={{ marginTop: 8 }}
              disabled={cState.assignedUids.length === 0}
              onClick={() => startBossSequence(zone.id)}
            >
              <Shield size={12} /> {canWinBoss ? '15秒破关升档' : '强行挑战'}
            </button>
          </div>
        </div>
      </ImperialPlaque>

      {/* 选将派驻诏书弹窗 */}
      {pickingZone && (
        <div className="modal-backdrop" onClick={() => setPickingZone(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-card-body">
              <div className="panel-header">
                <div>
                  <h3 className="panel-title">
                    派驻【{CAMPAIGN_BY_ID[pickingZone].name}】
                  </h3>
                  <div className="panel-sub">
                    已按主维【{CAMPAIGN_BY_ID[pickingZone].statLabel}】由高到低排好
                  </div>
                </div>
                <button className="seal-btn seal-btn-bronze seal-btn-sm" onClick={() => setPickingZone(null)}>
                  关闭
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                {[...state.cards]
                  .sort((a, b) => {
                    const key = CAMPAIGN_BY_ID[pickingZone].primaryStat;
                    return getCardEffectiveStats(b)[key] - getCardEffectiveStats(a)[key];
                  })
                  .map((card) => {
                    const currentZone = assignedZoneByUid.get(card.uid);
                    const isHere = currentZone === pickingZone;
                    const statKey = CAMPAIGN_BY_ID[pickingZone].primaryStat;
                    const statVal = getCardEffectiveStats(card)[statKey];
                    const previewRates = getCampaignRates(state, pickingZone, now, [
                      ...state.campaigns[pickingZone].assignedUids.filter((u) => u !== card.uid).slice(0, 1),
                      card.uid,
                    ]);

                    return (
                      <div key={card.uid} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <CardVisual
                          card={card}
                          compact
                          interactive={false}
                          badgeOverlay={
                            isHere
                              ? '已驻此关'
                              : currentZone
                              ? '驻他关'
                              : `契合${previewRates.fitPercent}%`
                          }
                          onClick={() => {
                            sound.playTap();
                            if (isHere) {
                              onRemoveCardFromZone(pickingZone, card.uid);
                            } else {
                              onAssignCardToZone(pickingZone, card.uid);
                              if (state.campaigns[pickingZone].assignedUids.length >= 1) {
                                setPickingZone(null);
                              }
                            }
                          }}
                        />
                        <div style={{ textAlign: 'center', fontSize: 9.5, color: isHere ? '#66eab6' : '#f2ca74', fontWeight: 700 }}>
                          {isHere ? (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                              <Check size={10} /> 已上阵
                            </span>
                          ) : (
                            `主维 ${statVal}`
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 镇关 Boss 精修大卡冲撞演出 */}
      {bossBattle && (
        <div className="modal-backdrop">
          <div className="modal-card shake-stage">
            <div className="modal-card-body" style={{ textAlign: 'center' }}>
              {(() => {
                const bz = CAMPAIGN_BY_ID[bossBattle.zoneId];
                const bossCard: OwnedCard = {
                  uid: 'boss_preview',
                  templateId: bz.bossTemplateId,
                  craft: 3,
                  grade: 10,
                  stars: Math.min(5, state.campaigns[bz.id].level),
                  affixIds: ['myth_unmatched'],
                  rareTitleId: 'peerless_hero',
                  obtainedAt: 0,
                };
                const myFirstUid = state.campaigns[bz.id].assignedUids[0];
                const myCard = myFirstUid ? cardMap.get(myFirstUid) : state.cards[0];

                return (
                  <>
                    <h3 className="panel-title" style={{ justifyContent: 'center', marginBottom: 12 }}>
                      <Swords size={16} color="#ff6a4c" /> {bz.name} · 镇关对决
                    </h3>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '1fr auto 1fr',
                        alignItems: 'center',
                        gap: 10,
                        marginBottom: 14,
                      }}
                    >
                      <div
                        style={{
                          transform:
                            bossBattle.phase === 'clash' ? 'translateX(12px) rotate(4deg)' : 'none',
                          transition: 'transform 0.35s ease',
                        }}
                      >
                        {myCard && <CardVisual card={myCard} compact interactive={false} />}
                      </div>
                      <div
                        style={{
                          fontFamily: 'var(--font-serif)',
                          fontSize: 22,
                          fontWeight: 900,
                          color: '#ffd45e',
                          textShadow: '0 0 16px rgba(255, 110, 56, 0.9)',
                        }}
                      >
                        VS
                      </div>
                      <div
                        style={{
                          transform:
                            bossBattle.phase === 'clash' ? 'translateX(-12px) rotate(-4deg)' : 'none',
                          opacity: bossBattle.phase === 'victory' ? 0.35 : 1,
                          transition: 'all 0.4s ease',
                        }}
                      >
                        <CardVisual card={bossCard} compact interactive={false} badgeOverlay="镇关统帅" />
                      </div>
                    </div>

                    <div style={{ height: 8, background: 'rgba(255,255,255,0.1)', marginBottom: 12 }}>
                      <div
                        style={{
                          height: '100%',
                          width: `${bossBattle.bossHpPct}%`,
                          background: 'linear-gradient(90deg, #ff4536, #ffae3b)',
                          transition: 'width 0.6s ease',
                        }}
                      />
                    </div>

                    {bossBattle.phase === 'clash' && (
                      <div style={{ fontSize: 13, color: '#ffdf92', fontWeight: 700 }}>
                        双方将星倾力冲撞，刀光震彻关隘...
                      </div>
                    )}
                    {bossBattle.phase === 'victory' && (
                      <div>
                        <div style={{ fontFamily: 'var(--font-serif)', fontSize: 20, fontWeight: 900, color: '#ffd668', marginBottom: 6 }}>
                          破关大捷！挂机产出永久 +48%
                        </div>
                        <div style={{ fontSize: 12, color: '#8df0c4', marginBottom: 14 }}>
                          斩获 +{formatNumber(bossBattle.rewardGold)} 铜钱 · +{bossBattle.rewardSoul} 将魂
                        </div>
                        <button className="seal-btn seal-btn-gold seal-btn-full" onClick={() => setBossBattle(null)}>
                          凯旋领赏
                        </button>
                      </div>
                    )}
                    {bossBattle.phase === 'defeat' && (
                      <div>
                        <div style={{ fontFamily: 'var(--font-serif)', fontSize: 18, fontWeight: 900, color: '#ff8570', marginBottom: 6 }}>
                          敌将悍勇 · 惜败残血
                        </div>
                        <div style={{ fontSize: 12, color: '#ceb792', marginBottom: 14 }}>
                          先回点将台撕包或去八卦神炉精裱升星，再来破关！
                        </div>
                        <button className="seal-btn seal-btn-bronze seal-btn-full" onClick={() => setBossBattle(null)}>
                          整军再战
                        </button>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
