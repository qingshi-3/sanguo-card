import React, { useId } from 'react';
import { CraftTier, FrameSkinId } from '../types';

interface CardFrameSvgProps {
  frameSkin: FrameSkinId;
  craft: CraftTier;
  dynastySeal: string;
  grade: number;
  compact?: boolean;
}

/**
 * 方案三：6 款高区分度新国潮卡框（1 款极简金丝 + 5 款重剪影实体材质与活体动效）
 * - filament  : 极简金丝 · 建筑窗棂（保留极简留白担当）
 * - inkblade  : 墨韵飞白 · 水墨锋芒（实体银白宽剑锋切面 + 泼墨笔锋体块 + 朱砂飞溅）
 * - celadon   : 宋瓷冰裂 · 天青玉釉（立体半透天青玉釉弧角块 + 金缮发光开片 + 白玉底托）
 * - celestial : 太虚星轨 · 钦天监罗盘（深蓝星空边带 + 双层实时自转浑天仪星盘 + 星芒）
 * - palace    : 故宫朱漆 · 现代藻井（3D 剔红飞檐顶冠 + 四隅立体朱漆藻井角块 + 重金底座）
 * - ember     : 熔金玄火 · 黑曜裂纹（不对称黑曜石碎甲体块 + 实时呼吸发光熔金岩浆裂隙）
 */
export const CardFrameSvg: React.FC<CardFrameSvgProps> = ({
  frameSkin,
  craft,
  dynastySeal,
  grade,
  compact = false,
}) => {
  const uid = useId().replace(/:/g, '');
  const gradMain = `cf_m_${uid}`;
  const gradSub = `cf_s_${uid}`;
  const gradDeep = `cf_d_${uid}`;
  const gradLacquer = `cf_l_${uid}`;
  const gradJade = `cf_j_${uid}`;
  const gradMagma = `cf_e_${uid}`;
  const filterGlow = `cf_g_${uid}`;
  const clipId = `cf_clip_${uid}`;
  const isPerfect = grade === 10;

  const swMain = compact ? 1.5 : 1.18;
  const swThin = compact ? 0.95 : 0.72;
  const isHolo = craft === 4;

  const craftStops: Record<CraftTier, [string, string, string, string]> = {
    0: ['#e4e7ec', '#9ba1ac', '#6b707a', '#d0d4dc'],
    1: ['#f7e8c4', '#d7b36b', '#967236', '#edd59c'],
    2: ['#effcf9', '#7cd6c9', '#d8be82', '#a8e8de'],
    3: ['#fff7da', '#edc265', '#a67622', '#ffe7a6'],
    4: ['#fff8de', '#f0c264', '#7ce3d4', '#ea785e'],
  };

  const stops = craftStops[craft];

  return (
    <svg
      className="sg-frame-svg"
      viewBox="0 0 300 400"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <clipPath id={clipId}>
          <rect x="0" y="0" width="300" height="400" rx="6" />
        </clipPath>
        <linearGradient id={gradMain} x1="0" y1="0" x2="300" y2="400" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={stops[0]} />
          <stop offset="36%" stopColor={stops[1]} />
          <stop offset="68%" stopColor={stops[2]} />
          <stop offset="100%" stopColor={stops[3]} />
        </linearGradient>
        <linearGradient id={gradSub} x1="300" y1="0" x2="0" y2="400" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={stops[0]} stopOpacity="0.92" />
          <stop offset="50%" stopColor={stops[1]} stopOpacity="0.34" />
          <stop offset="100%" stopColor={stops[3]} stopOpacity="0.86" />
        </linearGradient>
        <linearGradient id={gradDeep} x1="0" y1="0" x2="0" y2="400" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1e222b" />
          <stop offset="50%" stopColor="#101218" />
          <stop offset="100%" stopColor="#090a0e" />
        </linearGradient>
        {/* 故宫立体剔红漆面渐变 */}
        <linearGradient id={gradLacquer} x1="0" y1="0" x2="300" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#d93b2e" />
          <stop offset="48%" stopColor="#9d1c14" />
          <stop offset="100%" stopColor="#5e0d08" />
        </linearGradient>
        {/* 宋瓷天青半透玉釉渐变 */}
        <linearGradient id={gradJade} x1="0" y1="0" x2="300" y2="400" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#d9f7f2" stopOpacity="0.92" />
          <stop offset="42%" stopColor="#7ed5c8" stopOpacity="0.72" />
          <stop offset="78%" stopColor="#3c8a80" stopOpacity="0.78" />
          <stop offset="100%" stopColor="#c5f2eb" stopOpacity="0.9" />
        </linearGradient>
        {/* 熔金玄火岩浆渐变 */}
        <linearGradient id={gradMagma} x1="0" y1="0" x2="300" y2="400" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fff4bd" />
          <stop offset="35%" stopColor="#ff9e36" />
          <stop offset="70%" stopColor="#e63b1e" />
          <stop offset="100%" stopColor="#ffd878" />
        </linearGradient>
        <filter id={filterGlow} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2.6" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        {/* 3/4 阶高阶工艺：右上负空间半透朝代大篆水印 */}
        {craft >= 3 && !compact && (
          <g opacity={craft === 4 ? 0.14 : 0.09}>
            <text
              x="230"
              y="112"
              textAnchor="middle"
              fill={`url(#${gradMain})`}
              fontFamily="Songti SC, STSong, Noto Serif SC, serif"
              fontSize="84"
              fontWeight="900"
            >
              {dynastySeal}
            </text>
          </g>
        )}

        {/* ======================================================
            1. 极简金丝 · 建筑窗棂 (filament) — 唯一极简细丝留白款
           ====================================================== */}
        {frameSkin === 'filament' && (
          <>
            <rect
              x="1.5"
              y="1.5"
              width="297"
              height="397"
              rx="6"
              stroke={`url(#${gradMain})`}
              strokeWidth={isPerfect ? 1.65 : 1.05}
              strokeOpacity="0.72"
            />
            <line x1="76" y1="10" x2="282" y2="10" stroke={`url(#${gradMain})`} strokeWidth={swThin} strokeOpacity="0.65" />
            <circle cx="288.5" cy="10" r="1.4" fill={stops[0]} opacity="0.72" />
            <line x1="290" y1="17" x2="290" y2="324" stroke={`url(#${gradSub})`} strokeWidth={swThin} strokeOpacity="0.6" />
            <line x1="10" y1="72" x2="10" y2="338" stroke={`url(#${gradSub})`} strokeWidth={swThin} strokeOpacity="0.52" />
            <line x1="7" y1="196" x2="13" y2="196" stroke={stops[0]} strokeWidth={swThin} strokeOpacity="0.7" />
            <line x1="10" y1="390" x2="206" y2="390" stroke={`url(#${gradSub})`} strokeWidth={swThin} strokeOpacity="0.55" />
            <path d="M 10 60 L 10 10 L 64 10" stroke={`url(#${gradMain})`} strokeWidth={swMain} />
            {craft >= 1 && (
              <path d="M 15 36 L 15 15 L 36 15 L 36 20.5 L 20.5 20.5 L 20.5 28" stroke={`url(#${gradMain})`} strokeWidth={swThin} />
            )}
            {craft >= 2 && (
              <rect x="7.6" y="7.6" width="4.8" height="4.8" transform="rotate(45 10 10)" fill={isHolo || isPerfect ? '#c83226' : stops[0]} stroke={stops[0]} strokeWidth="0.7" />
            )}
            <path d="M 290 332 L 290 390 L 218 390" stroke={`url(#${gradMain})`} strokeWidth={swMain} />
            {craft >= 1 && (
              <path d="M 285 358 L 285 385 L 258 385 L 258 379.5 L 279.5 379.5 L 279.5 370" stroke={`url(#${gradMain})`} strokeWidth={swThin} />
            )}
          </>
        )}

        {/* ======================================================
            2. 墨韵飞白 · 水墨锋芒 (inkblade)
               叠加真狼毫飞白水墨贴片 + 锐利银刃切面 + 流动朱砂剑气
           ====================================================== */}
        {frameSkin === 'inkblade' && (
          <>
            {/* 右上角利落银剑锋切面 + 左侧暗银刀脊 */}
            <path
              d="M 232 0 L 300 68"
              stroke="#f4f7fc"
              strokeWidth="1.5"
              strokeOpacity="0.92"
            />
            <path
              d="M 0 340 L 60 400"
              stroke="#f4f7fc"
              strokeWidth="1.35"
              strokeOpacity="0.82"
            />
            <path
              d="M 10 176 L 16 184 L 10 192 M 290 208 L 284 216 L 290 224"
              stroke="#d43528"
              strokeWidth="1.3"
            />
            <rect
              x="2.5"
              y="2.5"
              width="295"
              height="395"
              rx="5.5"
              stroke={`url(#${gradMain})`}
              strokeWidth="0.9"
              strokeOpacity="0.45"
            />
            {/* 流动剑芒微光动效 */}
            <g className="anim-blade-glint" filter={`url(#${filterGlow})`}>
              <line x1="28" y1="9" x2="132" y2="9" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" opacity="0.88" />
              <line x1="291" y1="264" x2="291" y2="352" stroke="#e03a2d" strokeWidth="2.2" strokeLinecap="round" opacity="0.92" />
            </g>
          </>
        )}

        {/* ======================================================
            3. 宋瓷冰裂 · 天青玉釉 (celadon)
               叠加真汝窑天青金缮开片贴片 + 宋式海棠冰玉高光内沿 + 白玉底托
           ====================================================== */}
        {frameSkin === 'celadon' && (
          <>
            {/* 温润宋式海棠瓷釉高光内沿（严丝合缝贴合天青贴片弧度） */}
            <path
              d="M 24 8 H 276 Q 278 24 292 26 V 374 Q 278 376 276 392 H 24 Q 22 376 8 374 V 26 Q 22 24 24 8 Z"
              stroke="#eefcf9"
              strokeWidth="1.35"
              strokeOpacity="0.92"
            />
            <path
              d="M 28 13 H 272 Q 273 27 287 29 V 371 Q 273 373 272 387 H 28 Q 27 373 13 371 V 29 Q 27 27 28 13 Z"
              stroke="#f3d282"
              strokeWidth="0.7"
              strokeOpacity="0.58"
            />
            {/* 底部温润白玉弧形铭牌托座 */}
            <path
              d="M 56 398 Q 150 387 244 398 L 234 400 H 66 Z"
              fill="#e4faf6"
              fillOpacity="0.86"
            />
            {/* 活体玉釉金缮流光 */}
            <g className="anim-jade-shimmer" stroke="#f7da8c" strokeWidth="1.1" strokeLinecap="round" filter={`url(#${filterGlow})`}>
              <line x1="114" y1="8" x2="186" y2="8" stroke="#ffffff" strokeWidth="2.1" />
              <circle cx="24" cy="24" r="2.2" fill="#f7da8c" />
              <circle cx="276" cy="24" r="2.2" fill="#f7da8c" />
              <circle cx="24" cy="376" r="2.2" fill="#f7da8c" />
              <circle cx="276" cy="376" r="2.2" fill="#f7da8c" />
            </g>
          </>
        )}

        {/* ======================================================
            4. 太虚星轨 · 钦天监罗盘 (celestial)
               深蓝星空边带 + 双层实时自转浑天仪星盘 + 精密星象底盘
           ====================================================== */}
        {frameSkin === 'celestial' && (
          <>
            {/* 深海靛蓝星空弧形底框带 */}
            <path
              d="M 0 0 H 300 V 130 Q 252 60 176 16 H 0 Z"
              fill="#0c152e"
              fillOpacity="0.62"
            />
            <path
              d="M 0 278 Q 48 344 128 386 H 300 V 400 H 0 Z"
              fill="#0c152e"
              fillOpacity="0.78"
            />
            {/* 精雕黄铜外框双轨 */}
            <rect x="4" y="4" width="292" height="392" rx="5" stroke="#c8d6f6" strokeWidth="1.2" strokeOpacity="0.72" />
            <rect x="9" y="9" width="282" height="382" rx="3" stroke="#e4c274" strokeWidth="0.9" strokeOpacity="0.75" />

            {/* 右上角：活体实时自转浑天仪双层星盘（旋转中心 292, 8） */}
            <g className="anim-astrolabe-cw" style={{ transformOrigin: '292px 8px' }}>
              <circle cx="292" cy="8" r="78" stroke="#e8c77a" strokeWidth="2.2" strokeOpacity="0.88" />
              <circle cx="292" cy="8" r="70" stroke="#9db8f6" strokeWidth="1" strokeDasharray="3 4" strokeOpacity="0.82" />
              <circle cx="292" cy="8" r="54" stroke="#f5e3b0" strokeWidth="1.4" strokeOpacity="0.78" />
              {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
                <line
                  key={deg}
                  x1="292"
                  y1="-70"
                  x2="292"
                  y2="-60"
                  stroke="#f8ebc6"
                  strokeWidth="1.2"
                  transform={`rotate(${deg} 292 8)`}
                />
              ))}
            </g>
            <g className="anim-astrolabe-ccw" style={{ transformOrigin: '292px 8px' }}>
              <circle cx="292" cy="8" r="42" stroke="#85a8f2" strokeWidth="1.4" strokeDasharray="10 5" />
              <circle cx="292" cy="8" r="24" fill="#131f42" fillOpacity="0.85" stroke="#f2cf7e" strokeWidth="1.6" />
              <path d="M 292 -10 L 295 5 L 310 8 L 295 11 L 292 26 L 289 11 L 274 8 L 289 5 Z" fill="#fff3c8" />
            </g>

            {/* 左下角：呼应反向自转浑天仪象限 */}
            <g className="anim-astrolabe-ccw" style={{ transformOrigin: '8px 392px' }}>
              <circle cx="8" cy="392" r="72" stroke="#e8c77a" strokeWidth="2" strokeOpacity="0.82" />
              <circle cx="8" cy="392" r="58" stroke="#9db8f6" strokeWidth="1" strokeDasharray="2.5 4" />
              <circle cx="8" cy="392" r="36" fill="#111b38" fillOpacity="0.8" stroke="#e8c77a" strokeWidth="1.4" />
            </g>

            {/* 闪烁星宿连线与星芒 */}
            <g className="anim-star-twinkle">
              <path d="M 96 14 L 128 22 L 160 11 L 194 20" stroke="#c8d8ff" strokeWidth="0.9" opacity="0.72" />
              <circle cx="96" cy="14" r="2.2" fill="#ffffff" />
              <circle cx="128" cy="22" r="2.6" fill="#f5d27a" />
              <circle cx="160" cy="11" r="2" fill="#9db8f6" />
              <circle cx="194" cy="20" r="2.4" fill="#ffffff" />
              <path d="M 234 56 L 236 62 L 242 64 L 236 66 L 234 72 L 232 66 L 226 64 L 232 62 Z" fill="#fff4cc" />
            </g>
          </>
        )}

        {/* ======================================================
            5. 故宫朱漆 · 现代藻井 (palace)
               3D 立体剔红飞檐顶冠 + 四隅厚实藻井朱漆金块 + 帝王底座
           ====================================================== */}
        {frameSkin === 'palace' && (
          <>
            {/* 四周立体故宫朱漆建筑边框带 */}
            <rect
              x="4"
              y="4"
              width="292"
              height="392"
              rx="4"
              stroke={`url(#${gradLacquer})`}
              strokeWidth="7.5"
            />
            <rect
              x="1.5"
              y="1.5"
              width="297"
              height="397"
              rx="5.5"
              stroke="#efc870"
              strokeWidth="1.4"
            />
            <rect
              x="8.5"
              y="8.5"
              width="283"
              height="383"
              rx="2"
              stroke="#f5d98e"
              strokeWidth="1.15"
            />

            {/* 顶中 3D 现代轻奢故宫飞檐玉钮冠（视觉强辨识锚点！） */}
            <path
              d="M 86 2 H 214 L 200 20 H 100 Z"
              fill={`url(#${gradLacquer})`}
              stroke="#f6d88b"
              strokeWidth="1.4"
            />
            <path
              d="M 102 6 H 198 L 191 16 H 109 Z"
              fill="#4a0906"
              fillOpacity="0.65"
              stroke="#e8ba58"
              strokeWidth="0.9"
            />
            {/* 飞檐正中赤金方玉宝石 */}
            <rect
              x="144.5"
              y="5.5"
              width="11"
              height="11"
              transform="rotate(45 150 11)"
              fill="#f6da8d"
              stroke="#fff6dc"
              strokeWidth="1"
            />
            <rect
              x="147.5"
              y="8.5"
              width="5"
              height="5"
              transform="rotate(45 150 11)"
              fill="#c83226"
            />

            {/* 四隅立体剔红几何藻井角块（有体积感，非单线！） */}
            {[
              'translate(0,0)',
              'translate(300,0) scale(-1,1)',
              'translate(0,400) scale(1,-1)',
              'translate(300,400) scale(-1,-1)',
            ].map((tf, idx) => (
              <g key={idx} transform={tf}>
                <path
                  d="M 8 8 H 44 V 20 L 20 44 H 8 Z"
                  fill={`url(#${gradLacquer})`}
                  stroke="#f4d17c"
                  strokeWidth="1.35"
                />
                <path
                  d="M 12 12 H 34 L 12 34 Z"
                  fill="#5a0c08"
                  stroke="#e6b856"
                  strokeWidth="0.85"
                />
                <rect x="13.5" y="13.5" width="7" height="7" fill="#f2ca6e" />
                <rect x="15.5" y="15.5" width="3" height="3" fill="#9c1910" />
              </g>
            ))}

            {/* 底部故宫朱漆鎏金重底座额枋 */}
            <path
              d="M 78 398 L 90 385 H 210 L 222 398 Z"
              fill={`url(#${gradLacquer})`}
              stroke="#f4d17c"
              strokeWidth="1.3"
            />
            <line x1="106" y1="392" x2="194" y2="392" stroke="#ffebb3" strokeWidth="1.8" />
          </>
        )}

        {/* ======================================================
            6. 熔金玄火 · 黑曜裂纹 (ember)
               叠加真 Voronoi 黑曜碎甲贴片 + 玄铁侧刃 + 实时呼吸熔金裂隙
           ====================================================== */}
        {frameSkin === 'ember' && (
          <>
            {/* 左右玄铁护甲锋刃 + 细金边轮廓 */}
            <rect
              x="1.5"
              y="1.5"
              width="297"
              height="397"
              rx="6"
              stroke="#e88a34"
              strokeWidth="1.15"
              strokeOpacity="0.72"
            />
            <path
              d="M 0 144 L 11 158 V 242 L 0 256 Z M 300 144 L 289 158 V 242 L 300 256 Z"
              fill="#14100f"
              stroke="#f29b3d"
              strokeWidth="1.2"
            />
            {/* 实时呼吸发光的熔金岩浆脉络与飞溅火星（叠在黑曜碎甲贴片之上发光呼吸！） */}
            <g className="anim-magma-pulse" filter={`url(#${filterGlow})`}>
              <g stroke={`url(#${gradMagma})`} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <path d="M 6 6 L 34 22 L 22 48 L 40 62" />
                <path d="M 34 22 L 66 14 L 84 22" />
                <path d="M 294 394 L 264 374 L 276 346 L 258 328" />
                <path d="M 264 374 L 228 384 L 204 376" />
              </g>
              <rect x="44" y="54" width="4.5" height="4.5" transform="rotate(45 46 56)" fill="#ffe484" />
              <rect x="248" y="328" width="4.5" height="4.5" transform="rotate(45 250 330)" fill="#ff8438" />
              <circle cx="88" cy="18" r="2" fill="#fff2b8" />
              <circle cx="196" cy="382" r="2" fill="#ff9e36" />
            </g>
          </>
        )}

        {/* 4 阶错金全息叠层标识：顶中朱砂标尺 */}
        {isHolo && frameSkin !== 'palace' && (
          <g opacity="0.92">
            <line x1="126" y1="7" x2="174" y2="7" stroke="#c83226" strokeWidth="2" />
            <circle cx="150" cy="7" r="2.2" fill="#fff7db" />
          </g>
        )}
      </g>
    </svg>
  );
};
