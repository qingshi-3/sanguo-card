import React, { useEffect, useRef } from 'react';

/** 全屏克制香槟金浮尘氛围层 */
export const AmbientGoldDust: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = (canvas.width = 440);
    const h = (canvas.height = 880);
    const motes = Array.from({ length: 24 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 1.35 + 0.4,
      vy: -(Math.random() * 0.26 + 0.08),
      vx: (Math.random() - 0.5) * 0.16,
      alpha: Math.random() * 0.38 + 0.1,
      phase: Math.random() * Math.PI * 2,
    }));

    let raf = 0;
    const render = () => {
      ctx.clearRect(0, 0, w, h);
      for (const m of motes) {
        m.y += m.vy;
        m.x += m.vx + Math.sin(m.phase) * 0.12;
        m.phase += 0.022;
        if (m.y < -10) {
          m.y = h + 10;
          m.x = Math.random() * w;
        }
        const a = m.alpha * (0.45 + 0.55 * Math.sin(m.phase * 1.3));
        const grad = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 2.4);
        grad.addColorStop(0, `rgba(246, 231, 193, ${a})`);
        grad.addColorStop(1, 'rgba(216, 180, 106, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r * 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, []);

  return <canvas ref={canvasRef} className="ambient-dust-canvas" />;
};

/** 高奢深炭黑展柜容器（不对称 1px 香槟金折角，与方案 A 卡框同源） */
interface ImperialPlaqueProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  tone?: 'obsidian' | 'crimson' | 'jade';
}

export const ImperialPlaque: React.FC<ImperialPlaqueProps> = ({
  children,
  className = '',
  style,
  tone = 'obsidian',
}) => {
  return (
    <div className={`lux-panel lux-panel-${tone} ${className}`} style={style}>
      <div className="lux-panel-inner">{children}</div>
    </div>
  );
};

/** 高奢美术馆极简展签条 */
interface SilkScrollBannerProps {
  title: string;
  subtitle?: string;
  rightText?: string;
  icon?: React.ReactNode;
  tone?: 'crimson' | 'gold';
}

export const SilkScrollBanner: React.FC<SilkScrollBannerProps> = ({
  title,
  subtitle,
  rightText,
  icon,
  tone = 'crimson',
}) => {
  return (
    <div className={`gallery-banner gallery-banner-${tone}`}>
      <div style={{ minWidth: 0 }}>
        <div className="gallery-banner-title">
          {icon}
          <span>{title}</span>
        </div>
        {subtitle && <div className="gallery-banner-sub">{subtitle}</div>}
      </div>
      {rightText && <span className="gallery-banner-right">{rightText}</span>}
    </div>
  );
};

/** 右侧黑曜极简悬浮操作环 */
interface SideMedallionProps {
  label: string;
  sublabel?: string;
  icon: React.ReactNode;
  tone?: 'gold' | 'crimson' | 'jade' | 'violet';
  active?: boolean;
  dot?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

export const SideMedallion: React.FC<SideMedallionProps> = ({
  label,
  sublabel,
  icon,
  tone = 'gold',
  active = false,
  dot = false,
  disabled = false,
  onClick,
}) => {
  return (
    <button
      className={`side-medallion medallion-${tone} ${active ? 'active' : ''}`}
      disabled={disabled}
      onClick={onClick}
    >
      <span className="medallion-ring">
        <span className="medallion-core">{icon}</span>
        {dot && <span className="medallion-dot" />}
      </span>
      <span className="medallion-ribbon">{label}</span>
      {sublabel && <span className="medallion-sub">{sublabel}</span>}
    </button>
  );
};
