import artistStreamingImg from '../assets/images/pack_artist_streaming_1795513383620.jpg';
import artistEpkImg from '../assets/images/pack_artist_epk_1795513384040.jpg';
import artistRolloutImg from '../assets/images/pack_artist_rollout_1795513399950.jpg';
import brandIdentityImg from '../assets/images/pack_brand_identity_1795513384167.jpg';
import businessDocsImg from '../assets/images/pack_business_docs_1795513399924.jpg';
import hospitalityImg from '../assets/images/pack_industry_hospitality_1795513385349.jpg';
import commerceImg from '../assets/images/pack_industry_commerce_1795513385274.jpg';
import sharedUtilitiesImg from '../assets/images/pack_shared_utilities_1795513385803.jpg';
import monthlyDropHeroImg from '../assets/images/drop_monthly_banner_1795513400243.jpg';

import vinylPressImg from '../assets/images/vinyl_press_mockup_1792791744149.jpg';
import motionStageImg from '../assets/images/motion_visualizer_stage_1795183779858.jpg';
import brandStationeryImg from '../assets/images/lyrical_ent_brand_stationery_1792793391733.jpg';
import brandSystemImg from '../assets/images/brand_identity_system_1795183778885.jpg';
import studioHeroImg from '../assets/images/lyrical_ent_studio_hero_1792791743831.jpg';
import studioDirectorImg from '../assets/images/creative_director_studio_1795183778524.jpg';
import artistShowcaseImg from '../assets/images/artist_showcase_portrait_1792791744296.jpg';
import artistEditorialImg from '../assets/images/artist_editorial_portrait_two_1795183778275.jpg';

import artistSingleCoverHeroImg from '../assets/images/artist_single_cover_hero_1795774814879.jpg';
import restaurantDishImg from '../assets/images/restaurant_signature_dish_1795774814655.jpg';
import fashionLookbookImg from '../assets/images/fashion_editorial_lookbook_1795774811579.jpg';
import beautySkincareImg from '../assets/images/beauty_skincare_editorial_1795774811901.jpg';
import churchMinistryImg from '../assets/images/pack_church_ministry_1795940275101.jpg';
import gospelWorshipImg from '../assets/images/pack_gospel_worship_1795940275324.jpg';
import realEstateImg from '../assets/images/pack_real_estate_1795940276846.jpg';
import corporateTechImg from '../assets/images/pack_corporate_tech_1795940275769.jpg';
import educationWellnessImg from '../assets/images/pack_education_wellness_1795940276710.jpg';

import {
  buildFlagshipArtworkSvgDataUrl,
  FLAGSHIP_ARTWORKS_BY_ID,
} from '../data/flagshipPackArtworks';
import { MASTER_CREATIVE_TEMPLATES } from '../data/creativeTemplatesData';
import { TEMPLATE_FAMILIES } from '../data/templateFamiliesData';
import { COLLECTION_001_SPECS } from '../data/marketingCollection001';
import { buildHonestDesignForTemplate } from '../utils/templateDesignBuilder';
import { renderCanvasDesignToSvgString } from './productPackager';
import type { CanvasDesign } from '../types/designStudio';
import type {
  CreativeProduct,
  PackDesignItem,
  ProductPreviewItem,
  ProductVariationOption,
} from '../types/creativeProduct';

export const CREATIVE_PREVIEW_IMAGES = {
  artistStreamingImg,
  artistEpkImg,
  artistRolloutImg,
  brandIdentityImg,
  businessDocsImg,
  hospitalityImg,
  commerceImg,
  sharedUtilitiesImg,
  monthlyDropHeroImg,
  vinylPressImg,
  motionStageImg,
  brandStationeryImg,
  brandSystemImg,
  studioHeroImg,
  studioDirectorImg,
  artistShowcaseImg,
  artistEditorialImg,
  artistSingleCoverHeroImg,
  restaurantDishImg,
  fashionLookbookImg,
  beautySkincareImg,
  churchMinistryImg,
  gospelWorshipImg,
  realEstateImg,
  corporateTechImg,
  educationWellnessImg,
} as const;

export const DEFAULT_VARIATION_OPTIONS: ProductVariationOption[] = [
  {
    id: 'var-dark-studio',
    label: 'Obsidian Dark Studio',
    format: 'ZIP',
    aspectRatio: 'Multi-Format Master',
    paletteMode: 'Dark Studio',
    notes: 'Primary obsidian (#080808) + crimson (#FF1E1E) master layout.',
  },
  {
    id: 'var-mono-light',
    label: 'Editorial Monochrome Light',
    format: 'PDF',
    aspectRatio: 'Print & Press Ready',
    paletteMode: 'Monochrome Light',
    notes: 'Clean archival cream/white background for client & print circulation.',
  },
  {
    id: 'var-crimson-accent',
    label: 'Campaign Crimson Edition',
    format: 'SVG',
    aspectRatio: 'Scalable Vector',
    paletteMode: 'Accent Crimson',
    notes: 'High-contrast accent vector layout for social announcements and banners.',
  },
];

export interface ResolvedPackDesignSlide {
  id: string;
  title: string;
  format: string;
  dimensions: string;
  aspectRatio: string;
  templateId?: string;
  artworkId?: string;
  canvasDesign?: CanvasDesign;
  previewUrl: string;
  paletteMode?: 'Dark Studio' | 'Monochrome Light' | 'Accent Crimson';
  notes?: string;
  artDirectionNote?: string;
  sourceKind:
    | 'flagship-artboard'
    | 'master-template'
    | 'template-family'
    | 'collection-001'
    | 'custom-artboard'
    | 'spec-preview';
}

const DEFAULT_COLLECTION_FORMAT: Parameters<(typeof COLLECTION_001_SPECS)[number]['buildPortraitMaster']>[0] = {
  id: 'ig-feed-portrait',
  platform: 'Instagram',
  label: 'Instagram Feed Portrait (4:5)',
  width: 1080,
  height: 1350,
  aspectLabel: '4:5',
  canvasAspectRatio: '4:5 Portrait',
  safeAreaTopPct: 8,
  safeAreaBottomPct: 10,
  safeAreaSidePct: 7,
  cropRule: 'Keep primary typography inside center safe frame.',
  recommendedFormats: ['PNG', 'JPG', 'SVG'],
};

const packDesignsCache = new Map<string, ResolvedPackDesignSlide[]>();
const canvasSvgCache = new Map<string, string>();

function escapeSvgText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function toSvgDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Resolves any template ID across TEMPLATE_FAMILIES, MASTER_CREATIVE_TEMPLATES, or COLLECTION_001_SPECS
 * into a concrete CanvasDesign so packs show real artboard layouts.
 */
export function resolveCanvasDesignByTemplateId(
  templateId?: string,
): { design: CanvasDesign; sourceKind: ResolvedPackDesignSlide['sourceKind'] } | null {
  if (!templateId) return null;

  const fam = TEMPLATE_FAMILIES.find(
    f => f.id === templateId || f.design.id === templateId,
  );
  if (fam) {
    return { design: fam.design, sourceKind: 'template-family' };
  }

  const master = MASTER_CREATIVE_TEMPLATES.find(t => t.id === templateId);
  if (master) {
    return { design: buildHonestDesignForTemplate(master), sourceKind: 'master-template' };
  }

  const col = COLLECTION_001_SPECS.find(c => c.id === templateId);
  if (col) {
    return { design: col.buildPortraitMaster(DEFAULT_COLLECTION_FORMAT), sourceKind: 'collection-001' };
  }

  return null;
}

/**
 * Converts a CanvasDesign into a clean isolated SVG data URI safe for <img> rendering.
 * Strips external relative asset image tags (which cannot load inside isolated data-URI SVGs)
 * and replaces them with crisp geometric gradient backdrops so vector artboards always render cleanly.
 */
export function renderCanvasDesignToPreviewDataUrl(design: CanvasDesign, cacheKey?: string): string {
  const key = cacheKey || `${design.id}:${design.width}x${design.height}:${design.elements.length}`;
  const cached = canvasSvgCache.get(key);
  if (cached) return cached;

  const sanitizedDesign: CanvasDesign = {
    ...design,
    elements: design.elements.map(el =>
      el.type === 'image' && el.src && !el.src.startsWith('data:')
        ? {
            id: `${el.id}-frame`,
            type: 'shape',
            name: el.name || 'Editorial Plate Frame',
            shapeType: 'rectangle',
            x: el.x,
            y: el.y,
            width: el.width || 60,
            height: el.height || 50,
            rotation: el.rotation || 0,
            opacity: Math.min(el.opacity ?? 0.25, 0.25),
            zIndex: el.zIndex,
            visible: el.visible,
            locked: el.locked,
            fillColor: '#131318',
            borderColor: '#2A2A32',
            borderWidth: 1,
          }
        : el,
    ),
  };

  const svg = renderCanvasDesignToSvgString(sanitizedDesign);
  const dataUrl = toSvgDataUrl(svg);
  canvasSvgCache.set(key, dataUrl);
  return dataUrl;
}

export function buildPackItemArtboardSvgDataUrl(params: {
  productTitle: string;
  audience: string;
  category: string;
  item: Pick<PackDesignItem, 'id' | 'title' | 'format' | 'dimensions' | 'aspectRatio' | 'paletteMode' | 'notes'>;
  index: number;
}): string {
  const { productTitle, audience, category, item, index } = params;
  const isLight = item.paletteMode === 'Monochrome Light';
  const isCrimson = item.paletteMode === 'Accent Crimson';
  const isArtist = audience === 'Artist';

  const bg = isLight
    ? '#F4F0E8'
    : isCrimson
      ? '#15080B'
      : isArtist
        ? '#0B0A0D'
        : '#0C121D';
  const cardBg = isLight
    ? '#FCFBF8'
    : isCrimson
      ? '#210C11'
      : isArtist
        ? '#141218'
        : '#131C2D';
  const fg = isLight ? '#141312' : '#F8F6F2';
  const muted = isLight ? '#645E56' : '#A4ACB8';
  const border = isLight ? '#D7CFC2' : isCrimson ? '#631D27' : '#263248';
  const accent = isCrimson ? '#FF2E3A' : isArtist ? '#DFB160' : '#3B82F6';

  const isVertical = item.aspectRatio.includes('9:16') || item.aspectRatio.includes('4:5') || item.aspectRatio.includes('A4') || item.aspectRatio.includes('A5');
  const isWide = item.aspectRatio.includes('16:9') || item.aspectRatio.includes('3:1') || item.aspectRatio.includes('21:9');
  const boxW = isWide ? 880 : isVertical ? 440 : 540;
  const boxH = isWide ? 495 : isVertical ? 580 : 540;
  const boxX = Math.round((1200 - boxW) / 2);
  const boxY = Math.round((900 - boxH) / 2) + 18;
  const fontFamily = isArtist || isLight ? 'Georgia, Times New Roman, serif' : 'Helvetica, Arial, sans-serif';

  const motif = isArtist
    ? `<circle cx="${boxX + boxW - 110}" cy="${boxY + 130}" r="66" fill="none" stroke="${accent}" stroke-width="2" stroke-opacity="0.55" />
       <circle cx="${boxX + boxW - 110}" cy="${boxY + 130}" r="22" fill="${accent}" fill-opacity="0.85" />`
    : `<rect x="${boxX + boxW - 150}" y="${boxY + 46}" width="104" height="16" fill="${accent}" fill-opacity="0.85" />
       <rect x="${boxX + boxW - 150}" y="${boxY + 72}" width="64" height="8" fill="${border}" />`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900" viewBox="0 0 1200 900">
  <rect width="1200" height="900" fill="${bg}" />
  <line x1="64" y1="96" x2="1136" y2="96" stroke="${border}" stroke-width="1.5" />
  <text x="64" y="72" fill="${accent}" font-family="Courier, monospace" font-size="16" font-weight="bold" letter-spacing="3">${escapeSvgText(`PLATE 0${index + 1} · ${audience.toUpperCase()} · ${category.toUpperCase()}`)}</text>
  <text x="1136" y="72" fill="${muted}" font-family="Courier, monospace" font-size="15" text-anchor="end">${escapeSvgText(`${item.format} · ${item.dimensions}`)}</text>

  <rect x="${boxX}" y="${boxY}" width="${boxW}" height="${boxH}" fill="${cardBg}" stroke="${border}" stroke-width="2" />
  <rect x="${boxX}" y="${boxY}" width="${boxW}" height="8" fill="${accent}" />
  ${motif}
  <text x="${boxX + 42}" y="${boxY + 72}" fill="${accent}" font-family="Courier, monospace" font-size="14" font-weight="bold" letter-spacing="2">${escapeSvgText(productTitle.slice(0, 34).toUpperCase())}</text>
  <text x="${boxX + 42}" y="${boxY + 148}" fill="${fg}" font-family="${fontFamily}" font-size="30" font-weight="bold">${escapeSvgText(item.title.slice(0, 26))}</text>
  <line x1="${boxX + 42}" y1="${boxY + 186}" x2="${boxX + boxW - 42}" y2="${boxY + 186}" stroke="${border}" stroke-width="1" />
  <text x="${boxX + 42}" y="${boxY + 230}" fill="${muted}" font-family="Helvetica, Arial, sans-serif" font-size="17">${escapeSvgText((item.notes || 'Art-directed studio deliverable curated by KeedoHub').slice(0, 48))}</text>
  <rect x="${boxX + 42}" y="${boxY + boxH - 96}" width="180" height="36" fill="${accent}" />
  <text x="${boxX + 132}" y="${boxY + boxH - 72}" fill="#FFFFFF" font-family="Courier, monospace" font-size="14" font-weight="bold" text-anchor="middle">${escapeSvgText(item.aspectRatio.toUpperCase().slice(0, 18))}</text>
  <text x="${boxX + boxW - 42}" y="${boxY + boxH - 72}" fill="${muted}" font-family="Courier, monospace" font-size="14" text-anchor="end">${escapeSvgText(item.dimensions)}</text>
</svg>`;

  return toSvgDataUrl(svg);
}

/**
 * Generates an interactive data-URI architectural spec preview sheet tailored to a product
 * so detail previews show real deliverable specifications without repeating stock thumbnails.
 */
export function buildProductSpecSheetDataUrl(
  product: Pick<
    CreativeProduct,
    'title' | 'audience' | 'category' | 'subcategory' | 'version' | 'deliverablesSummary' | 'dimensionSpecs'
  >,
): string {
  const deliverables = (product.deliverablesSummary || []).slice(0, 4);
  const specs = (product.dimensionSpecs || []).slice(0, 3);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900" viewBox="0 0 1200 900">
  <rect width="1200" height="900" fill="#09090B" />
  <rect x="44" y="44" width="1112" height="812" fill="#101013" stroke="#27272A" stroke-width="2" />
  <rect x="44" y="44" width="1112" height="8" fill="#FF1E1E" />
  <text x="84" y="106" fill="#FF1E1E" font-family="Courier, monospace" font-size="18" font-weight="bold" letter-spacing="3">KEEDOHUB CREATIVE SPECIFICATION SHEET</text>
  <text x="84" y="164" fill="#FFFFFF" font-family="Helvetica, Arial, sans-serif" font-size="38" font-weight="bold">${escapeSvgText(product.title.slice(0, 44))}</text>
  <text x="84" y="206" fill="#A1A1AA" font-family="Courier, monospace" font-size="18">${escapeSvgText(`${product.audience}  ·  ${product.category}  ·  ${product.version || 'v1.0'}`)}</text>
  <line x1="84" y1="240" x2="1116" y2="240" stroke="#27272A" stroke-width="1.5" />

  <text x="84" y="294" fill="#E4E4E7" font-family="Courier, monospace" font-size="17" font-weight="bold">INCLUDED DELIVERABLES</text>
  ${deliverables
    .map(
      (d, idx) => `
    <rect x="84" y="${318 + idx * 62}" width="620" height="46" fill="#16161A" stroke="#27272A" stroke-width="1" />
    <rect x="84" y="${318 + idx * 62}" width="6" height="46" fill="#FF1E1E" />
    <text x="108" y="${347 + idx * 62}" fill="#F4F4F5" font-family="Helvetica, Arial, sans-serif" font-size="18">${escapeSvgText(d.slice(0, 56))}</text>
  `,
    )
    .join('')}

  <text x="744" y="294" fill="#E4E4E7" font-family="Courier, monospace" font-size="17" font-weight="bold">ARTBOARD SPECS</text>
  ${specs
    .map(
      (s, idx) => `
    <rect x="744" y="${318 + idx * 108}" width="372" height="90" fill="#141418" stroke="#2E2E34" stroke-width="1" />
    <text x="766" y="${352 + idx * 108}" fill="#FFFFFF" font-family="Helvetica, Arial, sans-serif" font-size="19" font-weight="bold">${escapeSvgText(s.platform.slice(0, 28))}</text>
    <text x="766" y="${384 + idx * 108}" fill="#FF4D4D" font-family="Courier, monospace" font-size="16">${escapeSvgText(s.dimensions)}</text>
  `,
    )
    .join('')}

  <line x1="84" y1="766" x2="1116" y2="766" stroke="#27272A" stroke-width="1.5" />
  <text x="84" y="810" fill="#71717A" font-family="Courier, monospace" font-size="16">CURATED STUDIO PACK  ·  ADMIN QC &amp; APPROVAL  ·  KEEDOHUB CREATIVE ECOSYSTEM</text>
</svg>`;

  return toSvgDataUrl(svg);
}

/**
 * Resolves all individual visual designs inside a CreativeProduct pack (`packItems` + linked template/family),
 * prioritizing curated flagship artworks, custom uploaded previews, and linked studio designs.
 */
export function resolvePackDesignsForProduct(product: CreativeProduct): ResolvedPackDesignSlide[] {
  const cacheKey = `${product.id}:${product.updatedAt || ''}:${product.packItems?.length || 0}:${product.linkedTemplateId || ''}`;
  const cached = packDesignsCache.get(cacheKey);
  if (cached) return cached;

  const slides: ResolvedPackDesignSlide[] = [];
  const rawPackItems = Array.isArray(product.packItems) ? product.packItems : [];

  if (rawPackItems.length > 0) {
    rawPackItems.forEach((item, index) => {
      if (item.previewUrl) {
        slides.push({
          ...item,
          previewUrl: item.previewUrl,
          sourceKind: 'custom-artboard',
        });
        return;
      }
      if (item.artworkId && FLAGSHIP_ARTWORKS_BY_ID[item.artworkId]) {
        const flagshipSpec = FLAGSHIP_ARTWORKS_BY_ID[item.artworkId];
        slides.push({
          ...item,
          artworkId: flagshipSpec.artworkId,
          artDirectionNote: flagshipSpec.artDirectionNote,
          notes: item.notes || flagshipSpec.artDirectionNote,
          previewUrl: buildFlagshipArtworkSvgDataUrl(flagshipSpec),
          sourceKind: 'flagship-artboard',
        });
        return;
      }
      const resolved = resolveCanvasDesignByTemplateId(item.templateId);
      if (resolved) {
        const renderedUrl = renderCanvasDesignToPreviewDataUrl(
          resolved.design,
          `${product.id}:${item.id}:${item.templateId}`,
        );
        slides.push({
          ...item,
          canvasDesign: resolved.design,
          previewUrl: renderedUrl,
          sourceKind: resolved.sourceKind,
        });
        return;
      }
      slides.push({
        ...item,
        previewUrl: buildPackItemArtboardSvgDataUrl({
          productTitle: product.title,
          audience: product.audience,
          category: product.category,
          item,
          index,
        }),
        sourceKind: 'spec-preview',
      });
    });
  } else {
    // Fallback resolution when an older Firestore doc omits packItems: use linkedTemplateId + deliverablesSummary
    const primaryResolved = resolveCanvasDesignByTemplateId(product.linkedTemplateId);
    if (primaryResolved) {
      const spec = product.dimensionSpecs[0];
      slides.push({
        id: `${product.id}-primary-design`,
        title: primaryResolved.design.name || product.title,
        format: product.supportedFormats[0] || 'PNG',
        dimensions: spec?.dimensions || `${primaryResolved.design.width}×${primaryResolved.design.height}`,
        aspectRatio: spec?.aspectRatio || '1:1 Square',
        templateId: product.linkedTemplateId,
        canvasDesign: primaryResolved.design,
        previewUrl: renderCanvasDesignToPreviewDataUrl(primaryResolved.design, `${product.id}:primary`),
        paletteMode: 'Dark Studio',
        notes: product.summary,
        sourceKind: primaryResolved.sourceKind,
      });
    }

    (product.deliverablesSummary || []).slice(0, 3).forEach((summaryItem, idx) => {
      const spec = product.dimensionSpecs[idx] || product.dimensionSpecs[0];
      const fallbackItem: PackDesignItem = {
        id: `${product.id}-deliverable-${idx + 1}`,
        title: summaryItem,
        format: product.supportedFormats[idx % Math.max(1, product.supportedFormats.length)] || 'PNG',
        dimensions: spec?.dimensions || '1080×1350',
        aspectRatio: spec?.aspectRatio || '4:5 Portrait',
        paletteMode: idx === 1 ? 'Monochrome Light' : idx === 2 ? 'Accent Crimson' : 'Dark Studio',
      };
      slides.push({
        ...fallbackItem,
        previewUrl: buildPackItemArtboardSvgDataUrl({
          productTitle: product.title,
          audience: product.audience,
          category: product.category,
          item: fallbackItem,
          index: idx,
        }),
        sourceKind: 'spec-preview',
      });
    });
  }

  packDesignsCache.set(cacheKey, slides);
  return slides;
}

/**
 * Resolves a rich multi-slide preview gallery for any CreativeProduct, combining:
 * 1) Primary pack showcase artwork
 * 2) Admin-uploaded custom gallery slides
 * 3) Every individual design resolved from `packItems` / linked Canvas templates
 * 4) Specification matrix sheet
 */
export function resolveProductPreviewGallery(product: CreativeProduct): ProductPreviewItem[] {
  const seen = new Set<string>();
  const items: ProductPreviewItem[] = [];

  const pushUnique = (item: ProductPreviewItem) => {
    if (!item.url || seen.has(item.url)) return;
    seen.add(item.url);
    items.push(item);
  };

  if (product.previewImageUrl) {
    pushUnique({
      url: product.previewImageUrl,
      alt: product.previewAlt || product.title,
      caption: 'Primary Pack Showcase',
    });
  }

  for (const extra of product.previewGallery || []) {
    pushUnique(extra);
  }

  const resolvedSlides = resolvePackDesignsForProduct(product);
  for (const slide of resolvedSlides) {
    pushUnique({
      url: slide.previewUrl,
      alt: `${product.title} — ${slide.title}`,
      caption: `${slide.title} (${slide.format} · ${slide.dimensions})`,
    });
  }

  pushUnique({
    url: buildProductSpecSheetDataUrl(product),
    alt: `${product.title} specification sheet`,
    caption: 'Deliverables & Artboard Specification Sheet',
  });

  return items;
}
