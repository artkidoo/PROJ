import React from 'react';
import type { CanvasDesign, CanvasElement } from '../../types/designStudio';
import { LineArtRenderer } from '../common/LineArtRenderer';
import { LyricalLogoConcept } from '../brand/LogoConcepts';
import { getShapePreviewStyle } from '../../lib/canvasShapeRenderer';

export interface CanvasDesignPreviewProps {
  design: CanvasDesign;
  mode?: 'card' | 'tile' | 'lightbox';
  className?: string;
}

function resolveElementAnchor(el: CanvasElement): {
  transform: string;
  maxWidth?: string;
} {
  const hasWidth = typeof el.width === 'number' && el.width > 0;
  const hasHeight = typeof el.height === 'number' && el.height > 0;

  // Legacy templateFamiliesData shapes/images anchored from top-left (e.g. x: 4, y: 3, width: 92)
  const isTopLeftBox =
    hasWidth &&
    hasHeight &&
    el.x <= 25 &&
    el.y <= 35 &&
    el.x < (el.width as number) / 2;

  if (isTopLeftBox) {
    return { transform: `translate(0%, 0%) rotate(${el.rotation || 0}deg)` };
  }

  // Left-aligned or low-X text/logo without explicit width (e.g. x: 6, y: 35, textAlign: 'left')
  if (!hasWidth && (el.textAlign === 'left' || (el.type === 'logo' && el.x <= 25) || el.x <= 18)) {
    return {
      transform: `translate(0%, -50%) rotate(${el.rotation || 0}deg)`,
      maxWidth: `${Math.max(20, 94 - el.x)}%`,
    };
  }

  if (!hasWidth && (el.textAlign === 'right' || el.x >= 82)) {
    return {
      transform: `translate(-100%, -50%) rotate(${el.rotation || 0}deg)`,
      maxWidth: `${Math.max(20, el.x - 6)}%`,
    };
  }

  if (hasWidth && el.x < (el.width as number) / 2) {
    return { transform: `translate(0%, -50%) rotate(${el.rotation || 0}deg)` };
  }

  return {
    transform: `translate(-50%, -50%) rotate(${el.rotation || 0}deg)`,
    ...(hasWidth ? {} : { maxWidth: '88%' }),
  };
}

function resolveFontClass(fontFamily?: CanvasElement['fontFamily']): string {
  switch (fontFamily) {
    case 'serif':
      return 'font-[Fraunces,Georgia,serif]';
    case 'mono':
      return 'font-mono';
    case 'display':
      return 'font-[Oswald,Plus_Jakarta_Sans,sans-serif] tracking-tight';
    case 'sans':
    default:
      return 'font-sans';
  }
}

export const CanvasDesignPreview: React.FC<CanvasDesignPreviewProps> = ({
  design,
  mode = 'tile',
  className = '',
}) => {
  const safeWidth = Math.max(400, design.width || 1080);
  const safeHeight = Math.max(400, design.height || 1080);
  const refBasis = Math.max(1150, safeWidth);
  const minPx = mode === 'lightbox' ? 9 : mode === 'card' ? 7 : 5.5;
  const maxPx = mode === 'lightbox' ? 68 : mode === 'card' ? 38 : 26;

  const visibleElements = [...(design.elements || [])]
    .filter(el => el.visible !== false)
    .sort((a, b) => (a.zIndex ?? 0) - (b.zIndex ?? 0));

  return (
    <div
      className={`relative overflow-hidden select-none ${
        mode === 'card' ? 'w-full h-full' : 'w-full'
      } ${className}`}
      style={{
        aspectRatio: `${safeWidth} / ${safeHeight}`,
        backgroundColor: design.backgroundColor || '#09090C',
        containerType: 'inline-size',
      }}
    >
      {visibleElements.map(el => {
        const anchor = resolveElementAnchor(el);
        const containerStyle: React.CSSProperties = {
          left: `${el.x}%`,
          top: `${el.y}%`,
          transform: anchor.transform,
          opacity: el.opacity ?? 1,
          zIndex: el.zIndex ?? 1,
          ...(el.width ? { width: `${el.width}%` } : {}),
          ...(el.height ? { height: `${el.height}%` } : {}),
          ...(anchor.maxWidth && !el.width ? { maxWidth: anchor.maxWidth } : {}),
        };

        if (el.type === 'image') {
          if (!el.src) return null;
          const filterClass =
            el.filter === 'noir'
              ? 'grayscale contrast-125'
              : el.filter === 'contrast'
                ? 'contrast-150'
                : el.filter === 'grayscale'
                  ? 'grayscale'
                  : '';
          return (
            <div key={el.id} className="absolute pointer-events-none overflow-hidden" style={containerStyle}>
              <img
                src={el.src}
                alt={el.name || design.name}
                loading="lazy"
                className={`w-full h-full ${
                  el.objectFit === 'contain' ? 'object-contain' : 'object-cover'
                } ${filterClass}`}
              />
            </div>
          );
        }

        if (el.type === 'shape') {
          const shapeStyle = getShapePreviewStyle(el);
          return (
            <div
              key={el.id}
              className="absolute pointer-events-none"
              style={{
                ...containerStyle,
                backgroundColor: shapeStyle.backgroundColor,
                border: shapeStyle.border,
                borderRadius: shapeStyle.borderRadius,
                ...(shapeStyle.height ? { height: shapeStyle.height } : {}),
              }}
            />
          );
        }

        if (el.type === 'illustration') {
          return (
            <div
              key={el.id}
              className="absolute pointer-events-none flex items-center justify-center"
              style={containerStyle}
            >
              <LineArtRenderer
                itemOrId={el.illustrationId || 'mic_studio_condenser'}
                color={el.strokeColor || '#FFFFFF'}
                strokeWidth={el.strokeWidth ?? 1.8}
                isFilled={el.isFilled}
                size="100%"
                className="w-full h-full"
              />
            </div>
          );
        }

        if (el.type === 'logo') {
          const logoSize = mode === 'lightbox' ? 40 : mode === 'card' ? 24 : 18;
          const mappedTheme =
            el.logoTheme === 'black'
              ? 'monochrome-black'
              : el.logoTheme === 'gold'
                ? 'gold-accent'
                : el.logoTheme === 'charcoal'
                  ? 'charcoal-silver'
                  : 'monochrome-white';
          return (
            <div key={el.id} className="absolute pointer-events-none flex items-center justify-center" style={containerStyle}>
              <LyricalLogoConcept
                conceptId={el.logoConceptId || 'classic'}
                variant={el.logoVariant || 'monogram'}
                theme={mappedTheme}
                size={logoSize}
                showSubtext={mode === 'lightbox'}
                className="max-w-full max-h-full"
              />
            </div>
          );
        }

        if (el.type === 'text' || el.type === 'badge') {
          const cqwScale = ((el.fontSize || 36) * 100) / refBasis;
          return (
            <div
              key={el.id}
              className={`absolute pointer-events-none whitespace-pre-line break-words ${resolveFontClass(
                el.fontFamily,
              )}`}
              style={{
                ...containerStyle,
                fontSize: `clamp(${minPx}px, ${cqwScale.toFixed(3)}cqw, ${maxPx}px)`,
                fontWeight: el.fontWeight || '700',
                fontStyle: el.fontStyle || 'normal',
                textAlign: el.textAlign || 'center',
                lineHeight: el.lineHeight ?? 1.12,
                letterSpacing: el.letterSpacing ? `${Math.min(el.letterSpacing, 12) * 0.08}cqw` : undefined,
                color: el.color || '#FFFFFF',
                textTransform: el.textTransform || 'none',
              }}
            >
              {el.text || ''}
            </div>
          );
        }

        return null;
      })}

      {/* Texture Overlay Support */}
      {design.textureOverlay && design.textureOverlay !== 'none' && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            opacity: (design.textureOpacity ?? 0.35) * 0.7,
            backgroundImage:
              design.textureOverlay === 'fine_grid'
                ? 'radial-gradient(rgba(255,255,255,0.16) 1px, transparent 0)'
                : design.textureOverlay === 'scan_lines'
                  ? 'repeating-linear-gradient(to bottom, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 1px, transparent 1px, transparent 4px)'
                  : undefined,
            backgroundSize: design.textureOverlay === 'fine_grid' ? '10px 10px' : undefined,
          }}
        >
          {design.textureOverlay === 'vignette' && (
            <div className="w-full h-full bg-[radial-gradient(ellipse_at_center,_transparent_42%,_rgba(0,0,0,0.72)_100%)]" />
          )}
        </div>
      )}
    </div>
  );
};

export default CanvasDesignPreview;
