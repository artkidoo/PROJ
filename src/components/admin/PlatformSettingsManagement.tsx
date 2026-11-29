/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * KEEDOHUB — Platform Settings Management
 */

import React, { useState, useEffect } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions } from '../../lib/firebase';
import { useApp } from '../../context/AppContext';
import {
  adminUpdatePaymentSettingsAction,
  fetchPaymentSystemConfig,
} from '../../lib/subscriptions';
import {
  ARTIST_CREATIVE_ROLES,
  ARTIST_GENRES,
  BRAND_INDUSTRY_VERTICALS,
  DEFAULT_INDUSTRY_TAXONOMY_CONFIG,
} from '../../lib/industryTaxonomy';
import {
  saveIndustryTaxonomySettings,
  subscribeIndustryTaxonomy,
} from '../../lib/industryTaxonomyStore';
import type {
  CommercialCurrency,
  IndustryTaxonomyConfig,
  PaymentGatewayRuntimeStatus,
  PaymentProviderId,
  PaymentProviderSettings,
} from '../../types';
import { Settings, Save, CheckCircle2, ShieldAlert, Globe, Mail, Building, Sliders, CreditCard, Layers, Plus, X } from 'lucide-react';

interface PlatformSettings {
  platformName: string;
  supportEmail: string;
  contactPhone: string;
  publicWebsite: string;
  agencyAddress: string;
  defaultCurrency: string;
  standardTurnaroundDays: number;
  clientRegistrationEnabled: boolean;
  emailAlertsEnabled: boolean;
  slackWebhookUrl?: string;
  updatedAt?: string;
}

const DEFAULT_SETTINGS: PlatformSettings = {
  platformName: 'KeedoHub Creative Agency & Platform',
  supportEmail: 'support@keedohub.com',
  contactPhone: '+1 (800) 555-KEEDO',
  publicWebsite: 'https://keedohub.com',
  agencyAddress: '710 Broadway, Suite 4B, New York, NY 10003',
  defaultCurrency: 'USD',
  standardTurnaroundDays: 7,
  clientRegistrationEnabled: true,
  emailAlertsEnabled: true,
  slackWebhookUrl: '',
};

export const PlatformSettingsManagement: React.FC = () => {
  const { firebaseUser, clientProfile, canAccessAdminCenter } = useApp();
  const [settings, setSettings] = useState<PlatformSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<PaymentGatewayRuntimeStatus | null>(null);
  const [paymentSettings, setPaymentSettings] = useState<PaymentProviderSettings>({
    activeProvider: 'paystack',
    enabledProviders: ['paystack', 'flutterwave'],
    defaultCurrency: 'NGN',
    supportedCurrencies: ['NGN', 'USD', 'GBP', 'EUR', 'CAD'],
    supportedMethods: ['Card', 'Bank Transfer', 'USSD', 'Paystack', 'Flutterwave'],
    maxPaymentRetries: 3,
    retryIntervalHours: 24,
    defaultGracePeriodDays: 5,
    cancellationPolicy: 'immediate_or_period_end',
    refundWindowDays: 14,
    enableSubscriptions: true,
    enableOneTimePurchases: true,
    autoGenerateInvoices: true,
    autoGenerateReceipts: true,
    extraProductionRequestCredits: 25,
    extraProductionRequestPriceByCurrency: {
      NGN: 15000,
      USD: 25,
      GBP: 20,
      EUR: 22,
      CAD: 32,
    },
  });
  const [savingPaymentSettings, setSavingPaymentSettings] = useState(false);
  const [taxonomyConfig, setTaxonomyConfig] = useState<IndustryTaxonomyConfig>(DEFAULT_INDUSTRY_TAXONOMY_CONFIG);
  const [savingTaxonomy, setSavingTaxonomy] = useState(false);
  const [newGenreInput, setNewGenreInput] = useState('');
  const [newRoleInput, setNewRoleInput] = useState('');
  const [newVerticalInput, setNewVerticalInput] = useState('');

  useEffect(() => {
    if (!firebaseUser || !canAccessAdminCenter) {
      setLoading(false);
      return;
    }
    let active = true;
    void Promise.all([
      getDoc(doc(db, 'settings', 'platform')),
      fetchPaymentSystemConfig().catch(() => null),
    ]).then(([snapshot, gwConfig]) => {
      if (!active) return;
      if (snapshot.exists()) {
        setSettings({ ...DEFAULT_SETTINGS, ...(snapshot.data() as PlatformSettings) });
      }
      if (gwConfig) {
        setPaymentStatus(gwConfig);
        setPaymentSettings(gwConfig.settings);
      }
      setLoading(false);
    }).catch(err => {
      if (!active) return;
      setError(err?.message || 'Failed to load platform settings.');
      setLoading(false);
    });
    const unsubTaxonomy = subscribeIndustryTaxonomy(cfg => {
      if (active) setTaxonomyConfig(cfg);
    });
    return () => {
      active = false;
      unsubTaxonomy();
    };
  }, [firebaseUser, canAccessAdminCenter]);

  // Fail-closed guard: deny access to suspension or non-admin accounts
  if (!firebaseUser || !canAccessAdminCenter) {
    return (
      <main className="min-h-screen bg-[#080808] text-[#F3F3F3] flex items-center justify-center p-6">
        <section className="max-w-md w-full border border-red-900/50 bg-[#0C0C0C] p-6 space-y-4">
          <div className="flex items-center gap-2.5 text-[#FF1E1E]">
            <ShieldAlert size={20} />
            <h1 className="text-base font-bold text-white">Platform Settings Access Restricted</h1>
          </div>
          <p className="text-xs text-neutral-400 leading-relaxed">
            Platform configuration is reserved for verified, active KeedoHub platform administrators.
          </p>
          <button
            type="button"
            onClick={() => (window.location.href = '/')}
            className="border border-[#2E2E2E] bg-[#141414] px-4 py-2 text-xs font-semibold text-white hover:border-white"
          >
            Return to Public Site
          </button>
        </section>
      </main>
    );
  }

  const updatePlatformSettings = httpsCallable(functions, 'adminUpdatePlatformSettings');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setSaving(true);
    setError('');
    setSuccessMessage('');
    try {
      const payload: Record<string, unknown> = {};
      if (settings.platformName !== undefined) payload.platformName = settings.platformName;
      if (settings.supportEmail !== undefined) payload.supportEmail = settings.supportEmail;
      if (settings.contactPhone !== undefined) payload.contactPhone = settings.contactPhone;
      if (settings.publicWebsite !== undefined) payload.publicWebsite = settings.publicWebsite;
      if (settings.agencyAddress !== undefined) payload.agencyAddress = settings.agencyAddress;
      if (settings.defaultCurrency !== undefined) payload.defaultCurrency = settings.defaultCurrency;
      if (settings.standardTurnaroundDays !== undefined) payload.standardTurnaroundDays = settings.standardTurnaroundDays;
      if (settings.clientRegistrationEnabled !== undefined) payload.clientRegistrationEnabled = settings.clientRegistrationEnabled;
      if (settings.emailAlertsEnabled !== undefined) payload.emailAlertsEnabled = settings.emailAlertsEnabled;
      if (settings.slackWebhookUrl !== undefined) payload.slackWebhookUrl = settings.slackWebhookUrl !== null ? settings.slackWebhookUrl : '';

      const result = await updatePlatformSettings({ ...payload }) as unknown as { data: { message?: string } };
      setSuccessMessage(result.data?.message || 'Platform settings successfully updated.');
    } catch (err: any) {
      const code = err && err.code ? String(err.code) : '';
      const message = err && err.message ? String(err.message) : '';
      if (code === 'invalid-argument' || code === 'permission-denied' || code === 'unauthenticated') {
        setError(message || 'Failed to save platform settings. Please check your input.');
      } else {
        setError('Failed to save platform settings. Please try again.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSavePaymentSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPaymentSettings(true);
    setError('');
    setSuccessMessage('');
    try {
      const res = await adminUpdatePaymentSettingsAction(paymentSettings);
      setSuccessMessage(res.message || 'Payment gateway & subscription automation settings saved.');
      const refreshed = await fetchPaymentSystemConfig().catch(() => null);
      if (refreshed) {
        setPaymentStatus(refreshed);
        setPaymentSettings(refreshed.settings);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to save payment gateway settings.');
    } finally {
      setSavingPaymentSettings(false);
    }
  };

  const handleSaveTaxonomy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setSavingTaxonomy(true);
    setError('');
    setSuccessMessage('');
    try {
      const saved = await saveIndustryTaxonomySettings(taxonomyConfig, firebaseUser.uid);
      setTaxonomyConfig(saved);
      setSuccessMessage('Industry Expansion & Specialization Taxonomy saved.');
    } catch (err: any) {
      setError(err?.message || 'Failed to save industry taxonomy settings.');
    } finally {
      setSavingTaxonomy(false);
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-sm text-neutral-500">Loading platform settings…</div>;
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-[#1E1E1E] pb-5">
        <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#FF1E1E]">Platform Configuration</p>
        <h2 className="mt-1 text-2xl font-bold text-white">Platform Settings & Governance</h2>
        <p className="mt-1 text-sm text-neutral-400">Configure core agency identity, official communications, operational defaults, and notification preferences.</p>
      </div>

      {error && <div role="alert" className="rounded border border-red-500/30 bg-red-950/30 p-3 text-sm text-red-300">{error}</div>}
      {successMessage && <div role="status" className="rounded border border-emerald-500/30 bg-emerald-950/20 p-3 text-sm text-emerald-300">{successMessage}</div>}

      <form onSubmit={handleSave} className="grid gap-6 xl:grid-cols-2">
        {/* Agency Identity & Contact */}
        <section className="rounded-xl border border-[#222] bg-[#0D0D0D] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2 text-white">
            <Building size={18} className="text-[#FF1E1E]" />
            <h3 className="text-base font-bold">Agency & Brand Identity</h3>
          </div>
          <p className="text-xs text-neutral-400 leading-relaxed">
            Identity details displayed across official documents, client invoices, and portal headers.
          </p>

          <div className="space-y-3">
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">Platform / Agency Name</label>
              <input
                type="text"
                required
                value={settings.platformName}
                onChange={e => setSettings({ ...settings, platformName: e.target.value })}
                className="w-full rounded border border-[#303030] bg-[#141414] px-3 py-2.5 text-xs text-white outline-none focus:border-[#FF1E1E]"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">Support Email</label>
                <input
                  type="email"
                  required
                  value={settings.supportEmail}
                  onChange={e => setSettings({ ...settings, supportEmail: e.target.value })}
                  className="w-full rounded border border-[#303030] bg-[#141414] px-3 py-2.5 text-xs text-white outline-none focus:border-[#FF1E1E]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">Contact Phone</label>
                <input
                  type="text"
                  value={settings.contactPhone}
                  onChange={e => setSettings({ ...settings, contactPhone: e.target.value })}
                  className="w-full rounded border border-[#303030] bg-[#141414] px-3 py-2.5 text-xs text-white outline-none focus:border-[#FF1E1E]"
                />
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">Public Website URL</label>
              <input
                type="url"
                value={settings.publicWebsite}
                onChange={e => setSettings({ ...settings, publicWebsite: e.target.value })}
                className="w-full rounded border border-[#303030] bg-[#141414] px-3 py-2.5 text-xs text-white outline-none focus:border-[#FF1E1E]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">Corporate Address</label>
              <textarea
                rows={2}
                value={settings.agencyAddress}
                onChange={e => setSettings({ ...settings, agencyAddress: e.target.value })}
                className="w-full rounded border border-[#303030] bg-[#141414] px-3 py-2 text-xs text-white outline-none focus:border-[#FF1E1E]"
              />
            </div>
          </div>
        </section>

        {/* Operational & Notification Preferences */}
        <section className="rounded-xl border border-[#222] bg-[#0D0D0D] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2 text-white">
            <Sliders size={18} className="text-blue-400" />
            <h3 className="text-base font-bold">Operational Preferences</h3>
          </div>
          <p className="text-xs text-neutral-400 leading-relaxed">
            Control billing defaults, production timelines, and client onboarding policies.
          </p>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">Default Currency</label>
                <select
                  value={settings.defaultCurrency}
                  onChange={e => setSettings({ ...settings, defaultCurrency: e.target.value })}
                  className="w-full rounded border border-[#303030] bg-[#141414] px-3 py-2.5 text-xs text-white outline-none focus:border-[#FF1E1E]"
                >
                  <option value="NGN">NGN (₦)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="CAD">CAD ($)</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">Standard Turnaround (Days)</label>
                <input
                  type="number"
                  min="1"
                  max="365"
                  value={settings.standardTurnaroundDays}
                  onChange={e => setSettings({ ...settings, standardTurnaroundDays: Number(e.target.value) || 7 })}
                  className="w-full rounded border border-[#303030] bg-[#141414] px-3 py-2.5 text-xs text-white outline-none focus:border-[#FF1E1E]"
                />
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.clientRegistrationEnabled}
                  onChange={e => setSettings({ ...settings, clientRegistrationEnabled: e.target.checked })}
                  className="rounded border-[#303030] bg-[#141414] text-[#FF1E1E] focus:ring-0"
                />
                <span className="text-xs text-neutral-300">Enable new client self-registration</span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.emailAlertsEnabled}
                  onChange={e => setSettings({ ...settings, emailAlertsEnabled: e.target.checked })}
                  className="rounded border-[#303030] bg-[#141414] text-[#FF1E1E] focus:ring-0"
                />
                <span className="text-xs text-neutral-300">Enable email & production dispatch alerts</span>
              </label>
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">Webhook / Slack Integration URL (Optional)</label>
              <input
                type="url"
                value={settings.slackWebhookUrl || ''}
                onChange={e => setSettings({ ...settings, slackWebhookUrl: e.target.value })}
                placeholder="https://hooks.slack.com/services/..."
                className="w-full rounded border border-[#303030] bg-[#141414] px-3 py-2.5 text-xs text-white placeholder-neutral-600 outline-none focus:border-[#FF1E1E]"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#1C1C1C] flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded bg-[#FF1E1E] px-5 py-2.5 text-xs font-semibold text-white hover:bg-red-600 transition-colors disabled:opacity-50"
            >
              <Save size={14} />
              <span>{saving ? 'Saving Settings…' : 'Save Platform Settings'}</span>
            </button>
          </div>
        </section>
      </form>

      {/* Payment Gateway & Subscription Automation Settings */}
      <form onSubmit={e => void handleSavePaymentSettings(e)} className="rounded-xl border border-[#222] bg-[#0D0D0D] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#1C1C1C] pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-white">
              <CreditCard size={18} className="text-[#FF1E1E]" />
              <h3 className="text-base font-bold">Payment Gateway &amp; Subscription Automation</h3>
            </div>
            <p className="text-xs text-neutral-400">
              Configure Paystack &amp; Flutterwave gateway routing, NGN/multi-currency defaults, grace periods, retry rules, and cancellation policy. API secrets are managed exclusively via Cloud Functions environment variables.
            </p>
          </div>
          {paymentStatus && (
            <div className="flex flex-wrap gap-2 text-[10px] font-mono uppercase">
              <span className={`border px-2.5 py-1 ${paymentStatus.providers.paystack.ready ? 'border-emerald-700/60 bg-emerald-950/30 text-emerald-300' : 'border-amber-700/60 bg-amber-950/30 text-amber-300'}`}>
                Paystack: {paymentStatus.providers.paystack.secretConfigured ? 'Secret Ready' : 'Env Secret Unset'}
              </span>
              <span className={`border px-2.5 py-1 ${paymentStatus.providers.flutterwave.ready ? 'border-emerald-700/60 bg-emerald-950/30 text-emerald-300' : 'border-amber-700/60 bg-amber-950/30 text-amber-300'}`}>
                Flutterwave: {paymentStatus.providers.flutterwave.secretConfigured ? 'Secret Ready' : 'Env Secret Unset'}
              </span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <label className="block">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">Primary Checkout Provider</span>
            <select
              value={paymentSettings.activeProvider}
              onChange={e => setPaymentSettings({ ...paymentSettings, activeProvider: e.target.value as PaymentProviderId })}
              className="w-full rounded border border-[#303030] bg-[#141414] px-3 py-2 text-white"
            >
              <option value="paystack">Paystack (Nigeria-First)</option>
              <option value="flutterwave">Flutterwave</option>
            </select>
          </label>

          <label className="block">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">Default Billing Currency</span>
            <select
              value={paymentSettings.defaultCurrency}
              onChange={e => setPaymentSettings({ ...paymentSettings, defaultCurrency: e.target.value as CommercialCurrency })}
              className="w-full rounded border border-[#303030] bg-[#141414] px-3 py-2 text-white font-mono"
            >
              {(['NGN', 'USD', 'GBP', 'EUR', 'CAD'] as const).map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">Cancellation Policy</span>
            <select
              value={paymentSettings.cancellationPolicy}
              onChange={e =>
                setPaymentSettings({
                  ...paymentSettings,
                  cancellationPolicy: e.target.value as PaymentProviderSettings['cancellationPolicy'],
                })
              }
              className="w-full rounded border border-[#303030] bg-[#141414] px-3 py-2 text-white"
            >
              <option value="immediate_or_period_end">Client Chooses Immediate or Period End</option>
              <option value="period_end_only">End of Billing Period Only</option>
              <option value="immediate_only">Immediate Cancellation Only</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <label className="block">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">Default Grace Period (Days)</span>
            <input
              type="number"
              min={0}
              max={60}
              value={paymentSettings.defaultGracePeriodDays}
              onChange={e => setPaymentSettings({ ...paymentSettings, defaultGracePeriodDays: Number(e.target.value) || 0 })}
              className="w-full rounded border border-[#303030] bg-[#141414] px-3 py-2 text-white font-mono"
            />
          </label>
          <label className="block">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">Max Payment Retries</span>
            <input
              type="number"
              min={0}
              max={10}
              value={paymentSettings.maxPaymentRetries}
              onChange={e => setPaymentSettings({ ...paymentSettings, maxPaymentRetries: Number(e.target.value) || 0 })}
              className="w-full rounded border border-[#303030] bg-[#141414] px-3 py-2 text-white font-mono"
            />
          </label>
          <label className="block">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">Retry Interval (Hours)</span>
            <input
              type="number"
              min={1}
              max={168}
              value={paymentSettings.retryIntervalHours}
              onChange={e => setPaymentSettings({ ...paymentSettings, retryIntervalHours: Number(e.target.value) || 24 })}
              className="w-full rounded border border-[#303030] bg-[#141414] px-3 py-2 text-white font-mono"
            />
          </label>
          <label className="block">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">Refund Window (Days)</span>
            <input
              type="number"
              min={0}
              max={365}
              value={paymentSettings.refundWindowDays}
              onChange={e => setPaymentSettings({ ...paymentSettings, refundWindowDays: Number(e.target.value) || 0 })}
              className="w-full rounded border border-[#303030] bg-[#141414] px-3 py-2 text-white font-mono"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs border-t border-[#1C1C1C] pt-4">
          <label className="block">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
              Default Extra Request Fee (NGN)
            </span>
            <input
              type="number"
              min={0}
              step="100"
              value={paymentSettings.extraProductionRequestPriceByCurrency?.NGN ?? 15000}
              onChange={e =>
                setPaymentSettings({
                  ...paymentSettings,
                  extraProductionRequestPriceByCurrency: {
                    ...(paymentSettings.extraProductionRequestPriceByCurrency || {}),
                    NGN: Number(e.target.value) || 0,
                  },
                })
              }
              className="w-full rounded border border-[#303030] bg-[#141414] px-3 py-2 text-white font-mono tabular-nums"
            />
          </label>
          <label className="block">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
              Default Extra Request Fee (USD)
            </span>
            <input
              type="number"
              min={0}
              step="1"
              value={paymentSettings.extraProductionRequestPriceByCurrency?.USD ?? 25}
              onChange={e =>
                setPaymentSettings({
                  ...paymentSettings,
                  extraProductionRequestPriceByCurrency: {
                    ...(paymentSettings.extraProductionRequestPriceByCurrency || {}),
                    USD: Number(e.target.value) || 0,
                  },
                })
              }
              className="w-full rounded border border-[#303030] bg-[#141414] px-3 py-2 text-white font-mono tabular-nums"
            />
          </label>
          <label className="block">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
              Credits Granted Per Extra Request
            </span>
            <input
              type="number"
              min={1}
              max={500}
              value={paymentSettings.extraProductionRequestCredits ?? 25}
              onChange={e =>
                setPaymentSettings({
                  ...paymentSettings,
                  extraProductionRequestCredits: Math.max(1, Number(e.target.value) || 25),
                })
              }
              className="w-full rounded border border-[#303030] bg-[#141414] px-3 py-2 text-white font-mono tabular-nums"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs pt-1">
          {(['paystack', 'flutterwave'] as const).map(prov => (
            <label key={prov} className="flex items-center gap-2.5 text-neutral-300 cursor-pointer">
              <input
                type="checkbox"
                checked={paymentSettings.enabledProviders.includes(prov)}
                onChange={e => {
                  const next = e.target.checked
                    ? Array.from(new Set([...paymentSettings.enabledProviders, prov]))
                    : paymentSettings.enabledProviders.filter(p => p !== prov);
                  setPaymentSettings({ ...paymentSettings, enabledProviders: next });
                }}
                className="accent-[#FF1E1E]"
              />
              <span className="capitalize">Enable {prov} checkout gateway</span>
            </label>
          ))}
          <label className="flex items-center gap-2.5 text-neutral-300 cursor-pointer">
            <input
              type="checkbox"
              checked={paymentSettings.enableSubscriptions}
              onChange={e => setPaymentSettings({ ...paymentSettings, enableSubscriptions: e.target.checked })}
              className="accent-[#FF1E1E]"
            />
            <span>Allow new subscription signups</span>
          </label>
          <label className="flex items-center gap-2.5 text-neutral-300 cursor-pointer">
            <input
              type="checkbox"
              checked={paymentSettings.enableOneTimePurchases}
              onChange={e => setPaymentSettings({ ...paymentSettings, enableOneTimePurchases: e.target.checked })}
              className="accent-[#FF1E1E]"
            />
            <span>Allow one-time resource &amp; package purchases</span>
          </label>
          <label className="flex items-center gap-2.5 text-neutral-300 cursor-pointer">
            <input
              type="checkbox"
              checked={paymentSettings.autoGenerateInvoices}
              onChange={e => setPaymentSettings({ ...paymentSettings, autoGenerateInvoices: e.target.checked })}
              className="accent-[#FF1E1E]"
            />
            <span>Auto-generate Firestore invoices on settlement</span>
          </label>
          <label className="flex items-center gap-2.5 text-neutral-300 cursor-pointer">
            <input
              type="checkbox"
              checked={paymentSettings.autoGenerateReceipts}
              onChange={e => setPaymentSettings({ ...paymentSettings, autoGenerateReceipts: e.target.checked })}
              className="accent-[#FF1E1E]"
            />
            <span>Auto-issue verified receipts (RCP-*)</span>
          </label>
        </div>

        <div className="pt-3 border-t border-[#1C1C1C] flex justify-end">
          <button
            type="submit"
            disabled={savingPaymentSettings}
            className="inline-flex items-center gap-2 rounded bg-[#FF1E1E] px-5 py-2.5 text-xs font-semibold text-white hover:bg-red-600 transition-colors disabled:opacity-50"
          >
            <Save size={14} />
            <span>{savingPaymentSettings ? 'Saving Payment Rules…' : 'Save Payment & Automation Rules'}</span>
          </button>
        </div>
      </form>

      {/* Industry Expansion & Specialization Taxonomy Governance */}
      <form onSubmit={e => void handleSaveTaxonomy(e)} className="rounded-xl border border-[#222] bg-[#0D0D0D] p-5 sm:p-6 space-y-5">
        <div className="border-b border-[#1C1C1C] pb-4 space-y-1">
          <div className="flex items-center gap-2 text-white">
            <Layers size={18} className="text-[#FF1E1E]" />
            <h3 className="text-base font-bold">Industry Expansion &amp; Specialization Taxonomy</h3>
          </div>
          <p className="text-xs text-neutral-400">
            Govern canonical Artist Genres, Creative Roles, and the 14 Brand Industry Verticals (strictly within KeedoHub&apos;s canonical Artist &amp; Brand account architecture).
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
          {/* Artist Genres */}
          <div className="border border-[#1E1E1E] bg-[#111] p-4 space-y-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-widest text-[#FF1E1E]">Artist OS · Genres</p>
              <p className="mt-1 text-[11px] text-neutral-400">Canonical: {ARTIST_GENRES.join(' · ')}</p>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newGenreInput}
                onChange={e => setNewGenreInput(e.target.value)}
                placeholder="Add custom artist genre…"
                className="flex-1 rounded border border-[#2E2E2E] bg-[#161616] px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#FF1E1E]"
              />
              <button
                type="button"
                onClick={() => {
                  const val = newGenreInput.trim();
                  if (!val) return;
                  setTaxonomyConfig({
                    ...taxonomyConfig,
                    customArtistGenres: Array.from(new Set([...taxonomyConfig.customArtistGenres, val])),
                  });
                  setNewGenreInput('');
                }}
                className="inline-flex items-center gap-1 border border-[#333] bg-[#181818] px-2.5 py-1.5 text-xs text-white hover:border-[#FF1E1E]"
              >
                <Plus size={12} />
                <span>Add</span>
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {taxonomyConfig.customArtistGenres.length === 0 ? (
                <span className="text-[11px] text-neutral-500">No custom artist genres added yet.</span>
              ) : (
                taxonomyConfig.customArtistGenres.map(item => (
                  <button
                    key={item}
                    type="button"
                    onClick={() =>
                      setTaxonomyConfig({
                        ...taxonomyConfig,
                        customArtistGenres: taxonomyConfig.customArtistGenres.filter(x => x !== item),
                      })
                    }
                    className="inline-flex items-center gap-1.5 border border-[#FF1E1E]/40 bg-[#1B0D0D] px-2 py-1 text-[11px] text-white hover:bg-red-950"
                  >
                    <span>{item}</span>
                    <X size={11} />
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Artist Roles */}
          <div className="border border-[#1E1E1E] bg-[#111] p-4 space-y-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-widest text-[#FF1E1E]">Artist OS · Creative Roles</p>
              <p className="mt-1 text-[11px] text-neutral-400">Canonical: {ARTIST_CREATIVE_ROLES.join(' · ')}</p>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newRoleInput}
                onChange={e => setNewRoleInput(e.target.value)}
                placeholder="Add custom artist role…"
                className="flex-1 rounded border border-[#2E2E2E] bg-[#161616] px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#FF1E1E]"
              />
              <button
                type="button"
                onClick={() => {
                  const val = newRoleInput.trim();
                  if (!val) return;
                  setTaxonomyConfig({
                    ...taxonomyConfig,
                    customArtistRoles: Array.from(new Set([...taxonomyConfig.customArtistRoles, val])),
                  });
                  setNewRoleInput('');
                }}
                className="inline-flex items-center gap-1 border border-[#333] bg-[#181818] px-2.5 py-1.5 text-xs text-white hover:border-[#FF1E1E]"
              >
                <Plus size={12} />
                <span>Add</span>
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {taxonomyConfig.customArtistRoles.length === 0 ? (
                <span className="text-[11px] text-neutral-500">No custom artist roles added yet.</span>
              ) : (
                taxonomyConfig.customArtistRoles.map(item => (
                  <button
                    key={item}
                    type="button"
                    onClick={() =>
                      setTaxonomyConfig({
                        ...taxonomyConfig,
                        customArtistRoles: taxonomyConfig.customArtistRoles.filter(x => x !== item),
                      })
                    }
                    className="inline-flex items-center gap-1.5 border border-[#FF1E1E]/40 bg-[#1B0D0D] px-2 py-1 text-[11px] text-white hover:bg-red-950"
                  >
                    <span>{item}</span>
                    <X size={11} />
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Brand Industry Verticals */}
          <div className="border border-[#1E1E1E] bg-[#111] p-4 space-y-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-widest text-[#FF1E1E]">Brand OS · 14 Verticals</p>
              <p className="mt-1 text-[11px] text-neutral-400">Canonical: {BRAND_INDUSTRY_VERTICALS.join(' · ')}</p>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newVerticalInput}
                onChange={e => setNewVerticalInput(e.target.value)}
                placeholder="Add custom brand vertical…"
                className="flex-1 rounded border border-[#2E2E2E] bg-[#161616] px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#FF1E1E]"
              />
              <button
                type="button"
                onClick={() => {
                  const val = newVerticalInput.trim();
                  if (!val) return;
                  setTaxonomyConfig({
                    ...taxonomyConfig,
                    customBrandVerticals: Array.from(new Set([...taxonomyConfig.customBrandVerticals, val])),
                  });
                  setNewVerticalInput('');
                }}
                className="inline-flex items-center gap-1 border border-[#333] bg-[#181818] px-2.5 py-1.5 text-xs text-white hover:border-[#FF1E1E]"
              >
                <Plus size={12} />
                <span>Add</span>
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {taxonomyConfig.customBrandVerticals.length === 0 ? (
                <span className="text-[11px] text-neutral-500">No custom brand verticals added yet.</span>
              ) : (
                taxonomyConfig.customBrandVerticals.map(item => (
                  <button
                    key={item}
                    type="button"
                    onClick={() =>
                      setTaxonomyConfig({
                        ...taxonomyConfig,
                        customBrandVerticals: taxonomyConfig.customBrandVerticals.filter(x => x !== item),
                      })
                    }
                    className="inline-flex items-center gap-1.5 border border-[#FF1E1E]/40 bg-[#1B0D0D] px-2 py-1 text-[11px] text-white hover:bg-red-950"
                  >
                    <span>{item}</span>
                    <X size={11} />
                  </button>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-[#1C1C1C] flex items-center justify-between gap-3">
          <span className="font-mono text-[10px] text-neutral-500">
            Document: settings/industryTaxonomy{taxonomyConfig.updatedAt ? ` · Last saved ${taxonomyConfig.updatedAt.slice(0, 10)}` : ''}
          </span>
          <button
            type="submit"
            disabled={savingTaxonomy}
            className="inline-flex items-center gap-2 rounded bg-[#FF1E1E] px-5 py-2.5 text-xs font-semibold text-white hover:bg-red-600 transition-colors disabled:opacity-50"
          >
            <Save size={14} />
            <span>{savingTaxonomy ? 'Saving Taxonomy…' : 'Save Industry Taxonomy'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
