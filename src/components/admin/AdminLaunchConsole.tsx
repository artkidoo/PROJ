/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * KEEDOHUB — Admin Launch Console, Beta Management, Feedback & Readiness Checklist
 */

import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Filter,
  Layers,
  MessageSquare,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
   Sparkles,
  Star,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  fetchBetaSettings,
  fetchLaunchChecklist,
  saveBetaSettings,
  saveLaunchChecklist,
  subscribeCustomerFeedback,
  updateFeedbackStatus,
} from '../../lib/launchValidation';
import type {
  BetaAccessSettings,
  CustomerFeedbackSubmission,
  LaunchChecklistItem,
  LaunchChecklistStatus,
} from '../../types/launch';

export const AdminLaunchConsole: React.FC = () => {
  const { firebaseUser, canAccessAdminCenter } = useApp();
  const [activeTab, setActiveTab] = useState<'checklist' | 'feedback' | 'beta'>('checklist');
  const [checklist, setChecklist] = useState<LaunchChecklistItem[]>([]);
  const [feedbackList, setFeedbackList] = useState<CustomerFeedbackSubmission[]>([]);
  const [betaSettings, setBetaSettings] = useState<BetaAccessSettings>({
    enabled: false,
    betaCodeRequired: false,
    allowedEmails: [],
    betaWorkspaceIds: [],
    welcomeBannerText: '',
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [feedbackFilterCategory, setFeedbackFilterCategory] = useState<string>('All');
  const [newAllowedEmail, setNewAllowedEmail] = useState('');

  useEffect(() => {
    let active = true;

    if (!firebaseUser) {
      setLoading(false);
      return;
    }

    void Promise.all([
      fetchLaunchChecklist(),
      fetchBetaSettings(),
    ])
      .then(([chk, beta]) => {
        if (!active) return;
        setChecklist(chk);
        setBetaSettings(beta);
        setLoading(false);
      })
      .catch(err => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load launch console data.');
        setLoading(false);
      });

    const unsubFeedback = subscribeCustomerFeedback(
      list => {
        if (active) setFeedbackList(list);
      },
      { clientUid: firebaseUser.uid, isAdmin: canAccessAdminCenter },
    );

    return () => {
      active = false;
      unsubFeedback();
    };
  }, [firebaseUser, canAccessAdminCenter]);

  const handleStatusChange = async (itemId: string, status: LaunchChecklistStatus) => {
    const updated = checklist.map(item => (item.id === itemId ? { ...item, status, updatedAt: new Date().toISOString() } : item));
    setChecklist(updated);
    setSaving(true);
    try {
      await saveLaunchChecklist(updated);
      setNotice('Launch readiness checklist updated.');
      setTimeout(() => setNotice(''), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save checklist.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveBeta = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await saveBetaSettings(betaSettings);
      setNotice('Beta access settings saved successfully.');
      setTimeout(() => setNotice(''), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save beta settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddAllowedEmail = () => {
    const email = newAllowedEmail.trim().toLowerCase();
    if (!email) return;
    const current = betaSettings.allowedEmails || [];
    if (current.includes(email)) return;
    setBetaSettings({
      ...betaSettings,
      allowedEmails: [...current, email],
    });
    setNewAllowedEmail('');
  };

  const handleRemoveAllowedEmail = (email: string) => {
    setBetaSettings({
      ...betaSettings,
      allowedEmails: (betaSettings.allowedEmails || []).filter(e => e !== email),
    });
  };

  const handleUpdateFeedbackReview = async (id: string, status: CustomerFeedbackSubmission['status']) => {
    try {
      await updateFeedbackStatus(id, status);
      setNotice(`Feedback status updated to ${status}.`);
      setTimeout(() => setNotice(''), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update feedback status.');
    }
  };

  const completedChecklistCount = checklist.filter(i => i.status === 'Completed').length;
  const checklistCompletionPct = checklist.length > 0 ? Math.round((completedChecklistCount / checklist.length) * 100) : 0;

  const filteredFeedback = feedbackList.filter(fb => feedbackFilterCategory === 'All' || fb.category === feedbackFilterCategory);

  if (loading) {
    return <div className="py-12 text-center text-sm text-neutral-500">Loading Launch & Validation Console…</div>;
  }

  if (!canAccessAdminCenter) {
    return (
      <div className="border border-[#1E1E1E] bg-[#0E0E0E] p-6 text-sm text-neutral-400">
        <p className="font-semibold text-white">Administrator Access Required</p>
        <p className="mt-1 text-xs text-neutral-500">
          Sign in with an active KeedoHub administrator account to manage Launch &amp; Validation, beta testers, and customer feedback triage.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1E1E1E] pb-5">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#FF1E1E]">Launch & Business Validation</p>
          <h2 className="mt-1 text-2xl font-bold text-white">KeedoHub Launch Control Center</h2>
          <p className="mt-1 text-sm text-neutral-400">
            Manage readiness checklists, review beta customer feedback, and configure controlled beta test parameters.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="border border-[#262626] border-t-2 border-t-emerald-500 bg-[#0B0B0B] px-4 py-2 text-right">
            <p className="text-[10px] font-mono uppercase text-neutral-500">Readiness Score</p>
            <p className="text-sm font-black text-emerald-400 tabular-nums">{checklistCompletionPct}% Complete</p>
          </div>
        </div>
      </div>

      {error && <div role="alert" className="border border-red-500/30 border-l-2 border-l-[#FF1E1E] bg-red-950/30 p-3 text-sm text-red-300">{error}</div>}
      {notice && <div role="status" className="border border-emerald-500/30 border-l-2 border-l-emerald-400 bg-emerald-950/20 p-3 text-sm text-emerald-300">{notice}</div>}

      {/* Sub-tab navigation */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#1E1E1E] pb-4">
        {[
          { id: 'checklist', label: `Launch Readiness (${completedChecklistCount}/${checklist.length})`, icon: CheckCircle2 },
          { id: 'feedback', label: `Customer Feedback (${feedbackList.length})`, icon: MessageSquare },
          { id: 'beta', label: 'Beta Access Control', icon: Users },
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors ${
                isActive
                  ? 'bg-white text-black border border-white'
                  : 'border border-[#262626] bg-[#121212] text-neutral-400 hover:text-white hover:border-[#444]'
              }`}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: LAUNCH READINESS CHECKLIST */}
      {activeTab === 'checklist' && (
        <div className="space-y-6">
          <div className="border border-[#1E1E1E] border-t-2 border-t-[#FF1E1E] bg-[#0B0B0B] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-white">Admin Launch Readiness Checklist</h3>
                <p className="text-xs text-neutral-400">
                  Track platform readiness across Product, Operations, Commercial, Security, Website, and Marketing.
                </p>
              </div>
              <div className="h-2 w-36 overflow-hidden bg-[#1C1C1C]">
                <div className="h-full bg-emerald-500 transition-all" style={{ width: `${checklistCompletionPct}%` }} />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
              {checklist.map(item => (
                <div
                  key={item.id}
                  className="border border-[#1E1E1E] bg-[#111111] p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="bg-[#181818] border border-[#2C2C2C] px-2 py-0.5 font-mono text-[10px] text-[#FF1E1E] uppercase">
                        {item.category}
                      </span>
                      <h4 className="text-sm font-bold text-white truncate">{item.title}</h4>
                    </div>
                    <p className="text-xs text-neutral-400">{item.description}</p>
                    {item.notes && <p className="text-[11px] font-mono text-neutral-500">Note: {item.notes}</p>}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      value={item.status}
                      onChange={e => handleStatusChange(item.id, e.target.value as LaunchChecklistStatus)}
                      className={`border px-3 py-1.5 text-xs font-semibold uppercase outline-none ${
                        item.status === 'Completed'
                          ? 'border-emerald-700/60 bg-emerald-950/40 text-emerald-300'
                          : item.status === 'In Progress'
                            ? 'border-amber-700/60 bg-amber-950/40 text-amber-300'
                            : item.status === 'Blocked'
                              ? 'border-red-800/60 bg-red-950/40 text-red-300'
                              : 'border-[#303030] bg-[#1A1A1A] text-neutral-400'
                      }`}
                    >
                      <option value="Not Started">Not Started</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                      <option value="Blocked">Blocked</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CUSTOMER FEEDBACK CONSOLE */}
      {activeTab === 'feedback' && (
        <div className="space-y-6">
          <div className="border border-[#1E1E1E] border-t-2 border-t-[#FF1E1E] bg-[#0B0B0B] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1E1E1E] pb-4">
              <div>
                <h3 className="text-base font-bold text-white">Customer Feedback & Product Submissions</h3>
                <p className="text-xs text-neutral-400">
                  Review direct feedback submitted by artists and brand customers across resources, packs, and production.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Filter size={14} className="text-neutral-500" />
                <select
                  value={feedbackFilterCategory}
                  onChange={e => setFeedbackFilterCategory(e.target.value)}
                  className="border border-[#303030] bg-[#141414] px-3 py-1.5 text-xs text-white outline-none focus:border-[#FF1E1E]"
                >
                  <option value="All">All Categories ({feedbackList.length})</option>
                  <option value="Creative Resources">Creative Resources</option>
                  <option value="Pack Quality">Pack Quality</option>
                  <option value="Artist Experience">Artist Experience</option>
                  <option value="Brand Experience">Brand Experience</option>
                  <option value="Subscription Value">Subscription Value</option>
                  <option value="Production Services">Production Services</option>
                  <option value="Bugs & Performance">Bugs & Performance</option>
                  <option value="General Suggestions">General Suggestions</option>
                </select>
              </div>
            </div>

            {filteredFeedback.length === 0 ? (
              <p className="py-12 text-center text-xs text-neutral-500">No customer feedback submissions match the selected filter.</p>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                {filteredFeedback.map(fb => (
                  <article key={fb.id} className="border border-[#1E1E1E] bg-[#111111] p-4 space-y-2.5 flex flex-col justify-between">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="bg-[#181818] border border-[#2A2A2A] px-2 py-0.5 font-mono text-[10px] text-amber-400 uppercase">
                            {fb.category}
                          </span>
                          <span className="bg-neutral-900 border border-[#2A2A2A] px-2 py-0.5 font-mono text-[10px] text-neutral-300 uppercase">
                            {fb.accountType || 'Workspace'}
                          </span>
                          {fb.rating && (
                            <div className="flex items-center gap-1 text-amber-400">
                              <Star size={12} className="fill-amber-400" />
                              <span className="text-xs font-mono font-bold tabular-nums">{fb.rating}/5</span>
                            </div>
                          )}
                        </div>
                        <h4 className="text-sm font-bold text-white">{fb.title}</h4>
                      </div>
                      <select
                        value={fb.status}
                        onChange={e => void handleUpdateFeedbackReview(fb.id, e.target.value as any)}
                        className="border border-[#303030] bg-[#181818] px-2.5 py-1 text-xs font-semibold text-neutral-200 uppercase outline-none focus:border-[#FF1E1E]"
                      >
                        <option value="Submitted">Submitted</option>
                        <option value="Under Review">Under Review</option>
                        <option value="Addressed">Addressed</option>
                        <option value="Archived">Archived</option>
                      </select>
                    </div>

                    <p className="text-xs text-neutral-300 leading-relaxed">{fb.description}</p>

                    {fb.relatedProductTitle && (
                      <p className="text-[11px] font-mono text-neutral-400">
                        Reference Product: <span className="text-white">{fb.relatedProductTitle}</span>
                      </p>
                    )}

                    <div className="flex items-center justify-between pt-2 border-t border-[#1C1C1C] text-[10px] font-mono text-neutral-500">
                      <span>Workspace: {fb.workspaceName || fb.workspaceId}</span>
                      <span>{new Date(fb.createdAt).toLocaleString()}</span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: BETA ACCESS CONTROL */}
      {activeTab === 'beta' && (
        <form onSubmit={handleSaveBeta} className="space-y-6">
          <div className="border border-[#1E1E1E] border-t-2 border-t-[#FF1E1E] bg-[#0B0B0B] p-5 sm:p-6 space-y-5">
            <div>
              <h3 className="text-base font-bold text-white">Beta Testing & Access Configuration</h3>
              <p className="text-xs text-neutral-400">
                Control beta access flags, welcome messaging, and authorized tester email lists for controlled rollout.
              </p>
            </div>

            <div className="space-y-4">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={betaSettings.enabled}
                  onChange={e => setBetaSettings({ ...betaSettings, enabled: e.target.checked })}
                  className="h-4 w-4 border-[#333] bg-[#141414] accent-[#FF1E1E]"
                />
                <div>
                  <span className="text-xs font-bold text-white">Enable Beta Access Mode</span>
                  <p className="text-[11px] text-neutral-400">Display beta preview banners and enforce whitelist checks if configured.</p>
                </div>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={betaSettings.betaCodeRequired}
                  onChange={e => setBetaSettings({ ...betaSettings, betaCodeRequired: e.target.checked })}
                  className="h-4 w-4 border-[#333] bg-[#141414] accent-[#FF1E1E]"
                />
                <div>
                  <span className="text-xs font-bold text-white">Require Beta Access Code</span>
                  <p className="text-[11px] text-neutral-400">Users must enter an active beta code to create or unlock workspaces.</p>
                </div>
              </label>

              {betaSettings.betaCodeRequired && (
                <div>
                  <label className="block text-[10px] font-mono uppercase text-neutral-400 mb-1">Active Beta Code</label>
                  <input
                    type="text"
                    value={betaSettings.activeBetaCode || ''}
                    onChange={e => setBetaSettings({ ...betaSettings, activeBetaCode: e.target.value })}
                    placeholder="e.g., KEEDO-BETA-2026"
                    className="w-full max-w-sm border border-[#303030] bg-[#141414] px-3 py-2 text-xs text-white outline-none focus:border-[#FF1E1E]"
                  />
                </div>
              )}

              <div>
                <label className="block text-[10px] font-mono uppercase text-neutral-400 mb-1">Beta Welcome Banner Text</label>
                <textarea
                  rows={2}
                  value={betaSettings.welcomeBannerText || ''}
                  onChange={e => setBetaSettings({ ...betaSettings, welcomeBannerText: e.target.value })}
                  className="w-full border border-[#303030] bg-[#141414] px-3 py-2 text-xs text-white outline-none focus:border-[#FF1E1E]"
                />
              </div>

              <div className="space-y-2 pt-2">
                <label className="block text-[10px] font-mono uppercase text-neutral-400">Authorized Beta Tester Emails</label>
                <div className="flex gap-2 max-w-md">
                  <input
                    type="email"
                    value={newAllowedEmail}
                    onChange={e => setNewAllowedEmail(e.target.value)}
                    placeholder="tester@client.com"
                    className="flex-1 border border-[#303030] bg-[#141414] px-3 py-2 text-xs text-white outline-none focus:border-[#FF1E1E]"
                  />
                  <button
                    type="button"
                    onClick={handleAddAllowedEmail}
                    className="bg-white text-black px-4 py-2 text-xs font-bold uppercase hover:bg-neutral-200 transition-colors"
                  >
                    Add
                  </button>
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  {(betaSettings.allowedEmails || []).map(email => (
                    <span
                      key={email}
                      className="inline-flex items-center gap-1.5 border border-[#2E2E2E] bg-[#141414] px-2.5 py-1 text-xs text-neutral-200 font-mono"
                    >
                      <span>{email}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveAllowedEmail(email)}
                        className="text-neutral-500 hover:text-red-400"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#1E1E1E] flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 bg-[#FF1E1E] px-5 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-red-600 transition-colors disabled:opacity-50"
              >
                <Save size={14} />
                <span>{saving ? 'Saving...' : 'Save Beta Settings'}</span>
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
};
