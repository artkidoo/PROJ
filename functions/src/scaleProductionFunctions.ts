/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * KEEDOHUB — Scale Creative Production & Operations Cloud Functions
 */

import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

export const CANONICAL_PRODUCTION_STAGES = [
  'Submitted',
  'Brief clarification required',
  'Awaiting approval',
  'Approved for production',
  'Queued',
  'Assigned',
  'In production',
  'Internal review',
  'Client review',
  'Revision requested',
  'Revision in production',
  'Approved',
  'Ready for delivery',
  'Delivered',
  'Completed',
  'Cancelled',
  // Legacy stages kept compatible with existing records
  'New Request',
  'Brief Approved',
  'In Production',
  'Internal QA',
  'Client Review',
  'Revision Required',
  'Ready for Delivery',
] as const;

export const ALLOWED_PRODUCTION_STAGE_SET = new Set<string>(CANONICAL_PRODUCTION_STAGES);

export const ACTIVE_CAPACITY_STAGE_SET = new Set<string>([
  'Approved for production',
  'Queued',
  'Assigned',
  'In production',
  'Internal review',
  'Revision in production',
  'Ready for delivery',
  'Brief Approved',
  'In Production',
  'Internal QA',
  'Revision Required',
]);

export function validateProductionStage(stage: string): string {
  const clean = stage.trim();
  if (!ALLOWED_PRODUCTION_STAGE_SET.has(clean)) {
    throw new functions.https.HttpsError('invalid-argument', `Unsupported production stage "${clean}".`);
  }
  return clean;
}

export function deriveStatusAndProgressForStage(
  stage: string,
  currentStatus: string,
  currentProgress: number,
): { status: 'Pending' | 'Confirmed' | 'In Progress' | 'Review' | 'Completed' | 'On Hold'; progress: number } {
  const baseProgress = Number.isFinite(currentProgress) ? Math.max(0, Math.min(100, currentProgress)) : 20;
  switch (stage) {
    case 'Delivered':
    case 'Completed':
      return { status: 'Completed', progress: 100 };
    case 'Ready for delivery':
    case 'Ready for Delivery':
    case 'Approved':
      return { status: 'In Progress', progress: Math.max(baseProgress, 95) };
    case 'Client review':
    case 'Client Review':
      return { status: 'Review', progress: Math.max(baseProgress, 85) };
    case 'Internal review':
    case 'Internal QA':
      return { status: 'Review', progress: Math.max(baseProgress, 75) };
    case 'Revision requested':
    case 'Revision Required':
      return { status: 'Review', progress: Math.min(baseProgress, 80) };
    case 'Revision in production':
      return { status: 'In Progress', progress: Math.max(baseProgress, 65) };
    case 'In production':
    case 'In Production':
      return { status: 'In Progress', progress: Math.max(baseProgress, 50) };
    case 'Assigned':
      return { status: 'In Progress', progress: Math.max(baseProgress, 30) };
    case 'Queued':
    case 'Approved for production':
    case 'Brief Approved':
      return { status: 'Confirmed', progress: Math.max(baseProgress, 20) };
    case 'Awaiting approval':
    case 'Brief clarification required':
      return { status: 'Pending', progress: Math.max(baseProgress, 10) };
    case 'Submitted':
    case 'New Request':
      return { status: 'Pending', progress: baseProgress };
    case 'Cancelled':
      return { status: 'On Hold', progress: baseProgress };
    default: {
      const validStatuses = new Set(['Pending', 'Confirmed', 'In Progress', 'Review', 'Completed', 'On Hold']);
      return {
        status: (validStatuses.has(currentStatus) ? currentStatus : 'In Progress') as
          | 'Pending'
          | 'Confirmed'
          | 'In Progress'
          | 'Review'
          | 'Completed'
          | 'On Hold',
        progress: baseProgress,
      };
    }
  }
}

export function evaluateProductionCapacityGate(params: {
  nextStage: string;
  previousStage: string;
  department: 'Artist' | 'Brand';
  activeTotalCount: number;
  activeDepartmentCount: number;
  settings: {
    maxActiveRequests?: number;
    departmentCapacityLimits?: Record<string, number>;
    allowOverrideWithoutApproval?: boolean;
  };
  overrideCapacity?: boolean;
}): { allowed: boolean; reason?: string } {
  const {
    nextStage,
    previousStage,
    department,
    activeTotalCount,
    activeDepartmentCount,
    settings,
    overrideCapacity = false,
  } = params;

  const enteringActive =
    ACTIVE_CAPACITY_STAGE_SET.has(nextStage) && !ACTIVE_CAPACITY_STAGE_SET.has(previousStage);
  if (!enteringActive) {
    return { allowed: true };
  }

  const maxActive = Number(settings.maxActiveRequests ?? 25);
  const deptLimit = Number(settings.departmentCapacityLimits?.[department] ?? maxActive);
  const allowOverride = settings.allowOverrideWithoutApproval !== false;

  if (Number.isFinite(maxActive) && maxActive > 0 && activeTotalCount >= maxActive && !(allowOverride && overrideCapacity)) {
    return {
      allowed: false,
      reason: `Active production queue reached capacity (${activeTotalCount}/${maxActive}). Enable override or complete active jobs before activating another request.`,
    };
  }
  if (Number.isFinite(deptLimit) && deptLimit > 0 && activeDepartmentCount >= deptLimit && !(allowOverride && overrideCapacity)) {
    return {
      allowed: false,
      reason: `${department} department production queue reached capacity (${activeDepartmentCount}/${deptLimit}).`,
    };
  }
  return { allowed: true };
}

export function sanitizeCapacitySettingsPayload(data: Record<string, unknown>, nowIso: string) {
  const maxActiveRaw = Number(data?.maxActiveRequests ?? 25);
  const acceptedRaw = Number(data?.requestsAcceptedPerPeriod ?? 10);
  const priorityRaw = Number(data?.priorityCapacityLimit ?? 5);
  const turnaroundRaw = Number(data?.defaultTurnaroundDays ?? 5);

  const rawDeptLimits =
    data?.departmentCapacityLimits && typeof data.departmentCapacityLimits === 'object'
      ? (data.departmentCapacityLimits as Record<string, unknown>)
      : {};
  const artistLimitRaw = Number(rawDeptLimits.Artist ?? 15);
  const brandLimitRaw = Number(rawDeptLimits.Brand ?? 10);

  return {
    maxActiveRequests: Number.isFinite(maxActiveRaw) ? Math.max(1, Math.min(500, Math.floor(maxActiveRaw))) : 25,
    requestsAcceptedPerPeriod: Number.isFinite(acceptedRaw) ? Math.max(1, Math.min(500, Math.floor(acceptedRaw))) : 10,
    priorityCapacityLimit: Number.isFinite(priorityRaw) ? Math.max(1, Math.min(200, Math.floor(priorityRaw))) : 5,
    departmentCapacityLimits: {
      Artist: Number.isFinite(artistLimitRaw) ? Math.max(1, Math.min(500, Math.floor(artistLimitRaw))) : 15,
      Brand: Number.isFinite(brandLimitRaw) ? Math.max(1, Math.min(500, Math.floor(brandLimitRaw))) : 10,
    },
    defaultTurnaroundDays: Number.isFinite(turnaroundRaw) ? Math.max(1, Math.min(90, Math.floor(turnaroundRaw))) : 5,
    allowOverrideWithoutApproval: Boolean(data?.allowOverrideWithoutApproval),
    updatedAt: nowIso,
  };
}

export interface ScaleProductionDependencies {
  db: admin.firestore.Firestore;
  assertActiveAdmin: (uid: string, deniedMessage?: string) => Promise<void>;
  isSuspendedProfileStatus: (status: unknown) => boolean;
  requireText: (val: unknown, label: string, maxLen: number) => string;
  requireSafeDocId: (id: unknown, label: string) => string;
  notifyUser: (
    uid: string,
    eventKey: string,
    title: string,
    message: string,
    type: string,
    projectId?: string,
    entityId?: string,
    dueDate?: string,
  ) => Promise<void>;
  notifyAdmins?: (
    eventKey: string,
    title: string,
    message: string,
    type: string,
    projectId?: string,
    entityId?: string,
  ) => Promise<void>;
}

export function createScaleProductionFunctions(deps: ScaleProductionDependencies) {
  const { db, assertActiveAdmin, isSuspendedProfileStatus, requireText, requireSafeDocId, notifyUser, notifyAdmins } = deps;

  const adminUpdateProjectWorkflowStage = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
      throw new functions.https.HttpsError('unauthenticated', 'Authentication required.');
    }
    const adminUid = context.auth.uid;
    await assertActiveAdmin(adminUid);
    const projectId = requireSafeDocId(data?.projectId, 'Project ID');
    const newStage = validateProductionStage(requireText(data?.stage, 'Production stage', 80));
    const internalNotes = typeof data?.internalNotes === 'string' ? data.internalNotes.trim().slice(0, 2000) : '';
    const overrideCapacity = Boolean(data?.overrideCapacity);

    const projectRef = db.collection('clientProjects').doc(projectId);
    const projectSnap = await projectRef.get();
    if (!projectSnap.exists) {
      throw new functions.https.HttpsError('not-found', 'Production project not found.');
    }

    const projectData = projectSnap.data() || {};
    const previousStage = String(projectData.stage || 'Submitted');
    const department: 'Artist' | 'Brand' = String(projectData.department || 'Brand') === 'Artist' ? 'Artist' : 'Brand';

    if (ACTIVE_CAPACITY_STAGE_SET.has(newStage) && !ACTIVE_CAPACITY_STAGE_SET.has(previousStage)) {
      const [capSnap, activeSnap] = await Promise.all([
        db.collection('settings').doc('productionCapacity').get(),
        db.collection('clientProjects').where('status', 'in', ['Confirmed', 'In Progress', 'Review']).get(),
      ]);
      const capData = capSnap.exists ? (capSnap.data() || {}) : {};
      const activeTotalCount = activeSnap.docs.filter(d => d.id !== projectId && ACTIVE_CAPACITY_STAGE_SET.has(String(d.get('stage') || ''))).length;
      const activeDepartmentCount = activeSnap.docs.filter(
        d =>
          d.id !== projectId &&
          ACTIVE_CAPACITY_STAGE_SET.has(String(d.get('stage') || '')) &&
          (String(d.get('department') || 'Brand') === department),
      ).length;
      const gate = evaluateProductionCapacityGate({
        nextStage: newStage,
        previousStage,
        department,
        activeTotalCount,
        activeDepartmentCount,
        settings: {
          maxActiveRequests: Number(capData.maxActiveRequests ?? 25),
          departmentCapacityLimits:
            capData.departmentCapacityLimits && typeof capData.departmentCapacityLimits === 'object'
              ? (capData.departmentCapacityLimits as Record<string, number>)
              : undefined,
          allowOverrideWithoutApproval: capData.allowOverrideWithoutApproval !== false,
        },
        overrideCapacity,
      });
      if (!gate.allowed) {
        throw new functions.https.HttpsError('failed-precondition', gate.reason || 'Production capacity limit reached.');
      }
    }

    const clientUid = String(projectData.clientUid || '');
    const nowIso = new Date().toISOString();

    const historyEntry = {
      authorUid: adminUid,
      authorName: String(context.auth.token?.name || 'Platform Admin'),
      authorRole: 'Admin' as const,
      message: `Stage transitioned to "${newStage}"${internalNotes ? ` — Note: ${internalNotes}` : ''}`,
      createdAt: nowIso,
    };

    const existingHistory = Array.isArray(projectData.requestHistory) ? projectData.requestHistory : [];
    const { status, progress } = deriveStatusAndProgressForStage(
      newStage,
      String(projectData.status || 'Pending'),
      Number(projectData.progress ?? 20),
    );

    const activityId = `act_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const batch = db.batch();
    batch.update(projectRef, {
      stage: newStage,
      status,
      progress,
      ...(newStage === 'Delivered' || newStage === 'Completed' ? { deliveredAt: nowIso } : {}),
      updatedAt: nowIso,
      requestHistory: [...existingHistory, historyEntry].slice(-100),
    });
    batch.set(projectRef.collection('activity').doc(activityId), {
      id: activityId,
      projectId,
      actorUid: adminUid,
      actorName: String(context.auth.token?.name || 'Platform Admin'),
      action: 'Workflow stage updated',
      details: `Moved stage from "${previousStage}" to "${newStage}"${internalNotes ? ` (${internalNotes})` : ''}.`,
      clientVisible: newStage !== 'Internal review' && newStage !== 'Internal QA',
      createdAt: nowIso,
    });
    batch.create(db.collection('adminAuditLogs').doc(), {
      actorUid: adminUid,
      actorName: String(context.auth.token?.name || adminUid),
      action: 'update_production_stage',
      target: `clientProjects/${projectId}`,
      details: JSON.stringify({ fromStage: previousStage, toStage: newStage, status, progress }),
      createdAt: nowIso,
    });
    await batch.commit();

    if (clientUid) {
      await notifyUser(
        clientUid,
        `proj_stage_${projectId}_${Date.now()}`,
        'Project Stage Updated',
        `Your project "${projectData.title || 'Production Request'}" has advanced to stage: ${newStage}.`,
        'project_update',
        projectId,
      );
    }

    return { success: true, projectId, stage: newStage, status, progress };
  });

  const adminUpdateProjectAssignment = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
      throw new functions.https.HttpsError('unauthenticated', 'Authentication required.');
    }
    const adminUid = context.auth.uid;
    await assertActiveAdmin(adminUid);
    const projectId = requireSafeDocId(data?.projectId, 'Project ID');
    const assignedTo = requireText(data?.assignedTo, 'Assignee name', 160);
    const rawAssignedUid = typeof data?.assignedToUid === 'string' ? data.assignedToUid.trim() : '';
    const assignedToUid = rawAssignedUid ? requireSafeDocId(rawAssignedUid, 'Assignee UID') : '';
    const rawDept = typeof data?.department === 'string' ? data.department.trim() : '';
    if (rawDept && rawDept !== 'Artist' && rawDept !== 'Brand') {
      throw new functions.https.HttpsError('invalid-argument', 'Department must be Artist or Brand.');
    }

    const projectRef = db.collection('clientProjects').doc(projectId);
    const [projectSnap, assigneeAdminSnap, assigneeUserSnap] = await Promise.all([
      projectRef.get(),
      assignedToUid ? db.collection('admins').doc(assignedToUid).get() : Promise.resolve(null),
      assignedToUid ? db.collection('users').doc(assignedToUid).get() : Promise.resolve(null),
    ]);
    if (!projectSnap.exists) {
      throw new functions.https.HttpsError('not-found', 'Production project not found.');
    }
    if (assignedToUid && !assigneeAdminSnap?.exists && !assigneeUserSnap?.exists) {
      throw new functions.https.HttpsError('failed-precondition', 'Assigned producer account could not be verified.');
    }

    const nowIso = new Date().toISOString();
    const activityId = `act_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const batch = db.batch();
    batch.update(projectRef, {
      assignedTo,
      assignedToUid,
      ...(rawDept ? { department: rawDept } : {}),
      updatedAt: nowIso,
    });
    batch.set(
      projectRef.collection('admin').doc('details'),
      {
        assignedTo,
        assignedToUid,
        leadProducer: assignedTo,
      },
      { merge: true },
    );
    batch.set(projectRef.collection('activity').doc(activityId), {
      id: activityId,
      projectId,
      actorUid: adminUid,
      actorName: String(context.auth.token?.name || 'Platform Admin'),
      action: 'Producer assignment updated',
      details: `Assigned production ownership to ${assignedTo}.`,
      clientVisible: false,
      createdAt: nowIso,
    });
    batch.create(db.collection('adminAuditLogs').doc(), {
      actorUid: adminUid,
      actorName: String(context.auth.token?.name || adminUid),
      action: 'update_project_assignment',
      target: `clientProjects/${projectId}`,
      details: JSON.stringify({ assignedTo, assignedToUid, department: rawDept || undefined }),
      createdAt: nowIso,
    });
    await batch.commit();

    if (assignedToUid) {
      await notifyUser(
        assignedToUid,
        `proj_assign_${projectId}_${assignedToUid}_${Date.now()}`,
        'Production Project Assigned',
        `You have been assigned to "${String(projectSnap.get('title') || 'Production Request')}".`,
        'project_update',
        projectId,
      );
    }

    return { success: true, projectId, assignedTo, assignedToUid };
  });

  const adminRecordProjectQC = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
      throw new functions.https.HttpsError('unauthenticated', 'Authentication required.');
    }
    const adminUid = context.auth.uid;
    await assertActiveAdmin(adminUid);
    const projectId = requireSafeDocId(data?.projectId, 'Project ID');
    const passed = Boolean(data?.passed);
    const rejectionReason = typeof data?.rejectionReason === 'string' ? data.rejectionReason.trim().slice(0, 1000) : '';
    const internalNotes = typeof data?.internalNotes === 'string' ? data.internalNotes.trim().slice(0, 2000) : '';

    const projectRef = db.collection('clientProjects').doc(projectId);
    const projectSnap = await projectRef.get();
    if (!projectSnap.exists) {
      throw new functions.https.HttpsError('not-found', 'Production project not found.');
    }

    const projectData = projectSnap.data() || {};
    const qcId = `qc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const nowIso = new Date().toISOString();

    const qcRecord = {
      id: qcId,
      projectId,
      briefCompliance: Boolean(data?.briefCompliance),
      spellingVerified: Boolean(data?.spellingVerified),
      customerIdentityVerified: Boolean(data?.customerIdentityVerified),
      brandColorsVerified: Boolean(data?.brandColorsVerified),
      logoUsageVerified: Boolean(data?.logoUsageVerified),
      dimensionsVerified: Boolean(data?.dimensionsVerified),
      fileFormatVerified: Boolean(data?.fileFormatVerified),
      visualQualityVerified: Boolean(data?.visualQualityVerified),
      completenessVerified: Boolean(data?.completenessVerified),
      specificationsVerified: Boolean(data?.specificationsVerified),
      reviewerUid: adminUid,
      reviewerName: String(context.auth.token?.name || 'Platform QA Reviewer'),
      reviewedAt: nowIso,
      passed,
      rejectionReason: !passed && !rejectionReason ? 'Returned for internal corrections during QA review.' : rejectionReason,
      internalNotes,
    };

    const nextStage = passed ? 'Ready for delivery' : 'Revision requested';
    const { status, progress } = deriveStatusAndProgressForStage(
      nextStage,
      String(projectData.status || 'Review'),
      Number(projectData.progress ?? 75),
    );

    const activityId = `act_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const batch = db.batch();
    batch.set(projectRef.collection('qcReviews').doc(qcId), qcRecord);
    batch.update(projectRef, {
      stage: nextStage,
      status,
      progress,
      updatedAt: nowIso,
    });
    batch.set(projectRef.collection('activity').doc(activityId), {
      id: activityId,
      projectId,
      actorUid: adminUid,
      actorName: String(context.auth.token?.name || 'Platform QA Reviewer'),
      action: passed ? 'Internal QC passed' : 'Internal QC requested revisions',
      details: passed
        ? 'Quality Control checks passed; deliverable is ready for delivery.'
        : `QC failed: ${qcRecord.rejectionReason}`,
      clientVisible: false,
      createdAt: nowIso,
    });
    batch.create(db.collection('adminAuditLogs').doc(), {
      actorUid: adminUid,
      actorName: String(context.auth.token?.name || adminUid),
      action: 'record_project_qc',
      target: `clientProjects/${projectId}/qcReviews/${qcId}`,
      details: JSON.stringify({ passed, nextStage, rejectionReason: qcRecord.rejectionReason || undefined }),
      createdAt: nowIso,
    });
    await batch.commit();

    return { success: true, qcId, passed, stage: nextStage, status, progress };
  });

  const clientSubmitProjectRevision = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
      throw new functions.https.HttpsError('unauthenticated', 'Authentication required.');
    }
    const uid = context.auth.uid;
    const projectId = requireSafeDocId(data?.projectId, 'Project ID');
    const instructions = requireText(data?.instructions, 'Revision instructions', 3000);
    const rawDeliverableId = typeof data?.deliverableId === 'string' ? data.deliverableId.trim() : '';
    const deliverableId = rawDeliverableId ? requireSafeDocId(rawDeliverableId, 'Deliverable ID') : '';

    const projectRef = db.collection('clientProjects').doc(projectId);
    const [profileSnap, projectSnap, delivSnap] = await Promise.all([
      db.collection('clientProfiles').doc(uid).get(),
      projectRef.get(),
      deliverableId ? projectRef.collection('deliverables').doc(deliverableId).get() : Promise.resolve(null),
    ]);

    if (!profileSnap.exists || profileSnap.get('onboardingComplete') !== true || isSuspendedProfileStatus(profileSnap.get('status'))) {
      throw new functions.https.HttpsError('permission-denied', 'Active completed client account required.');
    }
    if (!projectSnap.exists) {
      throw new functions.https.HttpsError('not-found', 'Project not found.');
    }

    const projectData = projectSnap.data() || {};
    if (projectData.clientUid !== uid) {
      throw new functions.https.HttpsError('permission-denied', 'You do not own this project.');
    }

    if (typeof projectData.workspaceId === 'string' && projectData.workspaceId) {
      const wsSnap = await db.collection('workspaces').doc(projectData.workspaceId).get();
      const wsStatus = String(wsSnap.get('status') || '');
      if (!wsSnap.exists || wsSnap.get('ownerId') !== uid || !['Active', 'Onboarding'].includes(wsStatus)) {
        throw new functions.https.HttpsError('failed-precondition', 'Active workspace membership is required to submit revisions.');
      }
    }

    if (deliverableId && (!delivSnap || !delivSnap.exists || delivSnap.get('clientUid') !== uid)) {
      throw new functions.https.HttpsError('not-found', 'Deliverable not found for revision.');
    }

    const nowIso = new Date().toISOString();
    const revisionId = `rev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const revisionItem = {
      id: revisionId,
      projectId,
      ...(deliverableId ? { deliverableId } : {}),
      clientUid: uid,
      feedback: instructions,
      instructions,
      status: 'Submitted',
      submittedAt: nowIso,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const existingHistory = Array.isArray(projectData.requestHistory) ? projectData.requestHistory : [];
    const activityId = `act_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const batch = db.batch();
    batch.set(projectRef.collection('revisionRequests').doc(revisionId), revisionItem);
    batch.update(projectRef, {
      stage: 'Revision requested',
      status: 'Review',
      updatedAt: nowIso,
      requestHistory: [
        ...existingHistory,
        {
          authorUid: uid,
          authorName: String(profileSnap.get('displayName') || 'Client'),
          authorRole: 'Client',
          message: `Revision requested: ${instructions}`,
          createdAt: nowIso,
        },
      ].slice(-100),
    });
    batch.set(projectRef.collection('activity').doc(activityId), {
      id: activityId,
      projectId,
      actorUid: uid,
      actorName: String(profileSnap.get('displayName') || 'Client'),
      action: 'Client requested revision',
      details: instructions.slice(0, 1000),
      clientVisible: true,
      createdAt: nowIso,
    });
    await batch.commit();

    if (notifyAdmins) {
      await notifyAdmins(
        `proj_rev_${projectId}_${revisionId}`,
        'Client Revision Requested',
        `${String(profileSnap.get('displayName') || 'Client')} submitted revision notes for "${String(projectData.title || projectId)}".`,
        'revision_requested',
        projectId,
        revisionId,
      );
    }

    return { success: true, revisionId };
  });

  const adminUpdateCapacitySettings = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
      throw new functions.https.HttpsError('unauthenticated', 'Authentication required.');
    }
    const adminUid = context.auth.uid;
    await assertActiveAdmin(adminUid);

    const settingsRef = db.collection('settings').doc('productionCapacity');
    const nowIso = new Date().toISOString();
    const payload = sanitizeCapacitySettingsPayload((data && typeof data === 'object' ? data : {}) as Record<string, unknown>, nowIso);

    const batch = db.batch();
    batch.set(settingsRef, payload, { merge: true });
    batch.create(db.collection('adminAuditLogs').doc(), {
      actorUid: adminUid,
      actorName: String(context.auth.token?.name || adminUid),
      action: 'update_production_capacity_settings',
      target: 'settings/productionCapacity',
      details: JSON.stringify(payload),
      createdAt: nowIso,
    });
    await batch.commit();

    return { success: true, settings: payload };
  });

  return {
    adminUpdateProjectWorkflowStage,
    adminUpdateProjectAssignment,
    adminRecordProjectQC,
    clientSubmitProjectRevision,
    adminUpdateCapacitySettings,
  };
}
