/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * KEEDOHUB — Admin HQ Shared Operations Console
 */

import React, { useState } from 'react';
import {
  Clapperboard,
  FileCheck2,
  Inbox,
  Layers,
  Package,
} from 'lucide-react';
import type { SharedOpsTab } from '../../lib/adminHQNavigation';
import {
  AdminProduction,
  type AdminProductionNavigateOptions,
  type AdminProductionSection,
} from './AdminProduction';
import { ServicesPackagesManagement } from './ServicesPackagesManagement';
import { CorporateDocuments } from '../modules/CorporateDocuments';

interface AdminSharedOperationsProps {
  subTab: SharedOpsTab;
  onSubTabChange: (subTab: SharedOpsTab) => void;
  selectedProjectId: string;
  selectedProjectTab: 'overview' | 'tasks' | 'deliverables' | 'notes' | 'revisions' | 'activity';
  projectClientFilter: string;
  projectWorkspaceFilter: string;
  projectStageFilter: string;
  projectOverdueOnly: boolean;
  onClearProjectFilters: () => void;
  onNavigateProduction: (
    section: AdminProductionSection,
    options?: AdminProductionNavigateOptions,
  ) => void;
  onOpenClient: (clientUid: string) => void;
  onOpenWorkspace: (workspaceId: string) => void;
  onOpenDesignLibrary: (options?: {
    workspaceId?: string;
    projectId?: string;
    tab?: 'designs' | 'assets' | 'templates';
  }) => void;
  selectedServicePackageId: string;
  onSelectedServicePackageChange: (packageId: string) => void;
}

const SHARED_OPS_TABS: {
  id: SharedOpsTab;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}[] = [
  { id: 'requests-enquiries', label: 'Requests & Enquiries', icon: Inbox },
  { id: 'master-studio', label: 'Master Studio & SLA', icon: Clapperboard },
  { id: 'qa-reviews', label: 'QA & Client Reviews', icon: FileCheck2 },
  { id: 'services-packages', label: 'Services & Packages', icon: Package },
];

export const AdminSharedOperations: React.FC<AdminSharedOperationsProps> = ({
  subTab,
  onSubTabChange,
  selectedProjectId,
  selectedProjectTab,
  projectClientFilter,
  projectWorkspaceFilter,
  projectStageFilter,
  projectOverdueOnly,
  onClearProjectFilters,
  onNavigateProduction,
  onOpenClient,
  onOpenWorkspace,
  onOpenDesignLibrary,
  selectedServicePackageId,
  onSelectedServicePackageChange,
}) => {
  const [masterStudioView, setMasterStudioView] = useState<'pipeline' | 'shared-templates'>('pipeline');
  const activeTab: SharedOpsTab = SHARED_OPS_TABS.some(t => t.id === subTab)
    ? subTab
    : 'requests-enquiries';

  return (
    <div className="space-y-5">
      {/* Shared Operations Sub-Navigation */}
      <div
        role="tablist"
        aria-label="Shared Operations subsections"
        className="border border-[#1E1E1E] bg-[#0B0B0B] px-2 pt-2 flex flex-wrap items-center gap-1"
      >
        {SHARED_OPS_TABS.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSubTabChange(tab.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
                isActive
                  ? 'border-[#FF1E1E] bg-[#141414] text-white'
                  : 'border-transparent text-neutral-400 hover:text-white hover:bg-[#101010]'
              }`}
            >
              <Icon size={14} className={isActive ? 'text-[#FF1E1E]' : 'text-neutral-500'} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'requests-enquiries' && (
        <AdminProduction
          section="requests"
          embeddedMode
          initialProjectId={selectedProjectId}
          initialTab={selectedProjectTab}
          onNavigateSection={onNavigateProduction}
          onOpenClient={onOpenClient}
          onOpenWorkspace={onOpenWorkspace}
          onOpenDesignLibrary={onOpenDesignLibrary}
        />
      )}

      {activeTab === 'master-studio' && (
        <div className="space-y-4">
          <div className="border border-[#1E1E1E] bg-[#0C0C0C] p-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMasterStudioView('pipeline')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border transition-colors ${
                  masterStudioView === 'pipeline'
                    ? 'border-[#FF1E1E] bg-[#181818] text-white'
                    : 'border-[#262626] bg-[#101010] text-neutral-400 hover:text-white'
                }`}
              >
                <Clapperboard size={13} className={masterStudioView === 'pipeline' ? 'text-[#FF1E1E]' : ''} />
                <span>Master Studio Pipeline &amp; SLA</span>
              </button>
              <button
                type="button"
                onClick={() => setMasterStudioView('shared-templates')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border transition-colors ${
                  masterStudioView === 'shared-templates'
                    ? 'border-[#FF1E1E] bg-[#181818] text-white'
                    : 'border-[#262626] bg-[#101010] text-neutral-400 hover:text-white'
                }`}
              >
                <Layers size={13} className={masterStudioView === 'shared-templates' ? 'text-[#FF1E1E]' : ''} />
                <span>Shared Document Templates &amp; Archive</span>
              </button>
            </div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-500">
              Cross-Department Operational Templates &amp; Studio Queue
            </span>
          </div>

          {masterStudioView === 'pipeline' ? (
            <AdminProduction
              section="projects"
              embeddedMode
              initialProjectId={selectedProjectId}
              initialTab={selectedProjectTab}
              filterClientUid={projectClientFilter}
              filterWorkspaceId={projectWorkspaceFilter}
              initialStageFilter={projectStageFilter}
              initialOverdueOnly={projectOverdueOnly}
              onClearFilter={onClearProjectFilters}
              onNavigateSection={onNavigateProduction}
              onOpenClient={onOpenClient}
              onOpenWorkspace={onOpenWorkspace}
              onOpenDesignLibrary={onOpenDesignLibrary}
            />
          ) : (
            <CorporateDocuments departmentScope="Shared" defaultSection="templates" />
          )}
        </div>
      )}

      {activeTab === 'qa-reviews' && (
        <AdminProduction
          section="reviews"
          embeddedMode
          initialProjectId={selectedProjectId}
          initialTab={selectedProjectTab}
          onNavigateSection={onNavigateProduction}
          onOpenClient={onOpenClient}
          onOpenWorkspace={onOpenWorkspace}
          onOpenDesignLibrary={onOpenDesignLibrary}
        />
      )}

      {activeTab === 'services-packages' && (
        <ServicesPackagesManagement
          initialSelectedPackageId={selectedServicePackageId}
          onSelectedPackageChange={packageId =>
            onSelectedServicePackageChange(packageId || '')
          }
          onOpenWorkspace={onOpenWorkspace}
        />
      )}
    </div>
  );
};

export default AdminSharedOperations;
