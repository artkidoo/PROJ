import React from 'react';
import { Play, Pause, SkipForward, QrCode, ArrowUpRight } from 'lucide-react';
import {
  FLAGSHIP_ARTWORKS_BY_ID,
  type FlagshipArtworkSpec,
} from '../../data/flagshipPackArtworks';

export interface CreativeArtboardPreviewProps {
  artworkId?: string;
  spec?: FlagshipArtworkSpec;
  /** 'card' = catalog card cover crop, 'tile' = gallery thumbnail showing true aspect ratio, 'lightbox' = full high-res view */
  mode?: 'card' | 'tile' | 'lightbox';
  className?: string;
}

const FONT_CLASS_MAP: Record<FlagshipArtworkSpec['fontStyle'], string> = {
  'editorial-serif': 'font-[Fraunces,Georgia,serif]',
  'condensed-impact': 'font-[Oswald,sans-serif] tracking-tight uppercase',
  'swiss-grotesque': 'font-[Plus_Jakarta_Sans,sans-serif] tracking-tight',
  'luxury-minimal': 'font-[Fraunces,Georgia,serif] tracking-[0.06em] uppercase',
};

const VinylDiscBadge: React.FC<{ accentHex: string; label?: string; size?: 'sm' | 'md' }> = ({
  accentHex,
  label = '33⅓ RPM',
  size = 'md',
}) => {
  const dim = size === 'sm' ? 'w-14 h-14' : 'w-24 h-24';
  return (
    <div
      className={`${dim} rounded-full relative flex items-center justify-center shrink-0 shadow-2xl`}
      style={{
        background:
          'radial-gradient(circle, #18181c 0%, #09090b 48%, #1e1e24 52%, #0c0c0f 74%, #222229 88%, #09090b 100%)',
        border: '1px solid rgba(255,255,255,0.14)',
      }}
    >
      <div
        className="w-2/5 h-2/5 rounded-full flex items-center justify-center text-[6px] font-mono font-bold text-white"
        style={{ backgroundColor: accentHex }}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-black/80 block" />
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
};

const MeridianCrestSvg: React.FC<{ color: string; accent: string; showGrid?: boolean }> = ({
  color,
  accent,
  showGrid = false,
}) => (
  <svg viewBox="0 0 120 120" className="w-full h-full">
    {showGrid && (
      <g stroke={accent} strokeOpacity="0.35" strokeWidth="0.8" strokeDasharray="3 3">
        <line x1="20" y1="0" x2="20" y2="120" />
        <line x1="60" y1="0" x2="60" y2="120" />
        <line x1="100" y1="0" x2="100" y2="120" />
        <line x1="0" y1="20" x2="120" y2="20" />
        <line x1="0" y1="60" x2="120" y2="60" />
        <line x1="0" y1="100" x2="120" y2="100" />
        <circle cx="60" cy="60" r="42" fill="none" />
      </g>
    )}
    <path
      d="M22 92 V28 L60 66 L98 28 V92"
      fill="none"
      stroke={color}
      strokeWidth="9"
      strokeLinecap="square"
      strokeLinejoin="miter"
    />
    <path d="M60 22 L72 34 L60 46 L48 34 Z" fill={accent} />
  </svg>
);

const AudioWaveformSvg: React.FC<{ color: string }> = ({ color }) => {
  const heights = [24, 52, 38, 76, 48, 88, 62, 94, 54, 72, 42, 82, 60, 34, 68, 44, 28, 56, 40, 22];
  return (
    <svg viewBox="0 0 200 44" className="w-full h-6 overflow-visible" preserveAspectRatio="none">
      {heights.map((val, idx) => {
        const barH = (val / 100) * 40;
        const y = (44 - barH) / 2;
        return (
          <rect
            key={idx}
            x={idx * 10}
            y={y}
            width="5"
            height={barH}
            rx="1"
            fill={color}
            fillOpacity={idx < 11 ? 0.95 : 0.35}
          />
        );
      })}
    </svg>
  );
};

export const CreativeArtboardPreview: React.FC<CreativeArtboardPreviewProps> = ({
  artworkId,
  spec: specProp,
  mode = 'tile',
  className = '',
}) => {
  const spec = specProp || (artworkId ? FLAGSHIP_ARTWORKS_BY_ID[artworkId] : undefined);
  if (!spec) return null;

  const isCompact = mode === 'card' || mode === 'tile';
  const fontCls = FONT_CLASS_MAP[spec.fontStyle];
  const scaleSize = mode === 'lightbox';

  // Container aspect style (card fills parent box; tile & lightbox honor real artwork proportions)
  const aspectStyle: React.CSSProperties =
    mode === 'card'
      ? {}
      : {
          aspectRatio: `${spec.ratioWidth} / ${spec.ratioHeight}`,
        };

  const renderInnerArtboard = () => {
    switch (spec.layoutVariant) {
      // ---------------------------------------------------------------------
      // 1. FULL BLEED COVER ARTWORK (Single Cover / EP Cover)
      // ---------------------------------------------------------------------
      case 'full-bleed-cover':
        return (
          <div className="relative w-full h-full overflow-hidden flex flex-col justify-between p-4 sm:p-5">
            {spec.photoUrl && (
              <img
                src={spec.photoUrl}
                alt={spec.title}
                className="absolute inset-0 w-full h-full object-cover"
              />
            )}
            <div
              className="absolute inset-0"
              style={{
                background: `linear-gradient(180deg, ${spec.bgHex}CC 0%, ${spec.bgHex}22 42%, ${spec.bgHex}E6 100%)`,
              }}
            />
            <div
              className="relative z-10 flex items-center justify-between text-[8px] sm:text-[10px] font-mono uppercase tracking-[0.22em]"
              style={{ color: spec.mutedHex }}
            >
              <span>{spec.kicker}</span>
              <span style={{ color: spec.accentHex }}>{spec.subheadline}</span>
            </div>

            <div className="relative z-10 mt-auto space-y-1.5">
              <div className="h-[1px] w-10" style={{ backgroundColor: spec.accentHex }} />
              <h4
                className={`${fontCls} font-black leading-[0.95] ${
                  scaleSize ? 'text-3xl sm:text-4xl' : 'text-lg sm:text-xl'
                }`}
                style={{ color: spec.fgHex }}
              >
                {spec.headline}
              </h4>
              <div
                className="flex items-center justify-between gap-2 pt-1 border-t text-[8px] font-mono uppercase tracking-widest"
                style={{ borderColor: 'rgba(255,255,255,0.16)', color: spec.mutedHex }}
              >
                <span className="truncate">{spec.brandTitle}</span>
                <span>24-BIT</span>
              </div>
            </div>
          </div>
        );

      // ---------------------------------------------------------------------
      // 2. ALTERNATE COLLECTOR COVER / MUSEUM FRAME
      // ---------------------------------------------------------------------
      case 'gallery-frame-alt':
        return (
          <div
            className="relative w-full h-full flex flex-col justify-between p-4 sm:p-5"
            style={{ backgroundColor: spec.bgHex, color: spec.fgHex }}
          >
            <div className="flex items-center justify-between text-[8px] font-mono uppercase tracking-[0.2em]">
              <span style={{ color: spec.accentHex }}>{spec.kicker}</span>
              <span style={{ color: spec.mutedHex }}>{spec.accentNumber}</span>
            </div>

            <div className="my-2 flex-1 relative overflow-hidden border" style={{ borderColor: spec.borderHex }}>
              {spec.photoUrl && (
                <img
                  src={spec.photoUrl}
                  alt={spec.title}
                  className="w-full h-full object-cover grayscale contrast-125"
                />
              )}
              <div
                className="absolute inset-0 mix-blend-multiply opacity-35"
                style={{ backgroundColor: spec.accentHex }}
              />
              <div className="absolute bottom-2 left-2 bg-black/85 px-2 py-0.5 text-[8px] font-mono text-white tracking-widest">
                {spec.subheadline}
              </div>
            </div>

            <div className="flex items-end justify-between gap-2">
              <h4
                className={`${fontCls} font-black leading-none ${
                  scaleSize ? 'text-2xl sm:text-3xl' : 'text-sm sm:text-base'
                }`}
              >
                {spec.headline}
              </h4>
              <span className="text-[8px] font-mono uppercase" style={{ color: spec.mutedHex }}>
                {spec.brandTitle}
              </span>
            </div>
          </div>
        );

      // ---------------------------------------------------------------------
      // 3. SPLIT EDITORIAL ANNOUNCEMENT / FASHION SPLIT AD / RITUAL SPLIT
      // ---------------------------------------------------------------------
      case 'split-announcement':
      case 'fashion-ad-split':
      case 'ritual-split': {
        const horizontal = spec.ratioWidth > spec.ratioHeight;
        return (
          <div
            className={`relative w-full h-full grid ${
              horizontal ? 'grid-cols-[1.05fr_1fr]' : 'grid-rows-[1.2fr_1fr]'
            } overflow-hidden`}
            style={{ backgroundColor: spec.bgHex, color: spec.fgHex }}
          >
            <div className="relative overflow-hidden">
              {spec.photoUrl && (
                <img
                  src={spec.photoUrl}
                  alt={spec.title}
                  className="w-full h-full object-cover"
                />
              )}
              <div
                className="absolute inset-0"
                style={{
                  background: `linear-gradient(180deg, transparent 45%, ${spec.bgHex}CC 100%)`,
                }}
              />
              <span
                className="absolute top-3 left-3 px-2 py-0.5 text-[8px] font-mono font-bold uppercase tracking-widest"
                style={{ backgroundColor: spec.accentHex, color: '#FFFFFF' }}
              >
                {spec.brandTitle}
              </span>
            </div>

            <div
              className="p-3.5 sm:p-5 flex flex-col justify-between border-t sm:border-t-0"
              style={{ backgroundColor: spec.surfaceHex, borderColor: spec.borderHex }}
            >
              <div className="space-y-1.5">
                <p
                  className="text-[8px] sm:text-[9px] font-mono uppercase tracking-[0.22em]"
                  style={{ color: spec.accentHex }}
                >
                  {spec.kicker}
                </p>
                <h4
                  className={`${fontCls} font-black leading-[1.02] ${
                    scaleSize ? 'text-xl sm:text-2xl' : 'text-sm sm:text-base'
                  }`}
                >
                  {spec.headline}
                </h4>
                <p
                  className={`leading-snug ${scaleSize ? 'text-xs' : 'text-[9px] line-clamp-2'}`}
                  style={{ color: spec.mutedHex }}
                >
                  {spec.subheadline}
                </p>
              </div>
              <div className="pt-2 flex items-center justify-between gap-2 border-t" style={{ borderColor: spec.borderHex }}>
                <span className="text-[8px] font-mono truncate" style={{ color: spec.mutedHex }}>
                  {spec.metaLine}
                </span>
                {spec.ctaText && (
                  <span
                    className="px-2 py-0.5 text-[8px] font-mono font-bold uppercase shrink-0"
                    style={{ backgroundColor: spec.accentHex, color: '#FFFFFF' }}
                  >
                    {spec.ctaText}
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      }

      // ---------------------------------------------------------------------
      // 4. VINYL PRE-SAVE PROMO
      // ---------------------------------------------------------------------
      case 'vinyl-presave':
        return (
          <div
            className="relative w-full h-full flex flex-col justify-between p-4 sm:p-5 overflow-hidden"
            style={{ backgroundColor: spec.bgHex, color: spec.fgHex }}
          >
            {spec.photoUrl && (
              <img
                src={spec.photoUrl}
                alt={spec.title}
                className="absolute inset-0 w-full h-full object-cover opacity-20"
              />
            )}
            <div className="relative z-10 flex items-center justify-between text-[8px] font-mono uppercase tracking-widest">
              <span style={{ color: spec.accentHex }}>{spec.kicker}</span>
              <span style={{ color: spec.mutedHex }}>{spec.brandTitle}</span>
            </div>

            <div className="relative z-10 my-auto flex items-center gap-3.5 py-2">
              <div className="relative flex items-center">
                <div
                  className={`${
                    scaleSize ? 'w-28 h-28' : 'w-16 h-16'
                  } border overflow-hidden shadow-xl relative z-10`}
                  style={{ borderColor: spec.borderHex }}
                >
                  {spec.photoUrl && (
                    <img src={spec.photoUrl} alt="Sleeve" className="w-full h-full object-cover" />
                  )}
                </div>
                <div className="-ml-6">
                  <VinylDiscBadge accentHex={spec.accentHex} size={scaleSize ? 'md' : 'sm'} />
                </div>
              </div>
              <div className="min-w-0 space-y-1">
                <h4
                  className={`${fontCls} font-black leading-tight ${
                    scaleSize ? 'text-xl sm:text-2xl' : 'text-xs sm:text-sm'
                  }`}
                >
                  {spec.headline}
                </h4>
                <p
                  className={`${scaleSize ? 'text-[11px]' : 'text-[8px] line-clamp-2'}`}
                  style={{ color: spec.mutedHex }}
                >
                  {spec.subheadline}
                </p>
              </div>
            </div>

            <div className="relative z-10 space-y-1.5">
              <div className="flex flex-wrap gap-1">
                {(spec.tags || ['SPOTIFY', 'APPLE MUSIC']).map(tag => (
                  <span
                    key={tag}
                    className="border px-1.5 py-0.5 text-[7px] font-mono uppercase"
                    style={{ borderColor: spec.borderHex, backgroundColor: spec.surfaceHex }}
                  >
                    {tag}
                  </span>
                ))}
              </div>
              <div
                className="w-full py-1.5 text-center text-[9px] font-mono font-bold uppercase tracking-widest"
                style={{ backgroundColor: spec.accentHex, color: '#FFFFFF' }}
              >
                {spec.ctaText || 'PRE-SAVE NOW'}
              </div>
            </div>
          </div>
        );

      // ---------------------------------------------------------------------
      // 5. COUNTDOWN VERTICAL STORY / POSTER
      // ---------------------------------------------------------------------
      case 'countdown-poster':
        return (
          <div
            className="relative w-full h-full flex flex-col justify-between p-4 sm:p-5 overflow-hidden text-center"
            style={{ backgroundColor: spec.bgHex, color: spec.fgHex }}
          >
            {spec.photoUrl && (
              <img
                src={spec.photoUrl}
                alt={spec.title}
                className="absolute inset-0 w-full h-full object-cover opacity-35"
              />
            )}
            <div
              className="absolute inset-0"
              style={{
                background: `radial-gradient(circle at 50% 45%, transparent 10%, ${spec.bgHex}EE 82%)`,
              }}
            />
            <div className="relative z-10 pt-2 space-y-0.5">
              <p className="text-[8px] font-mono uppercase tracking-[0.26em]" style={{ color: spec.accentHex }}>
                {spec.kicker}
              </p>
              <p className="text-[9px] font-mono uppercase text-white/80">{spec.brandTitle}</p>
            </div>

            <div className="relative z-10 my-auto space-y-2">
              <p
                className={`${fontCls} font-black leading-none ${
                  scaleSize ? 'text-7xl sm:text-8xl' : 'text-5xl'
                }`}
                style={{ color: spec.accentHex }}
              >
                {spec.accentNumber || '03'}
              </p>
              <h4
                className={`${fontCls} font-bold tracking-wider ${
                  scaleSize ? 'text-xl' : 'text-xs'
                }`}
              >
                {spec.headline}
              </h4>
              {spec.rows && (
                <div className="grid grid-cols-3 gap-1.5 max-w-[200px] mx-auto pt-1">
                  {spec.rows.map(r => (
                    <div
                      key={r.label}
                      className="border py-1"
                      style={{ borderColor: spec.borderHex, backgroundColor: `${spec.surfaceHex}CC` }}
                    >
                      <span className="block font-mono font-bold text-xs">{r.label}</span>
                      <span className="block font-mono text-[7px]" style={{ color: spec.mutedHex }}>
                        {r.value}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="relative z-10 pb-1">
              <span
                className="inline-block px-3 py-1 text-[8px] font-mono font-bold uppercase tracking-widest"
                style={{ backgroundColor: spec.accentHex, color: '#0A0A0A' }}
              >
                {spec.ctaText || spec.subheadline}
              </span>
            </div>
          </div>
        );

      // ---------------------------------------------------------------------
      // 6. RELEASE DAY RIBBON / OUT NOW
      // ---------------------------------------------------------------------
      case 'release-day-ribbon':
        return (
          <div
            className="relative w-full h-full flex flex-col justify-between p-4 overflow-hidden"
            style={{ backgroundColor: spec.bgHex, color: spec.fgHex }}
          >
            {spec.photoUrl && (
              <img
                src={spec.photoUrl}
                alt={spec.title}
                className="absolute inset-0 w-full h-full object-cover opacity-55"
              />
            )}
            <div
              className="absolute inset-0"
              style={{ background: `linear-gradient(160deg, ${spec.bgHex}99 0%, ${spec.bgHex}EE 100%)` }}
            />
            <div
              className="relative z-10 -mx-6 py-1 px-6 -rotate-2 text-center font-mono font-bold text-[9px] uppercase tracking-[0.28em]"
              style={{ backgroundColor: spec.accentHex, color: '#FFFFFF' }}
            >
              {spec.kicker} · {spec.kicker}
            </div>

            <div className="relative z-10 my-auto flex items-center gap-3">
              {spec.photoUrl && (
                <img
                  src={spec.photoUrl}
                  alt="Cover"
                  className={`${
                    scaleSize ? 'w-28 h-28' : 'w-16 h-16'
                  } object-cover border shrink-0 shadow-2xl`}
                  style={{ borderColor: spec.accentHex }}
                />
              )}
              <div className="min-w-0 space-y-1">
                <p className="text-[8px] font-mono uppercase" style={{ color: spec.accentHex }}>
                  {spec.brandTitle}
                </p>
                <h4
                  className={`${fontCls} font-black leading-[0.95] ${
                    scaleSize ? 'text-2xl sm:text-3xl' : 'text-base'
                  }`}
                >
                  {spec.headline}
                </h4>
                <p className="text-[9px] line-clamp-2" style={{ color: spec.mutedHex }}>
                  {spec.subheadline}
                </p>
              </div>
            </div>

            <div className="relative z-10 space-y-1.5">
              <AudioWaveformSvg color={spec.accentHex} />
              <div className="flex items-center justify-between text-[8px] font-mono" style={{ color: spec.mutedHex }}>
                <span>{spec.metaLine}</span>
                <span style={{ color: spec.accentHex }}>{spec.ctaText} ↗</span>
              </div>
            </div>
          </div>
        );

      // ---------------------------------------------------------------------
      // 7. STREAMING PLAYER CARD
      // ---------------------------------------------------------------------
      case 'player-card':
        return (
          <div
            className="relative w-full h-full flex flex-col justify-between p-4 sm:p-5"
            style={{ backgroundColor: spec.bgHex, color: spec.fgHex }}
          >
            <div className="flex items-center justify-between text-[8px] font-mono uppercase tracking-widest">
              <span style={{ color: spec.accentHex }}>● {spec.brandTitle}</span>
              <span style={{ color: spec.mutedHex }}>{spec.kicker}</span>
            </div>

            <div
              className="border p-3 sm:p-4 flex flex-col gap-2.5 shadow-2xl"
              style={{ backgroundColor: spec.surfaceHex, borderColor: spec.borderHex }}
            >
              <div className="flex items-center gap-3">
                {spec.photoUrl && (
                  <img
                    src={spec.photoUrl}
                    alt={spec.title}
                    className={`${scaleSize ? 'w-20 h-20' : 'w-12 h-12'} object-cover shrink-0`}
                  />
                )}
                <div className="min-w-0">
                  <h4 className={`${fontCls} font-bold truncate ${scaleSize ? 'text-lg' : 'text-xs sm:text-sm'}`}>
                    {spec.headline}
                  </h4>
                  <p className="text-[9px] truncate" style={{ color: spec.mutedHex }}>
                    {spec.subheadline}
                  </p>
                </div>
              </div>

              <div className="space-y-1">
                <div className="h-1 w-full bg-white/10 overflow-hidden">
                  <div className="h-full w-3/5" style={{ backgroundColor: spec.accentHex }} />
                </div>
                <div className="flex items-center justify-between text-[8px] font-mono" style={{ color: spec.mutedHex }}>
                  <span>01:42</span>
                  <span>03:18</span>
                </div>
              </div>

              <div className="flex items-center justify-center gap-4 pt-0.5">
                <Pause size={12} style={{ color: spec.mutedHex }} />
                <span
                  className="w-7 h-7 rounded-full flex items-center justify-center text-black"
                  style={{ backgroundColor: spec.accentHex }}
                >
                  <Play size={12} fill="currentColor" />
                </span>
                <SkipForward size={12} style={{ color: spec.mutedHex }} />
              </div>
            </div>

            <div className="text-[8px] font-mono uppercase text-center" style={{ color: spec.mutedHex }}>
              SPOTIFY · APPLE MUSIC · TIDAL · YOUTUBE MUSIC
            </div>
          </div>
        );

      // ---------------------------------------------------------------------
      // 8. 9:16 INSTAGRAM STORY OVERLAY
      // ---------------------------------------------------------------------
      case 'story-overlay':
        return (
          <div className="relative w-full h-full overflow-hidden flex flex-col justify-between p-4">
            {spec.photoUrl && (
              <img src={spec.photoUrl} alt={spec.title} className="absolute inset-0 w-full h-full object-cover" />
            )}
            <div
              className="absolute inset-0"
              style={{
                background: `linear-gradient(180deg, ${spec.bgHex}B8 0%, transparent 38%, ${spec.bgHex}EB 100%)`,
              }}
            />

            <div className="relative z-10 flex items-center justify-between text-[8px] font-mono text-white/85 pt-2">
              <span className="truncate">{spec.brandTitle}</span>
              <span style={{ color: spec.accentHex }}>{spec.kicker}</span>
            </div>

            <div className="relative z-10 mt-auto space-y-2 pb-2">
              <h4
                className={`${fontCls} font-black leading-[0.98] ${
                  scaleSize ? 'text-2xl sm:text-3xl' : 'text-sm sm:text-base'
                }`}
                style={{ color: spec.fgHex }}
              >
                {spec.headline}
              </h4>
              <p className="text-[9px] leading-snug" style={{ color: spec.mutedHex }}>
                {spec.subheadline}
              </p>
              <div
                className="w-full py-1.5 px-3 flex items-center justify-between text-[8px] font-mono font-bold uppercase"
                style={{ backgroundColor: spec.accentHex, color: '#FFFFFF' }}
              >
                <span>{spec.ctaText || 'TAP LINK'}</span>
                <ArrowUpRight size={11} />
              </div>
            </div>
          </div>
        );

      // ---------------------------------------------------------------------
      // 9. LYRIC EDITORIAL / EDITORIAL Q&A / DOUBLE SPREAD
      // ---------------------------------------------------------------------
      case 'lyric-editorial':
      case 'editorial-qa':
      case 'double-spread':
        return (
          <div
            className="relative w-full h-full flex flex-col justify-between p-4 sm:p-5"
            style={{ backgroundColor: spec.bgHex, color: spec.fgHex }}
          >
            <div
              className="flex items-center justify-between border-b pb-2 text-[8px] font-mono uppercase tracking-widest"
              style={{ borderColor: spec.borderHex }}
            >
              <span style={{ color: spec.accentHex }}>{spec.kicker}</span>
              <span style={{ color: spec.mutedHex }}>{spec.brandTitle}</span>
            </div>

            <div className="my-auto grid grid-cols-[1fr_auto] gap-3 items-center py-2">
              <blockquote
                className={`font-[Fraunces,Georgia,serif] italic leading-snug ${
                  scaleSize ? 'text-lg sm:text-xl' : 'text-[11px] sm:text-xs'
                }`}
              >
                {spec.quoteText || spec.subheadline}
              </blockquote>
              {spec.photoUrl && (
                <img
                  src={spec.photoUrl}
                  alt={spec.title}
                  className={`${
                    scaleSize ? 'w-24 h-32' : 'w-14 h-20'
                  } object-cover border shrink-0`}
                  style={{ borderColor: spec.borderHex }}
                />
              )}
            </div>

            <div
              className="border-t pt-2 flex items-center justify-between text-[8px] font-mono"
              style={{ borderColor: spec.borderHex, color: spec.mutedHex }}
            >
              <span className="font-bold" style={{ color: spec.fgHex }}>
                {spec.headline}
              </span>
              <span className="truncate">{spec.metaLine}</span>
            </div>
          </div>
        );

      // ---------------------------------------------------------------------
      // 10. MILESTONE ACCLAIM / ARCHIVE SALE
      // ---------------------------------------------------------------------
      case 'milestone-acclaim':
      case 'archive-sale':
        return (
          <div
            className="relative w-full h-full flex flex-col justify-between p-4 sm:p-5 overflow-hidden"
            style={{ backgroundColor: spec.bgHex, color: spec.fgHex }}
          >
            {spec.photoUrl && (
              <img
                src={spec.photoUrl}
                alt={spec.title}
                className="absolute right-0 bottom-0 w-1/2 h-3/4 object-cover opacity-25"
              />
            )}
            <div className="relative z-10 flex items-center justify-between text-[8px] font-mono uppercase tracking-widest">
              <span style={{ color: spec.accentHex }}>{spec.kicker}</span>
              <span style={{ color: spec.mutedHex }}>{spec.brandTitle}</span>
            </div>

            <div className="relative z-10 my-auto space-y-1.5">
              <p
                className={`${fontCls} font-black leading-none ${
                  scaleSize ? 'text-6xl sm:text-7xl' : 'text-3xl sm:text-4xl'
                }`}
                style={{ color: spec.accentHex }}
              >
                {spec.accentNumber}
              </p>
              <h4
                className={`${fontCls} font-bold leading-tight ${
                  scaleSize ? 'text-xl sm:text-2xl' : 'text-xs sm:text-sm'
                }`}
              >
                {spec.headline}
              </h4>
              {spec.quoteText && (
                <p className="font-[Fraunces,serif] italic text-[10px] leading-snug" style={{ color: spec.mutedHex }}>
                  {spec.quoteText}
                </p>
              )}
            </div>

            <div
              className="relative z-10 border-t pt-2 flex items-center justify-between text-[8px] font-mono"
              style={{ borderColor: spec.borderHex, color: spec.mutedHex }}
            >
              <span className="truncate">{spec.metaLine}</span>
              {spec.ctaText && (
                <span style={{ color: spec.accentHex }} className="font-bold">
                  {spec.ctaText}
                </span>
              )}
            </div>
          </div>
        );

      // ---------------------------------------------------------------------
      // 11. TRACKLIST / MENU / PRICE-LIST / ROUTINE / BOOKING TABULAR BOARDS
      // ---------------------------------------------------------------------
      case 'tracklist-sheet':
      case 'menu-two-col':
      case 'price-list-menu':
      case 'booking-sheet':
      case 'routine-carousel':
        return (
          <div
            className="relative w-full h-full flex flex-col justify-between p-4 sm:p-5"
            style={{ backgroundColor: spec.bgHex, color: spec.fgHex }}
          >
            <div
              className="border-b pb-2 flex items-baseline justify-between gap-2"
              style={{ borderColor: spec.borderHex }}
            >
              <div>
                <p className="text-[8px] font-mono uppercase tracking-[0.2em]" style={{ color: spec.accentHex }}>
                  {spec.kicker}
                </p>
                <h4
                  className={`${fontCls} font-black leading-tight ${
                    scaleSize ? 'text-2xl sm:text-3xl' : 'text-sm sm:text-base'
                  }`}
                >
                  {spec.headline}
                </h4>
              </div>
              <span className="text-[8px] font-mono uppercase shrink-0" style={{ color: spec.mutedHex }}>
                {spec.brandTitle}
              </span>
            </div>

            <div className="my-auto py-1.5 divide-y" style={{ borderColor: spec.borderHex }}>
              {(spec.rows || []).slice(0, isCompact ? 4 : 5).map(row => (
                <div
                  key={row.label}
                  className="py-1.5 flex items-baseline justify-between gap-2"
                  style={{ borderColor: spec.borderHex }}
                >
                  <div className="min-w-0">
                    <p className={`font-semibold truncate ${scaleSize ? 'text-xs' : 'text-[9px]'}`}>{row.label}</p>
                    {row.sub && (
                      <p className={`truncate ${scaleSize ? 'text-[10px]' : 'text-[7px]'}`} style={{ color: spec.mutedHex }}>
                        {row.sub}
                      </p>
                    )}
                  </div>
                  <span
                    className="font-mono font-bold shrink-0 tabular-nums text-[9px] sm:text-[11px]"
                    style={{ color: spec.accentHex }}
                  >
                    {row.value}
                  </span>
                </div>
              ))}
            </div>

            <div
              className="border-t pt-2 flex items-center justify-between text-[8px] font-mono"
              style={{ borderColor: spec.borderHex, color: spec.mutedHex }}
            >
              <span className="truncate">{spec.metaLine}</span>
              <span style={{ color: spec.accentHex }}>{spec.format}</span>
            </div>
          </div>
        );

      // ---------------------------------------------------------------------
      // 12. TRACK SPOTLIGHT / DISH SPOTLIGHT / TREATMENT / SKU PRODUCT CARD
      // ---------------------------------------------------------------------
      case 'track-spotlight':
      case 'dish-spotlight':
      case 'treatment-feature':
      case 'fashion-sku-card':
      case 'beauty-hero-ad':
      case 'pantry-launch':
        return (
          <div
            className="relative w-full h-full flex flex-col justify-between p-3.5 sm:p-4 overflow-hidden"
            style={{ backgroundColor: spec.bgHex, color: spec.fgHex }}
          >
            <div className="flex items-center justify-between text-[8px] font-mono uppercase tracking-widest pb-1.5">
              <span style={{ color: spec.accentHex }}>{spec.kicker}</span>
              <span style={{ color: spec.mutedHex }}>{spec.brandTitle}</span>
            </div>

            <div className="relative flex-1 min-h-[46%] overflow-hidden border" style={{ borderColor: spec.borderHex }}>
              {spec.photoUrl && (
                <img src={spec.photoUrl} alt={spec.title} className="w-full h-full object-cover" />
              )}
              {spec.accentNumber && (
                <span
                  className="absolute bottom-2 right-2 px-2 py-0.5 font-mono font-bold text-[10px] shadow"
                  style={{ backgroundColor: spec.bgHex, color: spec.fgHex, border: `1px solid ${spec.borderHex}` }}
                >
                  {spec.accentNumber}
                </span>
              )}
            </div>

            <div className="pt-2.5 space-y-1">
              <h4
                className={`${fontCls} font-black leading-tight ${
                  scaleSize ? 'text-xl sm:text-2xl' : 'text-xs sm:text-sm'
                }`}
              >
                {spec.headline}
              </h4>
              <p className="text-[9px] line-clamp-2" style={{ color: spec.mutedHex }}>
                {spec.quoteText || spec.subheadline}
              </p>
              {spec.swatches && (
                <div className="flex items-center gap-1.5 pt-1">
                  {spec.swatches.map(sw => (
                    <span key={sw.name} className="inline-flex items-center gap-1 text-[8px] font-mono">
                      <span
                        className="w-2.5 h-2.5 rounded-full border"
                        style={{ backgroundColor: sw.hex, borderColor: spec.borderHex }}
                      />
                      <span>{sw.name}</span>
                    </span>
                  ))}
                </div>
              )}
              <div
                className="pt-1.5 flex items-center justify-between text-[8px] font-mono border-t"
                style={{ borderColor: spec.borderHex, color: spec.mutedHex }}
              >
                <span className="truncate">{spec.metaLine}</span>
                {spec.ctaText && (
                  <span style={{ color: spec.accentHex }} className="font-bold shrink-0">
                    {spec.ctaText}
                  </span>
                )}
              </div>
            </div>
          </div>
        );

      // ---------------------------------------------------------------------
      // 13. WIDESCREEN DSP / PROFILE HEADER BANNER / EPK SPREAD
      // ---------------------------------------------------------------------
      case 'widescreen-dsp':
      case 'dsp-banner-wide':
      case 'epk-spread':
        return (
          <div
            className="relative w-full h-full overflow-hidden flex flex-col justify-between p-4 sm:p-5"
            style={{ backgroundColor: spec.bgHex, color: spec.fgHex }}
          >
            {spec.photoUrl && (
              <img
                src={spec.photoUrl}
                alt={spec.title}
                className="absolute inset-0 w-full h-full object-cover opacity-55"
              />
            )}
            <div
              className="absolute inset-0"
              style={{
                background: `linear-gradient(90deg, ${spec.bgHex}F5 0%, ${spec.bgHex}B8 55%, ${spec.bgHex}55 100%)`,
              }}
            />

            <div className="relative z-10 flex items-center justify-between text-[8px] font-mono uppercase tracking-[0.22em]">
              <span style={{ color: spec.accentHex }}>{spec.kicker}</span>
              <span style={{ color: spec.mutedHex }}>{spec.dimensions}</span>
            </div>

            <div className="relative z-10 my-auto max-w-[78%] space-y-1.5">
              <h4
                className={`${fontCls} font-black leading-[0.95] ${
                  scaleSize ? 'text-3xl sm:text-4xl' : 'text-lg sm:text-xl'
                }`}
              >
                {spec.headline}
              </h4>
              <p className="text-[9px] sm:text-[11px]" style={{ color: spec.mutedHex }}>
                {spec.subheadline}
              </p>
              {spec.rows && (
                <div className="flex flex-wrap gap-4 pt-1.5">
                  {spec.rows.map(stat => (
                    <div key={stat.label}>
                      <span className="block font-mono font-bold text-xs" style={{ color: spec.accentHex }}>
                        {stat.label}
                      </span>
                      <span className="block font-mono text-[8px]" style={{ color: spec.mutedHex }}>
                        {stat.value}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="relative z-10 flex items-center justify-between text-[8px] font-mono" style={{ color: spec.mutedHex }}>
              <span>{spec.metaLine}</span>
              {spec.ctaText && (
                <span className="px-2 py-0.5 font-bold" style={{ backgroundColor: spec.accentHex, color: '#FFFFFF' }}>
                  {spec.ctaText}
                </span>
              )}
            </div>
          </div>
        );

      // ---------------------------------------------------------------------
      // 14. CONSTRUCTIVIST POSTER / CULINARY POSTER / FASHION LOOKBOOK / MAGAZINE COVER
      // ---------------------------------------------------------------------
      case 'constructivist-poster':
      case 'culinary-poster':
      case 'fashion-lookbook':
      case 'magazine-cover':
        return (
          <div
            className="relative w-full h-full flex flex-col justify-between p-4 overflow-hidden"
            style={{ backgroundColor: spec.bgHex, color: spec.fgHex }}
          >
            <div className="flex items-baseline justify-between gap-2">
              <h4
                className={`${fontCls} font-black leading-none ${
                  scaleSize ? 'text-2xl sm:text-3xl' : 'text-sm sm:text-base'
                }`}
              >
                {spec.brandTitle}
              </h4>
              <span className="text-[8px] font-mono uppercase" style={{ color: spec.accentHex }}>
                {spec.kicker}
              </span>
            </div>

            <div className="my-2 flex-1 relative overflow-hidden border" style={{ borderColor: spec.borderHex }}>
              {spec.photoUrl && (
                <img src={spec.photoUrl} alt={spec.title} className="w-full h-full object-cover" />
              )}
              <div
                className="absolute inset-0"
                style={{
                  background: `linear-gradient(180deg, transparent 50%, ${spec.bgHex}DD 100%)`,
                }}
              />
              <div className="absolute bottom-2.5 left-2.5 right-2.5">
                <p
                  className={`${fontCls} font-black leading-tight ${
                    scaleSize ? 'text-xl' : 'text-xs'
                  }`}
                  style={{ color: spec.fgHex === '#121213' || spec.fgHex === '#131211' ? '#FFFFFF' : spec.fgHex }}
                >
                  {spec.headline}
                </p>
              </div>
            </div>

            {spec.rows ? (
              <div className="grid grid-cols-3 gap-1.5 text-[7px] font-mono">
                {spec.rows.map(r => (
                  <div key={r.label} className="border p-1" style={{ borderColor: spec.borderHex }}>
                    <span className="block font-bold" style={{ color: spec.accentHex }}>
                      {r.label}
                    </span>
                    <span className="truncate block">{r.value}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-between text-[8px] font-mono" style={{ color: spec.mutedHex }}>
                <span className="truncate">{spec.metaLine}</span>
                {spec.ctaText && (
                  <span style={{ color: spec.accentHex }} className="font-bold">
                    {spec.ctaText}
                  </span>
                )}
              </div>
            )}
          </div>
        );

      // ---------------------------------------------------------------------
      // 15. STORY + FEED DUO / GRID FEATURE / TAILORING PANEL / LIVE STAGE
      // ---------------------------------------------------------------------
      case 'story-feed-duo':
      case 'grid-feature':
      case 'tailoring-panel':
      case 'live-stage-square':
      case 'offer-badge':
      case 'delivery-promo':
      case 'gift-offer':
        return (
          <div
            className="relative w-full h-full flex flex-col justify-between p-4 overflow-hidden"
            style={{ backgroundColor: spec.bgHex, color: spec.fgHex }}
          >
            {spec.photoUrl && (
              <img
                src={spec.photoUrl}
                alt={spec.title}
                className="absolute inset-0 w-full h-full object-cover opacity-30"
              />
            )}
            <div
              className="relative z-10 border p-3.5 sm:p-4 my-auto space-y-2 shadow-xl"
              style={{ backgroundColor: `${spec.surfaceHex}EA`, borderColor: spec.borderHex }}
            >
              <div className="flex items-center justify-between text-[8px] font-mono uppercase">
                <span style={{ color: spec.accentHex }}>{spec.kicker}</span>
                <span style={{ color: spec.mutedHex }}>{spec.brandTitle}</span>
              </div>
              <h4
                className={`${fontCls} font-black leading-[1.02] ${
                  scaleSize ? 'text-xl sm:text-2xl' : 'text-sm sm:text-base'
                }`}
              >
                {spec.headline}
              </h4>
              <p className="text-[9px] sm:text-[10px] leading-snug" style={{ color: spec.mutedHex }}>
                {spec.subheadline}
              </p>
              {spec.rows && (
                <div className="space-y-1 pt-1 border-t" style={{ borderColor: spec.borderHex }}>
                  {spec.rows.map(r => (
                    <div key={r.label} className="flex items-center gap-2 text-[8px] font-mono">
                      <span style={{ color: spec.accentHex }}>{r.label}</span>
                      <span className="truncate">{r.value}</span>
                    </div>
                  ))}
                </div>
              )}
              {spec.ctaText && (
                <div
                  className="mt-1 py-1.5 text-center text-[8px] font-mono font-bold uppercase tracking-widest"
                  style={{ backgroundColor: spec.accentHex, color: '#FFFFFF' }}
                >
                  {spec.ctaText}
                </div>
              )}
            </div>
            <div className="relative z-10 text-[8px] font-mono flex justify-between" style={{ color: spec.mutedHex }}>
              <span className="truncate">{spec.metaLine}</span>
            </div>
          </div>
        );

      // ---------------------------------------------------------------------
      // 16. LOGO CONSTRUCTION / ARTIST IDENTITY SYSTEM / BRAND BOARD
      // ---------------------------------------------------------------------
      case 'logo-construction':
      case 'identity-kit-board':
      case 'brand-board-full':
        return (
          <div
            className="relative w-full h-full flex flex-col justify-between p-4 sm:p-5"
            style={{ backgroundColor: spec.bgHex, color: spec.fgHex }}
          >
            <div
              className="flex items-center justify-between border-b pb-2 text-[8px] font-mono uppercase tracking-widest"
              style={{ borderColor: spec.borderHex }}
            >
              <span style={{ color: spec.accentHex }}>{spec.kicker}</span>
              <span style={{ color: spec.mutedHex }}>{spec.brandTitle}</span>
            </div>

            <div className="my-auto grid grid-cols-[1fr_1.3fr] gap-3 items-center py-2">
              <div
                className="aspect-square border p-3 flex items-center justify-center"
                style={{ borderColor: spec.borderHex, backgroundColor: spec.surfaceHex }}
              >
                <MeridianCrestSvg color={spec.fgHex} accent={spec.accentHex} showGrid />
              </div>

              <div className="space-y-2">
                <h4
                  className={`${fontCls} font-black leading-tight ${
                    scaleSize ? 'text-xl sm:text-2xl' : 'text-xs sm:text-sm'
                  }`}
                >
                  {spec.headline}
                </h4>
                <p className="text-[9px] leading-snug" style={{ color: spec.mutedHex }}>
                  {spec.subheadline}
                </p>
                {spec.swatches && (
                  <div className="grid grid-cols-4 gap-1.5 pt-1">
                    {spec.swatches.map(sw => (
                      <div key={sw.name}>
                        <div
                          className="h-6 border"
                          style={{ backgroundColor: sw.hex, borderColor: spec.borderHex }}
                        />
                        <span className="block text-[7px] font-mono mt-0.5 truncate">{sw.hex}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div
              className="border-t pt-2 flex items-center justify-between text-[8px] font-mono"
              style={{ borderColor: spec.borderHex, color: spec.mutedHex }}
            >
              <span>{spec.metaLine}</span>
              <span>VECTOR SYSTEM</span>
            </div>
          </div>
        );

      // ---------------------------------------------------------------------
      // 17. BUSINESS CARD FRONT & BACK PAIR
      // ---------------------------------------------------------------------
      case 'business-card-pair':
        return (
          <div
            className="relative w-full h-full flex flex-col justify-between p-4 sm:p-5"
            style={{ backgroundColor: spec.bgHex, color: spec.fgHex }}
          >
            <div className="flex items-center justify-between text-[8px] font-mono uppercase tracking-widest">
              <span style={{ color: spec.accentHex }}>{spec.kicker}</span>
              <span style={{ color: spec.mutedHex }}>{spec.dimensions}</span>
            </div>

            <div className="my-auto grid grid-cols-2 gap-3">
              {/* Front Dark Card */}
              <div className="aspect-[1.75/1] bg-[#0F172A] text-white p-3 flex flex-col justify-between shadow-xl border border-[#1E293B]">
                <div className="w-6 h-6">
                  <MeridianCrestSvg color="#FFFFFF" accent="#3B82F6" />
                </div>
                <div>
                  <p className="font-mono text-[8px] tracking-[0.2em] uppercase">MERIDIAN</p>
                  <p className="font-mono text-[7px] text-slate-400">ADVISORY LLP</p>
                </div>
              </div>

              {/* Back Light Card */}
              <div className="aspect-[1.75/1] bg-white text-[#0F172A] p-3 flex flex-col justify-between shadow-xl border border-slate-300">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-bold text-[10px] leading-tight">{spec.headline}</p>
                    <p className="text-[7px] text-slate-500">{spec.subheadline}</p>
                  </div>
                  <QrCode size={14} className="text-[#1D4ED8] shrink-0" />
                </div>
                <p className="font-mono text-[7px] text-slate-600 truncate">{spec.metaLine}</p>
              </div>
            </div>

            <div className="flex items-center justify-between text-[8px] font-mono" style={{ color: spec.mutedHex }}>
              <span>FRONT + REVERSE · 3MM BLEED</span>
              <span>300 DPI CMYK</span>
            </div>
          </div>
        );

      // ---------------------------------------------------------------------
      // 18. EXECUTIVE A4 LETTERHEAD
      // ---------------------------------------------------------------------
      case 'executive-letterhead':
        return (
          <div
            className="relative w-full h-full flex flex-col justify-between p-5 border"
            style={{ backgroundColor: spec.bgHex, color: spec.fgHex, borderColor: spec.borderHex }}
          >
            <div className="flex items-start justify-between border-b pb-3" style={{ borderColor: spec.borderHex }}>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6">
                  <MeridianCrestSvg color={spec.fgHex} accent={spec.accentHex} />
                </div>
                <div>
                  <p className="font-bold text-[10px] tracking-wider">{spec.brandTitle}</p>
                  <p className="text-[7px] font-mono" style={{ color: spec.mutedHex }}>
                    {spec.kicker}
                  </p>
                </div>
              </div>
              <span className="text-[7px] font-mono" style={{ color: spec.accentHex }}>
                A4 STATIONERY
              </span>
            </div>

            <div className="my-auto space-y-2 py-3">
              <p className="font-bold text-xs">{spec.headline}</p>
              <div className="space-y-1.5 opacity-65">
                <div className="h-1.5 w-full bg-slate-300" />
                <div className="h-1.5 w-11/12 bg-slate-300" />
                <div className="h-1.5 w-4/5 bg-slate-300" />
                <div className="h-1.5 w-full bg-slate-200 mt-2" />
                <div className="h-1.5 w-3/4 bg-slate-200" />
              </div>
            </div>

            <div className="border-t pt-2 text-[7px] font-mono flex justify-between" style={{ borderColor: spec.borderHex, color: spec.mutedHex }}>
              <span className="truncate">{spec.metaLine}</span>
              <span>PRINT PDF</span>
            </div>
          </div>
        );

      // ---------------------------------------------------------------------
      // 19. SOCIAL KIT / COMPANY PROFILE BOOKLET / B2B PROMO
      // ---------------------------------------------------------------------
      case 'social-kit-grid':
      case 'profile-booklet-cover':
      case 'b2b-promo-card':
      default:
        return (
          <div
            className="relative w-full h-full flex flex-col justify-between p-4 sm:p-5 overflow-hidden"
            style={{ backgroundColor: spec.bgHex, color: spec.fgHex }}
          >
            {spec.photoUrl && (
              <img
                src={spec.photoUrl}
                alt={spec.title}
                className="absolute inset-0 w-full h-full object-cover opacity-20"
              />
            )}
            <div className="relative z-10 flex items-center justify-between text-[8px] font-mono uppercase tracking-widest">
              <span style={{ color: spec.accentHex }}>{spec.kicker}</span>
              <span style={{ color: spec.mutedHex }}>{spec.brandTitle}</span>
            </div>

            <div className="relative z-10 my-auto space-y-2">
              <div className="w-7 h-7">
                <MeridianCrestSvg color={spec.fgHex} accent={spec.accentHex} />
              </div>
              <h4
                className={`${fontCls} font-black leading-tight ${
                  scaleSize ? 'text-2xl sm:text-3xl' : 'text-sm sm:text-base'
                }`}
              >
                {spec.headline}
              </h4>
              <p className="text-[9px] sm:text-[10px]" style={{ color: spec.mutedHex }}>
                {spec.subheadline}
              </p>
              {spec.rows && (
                <div className="space-y-1 pt-1">
                  {spec.rows.map(r => (
                    <div
                      key={r.label}
                      className="flex items-center justify-between border px-2 py-1 text-[8px] font-mono"
                      style={{ borderColor: spec.borderHex, backgroundColor: spec.surfaceHex }}
                    >
                      <span style={{ color: spec.accentHex }}>{r.label}</span>
                      <span>{r.value}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="relative z-10 flex items-center justify-between text-[8px] font-mono" style={{ color: spec.mutedHex }}>
              <span className="truncate">{spec.metaLine}</span>
              {spec.ctaText && (
                <span className="px-2 py-0.5 font-bold shrink-0" style={{ backgroundColor: spec.accentHex, color: '#FFFFFF' }}>
                  {spec.ctaText}
                </span>
              )}
            </div>
          </div>
        );
    }
  };

  return (
    <div
      style={aspectStyle}
      className={`relative overflow-hidden select-none ${
        mode === 'card' ? 'w-full h-full' : 'w-full'
      } ${className}`}
    >
      {renderInnerArtboard()}
    </div>
  );
};

export default CreativeArtboardPreview;
