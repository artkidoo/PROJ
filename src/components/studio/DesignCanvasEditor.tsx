/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * KEEDOHUB — Internal Admin Design Canvas Editor Stub
 */

import React from 'react';
import type { CanvasDesign } from '../../types/designStudio';

export interface DesignCanvasEditorProps {
  initialDesign?: CanvasDesign;
  targetProjectTitle?: string;
  saveAssetLabel?: string;
  onSave?: (design: CanvasDesign, rasterBlob?: Blob, svgBlob?: Blob) => Promise<void> | void;
  onSaveDesign?: (design: any) => Promise<void> | void;
  onSaveAsWorkingAsset?: (blob: any, renderedDesign: any) => Promise<void> | void;
  onSaveAsDeliverable?: (blob: any, renderedDesign: any, format: any) => Promise<void> | void;
  onClose?: () => void;
  readOnly?: boolean;
}

export const DesignCanvasEditor: React.FC<DesignCanvasEditorProps> = ({
  initialDesign,
  targetProjectTitle,
  saveAssetLabel = 'Save Working Asset',
  onSave,
  onSaveDesign,
  onSaveAsWorkingAsset,
  onClose,
}) => {
  const handleAction = async () => {
    if (initialDesign) {
      if (onSave) await onSave(initialDesign);
      if (onSaveDesign) await onSaveDesign(initialDesign);
      if (onSaveAsWorkingAsset) await onSaveAsWorkingAsset(null, initialDesign);
    }
    if (onClose) onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-6 text-white font-mono">
      <div className="bg-[#121212] border border-[#262626] rounded-lg p-6 max-w-lg w-full space-y-4">
        <div className="flex items-center justify-between border-b border-[#222222] pb-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">
            Admin Creative Studio Engine {targetProjectTitle ? `— ${targetProjectTitle}` : ''}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-xs text-neutral-400 hover:text-white"
          >
            [Close]
          </button>
        </div>
        <p className="text-xs text-neutral-400 leading-relaxed">
          Admin production layout session for <span className="text-white font-semibold">{initialDesign?.name || targetProjectTitle || 'Active Brief'}</span>. Master design assets are maintained via structured parameter controls and high-res SVG export.
        </p>
        <div className="flex justify-end gap-2 pt-2">
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-xs bg-[#1A1A1A] hover:bg-[#262626] text-neutral-300 rounded border border-[#333333]"
            >
              Cancel
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleAction()}
            className="px-4 py-1.5 text-xs bg-white text-black font-bold hover:bg-neutral-200 rounded"
          >
            {saveAssetLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
