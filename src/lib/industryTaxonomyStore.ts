/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * KEEDOHUB — Firestore Persistence Helpers for Industry Taxonomy Settings
 */

import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, stripUndefined } from './firebase';
import { DEFAULT_INDUSTRY_TAXONOMY_CONFIG, mergeIndustryTaxonomyConfig } from './industryTaxonomy';
import type { IndustryTaxonomyConfig } from '../types';

export { mergeIndustryTaxonomyConfig };
export const INDUSTRY_TAXONOMY_DOC_PATH = 'settings/industryTaxonomy';

export function subscribeIndustryTaxonomy(
  onChange: (config: IndustryTaxonomyConfig) => void,
  onError?: (err: Error) => void,
): () => void {
  const ref = doc(db, 'settings', 'industryTaxonomy');
  return onSnapshot(
    ref,
    snap => {
      if (!snap.exists()) {
        onChange({ ...DEFAULT_INDUSTRY_TAXONOMY_CONFIG });
        return;
      }
      onChange(mergeIndustryTaxonomyConfig(snap.data() as Partial<IndustryTaxonomyConfig>));
    },
    err => {
      if (onError) {
        onError(err);
      } else {
        console.warn('Unable to read industry taxonomy settings:', err?.message || err);
      }
      onChange({ ...DEFAULT_INDUSTRY_TAXONOMY_CONFIG });
    },
  );
}

export async function saveIndustryTaxonomySettings(
  config: IndustryTaxonomyConfig,
  adminUid: string,
): Promise<IndustryTaxonomyConfig> {
  const ref = doc(db, 'settings', 'industryTaxonomy');
  const payload = stripUndefined({
    ...mergeIndustryTaxonomyConfig(config),
    updatedAt: new Date().toISOString(),
    updatedByUid: adminUid,
  });
  try {
    await setDoc(ref, payload, { merge: true });
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, INDUSTRY_TAXONOMY_DOC_PATH);
    throw err;
  }
}
