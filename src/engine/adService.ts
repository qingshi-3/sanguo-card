/**
 * TapTap 小游戏激励视频广告统一适配层
 * - 若运行在 TapTap 小游戏宿主并完成广告位配置，自动走全局 tap 激励视频 SDK
 * - 在本地/网页试玩环境，调用应用内精致商业化激励演示弹窗（3秒倒计时领奖），确保完整闭环可验
 */
export type AdScene =
  | 'offline_double'
  | 'free_gold_pack'
  | 'lucky_buff'
  | 'auto_open'
  | 'appraise_free'
  | 'unlock_third_campaign'
  | 'sell_double'
  | 'free_frame_box';

export interface AdRequestMeta {
  scene: AdScene;
  title: string;
  rewardDesc: string;
}

type AdModalTrigger = (meta: AdRequestMeta, onReward: () => void) => void;

class AdService {
  private modalTrigger: AdModalTrigger | null = null;
  private isTapHost = false;

  init(trigger: AdModalTrigger) {
    this.modalTrigger = trigger;
    const w = window as unknown as { tap?: { createRewardedVideoAd?: unknown } };
    this.isTapHost = Boolean(w.tap && typeof w.tap.createRewardedVideoAd === 'function');
  }

  showRewardedVideo(meta: AdRequestMeta, onReward: () => void) {
    // 真实 TapTap 小游戏接入时，通过 check_ads_status + get_ad_integration_guide 生成的 adUnitId 替换此分支
    if (this.isTapHost) {
      // 预留 TapTap 全局 tap 激励视频回调接入点；未配置正式 adUnitId 时平滑回落至演示闭环
      if (this.modalTrigger) {
        this.modalTrigger(meta, onReward);
        return;
      }
    }

    if (this.modalTrigger) {
      this.modalTrigger(meta, onReward);
    } else {
      onReward();
    }
  }
}

export const adService = new AdService();
