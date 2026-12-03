import React, { useMemo, useState } from 'react';
import {
  Activity,
  Archive,
  ArrowRight,
  CheckCircle2,
  Download,
  ExternalLink,
  FileCheck2,
  FolderKanban,
  Inbox,
  Paperclip,
  Plus,
  Send,
} from 'lucide-react';
import type {
  ClientProject,
  ProductionActivity,
  ProductionDeliverable,
  ProductionRevisionRequest,
  ProductionTask,
  RequestAttachment,
} from '../../types';
import type { ClientTab, MyWorkSubTab, ProductionRequestPrefill } from '../../lib/clientOS';

const STAGE_ORDER = [
  'New Request',
  'Brief Approved',
  'In Production',
  'Internal QA',
  'Client Review',
  'Revision Required',
  'Ready for Delivery',
  'Delivered',
];

export interface MyWorkViewProps {
  subTab: MyWorkSubTab;
  onChangeSubTab: (tab: MyWorkSubTab) => void;
  uid: string;
  projects: ClientProject[];
  tasks: ProductionTask[];
  deliverables: ProductionDeliverable[];
  revisions: ProductionRevisionRequest[];
  activities: ProductionActivity[];
  loading: boolean;
  archivedProjectIds: string[];
  deliverableStatusFilter: 'all' | 'awaiting' | 'approved' | 'revisions';
  onDeliverableStatusFilterChange: (filter: 'all' | 'awaiting' | 'approved' | 'revisions') => void;
  onToggleArchiveProject: (projectId: string) => void;
  onSelectProject: (project: ClientProject) => void;
  onOpenRequestModal: (prefill?: Partial<ProductionRequestPrefill>) => void;
  onDownloadRequestAttachment: (attachment: RequestAttachment) => Promise<void>;
  onReplyToRequest: (project: ClientProject, message: string) => Promise<boolean>;
  onReviewDeliverable: (
    deliverable: ProductionDeliverable,
    action: 'approve' | 'reject' | 'revision',
    feedback: string,
  ) => Promise<boolean>;
  onNavigateTab: (tab: ClientTab) => void;
}

export const MyWorkView: React.FC<MyWorkViewProps> = ({
  subTab,
  onChangeSubTab,
  uid,
  projects,
  tasks,
  deliverables,
  revisions,
  activities,
  loading,
  archivedProjectIds,
  deliverableStatusFilter,
  onDeliverableStatusFilterChange,
  onToggleArchiveProject,
  onSelectProject,
  onOpenRequestModal,
  onDownloadRequestAttachment,
  onReplyToRequest,
  onReviewDeliverable,
  onNavigateTab,
}) => {
  const [requestStatusFilter, setRequestStatusFilter] = useState<
    'all' | 'pending' | 'clarification' | 'accepted' | 'rejected'
  >('all');
  const [projectStageFilter, setProjectStageFilter] = useState<
    'all' | 'production' | 'review' | 'delivered' | 'archived'
  >('all');
  const [updatesFilter, setUpdatesFilter] = useState<'all' | 'activity' | 'revisions' | 'files'>('all');

  const [requestReplyByProject, setRequestReplyByProject] = useState<Record<string, string>>({});
  const [replySubmittingId, setReplySubmittingId] = useState('');
  const [feedbackByDeliverable, setFeedbackByDeliverable] = useState<Record<string, string>>({});
  const [reviewSubmittingId, setReviewSubmittingId] = useState('');

  const projectById = useMemo(() => new Map(projects.map(p => [p.id, p])), [projects]);

  const clarificationRequests = useMemo(
    () => projects.filter(p => p.requestStatus === 'Clarification Requested'),
    [projects],
  );
  const openRequests = useMemo(
    () =>
      projects.filter(
        p => p.requestStatus === 'Pending' || p.requestStatus === 'Clarification Requested' || p.stage === 'New Request',
      ),
    [projects],
  );
  const activeProjects = useMemo(
    () =>
      projects.filter(
        p => !archivedProjectIds.includes(p.id) && p.stage !== 'Delivered' && p.requestStatus !== 'Rejected',
      ),
    [projects, archivedProjectIds],
  );
  const completedProjects = useMemo(
    () => projects.filter(p => p.stage === 'Delivered'),
    [projects],
  );
  const awaitingDeliverables = useMemo(
    () =>
      deliverables.filter(
        d => d.reviewStatus === 'Awaiting Review' || d.reviewStatus === 'Revised - Awaiting Review',
      ),
    [deliverables],
  );
  const approvedDeliverables = useMemo(
    () => deliverables.filter(d => d.reviewStatus === 'Approved'),
    [deliverables],
  );
  const filteredDeliverables = useMemo(
    () =>
      deliverables.filter(deliverable => {
        if (deliverableStatusFilter === 'awaiting') {
          return (
            deliverable.reviewStatus === 'Awaiting Review' ||
            deliverable.reviewStatus === 'Revised - Awaiting Review'
          );
        }
        if (deliverableStatusFilter === 'approved') {
          return deliverable.reviewStatus === 'Approved';
        }
        if (deliverableStatusFilter === 'revisions') {
          return (
            deliverable.reviewStatus === 'Revision Requested' ||
            deliverable.reviewStatus === 'Revision In Progress' ||
            deliverable.reviewStatus === 'Rejected'
          );
        }
        return true;
      }),
    [deliverables, deliverableStatusFilter],
  );

  const requestsByProject = useMemo(() => {
    const grouped = new Map<string, ProductionRevisionRequest[]>();
    for (const revision of [...revisions].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))) {
      const current = grouped.get(revision.projectId) || [];
      current.push(revision);
      grouped.set(revision.projectId, current);
    }
    return grouped;
  }, [revisions]);

  const filteredRequests = useMemo(
    () =>
      [...projects]
        .sort((a, b) => (b.updatedAt || b.createdAt || '').localeCompare(a.updatedAt || a.createdAt || ''))
        .filter(project => {
          if (requestStatusFilter === 'pending') return project.requestStatus === 'Pending';
          if (requestStatusFilter === 'clarification') return project.requestStatus === 'Clarification Requested';
          if (requestStatusFilter === 'accepted') return project.requestStatus === 'Accepted';
          if (requestStatusFilter === 'rejected') return project.requestStatus === 'Rejected';
          return true;
        }),
    [projects, requestStatusFilter],
  );

  const recentActivity = useMemo(
    () => [...activities].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [activities],
  );
  const recentRevisions = useMemo(
    () => [...revisions].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)),
    [revisions],
  );

  const briefAttachmentsList = useMemo(() => {
    const list: Array<{ project: ClientProject; attachment: RequestAttachment }> = [];
    for (const project of projects) {
      if (
        (project.requestAttachmentsOwnerUid === uid || project.clientUid === uid) &&
        Array.isArray(project.requestAttachments)
      ) {
        for (const attachment of project.requestAttachments) {
          list.push({ project, attachment });
        }
      }
    }
    return list;
  }, [projects, uid]);

  const handleReplySubmit = async (project: ClientProject) => {
    const msg = (requestReplyByProject[project.id] || '').trim();
    if (!msg) return;
    setReplySubmittingId(project.id);
    const ok = await onReplyToRequest(project, msg);
    if (ok) {
      setRequestReplyByProject(prev => ({ ...prev, [project.id]: '' }));
    }
    setReplySubmittingId('');
  };

  const handleReviewSubmit = async (
    deliverable: ProductionDeliverable,
    action: 'approve' | 'reject' | 'revision',
  ) => {
    const feedback = (feedbackByDeliverable[deliverable.id] || '').trim();
    setReviewSubmittingId(deliverable.id);
    const ok = await onReviewDeliverable(deliverable, action, feedback);
    if (ok) {
      setFeedbackByDeliverable(prev => ({ ...prev, [deliverable.id]: '' }));
    }
    setReviewSubmittingId('');
  };

  const tabs: Array<{ id: MyWorkSubTab; label: string; count?: number; highlight?: boolean }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'requests', label: 'Requests', count: openRequests.length, highlight: clarificationRequests.length > 0 },
    { id: 'projects', label: 'Active Projects', count: activeProjects.length },
    {
      id: 'deliverables',
      label: 'Deliverables & Reviews',
      count: awaitingDeliverables.length > 0 ? awaitingDeliverables.length : deliverables.length,
      highlight: awaitingDeliverables.length > 0,
    },
    { id: 'updates', label: 'Updates & Files' },
  ];

  return (
    <div className="space-y-6">
      {/* Unified Sub-navigation & Primary CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E1E1E] pb-3">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="My Work sections">
          {tabs.map(tab => {
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeSubTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-[2px] border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'border-[#3A3A3A] bg-white text-black font-semibold'
                    : 'border-[#202020] bg-[#0B0B0B] text-neutral-400 hover:border-[#333] hover:text-white'
                }`}
              >
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && tab.count > 0 && (
                  <span
                    className={`font-mono text-[10px] tabular-nums ${
                      active
                        ? 'text-neutral-700 font-bold'
                        : tab.highlight
                          ? 'text-[#FF1E1E] font-bold'
                          : 'text-neutral-500'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onOpenRequestModal()}
          className="inline-flex items-center gap-1.5 rounded-[2px] bg-[#FF1E1E] px-4 py-2 text-[11px] font-mono uppercase tracking-[0.14em] font-semibold text-white hover:bg-red-600 whitespace-nowrap shrink-0 transition-colors"
        >
          <Plus size={14} />
          <span>New Creative Request</span>
        </button>
      </div>

      {loading ? (
        <p className="py-12 text-center text-sm text-neutral-400">Loading your production work…</p>
      ) : subTab === 'overview' ? (
        <div className="space-y-6">
          {/* Action Required Items */}
          {(clarificationRequests.length > 0 || awaitingDeliverables.length > 0) && (
            <section className="space-y-3">
              <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#FF1E1E]">Needs Your Attention</p>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 min-w-0">
                {clarificationRequests.map(req => (
                  <div
                    key={req.id}
                    className="min-w-0 rounded-[2px] border border-amber-500/40 border-l-2 border-l-amber-400 bg-amber-950/15 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-mono uppercase text-amber-300">Clarification Requested</p>
                      <p className="mt-0.5 text-sm font-bold text-white truncate">{req.title}</p>
                      {req.adminMessage && (
                        <p className="mt-0.5 text-xs text-neutral-300 line-clamp-1">{req.adminMessage}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onChangeSubTab('requests')}
                      className="rounded-[2px] bg-[#FF1E1E] px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0 self-start sm:self-center hover:bg-red-600"
                    >
                      Reply
                    </button>
                  </div>
                ))}
                {awaitingDeliverables.map(del => (
                  <div
                    key={del.id}
                    className="min-w-0 rounded-[2px] border border-[#FF1E1E]/40 border-l-2 border-l-[#FF1E1E] bg-[#140A0A] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-mono uppercase text-[#FF1E1E]">Deliverable Ready for Review</p>
                      <p className="mt-0.5 text-sm font-bold text-white truncate">{del.title}</p>
                      <p className="mt-0.5 text-xs text-neutral-400 truncate">
                        {projectById.get(del.projectId)?.title || 'Production deliverable'} · v{del.currentVersion || 1}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onDeliverableStatusFilterChange('awaiting');
                        onChangeSubTab('deliverables');
                      }}
                      className="rounded-[2px] bg-[#FF1E1E] px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0 self-start sm:self-center hover:bg-red-600"
                    >
                      Review
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Active & Completed Production Projects */}
          <section className="rounded-[2px] border border-[#222222] bg-[#0B0B0B] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1A1A1A] pb-3">
              <div>
                <h3 className="text-sm font-bold text-white">Active &amp; Recent Projects</h3>
                <p className="text-xs text-neutral-500">
                  {activeProjects.length} active · {completedProjects.length} completed · {approvedDeliverables.length} approved final(s)
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => onChangeSubTab('projects')}
                  className="text-neutral-300 hover:text-white font-medium"
                >
                  All projects →
                </button>
              </div>
            </div>

            {projects.length === 0 ? (
              <div className="border border-dashed border-[#2A2A2A] p-8 text-center space-y-3">
                <FolderKanban size={24} className="mx-auto text-neutral-600" />
                <p className="text-sm text-neutral-300">No production work started yet.</p>
                <p className="text-xs text-neutral-500 max-w-md mx-auto">
                  Submit a creative request to kick off custom design, release artwork, or brand production with KeedoHub.
                </p>
                <div className="flex flex-wrap justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onOpenRequestModal()}
                    className="inline-flex items-center gap-1.5 bg-[#FF1E1E] px-4 py-2 text-xs font-semibold text-white hover:bg-red-600"
                  >
                    <Plus size={13} />
                    <span>Submit First Request</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('creative-hub')}
                    className="border border-[#333] bg-[#141414] px-4 py-2 text-xs font-medium text-neutral-200 hover:text-white"
                  >
                    Browse Creative Department
                  </button>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-[#181818] border border-[#181818]">
                {projects.slice(0, 6).map(project => (
                  <div key={project.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#111] transition-colors">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectProject(project)}
                          className="text-sm font-bold text-white hover:text-[#FF1E1E] text-left truncate"
                        >
                          {project.title}
                        </button>
                        <span className="text-[11px] font-mono text-neutral-400">
                          {project.stage || project.status}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-500 font-mono tabular-nums">
                        {project.category} · Target delivery: {project.expectedDeliveryDate || 'TBC'} · {project.progress || 0}%
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onSelectProject(project)}
                        className="inline-flex items-center gap-1 border border-[#2C2C2C] bg-[#141414] px-3 py-1.5 text-xs text-neutral-200 hover:border-[#FF1E1E] hover:text-white whitespace-nowrap"
                      >
                        <ExternalLink size={12} />
                        <span>Inspect</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Latest Updates & Approved Finals Quick Links */}
          <div className="grid gap-5 lg:grid-cols-2">
            <section className="border border-[#222] bg-[#0B0B0B] p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-[#1A1A1A] pb-2.5">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <FileCheck2 size={15} className="text-[#FF1E1E]" />
                  <span>Approved Finals</span>
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    onDeliverableStatusFilterChange('approved');
                    onChangeSubTab('deliverables');
                  }}
                  className="text-xs text-neutral-400 hover:text-white"
                >
                  View all ({approvedDeliverables.length})
                </button>
              </div>
              {approvedDeliverables.length === 0 ? (
                <p className="text-xs text-neutral-500 py-2">
                  Once you approve published deliverables, final production files stay organized here.
                </p>
              ) : (
                <div className="space-y-2">
                  {approvedDeliverables.slice(0, 4).map(del => (
                    <div
                      key={del.id}
                      className="flex items-center justify-between gap-2 border border-[#1E1E1E] bg-[#111] px-3 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-white truncate">{del.title}</p>
                        <p className="text-[11px] font-mono text-emerald-400">
                          v{del.currentVersion || 1} · Approved
                        </p>
                      </div>
                      {del.fileUrl ? (
                        <a
                          href={del.fileUrl}
                          download={del.fileName}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-emerald-300 hover:text-white shrink-0"
                        >
                          <Download size={12} />
                          <span>Download</span>
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onChangeSubTab('deliverables')}
                          className="text-neutral-300 hover:text-white shrink-0"
                        >
                          Open
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="border border-[#222] bg-[#0B0B0B] p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-[#1A1A1A] pb-2.5">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Activity size={15} className="text-[#FF1E1E]" />
                  <span>Recent Production Updates</span>
                </h3>
                <button
                  type="button"
                  onClick={() => onChangeSubTab('updates')}
                  className="text-xs text-neutral-400 hover:text-white"
                >
                  Full feed
                </button>
              </div>
              {recentActivity.length === 0 && recentRevisions.length === 0 ? (
                <p className="text-xs text-neutral-500 py-2">No production updates recorded yet.</p>
              ) : (
                <div className="space-y-2">
                  {recentActivity.slice(0, 4).map(item => (
                    <div key={item.id} className="border border-[#1E1E1E] bg-[#111] px-3 py-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-white truncate">{item.action}</p>
                        <span className="font-mono text-[10px] text-neutral-500 tabular-nums shrink-0">
                          {new Date(item.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="mt-0.5 text-neutral-400 line-clamp-1">{item.details}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      ) : subTab === 'requests' ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1A1A1A] pb-3">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'all' as const, label: 'All Requests', count: projects.length },
                { id: 'pending' as const, label: 'Pending Review', count: projects.filter(p => p.requestStatus === 'Pending').length },
                {
                  id: 'clarification' as const,
                  label: 'Clarification Needed',
                  count: clarificationRequests.length,
                },
                { id: 'accepted' as const, label: 'Accepted', count: projects.filter(p => p.requestStatus === 'Accepted').length },
                { id: 'rejected' as const, label: 'Declined', count: projects.filter(p => p.requestStatus === 'Rejected').length },
              ].map(filterItem => (
                <button
                  key={filterItem.id}
                  type="button"
                  onClick={() => setRequestStatusFilter(filterItem.id)}
                  className={`px-3 py-1.5 text-xs font-mono tabular-nums whitespace-nowrap shrink-0 transition-colors ${
                    requestStatusFilter === filterItem.id
                      ? 'bg-white text-black font-semibold'
                      : 'border border-[#262626] bg-[#121212] text-neutral-400 hover:text-white'
                  }`}
                >
                  {filterItem.label} ({filterItem.count})
                </button>
              ))}
            </div>
          </div>

          {filteredRequests.length === 0 ? (
            <div className="border border-dashed border-[#2A2A2A] bg-[#0B0B0B] p-8 text-center space-y-3">
              <Inbox size={22} className="mx-auto text-neutral-600" />
              <p className="text-sm text-neutral-400">
                {projects.length === 0 ? 'No creative requests submitted yet.' : 'No requests match this status filter.'}
              </p>
              <button
                type="button"
                onClick={() => onOpenRequestModal()}
                className="inline-flex items-center gap-1.5 bg-[#FF1E1E] px-4 py-2 text-xs font-semibold text-white"
              >
                <Plus size={13} />
                <span>Submit Creative Request</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredRequests.map(project => (
                <article key={project.id} className="border border-[#222222] bg-[#0B0B0B] p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-white">{project.title}</h3>
                        <span
                          className={`border px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider ${
                            project.requestStatus === 'Clarification Requested'
                              ? 'border-amber-500/40 bg-amber-950/30 text-amber-200'
                              : project.requestStatus === 'Accepted'
                                ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300'
                                : project.requestStatus === 'Rejected'
                                  ? 'border-red-500/40 bg-red-950/30 text-red-300'
                                  : 'border-[#333] bg-[#141414] text-neutral-300'
                          }`}
                        >
                          {project.requestStatus || 'Pending'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-mono text-neutral-500 tabular-nums">
                        {project.category} · Target delivery: {project.expectedDeliveryDate || 'TBC'} · Current stage: {project.stage || project.status}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onSelectProject(project)}
                        className="inline-flex items-center gap-1 border border-[#2C2C2C] bg-[#141414] px-3 py-1.5 text-xs font-medium text-white hover:border-[#FF1E1E] whitespace-nowrap transition-colors"
                      >
                        <ExternalLink size={12} />
                        <span>Inspect Project</span>
                      </button>
                    </div>
                  </div>

                  <p className="text-sm text-neutral-300 whitespace-pre-wrap">{project.description}</p>

                  {project.adminMessage && project.requestStatus !== 'Clarification Requested' && (
                    <div className="border border-[#242424] bg-[#121212] p-3 text-xs text-neutral-200">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-500 mb-1">Production Team Feedback</p>
                      <p>{project.adminMessage}</p>
                    </div>
                  )}

                  {(project.requestAttachmentsOwnerUid === uid || project.clientUid === uid) &&
                    project.requestAttachments &&
                    project.requestAttachments.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <span className="text-[11px] font-semibold text-neutral-400">Brief Attachments:</span>
                        {project.requestAttachments.map(attachment => (
                          <button
                            key={attachment.storagePath}
                            type="button"
                            onClick={() => void onDownloadRequestAttachment(attachment)}
                            className="inline-flex items-center gap-1.5 border border-[#333] px-2.5 py-1 text-xs text-neutral-300 hover:text-white hover:border-[#555]"
                          >
                            <Paperclip size={11} />
                            <span>{attachment.fileName}</span>
                          </button>
                        ))}
                      </div>
                    )}

                  {project.requestHistory && project.requestHistory.length > 0 && (
                    <details className="border border-[#222] bg-[#101010] p-3">
                      <summary className="cursor-pointer text-xs font-semibold text-neutral-300">
                        Request conversation · {project.requestHistory.length} message(s)
                      </summary>
                      <ol className="mt-3 space-y-2">
                        {project.requestHistory.map((entry, index) => (
                          <li key={`${entry.createdAt}-${index}`} className="border border-[#242424] bg-[#141414] p-2.5">
                            <p className="text-[10px] font-mono text-neutral-500">
                              {entry.authorName} · {entry.authorRole} · {new Date(entry.createdAt).toLocaleString()}
                            </p>
                            <p className="mt-1 whitespace-pre-wrap text-xs text-neutral-200">{entry.message}</p>
                          </li>
                        ))}
                      </ol>
                    </details>
                  )}

                  {project.requestStatus === 'Clarification Requested' && (
                    <div className="space-y-2 border border-amber-500/30 bg-amber-950/15 p-3">
                      {project.adminMessage && <p className="text-xs font-medium text-amber-100">{project.adminMessage}</p>}
                      <textarea
                        value={requestReplyByProject[project.id] || ''}
                        onChange={event =>
                          setRequestReplyByProject(previous => ({ ...previous, [project.id]: event.target.value }))
                        }
                        maxLength={3000}
                        rows={3}
                        placeholder="Provide the requested clarification details…"
                        className="w-full border border-[#333] bg-[#141414] p-2 text-sm text-white outline-none focus:border-[#FF1E1E]"
                      />
                      <button
                        type="button"
                        disabled={replySubmittingId === project.id || !requestReplyByProject[project.id]?.trim()}
                        onClick={() => void handleReplySubmit(project)}
                        className="inline-flex items-center gap-1.5 bg-[#FF1E1E] px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-50"
                      >
                        <Send size={12} />
                        <span>{replySubmittingId === project.id ? 'Sending…' : 'Send clarification'}</span>
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      ) : subTab === 'projects' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1A1A1A] pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-neutral-500">Filter:</span>
              {[
                {
                  id: 'all' as const,
                  label: 'All projects',
                  count: projects.filter(p => !archivedProjectIds.includes(p.id)).length,
                },
                {
                  id: 'production' as const,
                  label: 'In production',
                  count: projects.filter(
                    p =>
                      !archivedProjectIds.includes(p.id) &&
                      ['Brief Approved', 'In Production', 'Internal QA', 'Revision Required', 'Ready for Delivery'].includes(
                        p.stage || '',
                      ),
                  ).length,
                },
                {
                  id: 'review' as const,
                  label: 'Briefs in review',
                  count: projects.filter(
                    p =>
                      !archivedProjectIds.includes(p.id) &&
                      (p.requestStatus === 'Pending' ||
                        p.requestStatus === 'Clarification Requested' ||
                        p.stage === 'New Request'),
                  ).length,
                },
                {
                  id: 'delivered' as const,
                  label: 'Delivered',
                  count: projects.filter(p => !archivedProjectIds.includes(p.id) && p.stage === 'Delivered').length,
                },
                {
                  id: 'archived' as const,
                  label: 'Archived',
                  count: projects.filter(p => archivedProjectIds.includes(p.id)).length,
                },
              ].map(f => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setProjectStageFilter(f.id)}
                  className={`px-2.5 py-1 text-xs font-mono tabular-nums whitespace-nowrap shrink-0 transition-colors ${
                    projectStageFilter === f.id
                      ? 'border border-[#FF1E1E]/60 bg-[#1B0B0B] text-white font-medium'
                      : 'border border-[#262626] bg-[#121212] text-neutral-400 hover:text-white'
                  }`}
                >
                  {f.label} ({f.count})
                </button>
              ))}
            </div>
          </div>

          {projects.length === 0 ? (
            <div className="border border-[#1A1A1A] bg-[#0B0B0B] p-8 text-center text-sm text-neutral-400">
              No projects are assigned to this workspace yet. Submit a Creative Request to start production.
            </div>
          ) : (
            projects
              .filter(project => {
                const isArchived = archivedProjectIds.includes(project.id);
                if (projectStageFilter === 'archived') return isArchived;
                if (isArchived) return false;
                if (projectStageFilter === 'production') {
                  return [
                    'Brief Approved',
                    'In Production',
                    'Internal QA',
                    'Revision Required',
                    'Ready for Delivery',
                  ].includes(project.stage || '');
                }
                if (projectStageFilter === 'review') {
                  return (
                    project.requestStatus === 'Pending' ||
                    project.requestStatus === 'Clarification Requested' ||
                    project.stage === 'New Request'
                  );
                }
                if (projectStageFilter === 'delivered') {
                  return project.stage === 'Delivered';
                }
                return true;
              })
              .map(project => {
                const projectTasks = tasks.filter(task => task.projectId === project.id);
                const projectRevisions = requestsByProject.get(project.id) || [];
                const projectDeliverables = deliverables.filter(d => d.projectId === project.id);
                const awaitingProjectDeliverables = projectDeliverables.filter(
                  d => d.reviewStatus === 'Awaiting Review' || d.reviewStatus === 'Revised - Awaiting Review',
                ).length;
                const approvedProjectDeliverables = projectDeliverables.filter(
                  d => d.reviewStatus === 'Approved',
                ).length;
                const isArchivedLocally = archivedProjectIds.includes(project.id);
                return (
                  <article key={project.id} className="border border-[#222222] bg-[#0B0B0B] p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-lg font-bold text-white">{project.title}</h3>
                        <p className="mt-1 text-sm text-neutral-400 line-clamp-3">{project.description}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <span className="border border-[#333] px-2.5 py-1 text-xs font-mono text-neutral-200">
                          {project.stage || project.status}
                        </span>
                        <button
                          type="button"
                          onClick={() => onSelectProject(project)}
                          className="inline-flex items-center gap-1 border border-[#333] bg-[#141414] px-2.5 py-1 text-xs text-neutral-200 hover:border-[#FF1E1E] hover:text-white"
                        >
                          <ExternalLink size={12} />
                          <span>Inspect</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleArchiveProject(project.id)}
                          className="inline-flex items-center gap-1 border border-[#262626] bg-[#101010] px-2.5 py-1 text-xs text-neutral-400 hover:border-[#444] hover:text-white"
                          title={isArchivedLocally ? 'Restore from archived view' : 'Archive from main projects view'}
                        >
                          <Archive size={12} />
                          <span>{isArchivedLocally ? 'Restore' : 'Archive'}</span>
                        </button>
                      </div>
                    </div>

                    {project.requestStatus === 'Rejected' && (
                      <div className="mt-3 border border-red-900/60 bg-red-950/20 p-3 text-xs text-red-200">
                        <p className="font-semibold text-red-300">Request Declined</p>
                        <p className="mt-1">
                          {project.adminMessage ||
                            'No specific explanation was provided. Submit an updated brief or contact KeedoHub support.'}
                        </p>
                      </div>
                    )}
                    {project.requestStatus === 'Accepted' && project.adminMessage && (
                      <div className="mt-3 border border-emerald-900/60 bg-emerald-950/20 p-3 text-xs text-emerald-200">
                        <p className="font-semibold text-emerald-300">Production Brief Accepted</p>
                        <p className="mt-1">{project.adminMessage}</p>
                      </div>
                    )}
                    {project.requestStatus === 'Clarification Requested' && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border border-amber-900/50 bg-amber-950/15 p-3 text-xs text-amber-200">
                        <span>Clarification requested: {project.adminMessage || 'Additional details needed.'}</span>
                        <button
                          type="button"
                          onClick={() => onChangeSubTab('requests')}
                          className="bg-[#FF1E1E] px-2.5 py-1 text-xs font-semibold text-white whitespace-nowrap"
                        >
                          Reply in Requests
                        </button>
                      </div>
                    )}

                    <div className="mt-4 flex items-center gap-3">
                      <div className="h-2 flex-1 overflow-hidden bg-[#252525]">
                        <div
                          className="h-full bg-[#FF1E1E]"
                          style={{ width: `${Math.min(100, Math.max(0, project.progress || 0))}%` }}
                        />
                      </div>
                      <span className="text-xs text-neutral-300 font-mono tabular-nums">{project.progress || 0}%</span>
                    </div>
                    <p
                      className={`mt-2 text-xs font-mono tabular-nums ${
                        project.expectedDeliveryDate &&
                        project.expectedDeliveryDate < new Date().toISOString().slice(0, 10) &&
                        project.stage !== 'Delivered'
                          ? 'text-amber-300'
                          : 'text-neutral-500'
                      }`}
                    >
                      Expected delivery: {project.expectedDeliveryDate || 'To be confirmed'}
                      {project.expectedDeliveryDate &&
                      project.expectedDeliveryDate < new Date().toISOString().slice(0, 10) &&
                      project.stage !== 'Delivered'
                        ? ' · Overdue'
                        : ''}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-1">
                      {STAGE_ORDER.map((stage, index) => {
                        const currentIndex = STAGE_ORDER.indexOf(project.stage || 'New Request');
                        const reached = index <= currentIndex;
                        return (
                          <span
                            key={stage}
                            className={`px-2 py-1 text-[10px] font-mono ${
                              reached ? 'bg-red-950/50 text-red-200' : 'bg-[#161616] text-neutral-600'
                            }`}
                          >
                            {stage}
                          </span>
                        );
                      })}
                    </div>

                    {(awaitingProjectDeliverables > 0 || approvedProjectDeliverables > 0) && (
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#1D1D1D] pt-3 text-xs">
                        <span className="font-mono text-neutral-400 tabular-nums">
                          Deliverables: {awaitingProjectDeliverables} awaiting review · {approvedProjectDeliverables} approved final
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {awaitingProjectDeliverables > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                onDeliverableStatusFilterChange('awaiting');
                                onChangeSubTab('deliverables');
                              }}
                              className="bg-[#FF1E1E] px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-600"
                            >
                              Review {awaitingProjectDeliverables} deliverable(s)
                            </button>
                          )}
                          {approvedProjectDeliverables > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                onDeliverableStatusFilterChange('approved');
                                onChangeSubTab('deliverables');
                              }}
                              className="border border-emerald-800/60 bg-emerald-950/30 px-2.5 py-1 text-xs font-medium text-emerald-300 hover:text-white"
                            >
                              View {approvedProjectDeliverables} final file(s)
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {projectTasks.length > 0 && (
                      <div className="mt-4 border-t border-[#222] pt-3">
                        <h4 className="text-xs font-semibold text-neutral-300">Shared tasks</h4>
                        {projectTasks.map(task => {
                          const overdue = Boolean(
                            task.dueDate &&
                              task.dueDate < new Date().toISOString().slice(0, 10) &&
                              task.status !== 'Done',
                          );
                          return (
                            <div key={task.id} className="mt-2 flex justify-between gap-2 text-xs">
                              <span className="text-neutral-300">{task.title}</span>
                              <span className={`font-mono tabular-nums ${overdue ? 'text-amber-300' : 'text-neutral-500'}`}>
                                {task.status}
                                {task.dueDate ? ` · Due ${task.dueDate}` : ''}
                                {overdue ? ' · Overdue' : ''}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                    {projectRevisions.length > 0 && (
                      <p className="mt-3 text-xs text-neutral-500">
                        {projectRevisions.length} revision request(s) · latest: {projectRevisions[0].status}
                      </p>
                    )}
                  </article>
                );
              })
          )}
        </div>
      ) : subTab === 'deliverables' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1A1A1A] pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-neutral-500">View:</span>
              {[
                { id: 'all' as const, label: 'All published', count: deliverables.length },
                { id: 'awaiting' as const, label: 'Awaiting your review', count: awaitingDeliverables.length },
                { id: 'approved' as const, label: 'Approved final outputs', count: approvedDeliverables.length },
                {
                  id: 'revisions' as const,
                  label: 'In revision / Rejected',
                  count: deliverables.filter(
                    d =>
                      d.reviewStatus === 'Revision Requested' ||
                      d.reviewStatus === 'Revision In Progress' ||
                      d.reviewStatus === 'Rejected',
                  ).length,
                },
              ].map(f => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onDeliverableStatusFilterChange(f.id)}
                  className={`px-2.5 py-1 text-xs font-mono tabular-nums whitespace-nowrap shrink-0 transition-colors ${
                    deliverableStatusFilter === f.id
                      ? 'border border-[#FF1E1E]/60 bg-[#1B0B0B] text-white font-medium'
                      : 'border border-[#262626] bg-[#121212] text-neutral-400 hover:text-white'
                  }`}
                >
                  {f.label} ({f.count})
                </button>
              ))}
            </div>
          </div>

          {deliverables.length === 0 ? (
            <p className="text-sm text-neutral-500 py-6">No deliverables have been published for review yet.</p>
          ) : filteredDeliverables.length === 0 ? (
            <div className="border border-[#1A1A1A] bg-[#0B0B0B] p-6 text-center space-y-2">
              <p className="text-sm text-neutral-400">No deliverables match this filter.</p>
              <button
                type="button"
                onClick={() => onDeliverableStatusFilterChange('all')}
                className="border border-[#333] bg-[#141414] px-3 py-1.5 text-xs text-white hover:border-[#555]"
              >
                Show all published deliverables
              </button>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredDeliverables.map(deliverable => {
                const project = projectById.get(deliverable.projectId);
                const feedback = feedbackByDeliverable[deliverable.id] || '';
                const waiting =
                  deliverable.reviewStatus === 'Awaiting Review' ||
                  deliverable.reviewStatus === 'Revised - Awaiting Review';
                const isApproved = deliverable.reviewStatus === 'Approved';
                const deliverableRevisions = revisions.filter(r => r.deliverableId === deliverable.id);
                return (
                  <article
                    key={deliverable.id}
                    className={`border p-4 bg-[#0B0B0B] ${
                      isApproved ? 'border-emerald-800/50 border-t-2 border-t-emerald-500' : 'border-[#222222]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[10px] uppercase tracking-widest text-neutral-500">
                        {project?.title || 'Project'}
                      </p>
                      <span className="bg-[#1C1C1C] border border-[#333] px-2 py-0.5 text-[11px] font-mono text-neutral-300 tabular-nums">
                        v{deliverable.currentVersion || 1} (Latest)
                      </span>
                    </div>
                    <h3 className="mt-1 font-bold text-white">{deliverable.title}</h3>
                    {deliverable.description && (
                      <p className="mt-2 text-sm text-neutral-400">{deliverable.description}</p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span
                        className={`border px-2 py-0.5 text-xs font-medium ${
                          isApproved
                            ? 'border-emerald-800/60 bg-emerald-950/30 text-emerald-300'
                            : deliverable.reviewStatus === 'Rejected'
                              ? 'border-red-800/60 bg-red-950/30 text-red-300'
                              : deliverable.reviewStatus === 'Revision Requested' ||
                                  deliverable.reviewStatus === 'Revision In Progress'
                                ? 'border-amber-800/60 bg-amber-950/30 text-amber-300'
                                : 'border-neutral-700 bg-neutral-900 text-neutral-300'
                        }`}
                      >
                        {isApproved ? 'Final Approved Output' : deliverable.reviewStatus}
                      </span>
                      {deliverable.approvedAt && (
                        <span className="text-[11px] font-mono text-emerald-400 tabular-nums">
                          Approved {new Date(deliverable.approvedAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                    {deliverable.fileUrl && (
                      <div className="mt-3 space-y-2">
                        {deliverable.fileType.startsWith('image/') && (
                          <img
                            src={deliverable.fileUrl}
                            alt={deliverable.title}
                            referrerPolicy="no-referrer"
                            className="max-h-80 max-w-full border border-[#292929] object-contain"
                          />
                        )}
                        {deliverable.fileType.startsWith('video/') && (
                          <video controls preload="metadata" src={deliverable.fileUrl} className="max-h-80 w-full" />
                        )}
                        {deliverable.fileType.startsWith('audio/') && (
                          <audio controls preload="metadata" src={deliverable.fileUrl} className="w-full" />
                        )}
                        {deliverable.fileType === 'application/pdf' && (
                          <iframe
                            title={`${deliverable.title} preview`}
                            src={deliverable.fileUrl}
                            className="h-80 w-full border border-[#292929]"
                          />
                        )}
                        <a
                          href={deliverable.fileUrl}
                          download={deliverable.fileName}
                          target="_blank"
                          rel="noreferrer"
                          className={`inline-block text-sm underline ${
                            isApproved ? 'text-emerald-300 font-medium' : 'text-red-300'
                          }`}
                        >
                          {isApproved ? `Download Final File · ${deliverable.fileName}` : `Download · ${deliverable.fileName}`}
                        </a>
                      </div>
                    )}
                    {deliverable.versions && deliverable.versions.length > 1 && (
                      <details className="mt-3 text-xs text-neutral-400">
                        <summary className="cursor-pointer">
                          Previous version history ({deliverable.versions.length})
                        </summary>
                        <ol className="mt-2 space-y-1">
                          {[...deliverable.versions].reverse().map(version => (
                            <li key={version.version}>
                              <a
                                href={version.fileUrl}
                                download={version.fileName}
                                target="_blank"
                                rel="noreferrer"
                                className="text-red-300 underline"
                              >
                                Version {version.version} · {version.fileName}
                              </a>
                              <span className="ml-2 text-neutral-500">{version.createdAt}</span>
                            </li>
                          ))}
                        </ol>
                      </details>
                    )}
                    {deliverableRevisions.length > 0 && (
                      <details className="mt-3 border border-[#222] bg-[#101010] p-2.5 text-xs text-neutral-400">
                        <summary className="cursor-pointer font-semibold text-neutral-300">
                          Revision requests ({deliverableRevisions.length})
                        </summary>
                        <div className="mt-2 space-y-2">
                          {deliverableRevisions.map(rev => (
                            <div key={rev.id} className="border border-[#292929] bg-[#141414] p-2">
                              <div className="flex justify-between text-[11px] font-mono text-neutral-500 tabular-nums">
                                <span>Status: {rev.status}</span>
                                <span>{new Date(rev.submittedAt).toLocaleDateString()}</span>
                              </div>
                              <p className="mt-1 text-neutral-300 font-normal">Feedback: {rev.feedback}</p>
                              {rev.adminResponse && (
                                <div className="mt-1.5 bg-[#1C1C1C] p-2 text-xs text-emerald-300">
                                  <span className="font-semibold text-white">Production reply: </span>
                                  {rev.adminResponse}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </details>
                    )}
                    {waiting && (
                      <div className="mt-4 space-y-2">
                        <textarea
                          value={feedback}
                          onChange={event =>
                            setFeedbackByDeliverable(previous => ({
                              ...previous,
                              [deliverable.id]: event.target.value,
                            }))
                          }
                          placeholder="Feedback (required to reject or request a revision)"
                          rows={3}
                          maxLength={5000}
                          className="w-full border border-[#333] bg-[#141414] p-2 text-sm text-white outline-none focus:border-[#FF1E1E]"
                        />
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={reviewSubmittingId === deliverable.id}
                            onClick={() => void handleReviewSubmit(deliverable, 'approve')}
                            className="bg-emerald-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={reviewSubmittingId === deliverable.id || !feedback.trim()}
                            onClick={() => void handleReviewSubmit(deliverable, 'reject')}
                            className="border border-red-900 px-3 py-2 text-xs text-red-200 disabled:opacity-50"
                          >
                            Reject
                          </button>
                          <button
                            type="button"
                            disabled={reviewSubmittingId === deliverable.id || !feedback.trim()}
                            onClick={() => void handleReviewSubmit(deliverable, 'revision')}
                            className="border border-[#444] px-3 py-2 text-xs text-white disabled:opacity-50"
                          >
                            Request revision
                          </button>
                        </div>
                      </div>
                    )}
                    {deliverable.reviewStatus === 'Rejected' && (
                      <p className="mt-3 border border-red-900/50 bg-red-950/20 p-2 text-xs text-red-200">
                        Rejected: {deliverable.feedback || 'No feedback was provided.'}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1A1A1A] pb-3">
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'all' as const, label: 'All Updates', count: recentActivity.length + recentRevisions.length },
                { id: 'activity' as const, label: 'Production Activity', count: recentActivity.length },
                { id: 'revisions' as const, label: 'Revision History', count: recentRevisions.length },
                { id: 'files' as const, label: 'Brief Reference Files', count: briefAttachmentsList.length },
              ].map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setUpdatesFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-mono tabular-nums whitespace-nowrap shrink-0 ${
                    updatesFilter === tab.id
                      ? 'bg-white text-black font-semibold'
                      : 'border border-[#262626] bg-[#121212] text-neutral-400 hover:text-white'
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('assets')}
              className="text-xs text-neutral-400 hover:text-white inline-flex items-center gap-1"
            >
              <span>Workspace Assets</span>
              <ArrowRight size={12} />
            </button>
          </div>

          {updatesFilter === 'files' ? (
            briefAttachmentsList.length === 0 ? (
              <p className="text-sm text-neutral-500 py-4">No reference files attached to submitted creative briefs yet.</p>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {briefAttachmentsList.map(({ project, attachment }) => (
                  <div
                    key={`${project.id}:${attachment.storagePath}`}
                    className="border border-[#1E1E1E] bg-[#0B0B0B] p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-white truncate">{attachment.fileName}</p>
                      <p className="text-[11px] sm:text-xs text-neutral-500 truncate">Brief · {project.title}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void onDownloadRequestAttachment(attachment)}
                      className="inline-flex items-center justify-center gap-1 border border-[#333] bg-[#141414] px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs text-white hover:border-[#FF1E1E] shrink-0"
                    >
                      <Download size={12} />
                      <span>Download</span>
                    </button>
                  </div>
                ))}
              </div>
            )
          ) : (
            <>
              {recentActivity.length === 0 && recentRevisions.length === 0 && (
                <p className="text-sm text-neutral-500 py-4">No client-visible updates yet.</p>
              )}

              {(updatesFilter === 'all' || updatesFilter === 'activity') &&
                recentActivity.map(item => (
                  <article key={item.id} className="border border-[#1E1E1E] bg-[#0B0B0B] p-4">
                    <p className="text-sm font-semibold text-white">{item.action}</p>
                    <p className="mt-1 text-sm text-neutral-400">{item.details}</p>
                    <p className="mt-2 text-[10px] font-mono text-neutral-500 tabular-nums">
                      {projectById.get(item.projectId)?.title || 'Project'} · {new Date(item.createdAt).toLocaleString()}
                    </p>
                  </article>
                ))}

              {(updatesFilter === 'all' || updatesFilter === 'revisions') &&
                recentRevisions.map(item => {
                  const project = projectById.get(item.projectId);
                  const deliverable = deliverables.find(d => d.id === item.deliverableId);
                  return (
                    <article key={item.id} className="border border-[#1E1E1E] bg-[#0B0B0B] p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-white">Revision · {item.status}</span>
                        <span className="text-[10px] font-mono text-neutral-500 tabular-nums">
                          {new Date(item.submittedAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-neutral-500">
                        {project?.title || 'Project'}
                        {deliverable ? ` · Deliverable: ${deliverable.title}` : ''}
                      </p>
                      <p className="mt-2 text-sm text-neutral-300">{item.feedback}</p>
                      {item.adminResponse ? (
                        <div className="mt-3 border border-neutral-800 bg-[#141414] p-3 text-xs text-neutral-200">
                          <p className="font-semibold text-white">Production team response:</p>
                          <p className="mt-1 whitespace-pre-wrap">{item.adminResponse}</p>
                        </div>
                      ) : (
                        <p className="mt-2 text-[11px] text-neutral-500 italic">
                          Awaiting response from production team
                        </p>
                      )}
                    </article>
                  );
                })}
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default MyWorkView;
