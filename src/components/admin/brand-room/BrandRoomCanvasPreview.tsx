/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * KEEDOHUB — Clean Lightweight Canvas Preview Component
 */

import React from 'react';
import type { CanvasDesign } from '../../../types/designStudio';
import { renderCanvasDesignToSvgString } from '../../../lib/productPackager';

export interface BrandRoomCanvasPreviewProps {
  design?: CanvasDesign | null;
  canvasDesignJson?: string;
  previewUrl?: string;
  format?: any;
  showSafeZones?: boolean;
  alt?: string;
  title?: string;
  maxHeightPx?: number;
  className?: string;
  onClick?: () => void;
}

export const BrandRoomCanvasPreview: React.FC<BrandRoomCanvasPreviewProps> = ({
  design,
  canvasDesignJson,
  previewUrl,
  alt = 'Canvas Preview',
  className = '',
  onClick,
}) => {
  let imgSrc = previewUrl;
  if (!imgSrc && canvasDesignJson) {
    try {
      const parsed = JSON.parse(canvasDesignJson) as CanvasDesign;
      const svg = renderCanvasDesignToSvgString(parsed);
      imgSrc = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
    } catch {
      // fallback
    }
  }
  if (!imgSrc && design) {
    try {
      const svg = renderCanvasDesignToSvgString(design);
      imgSrc = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
    } catch {
      // fallback
    }
  }

  return (
    <div
      onClick={onClick}
      className={`relative overflow-hidden bg-[#0A0A0A] border border-[#222222] rounded cursor-pointer group flex items-center justify-center ${className}`}
    >
      {imgSrc ? (
        <img
          src={imgSrc}
          alt={alt}
          className="w-full h-full object-contain pointer-events-none group-hover:scale-105 transition-transform duration-300"
        />
      ) : (
        <div className="text-[10px] font-mono text-neutral-500 uppercase tracking-widest p-4 text-center">
          [No Preview Rendered]
        </div>
      )}
      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
        <span className="text-[10px] font-mono font-semibold tracking-wider text-white uppercase bg-black/80 px-2.5 py-1 rounded border border-white/20">
          Inspect Preview
        </span>
      </div>
    </div>
  );
};
