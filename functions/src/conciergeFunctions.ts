import * as functions from 'firebase-functions';
import { defineSecret } from 'firebase-functions/params';
import * as admin from 'firebase-admin';

const GEMINI_API_KEY_SECRET = defineSecret('GEMINI_API_KEY');

function readGeminiApiKeyRuntime(): string {
  return (GEMINI_API_KEY_SECRET.value() || process.env.GEMINI_API_KEY || '').trim();
}
import { FinanceValidationError } from './financeValidation';
import { DEFAULT_PAYMENT_SETTINGS, PaymentSettingsData } from './subscriptionEngine';
import {
  buildConciergeContextSnapshot,
  buildWorkspaceMembershipSnapshot,
  CONCIERGE_GEMINI_MODEL,
  ConciergeServiceError,
  ConciergeSettingsServer,
  DEFAULT_CONCIERGE_SETTINGS_SERVER,
  evaluateWorkspaceConciergeRateLimit,
  generateConciergeGeminiResponse,
  normalizeAndVerifyConciergeOutput,
  sanitizeConciergeSettingsInput,
} from './conciergeEngine';
import { normalizeBrandVerticalBackend } from './industryTaxonomy';

export interface ProductionRequestExecutionInput {
  uid: string;
  actorName: string;
  workspaceId: string;
  title: string;
  description: string;
  category: string;
  dueDate: string;
  priority: string;
  deliverableCount: number;
  attachments: Array<{ fileName: string; storagePath: string; fileType: string; fileSize: number }>;
  sourceConciergeThreadId?: string;
}

export interface ProductionRequestExecutionResult {
  success: true;
  projectId: string;
  billingSource: 'subscription_allowance' | 'paid_addon' | 'standard_quote';
  creditsCharged: number;
  priority: 'Low' | 'Normal' | 'High' | 'Urgent';
}

export interface ConciergeFunctionDeps {
  db: admin.firestore.Firestore;
  assertActiveAdmin: (uid: string, deniedMessage?: string) => Promise<void>;
  isSuspendedProfileStatus: (status: unknown) => boolean;
  requireText: (value: unknown, label: string, maxLength: number) => string;
  requireSafeDocId: (value: unknown, label: string) => string;
  optionalDate: (value: unknown, label: string) => string;
  executeProductionRequest: (input: ProductionRequestExecutionInput) => Promise<ProductionRequestExecutionResult>;
}

function mapConciergeError(err: unknown): functions.https.HttpsError {
  if (err instanceof functions.https.HttpsError) return err;
  if (err instanceof ConciergeServiceError) {
    return new functions.https.HttpsError(err.code, err.message);
  }
  if (err instanceof FinanceValidationError) {
    return new functions.https.HttpsError(err.code, err.message);
  }
  const msg = err instanceof Error ? err.message : String(err || 'Concierge operation failed.');
  return new functions.https.HttpsError('internal', msg);
}

function resolveDept(accountType: unknown, workspaceType: unknown): 'Artist' | 'Brand' {
  const raw = String(accountType || workspaceType || 'Brand').trim().toLowerCase();
  return raw === 'artist' ? 'Artist' : 'Brand';
}

export function createConciergeFunctions(deps: ConciergeFunctionDeps) {
  const {
    db,
    assertActiveAdmin,
    isSuspendedProfileStatus,
    requireText,
    requireSafeDocId,
    optionalDate,
    executeProductionRequest,
  } = deps;

  async function loadConciergeSettings(): Promise<ConciergeSettingsServer> {
    const snap = await db.collection('settings').doc('concierge').get();
    if (!snap.exists) return DEFAULT_CONCIERGE_SETTINGS_SERVER;
    const raw = snap.data() || {};
    return {
      ...DEFAULT_CONCIERGE_SETTINGS_SERVER,
      ...raw,
      capabilities: {
        ...DEFAULT_CONCIERGE_SETTINGS_SERVER.capabilities,
        ...(raw.capabilities && typeof raw.capabilities === 'object' ? raw.capabilities : {}),
      },
      allowedAudiences: {
        ...DEFAULT_CONCIERGE_SETTINGS_SERVER.allowedAudiences,
        ...(raw.allowedAudiences && typeof raw.allowedAudiences === 'object' ? raw.allowedAudiences : {}),
      },
    };
  }

  async function loadPaymentSettings(): Promise<PaymentSettingsData> {
    const snap = await db.collection('settings').doc('payments').get();
    if (!snap.exists) return DEFAULT_PAYMENT_SETTINGS;
    return { ...DEFAULT_PAYMENT_SETTINGS, ...(snap.data() as Partial<PaymentSettingsData>) };
  }

  async function assertClientWorkspaceAccess(uid: string, workspaceId: string) {
    const [profileSnap, wsSnap, membershipSnap] = await Promise.all([
      db.collection('clientProfiles').doc(uid).get(),
      db.collection('workspaces').doc(workspaceId).get(),
      db.collection('workspaces').doc(workspaceId).collection('memberships').doc(uid).get(),
    ]);

    if (!profileSnap.exists || profileSnap.get('onboardingComplete') !== true || isSuspendedProfileStatus(profileSnap.get('status'))) {
      throw new functions.https.HttpsError('permission-denied', 'Active client profile required.');
    }
    if (!wsSnap.exists || !['Active', 'Onboarding'].includes(String(wsSnap.get('status') || 'Active'))) {
      throw new functions.https.HttpsError('permission-denied', 'Workspace is not active.');
    }
    const isOwner = wsSnap.get('ownerId') === uid;
    const isMember = membershipSnap.exists && membershipSnap.get('status') === 'Active';
    if (!isOwner && !isMember) {
      throw new functions.https.HttpsError('permission-denied', 'You do not have access to this workspace.');
    }
    return { profileSnap, wsSnap };
  }

  async function loadSubscriptionAndPlan(workspaceId: string, workspaceData: Record<string, unknown>) {
    let subSnap: admin.firestore.DocumentSnapshot | null = null;
    const activeSubId = String(workspaceData.activeSubscriptionId || '').trim();
    if (activeSubId) {
      subSnap = await db.collection('subscriptions').doc(activeSubId).get();
    } else {
      const subsFallback = await db
        .collection('subscriptions')
        .where('workspaceId', '==', workspaceId)
        .limit(5)
        .get();
      const sorted = subsFallback.docs.sort((a, b) =>
        String(b.get('updatedAt') || b.get('createdAt') || '').localeCompare(
          String(a.get('updatedAt') || a.get('createdAt') || ''),
        ),
      );
      if (sorted[0]) subSnap = sorted[0];
    }
    const subData = subSnap && subSnap.exists ? (subSnap.data() as Record<string, unknown>) : null;
    const planId = String(subData?.planId || workspaceData.activeSubscriptionPlanId || '').trim();
    let planData: Record<string, unknown> | null = null;
    if (planId) {
      const planSnap = await db.collection('subscriptionPlans').doc(planId).get();
      if (planSnap.exists) planData = planSnap.data() as Record<string, unknown>;
    }
    return { subData, planData };
  }

  async function assembleAuthorizedWorkspaceContext(params: {
    workspaceId: string;
    wsData: Record<string, unknown>;
    profileData: Record<string, unknown>;
  }) {
    const { workspaceId, wsData, profileData } = params;
    const department = resolveDept(
      profileData.accountType,
      wsData.clientCategory || wsData.type,
    );

    const [{ subData, planData }, paymentSettings, releasesSnap, campaignsSnap, contentSnap, assetsSnap, projectsSnap, productsSnap] =
      await Promise.all([
        loadSubscriptionAndPlan(workspaceId, wsData),
        loadPaymentSettings(),
        department === 'Artist'
          ? db.collection('workspaces').doc(workspaceId).collection('releases').limit(12).get()
          : Promise.resolve(null),
        db.collection('workspaces').doc(workspaceId).collection('campaigns').limit(10).get(),
        db.collection('workspaces').doc(workspaceId).collection('contentItems').limit(14).get(),
        db
          .collection('workspaces')
          .doc(workspaceId)
          .collection('brandAssets')
          .where('isInternal', '==', false)
          .limit(24)
          .get(),
        db.collection('clientProjects').where('workspaceId', '==', workspaceId).limit(14).get(),
        db.collection('creativeProducts').where('status', '==', 'Published').limit(150).get(),
      ]);

    const context = buildConciergeContextSnapshot({
      workspace: { id: workspaceId, ...wsData },
      department,
      releases: releasesSnap ? releasesSnap.docs.map(d => ({ id: d.id, ...d.data() })) : [],
      campaigns: campaignsSnap.docs.map(d => ({ id: d.id, ...d.data() })),
      contentItems: contentSnap.docs.map(d => ({ id: d.id, ...d.data() })),
      brandAssets: assetsSnap.docs.map(d => ({ id: d.id, ...d.data() })),
      projects: projectsSnap.docs.map(d => ({ id: d.id, ...d.data() })),
      products: productsSnap.docs.map(d => ({ id: d.id, ...d.data() })),
      subscription: subData,
      plan: planData,
      paymentSettings,
    });

    return { context, department, subData, planData, paymentSettings };
  }

  async function logConciergeUsage(entry: {
    workspaceId: string;
    department: 'Artist' | 'Brand';
    actorUid: string;
    threadId: string;
    action: 'chat_turn' | 'plan_saved' | 'brief_converted' | 'rate_limited' | 'error';
    status: 'Succeeded' | 'Blocked' | 'Failed';
    model?: string;
    promptTokens?: number;
    outputTokens?: number;
    totalTokens?: number;
    latencyMs?: number;
    errorCode?: string;
    errorMessage?: string;
    projectId?: string;
  }) {
    const logRef = db.collection('conciergeUsageLogs').doc();
    await logRef.create({
      id: logRef.id,
      workspaceId: entry.workspaceId,
      department: entry.department,
      actorUid: entry.actorUid,
      threadId: entry.threadId,
      action: entry.action,
      status: entry.status,
      model: entry.model || CONCIERGE_GEMINI_MODEL,
      promptTokens: Math.max(0, Number(entry.promptTokens || 0)),
      outputTokens: Math.max(0, Number(entry.outputTokens || 0)),
      totalTokens: Math.max(0, Number(entry.totalTokens || 0)),
      latencyMs: Math.max(0, Number(entry.latencyMs || 0)),
      ...(entry.errorCode ? { errorCode: String(entry.errorCode).slice(0, 64) } : {}),
      ...(entry.errorMessage ? { errorMessage: String(entry.errorMessage).slice(0, 400) } : {}),
      ...(entry.projectId ? { projectId: entry.projectId } : {}),
      createdAt: new Date().toISOString(),
    });
  }

  // =========================================================================
  // 1. Client Bootstrap (Settings, Quota, Membership Snapshot & Threads)
  // =========================================================================
  const getConciergeConfigAndThreads = functions
    .runWith({ secrets: [GEMINI_API_KEY_SECRET] })
    .https.onCall(async (data, context) => {
    try {
      if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Sign in required.');
      const uid = context.auth.uid;
      const workspaceId = requireSafeDocId(data?.workspaceId, 'Workspace ID');

      const { profileSnap, wsSnap } = await assertClientWorkspaceAccess(uid, workspaceId);
      const wsData = wsSnap.data() || {};
      const profileData = profileSnap.data() || {};
      const department = resolveDept(profileData.accountType, wsData.clientCategory || wsData.type);

      const [settings, rateSnap, threadsSnap, { subData, planData }, paymentSettings] = await Promise.all([
        loadConciergeSettings(),
        db.collection('conciergeRateLimits').doc(workspaceId).get(),
        db
          .collection('workspaces')
          .doc(workspaceId)
          .collection('conciergeThreads')
          .orderBy('updatedAt', 'desc')
          .limit(20)
          .get(),
        loadSubscriptionAndPlan(workspaceId, wsData),
        loadPaymentSettings(),
      ]);

      const todayKey = new Date().toISOString().slice(0, 10);
      const rateData = rateSnap.exists ? rateSnap.data() || {} : {};
      const dailyRequestsUsed = rateData.dayKey === todayKey ? Math.max(0, Number(rateData.dayCount || 0)) : 0;

      const membershipGuidance = buildWorkspaceMembershipSnapshot({
        workspace: { id: workspaceId, ...wsData },
        subscription: subData,
        plan: planData,
        paymentSettings,
      });

      const artistProfile = (wsData.artistProfile || {}) as Record<string, unknown>;
      const brandProfile = (wsData.brandProfile || {}) as Record<string, unknown>;
      const industryOrGenre =
        department === 'Artist'
          ? [String(artistProfile.genre || 'Music / Recording Artist'), String(artistProfile.primaryRole || '')]
              .filter(Boolean)
              .join(' · ')
          : [
              normalizeBrandVerticalBackend(String(brandProfile.businessCategory || brandProfile.industry || 'Brand & Business')),
              String(brandProfile.businessType || ''),
            ]
              .filter(Boolean)
              .join(' · ');

      const aiConfigured = Boolean(readGeminiApiKeyRuntime());

      return {
        settings,
        aiConfigured,
        department,
        workspaceName: String(wsData.name || 'Workspace'),
        industryOrGenre,
        dailyRequestsUsed,
        dailyRequestCap: settings.dailyRequestCapPerWorkspace,
        membershipGuidance,
        currency: membershipGuidance.currency,
        threads: threadsSnap.docs.map(d => ({ id: d.id, ...d.data() })),
      };
    } catch (err) {
      throw mapConciergeError(err);
    }
  });

  // =========================================================================
  // 2. Run AI Creative Concierge Turn (Gemini 4 Hydrogen + Context + Rate Limit)
  // =========================================================================
  const runCreativeConcierge = functions
    .runWith({ secrets: [GEMINI_API_KEY_SECRET] })
    .https.onCall(async (data, context) => {
    const startMs = Date.now();
    let logWorkspaceId = '';
    let logDepartment: 'Artist' | 'Brand' = 'Brand';
    let logActorUid = '';
    let logThreadId = '';

    try {
      if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Sign in required.');
      const uid = context.auth.uid;
      logActorUid = uid;

      const workspaceId = requireSafeDocId(data?.workspaceId, 'Workspace ID');
      logWorkspaceId = workspaceId;
      const userMessage = requireText(data?.message, 'Prompt message', 4000);
      const requestedThreadId = data?.threadId ? requireSafeDocId(data.threadId, 'Thread ID') : '';

      const { profileSnap, wsSnap } = await assertClientWorkspaceAccess(uid, workspaceId);
      const wsData = wsSnap.data() || {};
      const profileData = profileSnap.data() || {};
      logDepartment = resolveDept(profileData.accountType, wsData.clientCategory || wsData.type);

      const settings = await loadConciergeSettings();
      if (!settings.enabled) {
        throw new functions.https.HttpsError(
          'failed-precondition',
          'AI Creative Concierge is currently paused by platform administrators.',
        );
      }
      if (logDepartment === 'Artist' && !settings.allowedAudiences.artist) {
        throw new functions.https.HttpsError(
          'failed-precondition',
          'AI Creative Concierge is currently disabled for Artist workspaces.',
        );
      }
      if (logDepartment === 'Brand' && !settings.allowedAudiences.brand) {
        throw new functions.https.HttpsError(
          'failed-precondition',
          'AI Creative Concierge is currently disabled for Brand workspaces.',
        );
      }

      if (settings.requireEntitledMembership) {
        const snap = buildWorkspaceMembershipSnapshot({ workspace: { id: workspaceId, ...wsData } });
        if (!snap.hasEntitledMembership) {
          throw new functions.https.HttpsError(
            'failed-precondition',
            'An active Creative Department membership is required to use AI Creative Concierge.',
          );
        }
      }

      const apiKey = readGeminiApiKeyRuntime();
      if (!apiKey) {
        await logConciergeUsage({
          workspaceId,
          department: logDepartment,
          actorUid: uid,
          threadId: requestedThreadId || 'uninitialized',
          action: 'error',
          status: 'Failed',
          errorCode: 'missing_api_key',
          errorMessage: 'GEMINI_API_KEY is not configured on the server.',
          latencyMs: Date.now() - startMs,
        });
        throw new functions.https.HttpsError(
          'failed-precondition',
          'AI Creative Concierge is unavailable because GEMINI_API_KEY is not configured on the server.',
        );
      }

      // Check existing thread & message ceiling
      const threadRef = requestedThreadId
        ? db.collection('workspaces').doc(workspaceId).collection('conciergeThreads').doc(requestedThreadId)
        : db.collection('workspaces').doc(workspaceId).collection('conciergeThreads').doc();
      logThreadId = threadRef.id;

      const existingThreadSnap = requestedThreadId ? await threadRef.get() : null;
      if (requestedThreadId && (!existingThreadSnap || !existingThreadSnap.exists)) {
        throw new functions.https.HttpsError('not-found', 'Concierge conversation thread not found.');
      }
      const existingThread = existingThreadSnap?.exists ? existingThreadSnap.data() || {} : null;
      const prevMessages = Array.isArray(existingThread?.messages)
        ? (existingThread!.messages as Array<Record<string, unknown>>)
        : [];
      if (prevMessages.length >= settings.maxMessagesPerThread) {
        throw new functions.https.HttpsError(
          'resource-exhausted',
          `This conversation reached the ${settings.maxMessagesPerThread}-message limit. Start a new Concierge session to continue.`,
        );
      }

      // Transactional rate limiting BEFORE calling Gemini API
      const rateRef = db.collection('conciergeRateLimits').doc(workspaceId);
      const rateDecision = await db.runTransaction(async tx => {
        const rateSnap = await tx.get(rateRef);
        const check = evaluateWorkspaceConciergeRateLimit({
          existingState: rateSnap.exists ? (rateSnap.data() || {}) : null,
          settings,
          nowMs: Date.now(),
        });
        if (!check.allowed) {
          return check;
        }
        tx.set(rateRef, check.nextState, { merge: true });
        return check;
      });

      if (!rateDecision.allowed) {
        await logConciergeUsage({
          workspaceId,
          department: logDepartment,
          actorUid: uid,
          threadId: logThreadId,
          action: 'rate_limited',
          status: 'Blocked',
          errorCode: 'rate_limited',
          errorMessage: rateDecision.reason,
          latencyMs: Date.now() - startMs,
        });
        throw new functions.https.HttpsError('resource-exhausted', rateDecision.reason || 'Rate limit reached.');
      }

      // Assemble strictly scoped workspace context
      const assembled = await assembleAuthorizedWorkspaceContext({
        workspaceId,
        wsData,
        profileData,
      });

      const historyForModel = prevMessages.map(m => ({
        role: (m.role === 'assistant' ? 'assistant' : 'user') as 'user' | 'assistant',
        content: String(m.content || ''),
      }));

      const aiResult = await generateConciergeGeminiResponse({
        apiKey,
        context: assembled.context,
        capabilities: settings.capabilities,
        conversationHistory: historyForModel,
        userMessage,
      });

      const verified = normalizeAndVerifyConciergeOutput({
        raw: aiResult.parsed,
        context: assembled.context,
        capabilities: settings.capabilities,
        workspace: { id: workspaceId, ...wsData },
        subscription: assembled.subData,
      });

      const nowIso = new Date().toISOString();
      const userMsgEntry = {
        id: `msg_u_${Date.now()}`,
        role: 'user',
        content: userMessage,
        createdAt: nowIso,
      };
      const assistantMsgEntry = {
        id: `msg_a_${Date.now() + 1}`,
        role: 'assistant',
        content: verified.assistantReply,
        createdAt: nowIso,
        intent: verified.intent,
        followUpQuestions: verified.followUpQuestions,
        recommendedResources: verified.recommendedResources,
        tokenUsage: aiResult.usage,
      };

      const nextMessages = [...prevMessages, userMsgEntry, assistantMsgEntry];
      const nextPlan = verified.activePlan ?? existingThread?.activePlan ?? null;
      const nextBrief = verified.activeBrief ?? existingThread?.activeBrief ?? null;

      const resolvedTitle = existingThread?.title
        ? String(existingThread.title)
        : userMessage.length > 56
          ? `${userMessage.slice(0, 53)}…`
          : userMessage;

      const threadDoc = {
        id: threadRef.id,
        workspaceId,
        department: assembled.department,
        title: resolvedTitle,
        createdByUid: String(existingThread?.createdByUid || uid),
        status: 'Active',
        messages: nextMessages,
        activePlan: nextPlan,
        activeBrief: nextBrief,
        membershipGuidance: assembled.context.membership,
        lastIntent: verified.intent,
        createdAt: String(existingThread?.createdAt || nowIso),
        updatedAt: nowIso,
      };

      await threadRef.set(threadDoc);

      await logConciergeUsage({
        workspaceId,
        department: assembled.department,
        actorUid: uid,
        threadId: threadRef.id,
        action: 'chat_turn',
        status: 'Succeeded',
        model: CONCIERGE_GEMINI_MODEL,
        promptTokens: aiResult.usage.promptTokens,
        outputTokens: aiResult.usage.candidatesTokens,
        totalTokens: aiResult.usage.totalTokens,
        latencyMs: Date.now() - startMs,
      });

      return {
        thread: threadDoc,
        aiConfigured: true,
        dailyRequestsUsed: rateDecision.nextState.dayCount,
        dailyRequestCap: settings.dailyRequestCapPerWorkspace,
      };
    } catch (err) {
      const mapped = mapConciergeError(err);
      if (logWorkspaceId && logActorUid && mapped.code !== 'resource-exhausted' && mapped.code !== 'failed-precondition') {
        await logConciergeUsage({
          workspaceId: logWorkspaceId,
          department: logDepartment,
          actorUid: logActorUid,
          threadId: logThreadId || 'unknown',
          action: 'error',
          status: 'Failed',
          errorCode: mapped.code,
          errorMessage: mapped.message,
          latencyMs: Date.now() - startMs,
        }).catch(() => undefined);
      }
      throw mapped;
    }
  });

  // =========================================================================
  // 3. Persist Edits to Creative Plan or Brief (Client Workspace Authorized)
  // =========================================================================
  const updateConciergeThreadArtifacts = functions.https.onCall(async (data, context) => {
    try {
      if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Sign in required.');
      const uid = context.auth.uid;
      const workspaceId = requireSafeDocId(data?.workspaceId, 'Workspace ID');
      const threadId = requireSafeDocId(data?.threadId, 'Thread ID');

      await assertClientWorkspaceAccess(uid, workspaceId);

      const threadRef = db
        .collection('workspaces')
        .doc(workspaceId)
        .collection('conciergeThreads')
        .doc(threadId);
      const threadSnap = await threadRef.get();
      if (!threadSnap.exists) {
        throw new functions.https.HttpsError('not-found', 'Concierge thread not found.');
      }

      const existing = threadSnap.data() || {};
      const nowIso = new Date().toISOString();
      const updates: Record<string, unknown> = { updatedAt: nowIso };

      if (data?.activePlan !== undefined) {
        updates.activePlan = data.activePlan === null ? null : { ...data.activePlan, updatedAt: nowIso };
      }
      if (data?.activeBrief !== undefined) {
        updates.activeBrief = data.activeBrief === null ? null : { ...data.activeBrief, updatedAt: nowIso };
      }
      if (data?.status === 'Active' || data?.status === 'Archived') {
        updates.status = data.status;
      }

      await threadRef.update(updates);

      if (data?.activePlan) {
        await logConciergeUsage({
          workspaceId,
          department: (existing.department === 'Artist' ? 'Artist' : 'Brand') as 'Artist' | 'Brand',
          actorUid: uid,
          threadId,
          action: 'plan_saved',
          status: 'Succeeded',
        });
      }

      const updatedSnap = await threadRef.get();
      return { success: true, thread: { id: updatedSnap.id, ...updatedSnap.data() } };
    } catch (err) {
      throw mapConciergeError(err);
    }
  });

  // =========================================================================
  // 4. Confirm & Submit Brief to Existing Production Request Pipeline
  // =========================================================================
  const submitConciergeBriefToProduction = functions.https.onCall(async (data, context) => {
    try {
      if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Sign in required.');
      const uid = context.auth.uid;

      if (data?.confirmedByUser !== true) {
        throw new functions.https.HttpsError(
          'failed-precondition',
          'Explicit user confirmation is required before submitting a Concierge brief to production.',
        );
      }

      const workspaceId = requireSafeDocId(data?.workspaceId, 'Workspace ID');
      const threadId = requireSafeDocId(data?.threadId, 'Thread ID');
      const brief = data?.brief && typeof data.brief === 'object' ? (data.brief as Record<string, unknown>) : null;
      if (!brief) {
        throw new functions.https.HttpsError('invalid-argument', 'Structured creative brief payload is required.');
      }

      const { profileSnap, wsSnap } = await assertClientWorkspaceAccess(uid, workspaceId);
      const wsData = wsSnap.data() || {};
      const profileData = profileSnap.data() || {};
      const department = resolveDept(profileData.accountType, wsData.clientCategory || wsData.type);

      const threadRef = db
        .collection('workspaces')
        .doc(workspaceId)
        .collection('conciergeThreads')
        .doc(threadId);
      const threadSnap = await threadRef.get();
      if (!threadSnap.exists) {
        throw new functions.https.HttpsError('not-found', 'Concierge thread not found.');
      }

      const title = requireText(brief.title, 'Brief title', 160);
      const category = requireText(brief.category, 'Requested category', 80);
      const objective = requireText(brief.objective, 'Creative objective', 800);
      const deliverableType = requireText(brief.deliverableType, 'Deliverable type', 240);
      const dueDate = optionalDate(brief.dueDate, 'Expected delivery date');
      const delCountRaw = Number(brief.deliverableCount ?? 1);
      const deliverableCount = Number.isFinite(delCountRaw) ? Math.max(1, Math.min(10, Math.floor(delCountRaw))) : 1;

      const targetPlatforms = Array.isArray(brief.targetPlatforms)
        ? brief.targetPlatforms.filter((p): p is string => typeof p === 'string' && p.trim().length > 0).slice(0, 8)
        : [];

      const formattedDescription = [
        `Workspace: ${String(wsData.name || 'Client Workspace')}`,
        `Workspace type: ${department}`,
        `Requested service: ${category}`,
        brief.linkedProductTitle ? `Referenced Creative Department product: ${String(brief.linkedProductTitle).slice(0, 160)}` : '',
        brief.linkedReleaseTitle ? `Linked release: ${String(brief.linkedReleaseTitle).slice(0, 160)}` : '',
        `Intended use / campaign goal: ${objective}`,
        targetPlatforms.length > 0 ? `Target platforms & dimensions: ${targetPlatforms.join(', ')}` : '',
        `Requested deliverables:\n- ${deliverableType}`,
        brief.dimensionsAndFormat ? `Packaging / file formats: ${String(brief.dimensionsAndFormat).slice(0, 300)}` : '',
        '',
        brief.context ? `Background & Context:\n${String(brief.context).slice(0, 1200)}` : '',
        brief.targetAudience ? `Target Audience: ${String(brief.targetAudience).slice(0, 400)}` : '',
        brief.creativeDirection ? `Creative Direction:\n${String(brief.creativeDirection).slice(0, 1000)}` : '',
        brief.brandIdentityNotes ? `Brand Identity Notes:\n${String(brief.brandIdentityNotes).slice(0, 500)}` : '',
        brief.requiredCopy ? `Required Copy / Text:\n${String(brief.requiredCopy).slice(0, 1000)}` : '',
        brief.styleReferences ? `References & Links:\n${String(brief.styleReferences).slice(0, 500)}` : '',
      ]
        .filter(line => line !== '')
        .join('\n')
        .slice(0, 5000);

      const executionResult = await executeProductionRequest({
        uid,
        actorName: String(context.auth.token.name || profileData.displayName || 'Client'),
        workspaceId,
        title,
        description: formattedDescription,
        category,
        dueDate,
        priority: 'Normal',
        deliverableCount,
        attachments: [],
        sourceConciergeThreadId: threadId,
      });

      const nowIso = new Date().toISOString();
      const updatedBrief = {
        ...brief,
        title,
        category,
        objective,
        deliverableType,
        dueDate,
        deliverableCount,
        confirmedByUser: true,
        submittedProjectId: executionResult.projectId,
        submittedAt: nowIso,
        updatedAt: nowIso,
      };

      await threadRef.update({
        activeBrief: updatedBrief,
        updatedAt: nowIso,
      });

      await logConciergeUsage({
        workspaceId,
        department,
        actorUid: uid,
        threadId,
        action: 'brief_converted',
        status: 'Succeeded',
        projectId: executionResult.projectId,
      });

      const freshThreadSnap = await threadRef.get();
      return {
        ...executionResult,
        thread: { id: freshThreadSnap.id, ...freshThreadSnap.data() },
      };
    } catch (err) {
      throw mapConciergeError(err);
    }
  });

  // =========================================================================
  // 5. Admin HQ Settings & Privacy-Safe Telemetry
  // =========================================================================
  const adminUpdateConciergeSettings = functions.https.onCall(async (data, context) => {
    try {
      if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Sign in required.');
      await assertActiveAdmin(context.auth.uid);

      const existing = await loadConciergeSettings();
      const raw = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
      const sanitized = sanitizeConciergeSettingsInput(raw, existing);
      const nowIso = new Date().toISOString();

      const nextDoc = {
        ...sanitized,
        updatedAt: nowIso,
        updatedByUid: context.auth.uid,
      };

      await db.collection('settings').doc('concierge').set(nextDoc, { merge: true });
      await db.collection('adminAuditLogs').add({
        actorUid: context.auth.uid,
        actorName: context.auth.token.name || context.auth.uid,
        action: 'update_concierge_settings',
        target: 'settings/concierge',
        details: JSON.stringify({
          enabled: nextDoc.enabled,
          rateLimitPerMinute: nextDoc.rateLimitPerMinute,
          dailyRequestCapPerWorkspace: nextDoc.dailyRequestCapPerWorkspace,
        }),
        createdAt: nowIso,
      });

      return {
        success: true,
        settings: nextDoc,
        message: 'AI Creative Concierge governance settings updated.',
      };
    } catch (err) {
      throw mapConciergeError(err);
    }
  });

  const adminGetConciergeTelemetry = functions
    .runWith({ secrets: [GEMINI_API_KEY_SECRET] })
    .https.onCall(async (_data, context) => {
    try {
      if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Sign in required.');
      await assertActiveAdmin(context.auth.uid);

      const [settings, logsSnap] = await Promise.all([
        loadConciergeSettings(),
        db.collection('conciergeUsageLogs').orderBy('createdAt', 'desc').limit(150).get(),
      ]);

      const logs = logsSnap.docs.map(d => d.data() as Record<string, unknown>);
      const workspacesSet = new Set<string>();
      let totalRequests = 0;
      let succeededRequests = 0;
      let blockedRequests = 0;
      let failedRequests = 0;
      let briefsConverted = 0;
      let plansSaved = 0;
      let totalPromptTokens = 0;
      let totalOutputTokens = 0;
      let totalTokens = 0;
      let artistRequestsCount = 0;
      let brandRequestsCount = 0;

      for (const l of logs) {
        const wsId = String(l.workspaceId || '');
        if (wsId) workspacesSet.add(wsId);
        const action = String(l.action || '');
        const status = String(l.status || '');
        if (action === 'chat_turn' || action === 'rate_limited' || action === 'error') {
          totalRequests += 1;
          if (l.department === 'Artist') artistRequestsCount += 1;
          else brandRequestsCount += 1;
        }
        if (status === 'Succeeded' && action === 'chat_turn') succeededRequests += 1;
        if (status === 'Blocked') blockedRequests += 1;
        if (status === 'Failed') failedRequests += 1;
        if (action === 'brief_converted') briefsConverted += 1;
        if (action === 'plan_saved') plansSaved += 1;

        totalPromptTokens += Number(l.promptTokens || 0);
        totalOutputTokens += Number(l.outputTokens || 0);
        totalTokens += Number(l.totalTokens || 0);
      }

      return {
        settings,
        aiConfigured: Boolean(readGeminiApiKeyRuntime()),
        overview: {
          totalRequests,
          succeededRequests,
          blockedRequests,
          failedRequests,
          briefsConverted,
          plansSaved,
          totalPromptTokens,
          totalOutputTokens,
          totalTokens,
          activeWorkspacesCount: workspacesSet.size,
          artistRequestsCount,
          brandRequestsCount,
          recentLogs: logs.slice(0, 40),
        },
      };
    } catch (err) {
      throw mapConciergeError(err);
    }
  });

  return {
    getConciergeConfigAndThreads,
    runCreativeConcierge,
    updateConciergeThreadArtifacts,
    submitConciergeBriefToProduction,
    adminUpdateConciergeSettings,
    adminGetConciergeTelemetry,
  };
}
