import React from 'react';
import { Plus } from 'lucide-react';

interface EmptyStateProps {
  icon?: React.ComponentType<{ size: number; className?: string }>;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction
}) => {
  return (
    <div className="border border-dashed border-[#262626] p-8 sm:p-10 flex flex-col items-center justify-center text-center bg-[#0A0A0A] my-4">
      {Icon && (
        <div className="w-11 h-11 bg-[#121212] border border-[#262626] flex items-center justify-center text-[#FF1E1E] mb-4">
          <Icon size={20} />
        </div>
      )}
      <h4 className="text-sm font-bold text-white tracking-tight">{title}</h4>
      <p className="text-xs text-neutral-400 max-w-md mt-1.5 leading-relaxed">
        {description}
      </p>

      {(actionLabel || secondaryActionLabel) && (
        <div className="flex flex-wrap items-center justify-center gap-3 mt-5">
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold uppercase tracking-wider bg-[#FF1E1E] text-white hover:bg-white hover:text-black transition-colors"
            >
              <Plus size={13} strokeWidth={2.5} />
              <span>{actionLabel}</span>
            </button>
          )}

          {secondaryActionLabel && onSecondaryAction && (
            <button
              type="button"
              onClick={onSecondaryAction}
              className="px-4 py-2 text-xs font-semibold uppercase tracking-wider text-neutral-300 hover:text-white bg-[#121212] hover:bg-[#191919] border border-[#262626] transition-colors"
            >
              {secondaryActionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
