import React from 'react';
import {
  Bot,
  Image as ImageIcon,
  Layers,
  Music2,
  Package,
  Plus,
  Wand2,
} from 'lucide-react';
import type {
  ClientProfile,
  ClientProject,
  CreativeProduct,
  InvoiceRecord,
  ProductionDeliverable,
  ProposalRecord,
  ResourceAccessHistoryItem,
  Workspace,
} from '../../types';
import type {
  ClientExperienceConfig,
  ClientTab,
  CreativeDepartmentSubTab,
  ProductionRequestPrefill,
} from '../../lib/clientOS';
import { ClientCreativeHub } from './ClientCreativeHub';
import { WorkspaceStudioHub } from './WorkspaceStudioHub';
import { CreativeConcierge } from './CreativeConcierge';
import {
  ClientStudio,
  type StudioAsset,
  type StudioContentItem,
  type StudioDocument,
  type StudioRelease,
} from './ClientStudio';

export interface CreativeDepartmentViewProps {
  subTab: CreativeDepartmentSubTab;
  onChangeSubTab: (tab: CreativeDepartmentSubTab) => void;
  planningView: 'releases' | 'content';
  onChangePlanningView: (view: 'releases' | 'content') => void;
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
  publishedProducts: CreativeProduct[];
  resourceHistory: ResourceAccessHistoryItem[];
  activeServicePackageIds: ReadonlySet<string>;
  initialSelectedProductId?: string;
  onConsumeInitialProductId: () => void;
  onOpenCreativeHubProduct: (productId: string) => void;
  onRequestProduction: (prefill?: Partial<ProductionRequestPrefill>) => void;
  onNavigateTab: (tab: ClientTab) => void;
  onPayInvoice: (invoice: InvoiceRecord) => void;
}

export const CreativeDepartmentView: React.FC<CreativeDepartmentViewProps> = ({
  subTab,
  onChangeSubTab,
  planningView,
  onChangePlanningView,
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
  publishedProducts,
  resourceHistory,
  activeServicePackageIds,
  initialSelectedProductId,
  onConsumeInitialProductId,
  onOpenCreativeHubProduct,
  onRequestProduction,
  onNavigateTab,
  onPayInvoice,
}) => {
  const isArtist = experience.isArtist;

  const subTabs: Array<{
    id: CreativeDepartmentSubTab;
    label: string;
    icon: React.ComponentType<{ size?: number; className?: string }>;
  }> = [
    { id: 'catalog', label: 'Resources & Catalog', icon: Package },
    { id: 'services', label: 'Services & Studio', icon: Wand2 },
    { id: 'concierge', label: 'AI Concierge', icon: Bot },
    {
      id: 'planning',
      label: isArtist ? 'Releases & Content' : 'Content Studio',
      icon: isArtist ? Music2 : Layers,
    },
    {
      id: 'assets',
      label: isArtist ? 'Asset Library' : 'Brand Assets',
      icon: ImageIcon,
    },
  ];

  const activeStudioSection =
    subTab === 'assets'
      ? 'assets'
      : isArtist && planningView === 'releases'
        ? 'releases'
        : 'content';

  return (
    <div className="space-y-6">
      {/* Sub-navigation bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E1E1E] pb-3">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Creative Department sections">
          {subTabs.map(tab => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeSubTab(tab.id)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'border border-[#2A2A2A] border-t-2 border-t-[#FF1E1E] bg-[#141414] text-white'
                    : 'border border-[#202020] bg-[#0B0B0B] text-neutral-400 hover:border-[#333] hover:text-white'
                }`}
              >
                <Icon size={13} className={active ? 'text-[#FF1E1E]' : 'text-neutral-500'} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onRequestProduction()}
          className="inline-flex items-center gap-1.5 bg-[#FF1E1E] px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.06em] text-white hover:bg-red-600 whitespace-nowrap shrink-0 transition-colors"
        >
          <Plus size={14} />
          <span>Request Custom Work</span>
        </button>
      </div>

      {subTab === 'catalog' && (
        <ClientCreativeHub
          workspace={workspace}
          clientProfile={clientProfile}
          experience={experience}
          initialSelectedProductId={initialSelectedProductId}
          onConsumeInitialProductId={onConsumeInitialProductId}
          onRequestProduction={onRequestProduction}
          onNavigateSection={onNavigateTab}
        />
      )}

      {subTab === 'services' && (
        <WorkspaceStudioHub
          workspace={workspace}
          clientProfile={clientProfile}
          experience={experience}
          products={publishedProducts}
          activeServicePackageIds={activeServicePackageIds}
          projects={projects}
          deliverables={deliverables}
          releases={releases}
          contentItems={contentItems}
          assets={assets}
          documents={documents}
          embedded
          onNavigateSection={onNavigateTab}
          onRequestProduction={onRequestProduction}
        />
      )}

      {subTab === 'concierge' && (
        <CreativeConcierge
          workspace={workspace}
          clientProfile={clientProfile}
          experience={experience}
          releases={releases}
          publishedProducts={publishedProducts}
          onNavigateSection={onNavigateTab}
          onOpenCreativeHubProduct={onOpenCreativeHubProduct}
          onOpenRequestModal={onRequestProduction}
        />
      )}

      {subTab === 'planning' && (
        <div className="space-y-4">
          {isArtist && (
            <div className="flex flex-wrap items-center justify-between gap-2 border border-[#1F1F1F] bg-[#0B0B0B] px-4 py-2.5">
              <p className="text-xs text-neutral-400">
                Switch between your release catalog &amp; readiness tracker and release rollout content engine.
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onChangePlanningView('releases')}
                  className={`px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    planningView === 'releases'
                      ? 'bg-white text-black font-semibold'
                      : 'border border-[#2A2A2A] bg-[#141414] text-neutral-300 hover:text-white'
                  }`}
                >
                  Music &amp; Releases ({releases.length})
                </button>
                <button
                  type="button"
                  onClick={() => onChangePlanningView('content')}
                  className={`px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    planningView === 'content'
                      ? 'bg-white text-black font-semibold'
                      : 'border border-[#2A2A2A] bg-[#141414] text-neutral-300 hover:text-white'
                  }`}
                >
                  Content Engine ({contentItems.length})
                </button>
              </div>
            </div>
          )}

          <ClientStudio
            section={activeStudioSection}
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
      )}

      {subTab === 'assets' && (
        <div className="space-y-4">
          <div className="border border-[#1E1E1E] border-l-2 border-l-[#FF1E1E] bg-[#0B0B0B] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-400">
            <span>
              {isArtist
                ? 'Store artist cover art, visualizers, photography, and press assets here. Files submitted inside brief forms remain linked inside My Work -> Updates & Files.'
                : 'Store your logos, brand assets, photography, and product media here. Approved production deliverables remain in My Work -> Deliverables.'}
            </span>
            <button
              type="button"
              onClick={() => onNavigateTab('deliverables')}
              className="text-neutral-200 hover:text-white underline underline-offset-2 whitespace-nowrap"
            >
              View Approved Deliverables
            </button>
          </div>
          <ClientStudio
            section="assets"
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
      )}
    </div>
  );
};

export default CreativeDepartmentView;
