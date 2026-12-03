import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, MoveUpRight, Sparkles } from 'lucide-react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { PublicHeader, PublicRoute } from './PublicHeader';
import { PublicFooter } from './PublicFooter';
import { PRICING_PACKAGES } from '../../data/publicContent';
import { db } from '../../lib/firebase';
import {
  formatSubscriptionMoney,
  resolvePlanPriceForFrequency,
} from '../../lib/subscriptions';
import type { BillingFrequency, SubscriptionPlan } from '../../types';

interface Props {
  navigate: (r: PublicRoute, p?: string) => void;
}

export const PricingPage: React.FC<Props> = ({ navigate }) => {
  const [livePackages, setLivePackages] = useState<Array<{
    id: string;
    name: string;
    audience: string;
    tier: string;
    priceLabel: string;
    summary: string;
    deliverables: string[];
    revisions: string;
    turnaround: string;
  }>>([]);
  const [livePlans, setLivePlans] = useState<SubscriptionPlan[]>([]);
  const [billingFreq, setBillingFreq] = useState<BillingFrequency>('Monthly');
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [audienceFilter, setAudienceFilter] = useState<'All' | 'Artist' | 'Brand'>('All');

  useEffect(() => {
    const unsubPlans = onSnapshot(
      query(
        collection(db, 'subscriptionPlans'),
        where('status', '==', 'Published'),
        where('visibility', '==', 'Public'),
      ),
      snapshot => {
        setLivePlans(
          snapshot.docs.map(d => ({ ...(d.data() as SubscriptionPlan), id: d.id })),
        );
      },
      () => {},
    );

    const unsubscribe = onSnapshot(
      query(collection(db, 'services'), where('isActive', '==', true)),
      snapshot => {
        setLivePackages(
          snapshot.docs.map(item => {
            const service = item.data();
            return {
              id: item.id,
              name: typeof service.name === 'string' && service.name.trim() ? service.name : item.id,
              audience: typeof service.targetAudience === 'string' && service.targetAudience.trim() ? service.targetAudience : 'Artist & Brand',
              tier: typeof service.tier === 'string' && service.tier.trim() ? service.tier : 'Custom',
              priceLabel: `${
                typeof service.priceUsd === 'number'
                  ? formatSubscriptionMoney(service.priceUsd, typeof service.currency === 'string' ? service.currency : 'USD')
                  : 'Custom quote'
              } · ${typeof service.billingType === 'string' ? service.billingType : 'Scoped on brief'}`,
              summary: typeof service.description === 'string' ? service.description : '',
              deliverables: Array.isArray(service.deliverables)
                ? service.deliverables.filter((value): value is string => typeof value === 'string')
                : [],
              revisions:
                typeof service.revisionLimit === 'number' && service.revisionLimit < 0
                  ? 'Unlimited rounds'
                  : typeof service.revisionLimit === 'number'
                    ? `${service.revisionLimit} rounds`
                    : 'Confirmed per brief',
              turnaround:
                typeof service.turnaroundDays === 'number' && service.turnaroundDays > 0
                  ? `${service.turnaroundDays} business days`
                  : 'Confirmed per brief',
            };
          }),
        );
        setCatalogLoaded(true);
      },
      () => {
        setCatalogLoaded(true);
      },
    );
    return () => {
      unsubscribe();
      unsubPlans();
    };
  }, []);

  const usingLivePackages = livePackages.length > 0;
  const visiblePackages = (usingLivePackages ? livePackages : PRICING_PACKAGES).filter(
    pkg =>
      audienceFilter === 'All' ||
      pkg.audience.toLowerCase().includes(audienceFilter.toLowerCase()),
  );
  const visiblePlans = livePlans.filter(plan => {
    if (audienceFilter === 'All') return true;
    return plan.audience === 'Shared' || plan.audience === 'Both' || plan.audience === audienceFilter;
  });

  return (
    <div className="min-h-screen bg-[#080808] text-[#F3F3F3] flex flex-col antialiased selection:bg-[#FF1E1E] selection:text-white">
      <PublicHeader current="pricing" navigate={navigate} />

      <main className="flex-1">
        <section className="px-4 py-16 sm:px-8 sm:py-24 lg:px-12">
          <div className="max-w-[1440px] mx-auto space-y-12">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[#1E1E1E] pb-10">
              <div className="max-w-3xl space-y-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#FF1E1E]">
                  Packages &amp; Engagements
                </p>
                <h1 className="text-4xl sm:text-6xl font-black tracking-[-0.045em] text-white uppercase leading-[0.94]">
                  Structured Scope for Artists &amp; Brands.
                </h1>
                <p className="text-sm sm:text-base text-neutral-400 leading-7 max-w-2xl">
                  {usingLivePackages
                    ? 'Active studio packages published by KeedoHub.'
                    : 'Indicative creative frameworks outlining standard deliverables, revision rounds, and studio turnarounds. Final pricing is confirmed directly against your brief.'}
                </p>
              </div>

              <div
                className="flex flex-wrap gap-1 rounded-[2px] border border-[#242424] bg-[#101010] p-1 self-start lg:self-auto shrink-0"
                role="group"
                aria-label="Filter packages by client type"
              >
                {(['All', 'Artist', 'Brand'] as const).map(aud => (
                  <button
                    key={aud}
                    type="button"
                    aria-pressed={audienceFilter === aud}
                    onClick={() => setAudienceFilter(aud)}
                    className={`rounded-[2px] px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                      audienceFilter === aud
                        ? 'bg-white text-black'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    {aud}
                  </button>
                ))}
              </div>
            </div>

            {!catalogLoaded && (
              <p role="status" className="font-mono text-[11px] text-neutral-500">
                Checking active package schedule…
              </p>
            )}

            {/* Creative Resource Membership Plans */}
            {visiblePlans.length > 0 && (
              <div className="space-y-6 border-b border-[#1E1E1E] pb-12">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#FF1E1E] flex items-center gap-1.5">
                      <Sparkles size={12} />
                      <span>Creative Resource Memberships</span>
                    </p>
                    <h2 className="text-2xl font-bold text-white tracking-tight">
                      Recurring Resource &amp; Studio Access
                    </h2>
                  </div>
                  <div className="inline-flex border border-[#242424] bg-[#101010] p-1">
                    {(['Monthly', 'Annual'] as const).map(freq => (
                      <button
                        key={freq}
                        type="button"
                        onClick={() => setBillingFreq(freq)}
                        className={`px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                          billingFreq === freq ? 'bg-white text-black' : 'text-neutral-400 hover:text-white'
                        }`}
                      >
                        {freq}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                  {visiblePlans.map(plan => {
                    const effectiveFreq = plan.billingFrequencies.includes(billingFreq)
                      ? billingFreq
                      : plan.billingFrequencies[0] || 'Monthly';
                    const termPrice = resolvePlanPriceForFrequency(plan, effectiveFreq);
                    const reqCap = plan.requestAllowancePerPeriod ?? 3;
                    const crCap = plan.productionCreditsPerPeriod ?? 60;
                    return (
                      <article
                        key={plan.id}
                        className={`rounded-[2px] border p-5 sm:p-7 flex flex-col justify-between gap-6 transition-colors ${
                          plan.featured
                            ? 'border-[#FF1E1E]/60 border-t-2 border-t-[#FF1E1E] bg-[#120D0D]'
                            : 'border-[#222222] bg-[#0D0D0D] hover:border-[#3A3A3A]'
                        }`}
                      >
                        <div className="space-y-4">
                          <div className="flex items-center justify-between gap-3">
                            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#FF1E1E]">
                              {plan.audience} · {plan.tierName}
                            </span>
                            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-400">
                              {plan.requestPriority || 'Standard'} Queue
                            </span>
                          </div>
                          <h3 className="text-2xl font-bold text-white tracking-tight">{plan.name}</h3>
                          <p className="font-mono text-2xl font-bold text-white tabular-nums">
                            {formatSubscriptionMoney(termPrice.amount, termPrice.currency)}
                            <span className="text-xs font-normal text-neutral-400">
                              {' '}
                              / {effectiveFreq === 'Annual' ? 'year' : 'month'}
                            </span>
                          </p>
                          <p className="text-sm text-neutral-400 leading-6">{plan.description}</p>
                          <div className="border-t border-[#1D1D1D] pt-3 space-y-1 text-xs font-mono tabular-nums text-neutral-300">
                            <div className="flex items-center justify-between">
                              <span className="text-neutral-500">Requests / Cycle</span>
                              <span className="text-white">{reqCap < 0 ? 'Unlimited' : reqCap}</span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-neutral-500">Production Credits</span>
                              <span className="text-white">{crCap < 0 ? 'Unlimited' : crCap}</span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-neutral-500">Hub Downloads</span>
                              <span className="text-white">
                                {plan.downloadLimitPerPeriod < 0 ? 'Unlimited' : `${plan.downloadLimitPerPeriod}/cycle`}
                              </span>
                            </div>
                            {plan.turnaroundGuidance && (
                              <p className="pt-1 font-sans text-[11px] text-neutral-400">
                                Turnaround: {plan.turnaroundGuidance}
                              </p>
                            )}
                            {plan.revisionPolicy && (
                              <p className="font-sans text-[11px] text-neutral-500">
                                Revisions: {plan.revisionPolicy}
                              </p>
                            )}
                          </div>
                          {plan.serviceBenefits.length > 0 && (
                            <ul className="space-y-2 border-t border-[#1D1D1D] pt-4">
                              {plan.serviceBenefits.slice(0, 5).map(item => (
                                <li key={item} className="flex items-start gap-2.5 text-sm text-neutral-300">
                                  <Check size={14} className="mt-1 shrink-0 text-[#FF1E1E]" />
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => navigate('register')}
                          className={`w-full rounded-[2px] inline-flex items-center justify-center gap-2 px-5 py-3 text-xs font-bold uppercase tracking-wider transition-colors ${
                            plan.featured
                              ? 'bg-[#FF1E1E] text-white hover:bg-white hover:text-black'
                              : 'border border-[#333] bg-[#151515] text-white hover:bg-white hover:text-black'
                          }`}
                        >
                          <span>Subscribe in Workspace</span>
                          <ArrowRight size={14} />
                        </button>
                      </article>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
              {visiblePackages.map(pkg => (
                <article
                  key={pkg.id}
                  className="min-w-0 rounded-[2px] border border-[#222222] bg-[#0D0D0D] p-3.5 sm:p-7 flex flex-col justify-between gap-4 sm:gap-6 hover:border-[#3A3A3A] transition-colors"
                >
                  <div className="space-y-2.5 sm:space-y-4 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[9px] sm:text-[10px] uppercase tracking-[0.12em] text-[#FF1E1E] truncate">
                        {pkg.audience} · {pkg.tier}
                      </span>
                      <span className="hidden sm:inline font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-500">
                        {pkg.turnaround}
                      </span>
                    </div>

                    <h2 className="text-sm sm:text-2xl font-bold text-white tracking-tight leading-snug break-words">
                      {pkg.name}
                    </h2>
                    <p className="font-mono text-[11px] sm:text-xs text-neutral-300 tabular-nums break-words">
                      {pkg.priceLabel}
                    </p>
                    {pkg.summary && (
                      <p className="text-[11px] sm:text-sm text-neutral-400 leading-relaxed sm:leading-6 line-clamp-3 sm:line-clamp-none break-words">
                        {pkg.summary}
                      </p>
                    )}

                    {pkg.deliverables.length > 0 && (
                      <ul className="hidden sm:block space-y-2.5 border-t border-[#1D1D1D] pt-4">
                        {pkg.deliverables.map(item => (
                          <li key={item} className="flex items-start gap-2.5 text-sm text-neutral-300">
                            <Check size={14} className="mt-1 shrink-0 text-[#FF1E1E]" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="space-y-3 sm:space-y-4 border-t border-[#1D1D1D] pt-3 sm:pt-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 font-mono text-[10px] sm:text-[11px] text-neutral-400 tabular-nums">
                      <span>Rev: <strong className="text-white">{pkg.revisions}</strong></span>
                      <span>ETA: <strong className="text-white">{pkg.turnaround}</strong></span>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate('contact', encodeURIComponent(pkg.name))}
                      className="w-full rounded-[2px] inline-flex items-center justify-center gap-1.5 border border-[#333] bg-[#161616] px-3 sm:px-5 py-2.5 sm:py-3 text-[10px] sm:text-xs font-bold uppercase tracking-wider text-white hover:border-white hover:bg-white hover:text-black transition-colors"
                    >
                      <span className="truncate">Request Quote</span>
                      <ArrowRight size={13} className="shrink-0" />
                    </button>
                  </div>
                </article>
              ))}
            </div>

            <div className="border border-[#202020] bg-[#0B0B0B] p-7 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-1.5">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#FF1E1E]">
                  Custom Multi-Discipline Retainers &amp; Releases
                </p>
                <p className="text-sm text-neutral-300">
                  Need ongoing studio support or bespoke creative direction outside an indicative package?
                </p>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => navigate('contact', encodeURIComponent('Custom Studio Brief'))}
                  className="inline-flex items-center gap-2 border border-[#333] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:border-white transition-colors"
                >
                  <span>Discuss Custom Scope</span>
                  <MoveUpRight size={13} />
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter navigate={navigate} />
    </div>
  );
};
