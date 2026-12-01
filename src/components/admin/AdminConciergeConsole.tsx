/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * KEEDOHUB — Admin HQ AI Creative Concierge Governance & Privacy-Safe Telemetry
 */

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  RefreshCw,
  Save,
  ShieldCheck,
  Sliders,
  Sparkles,
} from 'lucide-react';
import {
  adminGetConciergeTelemetryAction,
  adminUpdateConciergeSettingsAction,
  DEFAULT_CONCIERGE_SETTINGS,
} from '../../lib/concierge';
import type { ConciergeSettings, ConciergeTelemetryOverview } from '../../types';

export const AdminConciergeConsole: React.FC = () => {
  const [settings, setSettings] = useState<ConciergeSettings>(DEFAULT_CONCIERGE_SETTINGS);
  const [aiConfigured, setAiConfigured] = useState<boolean>(false);
  const [overview, setOverview] = useState<ConciergeTelemetryOverview | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadTelemetry = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminGetConciergeTelemetryAction();
      setSettings(res.settings);
      setAiConfigured(res.aiConfigured);
      setOverview(res.overview);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load AI Concierge settings and telemetry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadTelemetry();
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const res = await adminUpdateConciergeSettingsAction(settings);
      setSettings(res.settings);
      setNotice(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save Concierge settings.');
    } finally {
      setSaving(false);
    }
  };

  const toggleCapability = (key: keyof ConciergeSettings['capabilities']) => {
    setSettings(prev => ({
      ...prev,
      capabilities: {
        ...prev.capabilities,
        [key]: !prev.capabilities[key],
      },
    }));
  };

  return (
    <div className="space-y-6">
      <div className="border border-[#1E1E1E] bg-[#0B0B0B] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#FF1E1E]">
            AI Governance &amp; Cost Control
          </p>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Sparkles size={16} className="text-[#FF1E1E]" />
            <span>AI Creative Concierge Controls</span>
          </h2>
          <p className="text-xs text-neutral-400">
            Configure feature availability, capability access, workspace rate limits, and privacy-safe operational usage metrics.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <span
            className={`border px-2.5 py-1.5 font-mono text-[11px] ${
              aiConfigured
                ? 'border-emerald-800/70 bg-emerald-950/25 text-emerald-300'
                : 'border-amber-800/70 bg-amber-950/25 text-amber-300'
            }`}
          >
            {aiConfigured ? 'GEMINI_API_KEY: Configured' : 'GEMINI_API_KEY: Missing on Server'}
          </span>
          <button
            type="button"
            onClick={() => void loadTelemetry()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 border border-[#2A2A2A] bg-[#141414] px-3 py-1.5 text-xs font-medium text-neutral-200 hover:text-white disabled:opacity-50"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {!loading && !aiConfigured && (
        <div role="alert" className="border border-amber-700/60 bg-amber-950/25 px-4 py-3 text-xs text-amber-200 flex items-start gap-2.5">
          <AlertTriangle size={15} className="text-amber-400 shrink-0 mt-0.5" />
          <span>
            Configure <code className="font-mono text-white">GEMINI_API_KEY</code> in the Cloud Functions runtime environment to enable live Gemini inference. No fake responses are returned while unconfigured.
          </span>
        </div>
      )}

      {error && (
        <div role="alert" className="border border-red-900/70 bg-red-950/30 px-4 py-3 text-xs text-red-200">
          {error}
        </div>
      )}

      {notice && (
        <div role="status" className="border border-emerald-900/70 bg-emerald-950/25 px-4 py-3 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Telemetry Summary KPI Grid */}
      {overview && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 font-mono tabular-nums">
          <div className="border border-[#1E1E1E] bg-[#0C0C0C] p-3.5">
            <p className="text-[10px] uppercase text-neutral-500">AI Turns</p>
            <p className="mt-1.5 text-xl font-bold text-white">{overview.totalRequests}</p>
            <p className="mt-0.5 text-[10px] text-neutral-400">
              {overview.succeededRequests} ok · {overview.blockedRequests} limited
            </p>
          </div>
          <div className="border border-[#1E1E1E] bg-[#0C0C0C] p-3.5">
            <p className="text-[10px] uppercase text-neutral-500">Briefs Submitted</p>
            <p className="mt-1.5 text-xl font-bold text-[#FF1E1E]">{overview.briefsConverted}</p>
            <p className="mt-0.5 text-[10px] text-neutral-400">User confirmed</p>
          </div>
          <div className="border border-[#1E1E1E] bg-[#0C0C0C] p-3.5">
            <p className="text-[10px] uppercase text-neutral-500">Plans Saved</p>
            <p className="mt-1.5 text-xl font-bold text-white">{overview.plansSaved}</p>
            <p className="mt-0.5 text-[10px] text-neutral-400">Creative roadmaps</p>
          </div>
          <div className="border border-[#1E1E1E] bg-[#0C0C0C] p-3.5">
            <p className="text-[10px] uppercase text-neutral-500">Total Tokens</p>
            <p className="mt-1.5 text-xl font-bold text-white">{overview.totalTokens.toLocaleString()}</p>
            <p className="mt-0.5 text-[10px] text-neutral-400">
              {overview.totalPromptTokens.toLocaleString()} in
            </p>
          </div>
          <div className="border border-[#1E1E1E] bg-[#0C0C0C] p-3.5">
            <p className="text-[10px] uppercase text-neutral-500">Workspaces</p>
            <p className="mt-1.5 text-xl font-bold text-white">{overview.activeWorkspacesCount}</p>
            <p className="mt-0.5 text-[10px] text-neutral-400">
              {overview.artistRequestsCount} Art · {overview.brandRequestsCount} Brand
            </p>
          </div>
          <div className="border border-[#1E1E1E] bg-[#0C0C0C] p-3.5">
            <p className="text-[10px] uppercase text-neutral-500">Errors</p>
            <p className={`mt-1.5 text-xl font-bold ${overview.failedRequests > 0 ? 'text-amber-400' : 'text-white'}`}>
              {overview.failedRequests}
            </p>
            <p className="mt-0.5 text-[10px] text-neutral-400">Recent window</p>
          </div>
        </div>
      )}

      {/* Governance Form */}
      <form onSubmit={handleSaveSettings} className="border border-[#1E1E1E] bg-[#0B0B0B] p-5 space-y-5">
        <div className="flex items-center justify-between border-b border-[#1A1A1A] pb-3">
          <div className="flex items-center gap-2">
            <Sliders size={15} className="text-[#FF1E1E]" />
            <h3 className="text-sm font-bold text-white">Runtime Policies &amp; Rate Limits</h3>
          </div>
          <button
            type="submit"
            disabled={saving || loading}
            className="inline-flex items-center gap-1.5 bg-[#FF1E1E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-600 disabled:opacity-50"
          >
            <Save size={13} />
            <span>{saving ? 'Saving…' : 'Save Governance Settings'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <label className="flex items-start gap-2.5 border border-[#222] bg-[#111] p-3.5 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.enabled}
              onChange={e => setSettings(prev => ({ ...prev, enabled: e.target.checked }))}
              className="mt-0.5 accent-[#FF1E1E]"
            />
            <div>
              <p className="font-semibold text-white">Enable AI Creative Concierge Globally</p>
              <p className="text-neutral-400 mt-0.5">
                Master switch controlling live AI responses across all client workspaces.
              </p>
            </div>
          </label>

          <label className="flex items-start gap-2.5 border border-[#222] bg-[#111] p-3.5 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.requireEntitledMembership}
              onChange={e =>
                setSettings(prev => ({ ...prev, requireEntitledMembership: e.target.checked }))
              }
              className="mt-0.5 accent-[#FF1E1E]"
            />
            <div>
              <p className="font-semibold text-white">Require Entitled Membership</p>
              <p className="text-neutral-400 mt-0.5">
                When enabled, only workspaces with an Active/Trialing subscription can run AI turns.
              </p>
            </div>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="border border-[#222] bg-[#111] p-3.5 space-y-2.5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-400">
              Audience Access
            </p>
            <label className="flex items-center gap-2 cursor-pointer text-white">
              <input
                type="checkbox"
                checked={settings.allowedAudiences.artist}
                onChange={e =>
                  setSettings(prev => ({
                    ...prev,
                    allowedAudiences: { ...prev.allowedAudiences, artist: e.target.checked },
                  }))
                }
                className="accent-[#FF1E1E]"
              />
              <span>Artist Workspaces (Artist OS)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-white">
              <input
                type="checkbox"
                checked={settings.allowedAudiences.brand}
                onChange={e =>
                  setSettings(prev => ({
                    ...prev,
                    allowedAudiences: { ...prev.allowedAudiences, brand: e.target.checked },
                  }))
                }
                className="accent-[#FF1E1E]"
              />
              <span>Brand &amp; Business Workspaces (Brand OS)</span>
            </label>
          </div>

          <div className="border border-[#222] bg-[#111] p-3.5 space-y-2">
            <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-400">
              Enabled Concierge Capabilities
            </p>
            {(
              [
                ['creativeDiscovery', 'Creative Needs Discovery'],
                ['campaignPlanning', 'Structured Creative Plan Builder'],
                ['briefGeneration', 'AI-Assisted Brief Drafting'],
                ['resourceRecommendations', 'Eligible Creative Department Recommendations'],
                ['membershipGuidance', 'Membership & Credit Optimization'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 cursor-pointer text-neutral-200">
                <input
                  type="checkbox"
                  checked={settings.capabilities[key]}
                  onChange={() => toggleCapability(key)}
                  className="accent-[#FF1E1E]"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <label className="block space-y-1">
            <span className="font-mono text-[10px] uppercase text-neutral-400">
              Burst Limit (turns / min / workspace)
            </span>
            <input
              type="number"
              min={1}
              max={60}
              value={settings.rateLimitPerMinute}
              onChange={e =>
                setSettings(prev => ({
                  ...prev,
                  rateLimitPerMinute: Math.max(1, Math.min(60, Number(e.target.value) || 6)),
                }))
              }
              className="w-full border border-[#262626] bg-[#111] px-3 py-2 text-xs text-white font-mono tabular-nums"
            />
          </label>

          <label className="block space-y-1">
            <span className="font-mono text-[10px] uppercase text-neutral-400">
              Daily Cap (turns / day / workspace)
            </span>
            <input
              type="number"
              min={1}
              max={500}
              value={settings.dailyRequestCapPerWorkspace}
              onChange={e =>
                setSettings(prev => ({
                  ...prev,
                  dailyRequestCapPerWorkspace: Math.max(1, Math.min(500, Number(e.target.value) || 40)),
                }))
              }
              className="w-full border border-[#262626] bg-[#111] px-3 py-2 text-xs text-white font-mono tabular-nums"
            />
          </label>

          <label className="block space-y-1">
            <span className="font-mono text-[10px] uppercase text-neutral-400">
              Max Messages Per Session
            </span>
            <input
              type="number"
              min={6}
              max={120}
              value={settings.maxMessagesPerThread}
              onChange={e =>
                setSettings(prev => ({
                  ...prev,
                  maxMessagesPerThread: Math.max(6, Math.min(120, Number(e.target.value) || 60)),
                }))
              }
              className="w-full border border-[#262626] bg-[#111] px-3 py-2 text-xs text-white font-mono tabular-nums"
            />
          </label>
        </div>
      </form>

      {/* Privacy Notice & Operational Usage Log */}
      <section className="border border-[#1E1E1E] bg-[#0B0B0B]">
        <div className="px-5 py-4 border-b border-[#1A1A1A] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <ShieldCheck size={15} className="text-[#FF1E1E]" />
              <span>Operational Telemetry &amp; Error Log</span>
            </h3>
            <p className="text-xs text-neutral-400 mt-0.5 flex items-center gap-1.5">
              <Lock size={11} />
              <span>Privacy protected: Admin telemetry records token counts, conversions, and error codes—never client chat transcripts.</span>
            </p>
          </div>
        </div>

        {!overview || overview.recentLogs.length === 0 ? (
          <div className="p-6 text-xs text-neutral-500">No AI Concierge usage logs recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#111] text-neutral-400 font-mono border-b border-[#1E1E1E]">
                <tr>
                  <th className="py-2.5 px-4 font-normal">Workspace</th>
                  <th className="py-2.5 px-4 font-normal">Dept</th>
                  <th className="py-2.5 px-4 font-normal">Action</th>
                  <th className="py-2.5 px-4 font-normal">Status</th>
                  <th className="py-2.5 px-4 font-normal text-right">Tokens</th>
                  <th className="py-2.5 px-4 font-normal text-right">Latency</th>
                  <th className="py-2.5 px-4 font-normal">Error / Project</th>
                  <th className="py-2.5 px-4 font-normal text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#171717] font-mono text-[11px] tabular-nums">
                {overview.recentLogs.map(log => (
                  <tr key={log.id} className="hover:bg-[#121212]">
                    <td className="py-2.5 px-4 text-neutral-200 whitespace-nowrap">{log.workspaceId}</td>
                    <td className="py-2.5 px-4 text-neutral-400 whitespace-nowrap">{log.department}</td>
                    <td className="py-2.5 px-4 text-white whitespace-nowrap">{log.action}</td>
                    <td
                      className={`py-2.5 px-4 whitespace-nowrap ${
                        log.status === 'Succeeded'
                          ? 'text-emerald-400'
                          : log.status === 'Blocked'
                            ? 'text-amber-400'
                            : 'text-red-400'
                      }`}
                    >
                      {log.status}
                    </td>
                    <td className="py-2.5 px-4 text-right text-neutral-300">{log.totalTokens || 0}</td>
                    <td className="py-2.5 px-4 text-right text-neutral-400">
                      {log.latencyMs ? `${log.latencyMs}ms` : '—'}
                    </td>
                    <td className="py-2.5 px-4 text-neutral-300 max-w-[260px] truncate">
                      {log.errorMessage || (log.projectId ? `Project ${log.projectId}` : '—')}
                    </td>
                    <td className="py-2.5 px-4 text-right text-neutral-500 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

export default AdminConciergeConsole;
