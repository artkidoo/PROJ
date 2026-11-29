import { httpsCallable } from 'firebase/functions';
import { functions } from './firebase';
import { formatMoney, roundMoney } from './financeDocuments';
import type {
  BillingFrequency,
  CheckoutIntentType,
  CommercialCurrency,
  CreativeProduct,
  OneTimePurchaseRecord,
  PaymentGatewayRuntimeStatus,
  PaymentProviderId,
  PaymentProviderSettings,
  PaymentTransactionRecord,
  PlanAudience,
  SubscriptionPlan,
  SubscriptionRecord,
  SubscriptionStatus,
  Workspace,
} from '../types';

export const ENTITLED_SUBSCRIPTION_STATUSES: ReadonlySet<SubscriptionStatus> = new Set([
  'Active',
  'Trialing',
  'Grace Period',
]);

export const DEFAULT_EXTRA_REQUEST_PRICES_BY_CURRENCY: Record<CommercialCurrency, number> = {
  NGN: 25000,
  USD: 25,
  GBP: 20,
  EUR: 24,
  CAD: 35,
};

export const DEFAULT_EXTRA_REQUEST_CREDITS = 25;

const HIGH_COMPLEXITY_REQUEST_CATEGORIES = new Set([
  'Motion Graphics',
  '2D Animation',
  'Brand Identity',
  'Website UI/UX Design',
  'Streaming Pack',
]);

const MEDIUM_COMPLEXITY_REQUEST_CATEGORIES = new Set([
  'Music Cover Artwork',
  'Artist Promotional Graphics',
  'Visual Design',
  'Merch & Packaging',
]);

export function estimateProductionRequestCreditCost(category?: string, deliverableCount = 1): number {
  const cleanCat = (category || '').trim();
  const baseCost = HIGH_COMPLEXITY_REQUEST_CATEGORIES.has(cleanCat)
    ? 20
    : MEDIUM_COMPLEXITY_REQUEST_CATEGORIES.has(cleanCat)
      ? 15
      : 10;
  const normalizedCount = Math.max(1, Math.min(10, Math.floor(Number(deliverableCount) || 1)));
  const extraUnits = Math.max(0, normalizedCount - 1) * 3;
  return Math.min(60, baseCost + extraUnits);
}

export function resolveExtraProductionRequestOffer(params: {
  settings?: Partial<PaymentProviderSettings> | null;
  plan?: Pick<SubscriptionPlan, 'currency' | 'extraRequestPrice' | 'extraRequestCredits'> | null;
  preferredCurrency?: CommercialCurrency;
}): { unitPrice: number; currency: CommercialCurrency; creditsPerRequest: number } {
  const { settings, plan, preferredCurrency } = params;
  const currency = (preferredCurrency || plan?.currency || settings?.defaultCurrency || 'NGN') as CommercialCurrency;
  const planOverride = Number(plan?.extraRequestPrice || 0);
  const settingsPrice = Number(settings?.extraProductionRequestPriceByCurrency?.[currency] || 0);
  const unitPrice =
    plan && plan.currency === currency && Number.isFinite(planOverride) && planOverride > 0
      ? roundMoney(planOverride)
      : Number.isFinite(settingsPrice) && settingsPrice > 0
        ? roundMoney(settingsPrice)
        : DEFAULT_EXTRA_REQUEST_PRICES_BY_CURRENCY[currency] ?? 25;
  const creditsRaw = Number(plan?.extraRequestCredits || settings?.extraProductionRequestCredits || DEFAULT_EXTRA_REQUEST_CREDITS);
  const creditsPerRequest = Number.isFinite(creditsRaw) && creditsRaw >= 1 ? Math.floor(creditsRaw) : DEFAULT_EXTRA_REQUEST_CREDITS;
  return { unitPrice, currency, creditsPerRequest };
}

export interface CreativeDepartmentUsageSummary {
  hasSubscription: boolean;
  hasEntitledSubscription: boolean;
  isFailedPaymentState: boolean;
  statusLabel: string;
  requestsUsed: number;
  requestAllowance: number;
  isUnlimitedRequests: boolean;
  requestsRemaining: number | null;
  creditsUsed: number;
  creditsTotal: number;
  isUnlimitedCredits: boolean;
  creditsRemaining: number | null;
  downloadsUsed: number;
  downloadLimit: number;
  isUnlimitedDownloads: boolean;
  downloadsRemaining: number | null;
  extraRequestsRemaining: number;
  extraCreditsRemaining: number;
  requestPriority: 'Standard' | 'Priority' | 'VIP Express';
  turnaroundGuidance: string;
  revisionPolicy: string;
  canSubmitUnderMembership: boolean;
  canSubmitViaPaidAddon: boolean;
}

export function computeCreativeDepartmentUsageSummary(
  subscription?: SubscriptionRecord | null,
  workspace?: Pick<
    Workspace,
    | 'activeSubscriptionStatus'
    | 'subscriptionExpiresAt'
    | 'subscriptionRequestAllowance'
    | 'subscriptionRequestsUsed'
    | 'subscriptionCreditsTotal'
    | 'subscriptionCreditsUsed'
    | 'subscriptionRequestPriority'
    | 'subscriptionTurnaroundGuidance'
    | 'subscriptionRevisionPolicy'
    | 'extraProductionRequestsRemaining'
    | 'extraProductionCreditsRemaining'
  > | null,
): CreativeDepartmentUsageSummary {
  const status = String(subscription?.status || workspace?.activeSubscriptionStatus || '').trim();
  const expiresAt = subscription?.currentPeriodEnd || workspace?.subscriptionExpiresAt || '';
  const notExpired = !expiresAt || Date.parse(expiresAt) > Date.now();
  const hasEntitledSubscription = Boolean(status && ENTITLED_SUBSCRIPTION_STATUSES.has(status as SubscriptionStatus) && notExpired);
  const isFailedPaymentState = status === 'Past Due' || status === 'Suspended' || status === 'Failed' || status === 'Grace Period';

  const requestAllowance = Number(
    subscription?.requestAllowancePerPeriod ?? workspace?.subscriptionRequestAllowance ?? 0,
  );
  const requestsUsed = Math.max(
    0,
    Number(subscription?.requestsUsedThisPeriod ?? workspace?.subscriptionRequestsUsed ?? 0),
  );
  const isUnlimitedRequests = hasEntitledSubscription && requestAllowance < 0;
  const requestsRemaining = !hasEntitledSubscription
    ? 0
    : isUnlimitedRequests
      ? null
      : Math.max(0, requestAllowance - requestsUsed);

  const creditsTotal = Number(
    subscription?.productionCreditsPerPeriod ?? workspace?.subscriptionCreditsTotal ?? 0,
  );
  const creditsUsed = Math.max(
    0,
    Number(subscription?.creditsUsedThisPeriod ?? workspace?.subscriptionCreditsUsed ?? 0),
  );
  const isUnlimitedCredits = hasEntitledSubscription && creditsTotal < 0;
  const creditsRemaining = !hasEntitledSubscription
    ? 0
    : isUnlimitedCredits
      ? null
      : Math.max(0, creditsTotal - creditsUsed);

  const downloadLimit = Number(subscription?.downloadLimitPerPeriod ?? -1);
  const downloadsUsed = Math.max(0, Number(subscription?.downloadsUsedThisPeriod ?? 0));
  const isUnlimitedDownloads = hasEntitledSubscription && downloadLimit < 0;
  const downloadsRemaining = !hasEntitledSubscription
    ? 0
    : isUnlimitedDownloads
      ? null
      : Math.max(0, downloadLimit - downloadsUsed);

  const extraRequestsRemaining = Math.max(0, Number(workspace?.extraProductionRequestsRemaining ?? 0));
  const extraCreditsRemaining = Math.max(0, Number(workspace?.extraProductionCreditsRemaining ?? 0));

  const canSubmitUnderMembership =
    hasEntitledSubscription &&
    (isUnlimitedRequests || (requestsRemaining ?? 0) > 0) &&
    (isUnlimitedCredits || (creditsRemaining ?? 0) > 0);
  const canSubmitViaPaidAddon = extraRequestsRemaining > 0;

  return {
    hasSubscription: Boolean(status),
    hasEntitledSubscription,
    isFailedPaymentState,
    statusLabel: status || 'No Active Plan',
    requestsUsed,
    requestAllowance,
    isUnlimitedRequests,
    requestsRemaining,
    creditsUsed,
    creditsTotal,
    isUnlimitedCredits,
    creditsRemaining,
    downloadsUsed,
    downloadLimit,
    isUnlimitedDownloads,
    downloadsRemaining,
    extraRequestsRemaining,
    extraCreditsRemaining,
    requestPriority: (subscription?.requestPriority || workspace?.subscriptionRequestPriority || 'Standard') as
      | 'Standard'
      | 'Priority'
      | 'VIP Express',
    turnaroundGuidance:
      subscription?.turnaroundGuidance ||
      workspace?.subscriptionTurnaroundGuidance ||
      '3–5 business days standard studio turnaround',
    revisionPolicy:
      subscription?.revisionPolicy ||
      workspace?.subscriptionRevisionPolicy ||
      'Structured Admin QA revision rounds per deliverable',
    canSubmitUnderMembership,
    canSubmitViaPaidAddon,
  };
}

export function formatSubscriptionMoney(amount: number, currency: CommercialCurrency | string = 'NGN'): string {
  return formatMoney(amount, currency);
}

export function resolvePlanPriceForFrequency(
  plan: Pick<SubscriptionPlan, 'monthlyPrice' | 'annualPrice' | 'currency'>,
  frequency: BillingFrequency,
): { amount: number; currency: CommercialCurrency } {
  const currency = (plan.currency || 'NGN') as CommercialCurrency;
  const raw = frequency === 'Annual' ? plan.annualPrice : plan.monthlyPrice;
  return {
    amount: roundMoney(Number.isFinite(Number(raw)) && Number(raw) >= 0 ? Number(raw) : 0),
    currency,
  };
}

export function resolveProductPurchaseTerms(
  product: Pick<CreativeProduct, 'isPurchasable' | 'purchasePrice' | 'purchaseCurrency' | 'priceUsd' | 'pricesByCurrency'>,
  preferredCurrency?: CommercialCurrency,
): { purchasable: boolean; amount: number; currency: CommercialCurrency } {
  if (product.isPurchasable !== true) {
    return { purchasable: false, amount: 0, currency: preferredCurrency || 'NGN' };
  }
  if (preferredCurrency && product.pricesByCurrency?.[preferredCurrency] && Number(product.pricesByCurrency[preferredCurrency]) > 0) {
    return {
      purchasable: true,
      amount: roundMoney(Number(product.pricesByCurrency[preferredCurrency])),
      currency: preferredCurrency,
    };
  }
  if (product.purchasePrice && Number(product.purchasePrice) > 0) {
    return {
      purchasable: true,
      amount: roundMoney(Number(product.purchasePrice)),
      currency: (product.purchaseCurrency || 'NGN') as CommercialCurrency,
    };
  }
  if (product.priceUsd && Number(product.priceUsd) > 0) {
    return {
      purchasable: true,
      amount: roundMoney(Number(product.priceUsd)),
      currency: 'USD',
    };
  }
  return { purchasable: false, amount: 0, currency: (product.purchaseCurrency || 'NGN') as CommercialCurrency };
}

export function planMatchesDepartment(
  planAudience: PlanAudience | string | undefined,
  department: 'Artist' | 'Brand',
): boolean {
  if (!planAudience) return false;
  if (planAudience === 'Shared' || planAudience === 'Both') return true;
  return planAudience === department;
}

export function isSubscriptionStatusEntitled(status?: string): boolean {
  return Boolean(status && ENTITLED_SUBSCRIPTION_STATUSES.has(status as SubscriptionStatus));
}

export interface CurrencyRecurringRevenueBreakdown {
  currency: CommercialCurrency;
  mrr: number;
  arr: number;
  activeSubscribers: number;
  cashCollected: number;
  refundedTotal: number;
  oneTimeCash: number;
  subscriptionCash: number;
}

export interface SubscriptionAnalyticsSummary {
  totalSubscriptions: number;
  activeSubscriptions: number;
  trialingSubscriptions: number;
  pastDueOrGraceCount: number;
  cancelledOrExpiredCount: number;
  suspendedCount: number;
  artistSubscribers: number;
  brandSubscribers: number;
  totalTransactions: number;
  succeededTransactions: number;
  failedTransactions: number;
  refundedTransactions: number;
  paymentSuccessRate: number;
  churnRate: number;
  byCurrency: CurrencyRecurringRevenueBreakdown[];
  topPlans: Array<{
    planId: string;
    planName: string;
    activeCount: number;
    currency: CommercialCurrency;
    mrr: number;
  }>;
  topOneTimeItems: Array<{
    itemId: string;
    itemTitle: string;
    purchaseCount: number;
    currency: CommercialCurrency;
    totalRevenue: number;
  }>;
}

/**
 * Strictly separates active recurring revenue (MRR/ARR normalized from recurring active subscriptions)
 * from historical collected cash transactions.
 */
export function computeSubscriptionAnalytics(params: {
  subscriptions: SubscriptionRecord[];
  transactions: PaymentTransactionRecord[];
  purchases?: OneTimePurchaseRecord[];
}): SubscriptionAnalyticsSummary {
  const { subscriptions, transactions, purchases = [] } = params;
  const byCurrencyMap = new Map<CommercialCurrency, CurrencyRecurringRevenueBreakdown>();

  const ensureCur = (cur: CommercialCurrency): CurrencyRecurringRevenueBreakdown => {
    const existing = byCurrencyMap.get(cur);
    if (existing) return existing;
    const created: CurrencyRecurringRevenueBreakdown = {
      currency: cur,
      mrr: 0,
      arr: 0,
      activeSubscribers: 0,
      cashCollected: 0,
      refundedTotal: 0,
      oneTimeCash: 0,
      subscriptionCash: 0,
    };
    byCurrencyMap.set(cur, created);
    return created;
  };

  let activeSubscriptions = 0;
  let trialingSubscriptions = 0;
  let pastDueOrGraceCount = 0;
  let cancelledOrExpiredCount = 0;
  let suspendedCount = 0;
  let artistSubscribers = 0;
  let brandSubscribers = 0;

  const planRollup = new Map<string, { planId: string; planName: string; activeCount: number; currency: CommercialCurrency; mrr: number }>();

  for (const sub of subscriptions) {
    if (sub.status === 'Active' || sub.status === 'Trialing' || sub.status === 'Grace Period') {
      if (sub.status === 'Trialing') trialingSubscriptions += 1;
      if (sub.status === 'Grace Period') pastDueOrGraceCount += 1;
      activeSubscriptions += 1;

      if (sub.department === 'Artist') artistSubscribers += 1;
      else brandSubscribers += 1;

      // Only monetized active/grace subscriptions contribute to MRR (trials at $0 or unpaid until billed only count when active/paid)
      if (sub.status === 'Active' || sub.status === 'Grace Period') {
        const cur = (sub.currency || 'NGN') as CommercialCurrency;
        const bucket = ensureCur(cur);
        const monthlyEquivalent =
          sub.billingFrequency === 'Annual'
            ? roundMoney((sub.recurringAmount || 0) / 12)
            : roundMoney(sub.recurringAmount || 0);
        bucket.mrr = roundMoney(bucket.mrr + monthlyEquivalent);
        bucket.arr = roundMoney(bucket.mrr * 12);
        bucket.activeSubscribers += 1;

        const existingPlan = planRollup.get(sub.planId) || {
          planId: sub.planId,
          planName: sub.planName,
          activeCount: 0,
          currency: cur,
          mrr: 0,
        };
        existingPlan.activeCount += 1;
        existingPlan.mrr = roundMoney(existingPlan.mrr + monthlyEquivalent);
        planRollup.set(sub.planId, existingPlan);
      }
    } else if (sub.status === 'Past Due') {
      pastDueOrGraceCount += 1;
    } else if (sub.status === 'Suspended') {
      suspendedCount += 1;
    } else if (sub.status === 'Cancelled' || sub.status === 'Expired') {
      cancelledOrExpiredCount += 1;
    }
  }

  let succeededTransactions = 0;
  let failedTransactions = 0;
  let refundedTransactions = 0;

  for (const tx of transactions) {
    const cur = (tx.currency || 'NGN') as CommercialCurrency;
    const bucket = ensureCur(cur);
    if (tx.status === 'Succeeded' || tx.status === 'Partially Refunded' || tx.status === 'Refunded') {
      succeededTransactions += 1;
      const netAmount = roundMoney(Math.max(0, (tx.amount || 0) - (tx.refundedAmount || 0)));
      bucket.cashCollected = roundMoney(bucket.cashCollected + netAmount);
      bucket.refundedTotal = roundMoney(bucket.refundedTotal + (tx.refundedAmount || 0));
      if (
        tx.intentType === 'subscription' ||
        tx.intentType === 'subscription_renewal' ||
        tx.intentType === 'plan_change'
      ) {
        bucket.subscriptionCash = roundMoney(bucket.subscriptionCash + netAmount);
      } else {
        bucket.oneTimeCash = roundMoney(bucket.oneTimeCash + netAmount);
      }
    }
    if (tx.status === 'Failed') {
      failedTransactions += 1;
    }
    if (tx.status === 'Refunded' || tx.status === 'Partially Refunded') {
      refundedTransactions += 1;
    }
  }

  const itemRollup = new Map<string, { itemId: string; itemTitle: string; purchaseCount: number; currency: CommercialCurrency; totalRevenue: number }>();
  for (const purchase of purchases) {
    if (purchase.status !== 'Active') continue;
    const cur = (purchase.currency || 'NGN') as CommercialCurrency;
    const entry = itemRollup.get(purchase.itemId) || {
      itemId: purchase.itemId,
      itemTitle: purchase.itemTitle,
      purchaseCount: 0,
      currency: cur,
      totalRevenue: 0,
    };
    entry.purchaseCount += 1;
    entry.totalRevenue = roundMoney(entry.totalRevenue + (purchase.amount || 0));
    itemRollup.set(purchase.itemId, entry);
  }

  const attemptCount = succeededTransactions + failedTransactions;
  const paymentSuccessRate = attemptCount > 0 ? Math.round((succeededTransactions / attemptCount) * 100) : 100;
  const cohortDenom = activeSubscriptions + cancelledOrExpiredCount + suspendedCount;
  const churnRate = cohortDenom > 0 ? Math.round(((cancelledOrExpiredCount + suspendedCount) / cohortDenom) * 100) : 0;

  return {
    totalSubscriptions: subscriptions.length,
    activeSubscriptions,
    trialingSubscriptions,
    pastDueOrGraceCount,
    cancelledOrExpiredCount,
    suspendedCount,
    artistSubscribers,
    brandSubscribers,
    totalTransactions: transactions.length,
    succeededTransactions,
    failedTransactions,
    refundedTransactions,
    paymentSuccessRate,
    churnRate,
    byCurrency: Array.from(byCurrencyMap.values()),
    topPlans: Array.from(planRollup.values()).sort((a, b) => b.mrr - a.mrr).slice(0, 6),
    topOneTimeItems: Array.from(itemRollup.values()).sort((a, b) => b.purchaseCount - a.purchaseCount).slice(0, 6),
  };
}

// =========================================================================
// Cloud Function Callables
// =========================================================================

export async function fetchPaymentSystemConfig(): Promise<PaymentGatewayRuntimeStatus> {
  const fn = httpsCallable<Record<string, never>, PaymentGatewayRuntimeStatus>(functions, 'getPaymentSystemConfig');
  const res = await fn({});
  return res.data;
}

export interface InitializeCheckoutPayload {
  workspaceId: string;
  intentType: CheckoutIntentType;
  provider?: PaymentProviderId;
  planId?: string;
  subscriptionId?: string;
  billingFrequency?: BillingFrequency;
  productId?: string;
  packageId?: string;
  invoiceId?: string;
  quantity?: number;
  currency?: CommercialCurrency;
  callbackUrl?: string;
}

export interface InitializeCheckoutResult {
  success: boolean;
  transactionId: string;
  reference: string;
  provider: PaymentProviderId;
  providerConfigured: boolean;
  authorizationUrl?: string;
  amount: number;
  currency: CommercialCurrency;
  description: string;
  invoiceId: string;
  message?: string;
}

export async function initializeCheckoutSession(
  payload: InitializeCheckoutPayload,
): Promise<InitializeCheckoutResult> {
  const fn = httpsCallable<InitializeCheckoutPayload, InitializeCheckoutResult>(
    functions,
    'initializeCheckoutPayment',
  );
  const res = await fn(payload);
  return res.data;
}

export interface VerifyPaymentResult {
  success: boolean;
  verified: boolean;
  status: string;
  transactionId: string;
  reference: string;
  receiptNumber?: string;
  invoiceId?: string;
  subscriptionId?: string;
  purchaseId?: string;
  message: string;
}

export async function verifyCheckoutTransaction(payload: {
  reference: string;
  provider?: PaymentProviderId;
  providerTransactionId?: string;
}): Promise<VerifyPaymentResult> {
  const fn = httpsCallable<typeof payload, VerifyPaymentResult>(functions, 'verifyPaymentTransaction');
  const res = await fn(payload);
  return res.data;
}

export async function cancelWorkspaceSubscriptionAction(payload: {
  workspaceId: string;
  subscriptionId: string;
  mode: 'immediate' | 'period_end';
  reason?: string;
}): Promise<{ success: boolean; status: SubscriptionStatus; message: string }> {
  const fn = httpsCallable<typeof payload, { success: boolean; status: SubscriptionStatus; message: string }>(
    functions,
    'cancelWorkspaceSubscription',
  );
  const res = await fn(payload);
  return res.data;
}

export async function changeWorkspaceSubscriptionPlanAction(payload: {
  workspaceId: string;
  subscriptionId: string;
  targetPlanId: string;
  billingFrequency: BillingFrequency;
  provider?: PaymentProviderId;
  callbackUrl?: string;
}): Promise<{
  success: boolean;
  requiresPayment: boolean;
  checkout?: InitializeCheckoutResult;
  message: string;
}> {
  const fn = httpsCallable<
    typeof payload,
    { success: boolean; requiresPayment: boolean; checkout?: InitializeCheckoutResult; message: string }
  >(functions, 'changeWorkspaceSubscriptionPlan');
  const res = await fn(payload);
  return res.data;
}

export async function adminSaveSubscriptionPlanAction(
  payload: Partial<SubscriptionPlan> & { name: string },
): Promise<{ success: boolean; planId: string; message: string }> {
  const fn = httpsCallable<typeof payload, { success: boolean; planId: string; message: string }>(
    functions,
    'adminSaveSubscriptionPlan',
  );
  const res = await fn(payload);
  return res.data;
}

export async function adminSetSubscriptionPlanStatusAction(payload: {
  planId: string;
  status: SubscriptionPlan['status'];
}): Promise<{ success: boolean; message: string }> {
  const fn = httpsCallable<typeof payload, { success: boolean; message: string }>(
    functions,
    'adminSetSubscriptionPlanStatus',
  );
  const res = await fn(payload);
  return res.data;
}

export async function adminUpdatePaymentSettingsAction(
  payload: Partial<PaymentProviderSettings>,
): Promise<{ success: boolean; message: string }> {
  const fn = httpsCallable<typeof payload, { success: boolean; message: string }>(
    functions,
    'adminUpdatePaymentSettings',
  );
  const res = await fn(payload);
  return res.data;
}

export async function adminManageSubscriptionAction(payload: {
  subscriptionId?: string;
  workspaceId: string;
  action: 'grant' | 'suspend' | 'reactivate' | 'cancel_immediate' | 'sync_entitlements' | 'retry_renewal' | 'adjust_quotas';
  planId?: string;
  billingFrequency?: BillingFrequency;
  requestsUsedThisPeriod?: number;
  creditsUsedThisPeriod?: number;
  downloadsUsedThisPeriod?: number;
  extraRequestsDelta?: number;
  extraCreditsDelta?: number;
  note?: string;
}): Promise<{ success: boolean; subscriptionId?: string; status?: string; message: string }> {
  const fn = httpsCallable<
    typeof payload,
    { success: boolean; subscriptionId?: string; status?: string; message: string }
  >(functions, 'adminManageSubscription');
  const res = await fn(payload);
  return res.data;
}

export async function adminProcessRefundAction(payload: {
  transactionId: string;
  amount?: number;
  reason: string;
  revokeEntitlement?: boolean;
}): Promise<{ success: boolean; status: string; refundedAmount: number; message: string }> {
  const fn = httpsCallable<
    typeof payload,
    { success: boolean; status: string; refundedAmount: number; message: string }
  >(functions, 'adminProcessRefund');
  const res = await fn(payload);
  return res.data;
}
