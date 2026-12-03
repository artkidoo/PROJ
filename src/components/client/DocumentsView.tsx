import React from 'react';
import { Briefcase, FileText, Layers } from 'lucide-react';
import type {
  ClientProfile,
  ClientProject,
  InvoiceRecord,
  ProductionDeliverable,
  ProposalRecord,
  ResourceAccessHistoryItem,
  Workspace,
} from '../../types';
import type {
  ClientExperienceConfig,
  ClientTab,
  DocumentsSubTab,
  ProductionRequestPrefill,
} from '../../lib/clientOS';
import {
  ClientStudio,
  type StudioAsset,
  type StudioContentItem,
  type StudioDocument,
  type StudioRelease,
} from './ClientStudio';

export interface DocumentsViewProps {
  subTab: DocumentsSubTab;
  onChangeSubTab: (tab: DocumentsSubTab) => void;
  workspace: Workspace;
  clientProfile: ClientProfile | null;
  experience: ClientExperienceConfig;
  uid: string;
  accountName: string;
  primaryWorkspaceId?: string;
  projects: ClientProject[];
  deliverables: ProductionDeliverable[];
  invoices: InvoiceRecord[];
  proposals: ProposalRecord[];
  releases: StudioRelease[];
  contentItems: StudioContentItem[];
  assets: StudioAsset[];
  documents: StudioDocument[];
  studioLoading: boolean;
  studioError: string;
  resourceHistory: ResourceAccessHistoryItem[];
  unpaidInvoicesCount: number;
  pendingProposalsCount: number;
  onNavigateTab: (tab: ClientTab) => void;
  onRequestProduction: (prefill?: Partial<ProductionRequestPrefill>) => void;
  onPayInvoice: (invoice: InvoiceRecord) => void;
}

export const DocumentsView: React.FC<DocumentsViewProps> = ({
  subTab,
  onChangeSubTab,
  workspace,
  clientProfile,
  experience,
  uid,
  accountName,
  primaryWorkspaceId,
  projects,
  deliverables,
  invoices,
  proposals,
  releases,
  contentItems,
  assets,
  documents,
  studioLoading,
  studioError,
  resourceHistory,
  unpaidInvoicesCount,
  pendingProposalsCount,
  onNavigateTab,
  onRequestProduction,
  onPayInvoice,
}) => {
  const isArtist = experience.isArtist;
  const activeSection =
    subTab === 'proposals' ? 'proposals' : subTab === 'financial' ? 'invoices' : 'documents';

  const tabs: Array<{
    id: DocumentsSubTab;
    label: string;
    icon: React.ComponentType<{ size?: number; className?: string }>;
    badge?: number;
  }> = [
    {
      id: 'department',
      label: isArtist ? 'Artist Documents & EPKs' : 'Brand & Business Docs',
      icon: Layers,
    },
    {
      id: 'proposals',
      label: 'Proposals & Quotes',
      icon: FileText,
      badge: pendingProposalsCount,
    },
    {
      id: 'financial',
      label: 'Invoices & Financial Docs',
      icon: Briefcase,
      badge: unpaidInvoicesCount,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E1E1E] pb-3">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Documents sections">
          {tabs.map(tab => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeSubTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-[2px] px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors border ${
                  active
                    ? 'border-white bg-white text-black'
                    : 'border-[#202020] bg-[#0B0B0B] text-neutral-400 hover:border-[#333] hover:text-white'
                }`}
              >
                <Icon size={13} className={active ? 'text-[#FF1E1E]' : 'text-neutral-500'} />
                <span>{tab.label}</span>
                {typeof tab.badge === 'number' && tab.badge > 0 && (
                  <span className={`font-mono text-[10px] font-bold tabular-nums ${active ? 'text-[#FF1E1E]' : 'text-[#FF1E1E]'}`}>
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onNavigateTab('membership')}
          className="text-xs text-neutral-400 hover:text-white whitespace-nowrap shrink-0"
        >
          Open Membership &amp; Receipts →
        </button>
      </div>

      <ClientStudio
        section={activeSection}
        workspace={workspace}
        clientProfile={clientProfile}
        uid={uid}
        accountName={accountName}
        projects={projects}
        deliverables={deliverables}
        invoices={invoices}
        proposals={proposals}
        resourceHistory={resourceHistory}
        primaryWorkspaceId={primaryWorkspaceId}
        externalData={{
          releases,
          contentItems,
          assets,
          documents,
          loading: studioLoading,
          error: studioError,
        }}
        isArtistOverride={experience.isArtist}
        onNavigateSection={onNavigateTab}
        onRequestProduction={onRequestProduction}
        onPayInvoice={onPayInvoice}
      />
    </div>
  );
};

export default DocumentsView;
