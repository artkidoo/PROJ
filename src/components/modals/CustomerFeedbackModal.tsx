/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * KEEDOHUB — Customer Feedback & Product Validation Modal
 */

import React, { useState } from 'react';
import { MessageSquarePlus, Star, X } from 'lucide-react';
import { Modal } from '../common/Modal';
import { submitCustomerFeedback } from '../../lib/launchValidation';
import type { ClientProfile, Workspace } from '../../types';
import type { FeedbackCategory } from '../../types/launch';

interface CustomerFeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  workspace: Workspace;
  clientProfile: ClientProfile | null;
  initialCategory?: FeedbackCategory;
  initialProductId?: string;
  initialProductTitle?: string;
}

const CATEGORY_OPTIONS: FeedbackCategory[] = [
  'Creative Resources',
  'Pack Quality',
  'Artist Experience',
  'Brand Experience',
  'Subscription Value',
  'Production Services',
  'Bugs & Performance',
  'General Suggestions',
];

export const CustomerFeedbackModal: React.FC<CustomerFeedbackModalProps> = ({
  isOpen,
  onClose,
  workspace,
  clientProfile,
  initialCategory = 'General Suggestions',
  initialProductId,
  initialProductTitle,
}) => {
  const [category, setCategory] = useState<FeedbackCategory>(initialCategory);
  const [rating, setRating] = useState<number>(5);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setError('Please provide a title and feedback description.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await submitCustomerFeedback({
        clientUid: clientProfile?.uid || workspace.ownerId,
        workspaceId: workspace.id,
        workspaceName: workspace.name,
        accountType: clientProfile?.accountType || (workspace.type === 'Artist' ? 'Artist' : 'Brand'),
        category,
        rating,
        title: title.trim(),
        description: description.trim(),
        relatedProductId: initialProductId,
        relatedProductTitle: initialProductTitle,
      });
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        setTitle('');
        setDescription('');
        onClose();
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit feedback.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Submit Feedback & Product Validation">
      <div className="space-y-5 text-sm">
        {success ? (
          <div className="rounded border border-emerald-500/30 bg-emerald-950/30 p-6 text-center space-y-2">
            <MessageSquarePlus size={28} className="mx-auto text-emerald-400" />
            <h4 className="text-base font-bold text-white">Feedback Received</h4>
            <p className="text-xs text-neutral-300">
              Thank you for helping us improve KeedoHub. Your feedback has been recorded for studio review.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <div className="rounded border border-red-500/30 bg-red-950/30 p-3 text-xs text-red-300">{error}</div>}

            {initialProductTitle && (
              <div className="rounded border border-[#222] bg-[#121212] px-3.5 py-2.5 text-xs text-neutral-300">
                <span className="font-mono text-[10px] text-[#FF1E1E] uppercase tracking-wider block mb-0.5">Reference Product</span>
                <span className="font-bold text-white">{initialProductTitle}</span>
              </div>
            )}

            <div>
              <label className="block text-[10px] font-mono uppercase tracking-wider text-neutral-400 mb-1">Feedback Category</label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value as FeedbackCategory)}
                className="w-full rounded border border-[#303030] bg-[#141414] px-3 py-2.5 text-xs text-white outline-none focus:border-[#FF1E1E]"
              >
                {CATEGORY_OPTIONS.map(opt => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase tracking-wider text-neutral-400 mb-1">Experience Rating</label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map(star => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-1 text-neutral-600 hover:text-amber-400 transition-colors"
                  >
                    <Star
                      size={20}
                      className={star <= rating ? 'text-amber-400 fill-amber-400' : 'text-neutral-700'}
                    />
                  </button>
                ))}
                <span className="text-xs font-mono text-neutral-400 ml-2">({rating} / 5 stars)</span>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase tracking-wider text-neutral-400 mb-1">Title / Subject</label>
              <input
                type="text"
                required
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="e.g., Exceptional Single Cover Pack typography"
                className="w-full rounded border border-[#303030] bg-[#141414] px-3 py-2.5 text-xs text-white outline-none focus:border-[#FF1E1E]"
              />
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase tracking-wider text-neutral-400 mb-1">Description & Details</label>
              <textarea
                rows={4}
                required
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Share your thoughts on quality, workflow smoothness, subscription value, or any bugs encountered..."
                className="w-full rounded border border-[#303030] bg-[#141414] px-3 py-2 text-xs text-white outline-none focus:border-[#FF1E1E]"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#1E1E1E]">
              <button
                type="button"
                onClick={onClose}
                className="rounded border border-[#333] bg-[#141414] px-4 py-2 text-xs font-semibold text-neutral-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded bg-[#FF1E1E] px-5 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-red-600 disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Submit Feedback'}
              </button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
};
