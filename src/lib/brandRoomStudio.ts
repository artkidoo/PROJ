import type {
  BrandColorSwatch,
  BrandTypographySpec,
  ContentPillar,
  ContentSeries,
  KeedoBrandIdentity,
  MarketingCategoryArea,
  MarketingContentStatus,
  MarketingContentType,
  MarketingFormatSpec,
  MarketingMasterTemplate,
  MarketingPlatform,
} from '../types/brandRoom';
import type { CanvasDesign, CanvasElement } from '../types/designStudio';
import artistShowcasePortrait from '../assets/images/artist_showcase_portrait_1792791744296.jpg';
import brandIdentitySystem from '../assets/images/brand_identity_system_1795183778885.jpg';
import lyricalBrandStationery from '../assets/images/lyrical_ent_brand_stationery_1792793391733.jpg';
import lyricalStudioHero from '../assets/images/lyrical_ent_studio_hero_1792791743831.jpg';
import motionVisualizerStage from '../assets/images/motion_visualizer_stage_1795183779858.jpg';
import creativeDirectorStudio from '../assets/images/creative_director_studio_1795183778524.jpg';
import keedohubLogoTransparent from '../assets/images/keedohub_logo_transparent.png';
import {
  buildCollection001MasterTemplates,
  MARKETING_COLLECTION_001_NAME,
  MARKETING_COLLECTION_001_SERIES_ID,
} from '../data/marketingCollection001';

export const MARKETING_PLATFORMS: MarketingPlatform[] = [
  'Instagram',
  'Facebook',
  'TikTok',
  'LinkedIn',
  'YouTube',
  'X',
  'Pinterest',
  'Website & Email',
  'Print & Offline',
];

export const MARKETING_CONTENT_TYPES: MarketingContentType[] = [
  'Single-image post',
  'Carousel post',
  'Story',
  'Reel',
  'Short-form video',
  'Motion graphic',
  'Promotional poster',
  'Service advertisement',
  'Product advertisement',
  'Portfolio post',
  'Educational graphic',
  'Infographic',
  'Testimonial',
  'Announcement',
  'Event graphic',
  'Website banner',
  'Print advertisement',
  'Brochure',
  'Company presentation',
];

export const MARKETING_STATUS_OPTIONS: MarketingContentStatus[] = [
  'Draft',
  'Planned',
  'Approved',
  'Scheduled',
  'Published',
  'Archived',
];

export const ARTIST_MARKETING_TOPICS = [
  'Music release creative support',
  'Cover artwork',
  'Streaming platform graphics',
  'Artist branding',
  'Electronic press kits',
  'Lyric videos',
  'Visualisers',
  'Music promotional graphics',
  'Artist content packs',
  'Music career presentation',
  'Artist creative resources',
] as const;

export const BRAND_BUSINESS_MARKETING_TOPICS = [
  'Brand identity',
  'Social media design',
  'Business documents',
  'Company profiles',
  'Proposals',
  'Quotations',
  'Invoices',
  'Presentations',
  'Marketing materials',
  'Business promotional graphics',
  'Creative production services',
  'Brand consistency',
] as const;

export const ADVERTISING_TOPICS = [
  'Service promotions',
  'Product promotions',
  'Special offers',
  'New service announcements',
  'Product launches',
  'Seasonal promotions',
  'Event promotions',
  'Lead-generation graphics',
  'Retargeting creative variations',
] as const;

export const MOTION_VIDEO_TOPICS = [
  'Vertical promotional videos',
  'Reels',
  'TikTok videos',
  'YouTube Shorts',
  'Motion posters',
  'Animated advertisements',
  'Logo animations',
  'Service explainers',
  'Product teasers',
  'Video covers and thumbnails',
] as const;

export const WEBSITE_DIGITAL_TOPICS = [
  'Homepage hero banners',
  'Service banners',
  'Promotional headers',
  'Website advertisements',
  'Email headers',
  'Digital promotional graphics',
] as const;

export const PRINT_OFFLINE_TOPICS = [
  'Flyers',
  'Posters',
  'Brochures',
  'Banners',
  'Business cards',
  'Company profiles',
  'Event materials',
  'Presentation materials',
  'Print promotional materials',
] as const;

export const MARKETING_PLATFORM_FORMATS: MarketingFormatSpec[] = [
  // Instagram
  {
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
    cropRule: 'Keep primary typography and marks inside center 86% × 82% frame; grid thumbnails center-crop to 1:1.',
    recommendedFormats: ['PNG', 'JPG', 'SVG'],
  },
  {
    id: 'ig-square',
    platform: 'Instagram',
    label: 'Instagram Square Post (1:1)',
    width: 1080,
    height: 1080,
    aspectLabel: '1:1',
    canvasAspectRatio: '1:1 Square',
    safeAreaTopPct: 8,
    safeAreaBottomPct: 8,
    safeAreaSidePct: 8,
    cropRule: 'Maintain 8% peripheral margin for feed and profile grid alignment.',
    recommendedFormats: ['PNG', 'JPG', 'SVG'],
  },
  {
    id: 'ig-story',
    platform: 'Instagram',
    label: 'Instagram Story (9:16)',
    width: 1080,
    height: 1920,
    aspectLabel: '9:16',
    canvasAspectRatio: '9:16 Vertical Story',
    safeAreaTopPct: 14,
    safeAreaBottomPct: 20,
    safeAreaSidePct: 7,
    cropRule: 'Reserve top 14% for profile bar and bottom 20% for reply/CTA chrome.',
    recommendedFormats: ['PNG', 'JPG', 'MP4', 'SVG'],
  },
  {
    id: 'ig-reels',
    platform: 'Instagram',
    label: 'Instagram Reels (9:16)',
    width: 1080,
    height: 1920,
    aspectLabel: '9:16',
    canvasAspectRatio: '9:16 Vertical Story',
    safeAreaTopPct: 14,
    safeAreaBottomPct: 24,
    safeAreaSidePct: 8,
    cropRule: 'Clear bottom 24% and right 14% for Reels captions, audio ticker, and engagement icons.',
    recommendedFormats: ['MP4', 'PNG', 'JPG'],
  },
  {
    id: 'ig-carousel',
    platform: 'Instagram',
    label: 'Instagram Carousel Slide (4:5)',
    width: 1080,
    height: 1350,
    aspectLabel: '4:5',
    canvasAspectRatio: '4:5 Portrait',
    safeAreaTopPct: 8,
    safeAreaBottomPct: 10,
    safeAreaSidePct: 7,
    cropRule: 'Align continuous horizontal guide lines across slides; keep swipe cues at bottom-right safe area.',
    recommendedFormats: ['PNG', 'JPG', 'PDF', 'ZIP'],
  },
  {
    id: 'ig-profile-promo',
    platform: 'Instagram',
    label: 'Instagram Profile / Promo Card (1:1)',
    width: 1080,
    height: 1080,
    aspectLabel: '1:1',
    canvasAspectRatio: '1:1 Square',
    safeAreaTopPct: 10,
    safeAreaBottomPct: 10,
    safeAreaSidePct: 10,
    cropRule: 'Center circular-safe focal zone for avatar/pin compatibility.',
    recommendedFormats: ['PNG', 'SVG', 'JPG'],
  },

  // Facebook
  {
    id: 'fb-feed-portrait',
    platform: 'Facebook',
    label: 'Facebook Feed Portrait (4:5)',
    width: 1080,
    height: 1350,
    aspectLabel: '4:5',
    canvasAspectRatio: '4:5 Portrait',
    safeAreaTopPct: 8,
    safeAreaBottomPct: 8,
    safeAreaSidePct: 7,
    cropRule: 'Prioritize bold contrast in center 85% for mobile timeline clarity.',
    recommendedFormats: ['PNG', 'JPG', 'SVG'],
  },
  {
    id: 'fb-square',
    platform: 'Facebook',
    label: 'Facebook Square Post (1:1)',
    width: 1080,
    height: 1080,
    aspectLabel: '1:1',
    canvasAspectRatio: '1:1 Square',
    safeAreaTopPct: 8,
    safeAreaBottomPct: 8,
    safeAreaSidePct: 8,
    cropRule: 'Maintain crisp 8% outer margin across desktop and mobile feeds.',
    recommendedFormats: ['PNG', 'JPG', 'SVG'],
  },
  {
    id: 'fb-story',
    platform: 'Facebook',
    label: 'Facebook Story (9:16)',
    width: 1080,
    height: 1920,
    aspectLabel: '9:16',
    canvasAspectRatio: '9:16 Vertical Story',
    safeAreaTopPct: 14,
    safeAreaBottomPct: 20,
    safeAreaSidePct: 7,
    cropRule: 'Clear top 14% and bottom 20% UI zones.',
    recommendedFormats: ['PNG', 'MP4', 'JPG'],
  },
  {
    id: 'fb-cover',
    platform: 'Facebook',
    label: 'Facebook Page Cover Graphic (16:9)',
    width: 1640,
    height: 924,
    aspectLabel: '16:9',
    canvasAspectRatio: '16:9 Landscape',
    safeAreaTopPct: 12,
    safeAreaBottomPct: 14,
    safeAreaSidePct: 12,
    cropRule: 'Desktop & mobile crop dynamically; keep core wordmark and CTA in central 76% × 74% band.',
    recommendedFormats: ['PNG', 'JPG', 'SVG'],
  },
  {
    id: 'fb-promo-ad',
    platform: 'Facebook',
    label: 'Facebook Promotional Ad (1200×628)',
    width: 1200,
    height: 628,
    aspectLabel: '1.91:1',
    canvasAspectRatio: '16:9 Landscape',
    safeAreaTopPct: 10,
    safeAreaBottomPct: 10,
    safeAreaSidePct: 8,
    cropRule: 'High-contrast headline readability; keep text footprint balanced for Meta ad placements.',
    recommendedFormats: ['PNG', 'JPG', 'SVG'],
  },
  {
    id: 'fb-event',
    platform: 'Facebook',
    label: 'Facebook Event Banner (1920×1005)',
    width: 1920,
    height: 1005,
    aspectLabel: '1.91:1',
    canvasAspectRatio: '16:9 Landscape',
    safeAreaTopPct: 10,
    safeAreaBottomPct: 12,
    safeAreaSidePct: 8,
    cropRule: 'Keep event title, date, and KeedoHub seal clear of bottom-left overlay badge.',
    recommendedFormats: ['PNG', 'JPG', 'SVG'],
  },

  // TikTok
  {
    id: 'tt-vertical-video',
    platform: 'TikTok',
    label: 'TikTok Vertical Video (9:16)',
    width: 1080,
    height: 1920,
    aspectLabel: '9:16',
    canvasAspectRatio: '9:16 Vertical Story',
    safeAreaTopPct: 15,
    safeAreaBottomPct: 26,
    safeAreaSidePct: 10,
    cropRule: 'Leave bottom 26% for video caption/sound bar and right 15% for vertical action rail.',
    recommendedFormats: ['MP4', 'WEBM', 'PNG'],
  },
  {
    id: 'tt-video-cover',
    platform: 'TikTok',
    label: 'TikTok Video Cover (9:16)',
    width: 1080,
    height: 1920,
    aspectLabel: '9:16',
    canvasAspectRatio: '9:16 Vertical Story',
    safeAreaTopPct: 20,
    safeAreaBottomPct: 25,
    safeAreaSidePct: 8,
    cropRule: 'Place cover headline inside central 3:4 profile grid crop window.',
    recommendedFormats: ['PNG', 'JPG'],
  },
  {
    id: 'tt-promo-graphic',
    platform: 'TikTok',
    label: 'TikTok Photo Carousel / Promo (9:16)',
    width: 1080,
    height: 1920,
    aspectLabel: '9:16',
    canvasAspectRatio: '9:16 Vertical Story',
    safeAreaTopPct: 14,
    safeAreaBottomPct: 24,
    safeAreaSidePct: 9,
    cropRule: 'Protect lower description stack and right-side icon rail.',
    recommendedFormats: ['PNG', 'JPG', 'SVG'],
  },
  {
    id: 'tt-motion-ad',
    platform: 'TikTok',
    label: 'TikTok Motion Ad (9:16)',
    width: 1080,
    height: 1920,
    aspectLabel: '9:16',
    canvasAspectRatio: '9:16 Vertical Story',
    safeAreaTopPct: 15,
    safeAreaBottomPct: 28,
    safeAreaSidePct: 10,
    cropRule: 'Account for TikTok Sponsored CTA button in lower 28% safe margin.',
    recommendedFormats: ['MP4', 'PNG'],
  },

  // LinkedIn
  {
    id: 'li-square',
    platform: 'LinkedIn',
    label: 'LinkedIn Square Post (1:1)',
    width: 1080,
    height: 1080,
    aspectLabel: '1:1',
    canvasAspectRatio: '1:1 Square',
    safeAreaTopPct: 8,
    safeAreaBottomPct: 8,
    safeAreaSidePct: 8,
    cropRule: 'Clean editorial margin for business & creative executive feeds.',
    recommendedFormats: ['PNG', 'JPG', 'SVG'],
  },
  {
    id: 'li-landscape',
    platform: 'LinkedIn',
    label: 'LinkedIn Landscape Post (1200×627)',
    width: 1200,
    height: 627,
    aspectLabel: '1.91:1',
    canvasAspectRatio: '16:9 Landscape',
    safeAreaTopPct: 10,
    safeAreaBottomPct: 10,
    safeAreaSidePct: 8,
    cropRule: 'Structured left/right split composition for link shares and company announcements.',
    recommendedFormats: ['PNG', 'JPG', 'SVG'],
  },
  {
    id: 'li-company-banner',
    platform: 'LinkedIn',
    label: 'LinkedIn Company Page Banner (1128×191)',
    width: 1128,
    height: 191,
    aspectLabel: '5.9:1',
    canvasAspectRatio: '16:9 Landscape',
    safeAreaTopPct: 14,
    safeAreaBottomPct: 14,
    safeAreaSidePct: 10,
    cropRule: 'Wide strip banner; shift key wordmark & tagline right of bottom-left company logo overlap.',
    recommendedFormats: ['PNG', 'JPG', 'SVG'],
  },
  {
    id: 'li-portrait',
    platform: 'LinkedIn',
    label: 'LinkedIn Portrait Post (4:5)',
    width: 1080,
    height: 1350,
    aspectLabel: '4:5',
    canvasAspectRatio: '4:5 Portrait',
    safeAreaTopPct: 8,
    safeAreaBottomPct: 9,
    safeAreaSidePct: 7,
    cropRule: 'High-impact mobile portrait editorial frame for B2B thought leadership & creative showcases.',
    recommendedFormats: ['PNG', 'JPG', 'SVG'],
  },
  {
    id: 'li-document-carousel',
    platform: 'LinkedIn',
    label: 'LinkedIn Document / Carousel PDF (4:5)',
    width: 1080,
    height: 1350,
    aspectLabel: '4:5',
    canvasAspectRatio: '4:5 Portrait',
    safeAreaTopPct: 8,
    safeAreaBottomPct: 10,
    safeAreaSidePct: 8,
    cropRule: 'Export high-contrast multi-page PDF carousel with generous typographic hierarchy.',
    recommendedFormats: ['PDF', 'PNG', 'SVG'],
  },
  {
    id: 'li-promo',
    platform: 'LinkedIn',
    label: 'LinkedIn Executive Promo Graphic (1200×627)',
    width: 1200,
    height: 627,
    aspectLabel: '1.91:1',
    canvasAspectRatio: '16:9 Landscape',
    safeAreaTopPct: 10,
    safeAreaBottomPct: 10,
    safeAreaSidePct: 8,
    cropRule: 'Clear focal message + brand authority line.',
    recommendedFormats: ['PNG', 'JPG', 'SVG'],
  },

  // YouTube
  {
    id: 'yt-thumbnail',
    platform: 'YouTube',
    label: 'YouTube Thumbnail (1280×720)',
    width: 1280,
    height: 720,
    aspectLabel: '16:9',
    canvasAspectRatio: 'YouTube Thumbnail',
    safeAreaTopPct: 8,
    safeAreaBottomPct: 14,
    safeAreaSidePct: 6,
    cropRule: 'Keep bottom-right duration timestamp corner unobstructed.',
    recommendedFormats: ['PNG', 'JPG'],
  },
  {
    id: 'yt-banner',
    platform: 'YouTube',
    label: 'YouTube Channel Banner (2560×1440)',
    width: 2560,
    height: 1440,
    aspectLabel: '16:9',
    canvasAspectRatio: '16:9 Landscape',
    safeAreaTopPct: 35,
    safeAreaBottomPct: 35,
    safeAreaSidePct: 20,
    cropRule: 'Keep critical logo and headline inside central 1546 × 423 safe band for all devices.',
    recommendedFormats: ['PNG', 'JPG', 'SVG'],
  },
  {
    id: 'yt-shorts',
    platform: 'YouTube',
    label: 'YouTube Shorts Graphic / Video (9:16)',
    width: 1080,
    height: 1920,
    aspectLabel: '9:16',
    canvasAspectRatio: '9:16 Vertical Story',
    safeAreaTopPct: 14,
    safeAreaBottomPct: 25,
    safeAreaSidePct: 10,
    cropRule: 'Protect bottom channel attribution bar and right reaction icons.',
    recommendedFormats: ['MP4', 'PNG', 'JPG'],
  },
  {
    id: 'yt-video-promo',
    platform: 'YouTube',
    label: 'YouTube Video Endscreen / Promo (1920×1080)',
    width: 1920,
    height: 1080,
    aspectLabel: '16:9',
    canvasAspectRatio: '16:9 Landscape',
    safeAreaTopPct: 8,
    safeAreaBottomPct: 10,
    safeAreaSidePct: 8,
    cropRule: 'Frame cleanly for 1080p widescreen playback.',
    recommendedFormats: ['PNG', 'MP4', 'SVG'],
  },

  // X
  {
    id: 'x-landscape',
    platform: 'X',
    label: 'X Landscape Post (1600×900)',
    width: 1600,
    height: 900,
    aspectLabel: '16:9',
    canvasAspectRatio: '16:9 Landscape',
    safeAreaTopPct: 8,
    safeAreaBottomPct: 8,
    safeAreaSidePct: 7,
    cropRule: 'Single-image 16:9 prevents unexpected timeline clipping.',
    recommendedFormats: ['PNG', 'JPG', 'SVG'],
  },
  {
    id: 'x-square',
    platform: 'X',
    label: 'X Square Post (1200×1200)',
    width: 1200,
    height: 1200,
    aspectLabel: '1:1',
    canvasAspectRatio: '1:1 Square',
    safeAreaTopPct: 8,
    safeAreaBottomPct: 8,
    safeAreaSidePct: 8,
    cropRule: 'Works across single card and multi-image gallery previews.',
    recommendedFormats: ['PNG', 'JPG', 'SVG'],
  },
  {
    id: 'x-header',
    platform: 'X',
    label: 'X Profile Header Banner (1500×500)',
    width: 1500,
    height: 500,
    aspectLabel: '3:1',
    canvasAspectRatio: '16:9 Landscape',
    safeAreaTopPct: 12,
    safeAreaBottomPct: 18,
    safeAreaSidePct: 12,
    cropRule: 'Keep bottom-left avatar overlay zone free of critical copy.',
    recommendedFormats: ['PNG', 'JPG', 'SVG'],
  },

  // Pinterest
  {
    id: 'pin-standard',
    platform: 'Pinterest',
    label: 'Pinterest Standard Pin (1000×1500)',
    width: 1000,
    height: 1500,
    aspectLabel: '2:3',
    canvasAspectRatio: '4:5 Portrait',
    safeAreaTopPct: 7,
    safeAreaBottomPct: 10,
    safeAreaSidePct: 7,
    cropRule: 'Editorial tall framing ideal for brand identity showcases and moodboards.',
    recommendedFormats: ['PNG', 'JPG'],
  },
  {
    id: 'pin-square',
    platform: 'Pinterest',
    label: 'Pinterest Square Pin (1000×1000)',
    width: 1000,
    height: 1000,
    aspectLabel: '1:1',
    canvasAspectRatio: '1:1 Square',
    safeAreaTopPct: 8,
    safeAreaBottomPct: 8,
    safeAreaSidePct: 8,
    cropRule: 'Clean square framing.',
    recommendedFormats: ['PNG', 'JPG'],
  },
  {
    id: 'pin-idea',
    platform: 'Pinterest',
    label: 'Pinterest Idea Pin (1080×1920)',
    width: 1080,
    height: 1920,
    aspectLabel: '9:16',
    canvasAspectRatio: '9:16 Vertical Story',
    safeAreaTopPct: 12,
    safeAreaBottomPct: 18,
    safeAreaSidePct: 8,
    cropRule: 'Protect top & bottom creator metadata areas.',
    recommendedFormats: ['PNG', 'MP4', 'JPG'],
  },

  // Website & Email
  {
    id: 'web-hero-banner',
    platform: 'Website & Email',
    label: 'Homepage Hero Banner (1920×1080)',
    width: 1920,
    height: 1080,
    aspectLabel: '16:9',
    canvasAspectRatio: '16:9 Landscape',
    safeAreaTopPct: 10,
    safeAreaBottomPct: 12,
    safeAreaSidePct: 8,
    cropRule: 'Reserve focal subject right-of-center or backdrop dark scrim for crisp headline contrast.',
    recommendedFormats: ['PNG', 'JPG', 'SVG'],
  },
  {
    id: 'web-service-banner',
    platform: 'Website & Email',
    label: 'Service Showcase Banner (1600×900)',
    width: 1600,
    height: 900,
    aspectLabel: '16:9',
    canvasAspectRatio: '16:9 Landscape',
    safeAreaTopPct: 10,
    safeAreaBottomPct: 10,
    safeAreaSidePct: 8,
    cropRule: 'Balanced split-screen spacing for service capability headings.',
    recommendedFormats: ['PNG', 'JPG', 'SVG'],
  },
  {
    id: 'web-promo-header',
    platform: 'Website & Email',
    label: 'Website Promotional Header (1440×600)',
    width: 1440,
    height: 600,
    aspectLabel: '2.4:1',
    canvasAspectRatio: '16:9 Landscape',
    safeAreaTopPct: 12,
    safeAreaBottomPct: 12,
    safeAreaSidePct: 8,
    cropRule: 'Single crisp offer headline + CTA frame.',
    recommendedFormats: ['PNG', 'JPG', 'SVG'],
  },
  {
    id: 'web-ad-card',
    platform: 'Website & Email',
    label: 'Website Promotional Ad (1200×628)',
    width: 1200,
    height: 628,
    aspectLabel: '1.91:1',
    canvasAspectRatio: '16:9 Landscape',
    safeAreaTopPct: 9,
    safeAreaBottomPct: 9,
    safeAreaSidePct: 7,
    cropRule: 'Keep call-to-action button and KeedoHub mark cleanly bounded.',
    recommendedFormats: ['PNG', 'JPG', 'SVG'],
  },
  {
    id: 'email-header',
    platform: 'Website & Email',
    label: 'Email Campaign Header (1200×400)',
    width: 1200,
    height: 400,
    aspectLabel: '3:1',
    canvasAspectRatio: '16:9 Landscape',
    safeAreaTopPct: 14,
    safeAreaBottomPct: 14,
    safeAreaSidePct: 8,
    cropRule: 'Compact horizontal strip; enforce >= 32px equivalent legibility on mobile mail clients.',
    recommendedFormats: ['PNG', 'JPG', 'SVG'],
  },
  {
    id: 'digital-promo-graphic',
    platform: 'Website & Email',
    label: 'Digital Promotional Feature (1200×900)',
    width: 1200,
    height: 900,
    aspectLabel: '4:3',
    canvasAspectRatio: '1:1 Square',
    safeAreaTopPct: 8,
    safeAreaBottomPct: 8,
    safeAreaSidePct: 8,
    cropRule: '4:3 editorial module spacing for newsletters and landing pages.',
    recommendedFormats: ['PNG', 'JPG', 'SVG'],
  },

  // Print & Offline
  {
    id: 'print-poster-a3',
    platform: 'Print & Offline',
    label: 'Event / Promo Poster (A3 / A4 · 300 DPI eq)',
    width: 1414,
    height: 2000,
    aspectLabel: '1:1.41 (ISO A)',
    canvasAspectRatio: 'Print / Poster',
    safeAreaTopPct: 6,
    safeAreaBottomPct: 6,
    safeAreaSidePct: 6,
    cropRule: 'Include 6% print trim/bleed margin around all key text and seals.',
    recommendedFormats: ['PDF', 'PNG', 'SVG'],
    printDpi: 300,
  },
  {
    id: 'print-flyer-a5',
    platform: 'Print & Offline',
    label: 'Promotional Flyer (A5 Vertical · 300 DPI eq)',
    width: 1414,
    height: 2000,
    aspectLabel: 'ISO Portrait',
    canvasAspectRatio: 'Print / Poster',
    safeAreaTopPct: 6,
    safeAreaBottomPct: 6,
    safeAreaSidePct: 6,
    cropRule: 'Clear top event/service hierarchy and bottom contact block within trim lines.',
    recommendedFormats: ['PDF', 'PNG', 'SVG'],
    printDpi: 300,
  },
  {
    id: 'print-brochure',
    platform: 'Print & Offline',
    label: 'Agency Brochure Cover / Spread (Landscape)',
    width: 2000,
    height: 1414,
    aspectLabel: '1.41:1',
    canvasAspectRatio: '16:9 Landscape',
    safeAreaTopPct: 6,
    safeAreaBottomPct: 6,
    safeAreaSidePct: 6,
    cropRule: 'Leave central spine fold clear when laying out bi-fold spreads.',
    recommendedFormats: ['PDF', 'SVG', 'PNG'],
    printDpi: 300,
  },
  {
    id: 'print-rollup-banner',
    platform: 'Print & Offline',
    label: 'Pull-Up Event Banner (850×2000mm Ratio)',
    width: 1000,
    height: 2350,
    aspectLabel: '1:2.35',
    canvasAspectRatio: '9:16 Vertical Story',
    safeAreaTopPct: 6,
    safeAreaBottomPct: 10,
    safeAreaSidePct: 8,
    cropRule: 'Keep primary messaging in upper 70% (eye-level zone); bottom 10% seats inside roller base.',
    recommendedFormats: ['PDF', 'SVG', 'PNG'],
    printDpi: 150,
  },
  {
    id: 'print-business-card',
    platform: 'Print & Offline',
    label: 'Executive Business Card (3.5×2 in @ 300 DPI)',
    width: 1050,
    height: 600,
    aspectLabel: '1.75:1',
    canvasAspectRatio: '16:9 Landscape',
    safeAreaTopPct: 10,
    safeAreaBottomPct: 10,
    safeAreaSidePct: 8,
    cropRule: 'Respect 3mm bleed & trim safety for razor-sharp edge framing.',
    recommendedFormats: ['PDF', 'SVG', 'PNG'],
    printDpi: 300,
  },
  {
    id: 'print-company-profile',
    platform: 'Print & Offline',
    label: 'Company Profile Deck Cover (A4)',
    width: 1414,
    height: 2000,
    aspectLabel: 'ISO Portrait',
    canvasAspectRatio: 'Print / Poster',
    safeAreaTopPct: 6,
    safeAreaBottomPct: 6,
    safeAreaSidePct: 6,
    cropRule: 'Executive document cover margin.',
    recommendedFormats: ['PDF', 'SVG', 'PNG'],
    printDpi: 300,
  },
  {
    id: 'print-presentation',
    platform: 'Print & Offline',
    label: 'Company Presentation Slide (16:9 Widescreen)',
    width: 1920,
    height: 1080,
    aspectLabel: '16:9',
    canvasAspectRatio: '16:9 Landscape',
    safeAreaTopPct: 8,
    safeAreaBottomPct: 8,
    safeAreaSidePct: 7,
    cropRule: 'Projection-safe contrast & slide margin.',
    recommendedFormats: ['PDF', 'PNG', 'SVG'],
  },
];

export function getFormatSpecById(formatId: string): MarketingFormatSpec {
  return (
    MARKETING_PLATFORM_FORMATS.find(f => f.id === formatId) ||
    MARKETING_PLATFORM_FORMATS[0]
  );
}

export function getFormatsForPlatform(platform: MarketingPlatform): MarketingFormatSpec[] {
  return MARKETING_PLATFORM_FORMATS.filter(f => f.platform === platform);
}

const SEED_TIME = '2026-11-20T00:00:00.000Z';

export const DEFAULT_CONTENT_PILLARS: ContentPillar[] = [
  {
    id: 'pillar-brand-awareness',
    name: 'Brand Awareness',
    description: 'Communicate KeedoHub as a unified creative agency and creative production operating system for artists, brands, and businesses.',
    audience: 'All Audiences',
    coreObjectives: ['Positioning', 'Brand recall', 'Ecosystem clarity'],
    isSystemDefault: true,
    createdAt: SEED_TIME,
    updatedAt: SEED_TIME,
    createdBy: 'system',
  },
  {
    id: 'pillar-services-solutions',
    name: 'Services & Solutions',
    description: 'Highlight Creative Direction, Brand Identity, Graphic Design, Music Artwork, Motion Graphics, and Business Collateral services.',
    audience: 'All Audiences',
    coreObjectives: ['Service clarity', 'Enquiry generation', 'Turnaround transparency'],
    isSystemDefault: true,
    createdAt: SEED_TIME,
    updatedAt: SEED_TIME,
    createdBy: 'system',
  },
  {
    id: 'pillar-creative-products',
    name: 'Creative Products',
    description: 'Showcase ready-to-deploy Creative Department kits: streaming promo packs, artist EPKs, brand toolkits, and business document templates.',
    audience: 'All Audiences',
    coreObjectives: ['Product adoption', 'Workspace onboarding', 'Resource utility'],
    isSystemDefault: true,
    createdAt: SEED_TIME,
    updatedAt: SEED_TIME,
    createdBy: 'system',
  },
  {
    id: 'pillar-artist-education',
    name: 'Artist Education',
    description: 'Practical guides on DSP dimensions, release rollouts, visualisers, press kits, and cohesive era branding for independent and signed artists.',
    audience: 'Artists',
    coreObjectives: ['Artist empowerment', 'Organic shares', 'Trust building'],
    isSystemDefault: true,
    createdAt: SEED_TIME,
    updatedAt: SEED_TIME,
    createdBy: 'system',
  },
  {
    id: 'pillar-brand-business-education',
    name: 'Brand & Business Education',
    description: 'Insights on visual identity consistency, executive pitch presentation, proposal clarity, and structured commercial collateral.',
    audience: 'Brands & Businesses',
    coreObjectives: ['B2B authority', 'Advisory positioning', 'Retainer conversion'],
    isSystemDefault: true,
    createdAt: SEED_TIME,
    updatedAt: SEED_TIME,
    createdBy: 'system',
  },
  {
    id: 'pillar-industry-insights',
    name: 'Creative Industry Insights',
    description: 'Editorial commentary on design systems, music visual culture, typography craftsmanship, and creative operations.',
    audience: 'All Audiences',
    coreObjectives: ['Thought leadership', 'Editorial prestige'],
    isSystemDefault: true,
    createdAt: SEED_TIME,
    updatedAt: SEED_TIME,
    createdBy: 'system',
  },
  {
    id: 'pillar-portfolio-showcases',
    name: 'Portfolio & Project Showcases',
    description: 'Present finished creative projects, vinyl masters, brand identity books, and visual production breakdowns.',
    audience: 'All Audiences',
    coreObjectives: ['Proof of craft', 'Case study visibility'],
    isSystemDefault: true,
    createdAt: SEED_TIME,
    updatedAt: SEED_TIME,
    createdBy: 'system',
  },
  {
    id: 'pillar-behind-the-scenes',
    name: 'Behind the Scenes',
    description: 'Studio desk workflows, design proofing, colour calibration, and production pipeline moments.',
    audience: 'All Audiences',
    coreObjectives: ['Human craft', 'Production rigor'],
    isSystemDefault: true,
    createdAt: SEED_TIME,
    updatedAt: SEED_TIME,
    createdBy: 'system',
  },
  {
    id: 'pillar-client-testimonials',
    name: 'Client Testimonials',
    description: 'Verified feedback, collaboration highlights, and partnership stories from artists and organizations.',
    audience: 'All Audiences',
    coreObjectives: ['Social proof', 'Buyer confidence'],
    isSystemDefault: true,
    createdAt: SEED_TIME,
    updatedAt: SEED_TIME,
    createdBy: 'system',
  },
  {
    id: 'pillar-faq',
    name: 'Frequently Asked Questions',
    description: 'Clear answers on revision rounds, workspace workflows, deliverable file types, licensing, and timelines.',
    audience: 'All Audiences',
    coreObjectives: ['Friction reduction', 'Pre-enquiry education'],
    isSystemDefault: true,
    createdAt: SEED_TIME,
    updatedAt: SEED_TIME,
    createdBy: 'system',
  },
  {
    id: 'pillar-promotions-offers',
    name: 'Promotions & Special Offers',
    description: 'Targeted promotional campaigns, seasonal bundles, launch incentives, and studio package highlights.',
    audience: 'All Audiences',
    coreObjectives: ['Direct response', 'Lead capture'],
    isSystemDefault: true,
    createdAt: SEED_TIME,
    updatedAt: SEED_TIME,
    createdBy: 'system',
  },
  {
    id: 'pillar-community-engagement',
    name: 'Community & Engagement',
    description: 'Interactive prompts, creative polls, artist/founder check-ins, and ecosystem conversation starters.',
    audience: 'All Audiences',
    coreObjectives: ['Audience retention', 'Community dialogue'],
    isSystemDefault: true,
    createdAt: SEED_TIME,
    updatedAt: SEED_TIME,
    createdBy: 'system',
  },
  {
    id: 'pillar-company-announcements',
    name: 'Company Announcements',
    description: 'Official KeedoHub platform releases, partnerships, studio expansion updates, and operational milestones.',
    audience: 'All Audiences',
    coreObjectives: ['Brand credibility', 'Press readiness'],
    isSystemDefault: true,
    createdAt: SEED_TIME,
    updatedAt: SEED_TIME,
    createdBy: 'system',
  },
  {
    id: 'pillar-product-launches',
    name: 'Product Launches',
    description: 'Launch spotlights for new Artist, Brand, and Business Creative Department packs and templates.',
    audience: 'All Audiences',
    coreObjectives: ['Launch momentum', 'Hub activation'],
    isSystemDefault: true,
    createdAt: SEED_TIME,
    updatedAt: SEED_TIME,
    createdBy: 'system',
  },
  {
    id: 'pillar-creative-tips',
    name: 'Creative Tips & Tutorials',
    description: 'Bite-sized visual craft tutorials covering layout grids, safe areas, print resolution, and typography contrast.',
    audience: 'All Audiences',
    coreObjectives: ['Saves & bookmarks', 'Educational value'],
    isSystemDefault: true,
    createdAt: SEED_TIME,
    updatedAt: SEED_TIME,
    createdBy: 'system',
  },
];

export const DEFAULT_CONTENT_SERIES: ContentSeries[] = [
  {
    id: 'series-meet-keedohub',
    name: 'Meet KeedoHub',
    pillarId: 'pillar-brand-awareness',
    pillarName: 'Brand Awareness',
    cadence: 'Bi-weekly',
    description: 'Core brand introduction posts explaining how Artists, Brands, and Businesses operate inside KeedoHub.',
    recommendedFormats: ['Instagram Carousel Slide (4:5)', 'LinkedIn Landscape Post (1200×627)'],
    isSystemDefault: true,
    createdAt: SEED_TIME,
    updatedAt: SEED_TIME,
    createdBy: 'system',
  },
  {
    id: 'series-creative-tips',
    name: 'KeedoHub Creative Tips',
    pillarId: 'pillar-creative-tips',
    pillarName: 'Creative Tips & Tutorials',
    cadence: 'Weekly',
    description: 'Practical carousel breakdowns and single-frame craft rules for sharper visuals.',
    recommendedFormats: ['Instagram Carousel Slide (4:5)', 'LinkedIn Document / Carousel PDF (4:5)'],
    isSystemDefault: true,
    createdAt: SEED_TIME,
    updatedAt: SEED_TIME,
    createdBy: 'system',
  },
  {
    id: 'series-behind-the-work',
    name: 'Behind the Work',
    pillarId: 'pillar-behind-the-scenes',
    pillarName: 'Behind the Scenes',
    cadence: 'Weekly',
    description: 'Unfiltered studio progress, typographic tests, and sleeve proof checks.',
    recommendedFormats: ['Instagram Reels (9:16)', 'TikTok Vertical Video (9:16)', 'Instagram Feed Portrait (4:5)'],
    isSystemDefault: true,
    createdAt: SEED_TIME,
    updatedAt: SEED_TIME,
    createdBy: 'system',
  },
  {
    id: 'series-artist-spotlight',
    name: 'Artist Spotlight',
    pillarId: 'pillar-portfolio-showcases',
    pillarName: 'Portfolio & Project Showcases',
    cadence: 'Bi-weekly',
    description: 'Dedicated features showcasing music release identity systems, EPKs, and cover architecture.',
    recommendedFormats: ['Instagram Feed Portrait (4:5)', 'YouTube Shorts Graphic / Video (9:16)'],
    isSystemDefault: true,
    createdAt: SEED_TIME,
    updatedAt: SEED_TIME,
    createdBy: 'system',
  },
  {
    id: 'series-brand-breakdown',
    name: 'Brand Breakdown',
    pillarId: 'pillar-brand-business-education',
    pillarName: 'Brand & Business Education',
    cadence: 'Bi-weekly',
    description: 'Architectural dissections of logo grids, brand guidelines, and corporate stationery suites.',
    recommendedFormats: ['LinkedIn Document / Carousel PDF (4:5)', 'Instagram Carousel Slide (4:5)'],
    isSystemDefault: true,
    createdAt: SEED_TIME,
    updatedAt: SEED_TIME,
    createdBy: 'system',
  },
  {
    id: 'series-creative-desk',
    name: 'The Creative Desk',
    pillarId: 'pillar-industry-insights',
    pillarName: 'Creative Industry Insights',
    cadence: 'Weekly',
    description: 'Direct editorial notes from KeedoHub directors on design systems and creative operations.',
    recommendedFormats: ['X Landscape Post (1600×900)', 'LinkedIn Square Post (1:1)'],
    isSystemDefault: true,
    createdAt: SEED_TIME,
    updatedAt: SEED_TIME,
    createdBy: 'system',
  },
  {
    id: 'series-business-notes',
    name: 'Creative Business Notes',
    pillarId: 'pillar-brand-business-education',
    pillarName: 'Brand & Business Education',
    cadence: 'Weekly',
    description: 'Operational guides covering pitch decks, proposals, invoices, and commercial presentation.',
    recommendedFormats: ['LinkedIn Square Post (1:1)', 'Email Campaign Header (1200×400)'],
    isSystemDefault: true,
    createdAt: SEED_TIME,
    updatedAt: SEED_TIME,
    createdBy: 'system',
  },
  {
    id: 'series-what-we-create',
    name: 'What We Create',
    pillarId: 'pillar-services-solutions',
    pillarName: 'Services & Solutions',
    cadence: 'Weekly',
    description: 'Clear visual catalog of every deliverable discipline available through KeedoHub.',
    recommendedFormats: ['Instagram Square Post (1:1)', 'Facebook Feed Portrait (4:5)'],
    isSystemDefault: true,
    createdAt: SEED_TIME,
    updatedAt: SEED_TIME,
    createdBy: 'system',
  },
  {
    id: 'series-concept-to-creation',
    name: 'From Concept to Creation',
    pillarId: 'pillar-portfolio-showcases',
    pillarName: 'Portfolio & Project Showcases',
    cadence: 'Monthly',
    description: 'Before-and-after production journeys from rough brief to approved master files.',
    recommendedFormats: ['Instagram Carousel Slide (4:5)', 'YouTube Thumbnail (1280×720)'],
    isSystemDefault: true,
    createdAt: SEED_TIME,
    updatedAt: SEED_TIME,
    createdBy: 'system',
  },
  {
    id: 'series-inside-keedohub',
    name: 'Inside KeedoHub',
    pillarId: 'pillar-company-announcements',
    pillarName: 'Company Announcements',
    cadence: 'Monthly',
    description: 'Workspace highlights, Creative Department product drops, and internal capability dispatches.',
    recommendedFormats: ['Website Promotional Header (1440×600)', 'Instagram Story (9:16)'],
    isSystemDefault: true,
    createdAt: SEED_TIME,
    updatedAt: SEED_TIME,
    createdBy: 'system',
  },
  {
    id: MARKETING_COLLECTION_001_SERIES_ID,
    name: MARKETING_COLLECTION_001_NAME,
    pillarId: 'pillar-brand-awareness',
    pillarName: 'Brand Awareness',
    cadence: 'Campaign Drop',
    description:
      'Flagship 12-part experimental campaign library spanning Brand Identity & Awareness, What We Do, Creative Services & Products, and Brand Culture.',
    recommendedFormats: [
      'Instagram Feed Portrait (4:5)',
      'Instagram Square Post (1:1)',
      'Instagram Story (9:16)',
      'Facebook Feed Portrait (4:5)',
      'LinkedIn Portrait Post (4:5)',
      'TikTok Vertical Video (9:16)',
      'Homepage Hero Banner (1920×1080)',
    ],
    isSystemDefault: true,
    createdAt: SEED_TIME,
    updatedAt: SEED_TIME,
    createdBy: 'system',
  },
];

export const DEFAULT_BRAND_COLORS: BrandColorSwatch[] = [
  {
    id: 'color-keedo-red',
    name: 'KeedoHub Signal Red',
    hex: '#FF1E1E',
    rgb: 'rgb(255, 30, 30)',
    role: 'Primary',
    usage: 'Primary brand accent, focal CTAs, architectural index bars, and active hierarchy markers.',
  },
  {
    id: 'color-obsidian',
    name: 'Studio Obsidian',
    hex: '#080808',
    rgb: 'rgb(8, 8, 8)',
    role: 'Background',
    usage: 'Dominant digital canvas background across editorial pages, studio frames, and dark master templates.',
  },
  {
    id: 'color-pitch',
    name: 'Pure Black',
    hex: '#000000',
    rgb: 'rgb(0, 0, 0)',
    role: 'Background',
    usage: 'High-contrast print cover ground and negative space isolation.',
  },
  {
    id: 'color-charcoal',
    name: 'Atelier Surface',
    hex: '#121212',
    rgb: 'rgb(18, 18, 18)',
    role: 'Surface',
    usage: 'Primary card panels, modular containers, and media preview frames.',
  },
  {
    id: 'color-hairline',
    name: 'Structural Hairline',
    hex: '#222222',
    rgb: 'rgb(34, 34, 34)',
    role: 'Border',
    usage: '1px structural grid borders and rule dividers.',
  },
  {
    id: 'color-offwhite',
    name: 'Editorial White',
    hex: '#F3F3F3',
    rgb: 'rgb(243, 243, 243)',
    role: 'Text',
    usage: 'Primary high-contrast typography on obsidian backgrounds.',
  },
  {
    id: 'color-muted',
    name: 'Technical Gray',
    hex: '#A3A3A3',
    rgb: 'rgb(163, 163, 163)',
    role: 'Text',
    usage: 'Secondary captions, format specifications, and typographic metadata.',
  },
];

export const DEFAULT_BRAND_TYPOGRAPHY: BrandTypographySpec[] = [
  {
    id: 'type-display',
    role: 'Display',
    fontFamily: 'Plus Jakarta Sans',
    weights: '800 ExtraBold / 900 Black',
    usage: 'Campaign headlines, poster titles, hero display typography, and brand lockups.',
    sampleText: 'A CREATIVE ECOSYSTEM. A CREATIVE OPERATIONS PLATFORM.',
  },
  {
    id: 'type-heading',
    role: 'Heading',
    fontFamily: 'Plus Jakarta Sans',
    weights: '600 SemiBold / 700 Bold',
    usage: 'Section titles, service breakdowns, and commercial deck subheads.',
    sampleText: 'Creative direction, visual identity, and finished production deliverables.',
  },
  {
    id: 'type-body',
    role: 'Body',
    fontFamily: 'Plus Jakarta Sans',
    weights: '400 Regular / 500 Medium',
    usage: 'Editorial copy, social captions, case studies, and client documentation.',
    sampleText: 'KeedoHub serves artists, brands, and businesses with structured creative production.',
  },
  {
    id: 'type-mono',
    role: 'Monospace',
    fontFamily: 'JetBrains Mono',
    weights: '400 Regular / 600 SemiBold',
    usage: 'Dimensions, aspect ratios, release codes, tabular figures, and production specs.',
    sampleText: '1080 × 1350 PX  //  4:5 PORTRAIT  //  VERIFIED MASTER',
  },
];

export const DEFAULT_BRAND_IDENTITY: KeedoBrandIdentity = {
  id: 'keedohub',
  companyName: 'KEEDOHUB',
  legalEntityName: 'KeedoHub Creative Ecosystem Ltd',
  tagline: 'A Creative Ecosystem. A Creative Operations Platform.',
  officialDescription:
    'KeedoHub is a creative agency and creative production operating system serving artists, brands, and businesses with visual identity, graphic design, music release systems, motion graphics, business collateral, and ready-to-deploy creative products.',
  positioningStatement:
    'Built in disciplined red-and-black visual craft, KeedoHub unites studio-grade creative direction with structured production delivery and downloadable creative resources—without clutter or generic agency bloat.',
  brandVoiceAndTone:
    'Authoritative, editorial, direct, and craft-obsessed. Speaks clearly to musicians, brand founders, and executives alike. Never uses hype clichés or hollow marketing jargon.',
  brandGuidelinesSummary:
    'Maintain obsidian black (#080808 / #000000) fields, crisp editorial white typography, and calibrated Signal Red (#FF1E1E) structural accents. Keep generous margins inside platform-specific safe zones. Upload official logos directly in SVG/PNG below—never distort or stretch marks.',
  contactEmail: 'studio@keedohub.com',
  websiteUrl: 'https://keedohub.com',
  headquarters: 'London · Lagos · Global Remote',
  approvedMessages: [
    'KeedoHub — Creative direction, design systems, and real production deliverables for artists, brands, and businesses.',
    'From release cover art and EPKs to executive brand guidelines and business collateral — built in one connected creative ecosystem.',
    'Downloadable Creative Department packs paired with dedicated bespoke studio production.',
  ],
  colors: DEFAULT_BRAND_COLORS,
  typography: DEFAULT_BRAND_TYPOGRAPHY,
  assets: [],
  updatedAt: SEED_TIME,
  updatedBy: 'system',
};

/**
 * Composition-preserving multi-format layout adapter.
 * Converts an existing CanvasDesign into any target platform format without stretching distortion,
 * clamping all foreground elements safely inside the platform's safe-area boundaries and scaling fonts.
 */
export function adaptCanvasDesignToFormat(
  source: CanvasDesign,
  targetFormat: MarketingFormatSpec,
): CanvasDesign {
  const now = new Date().toISOString();
  const minX = targetFormat.safeAreaSidePct;
  const maxX = 100 - targetFormat.safeAreaSidePct;
  const minY = targetFormat.safeAreaTopPct;
  const maxY = 100 - targetFormat.safeAreaBottomPct;
  const safeWidthPct = Math.max(40, maxX - minX);
  const safeHeightPct = Math.max(30, maxY - minY);

  const sourceRatio = source.width / Math.max(1, source.height);
  const targetRatio = targetFormat.width / Math.max(1, targetFormat.height);
  const aspectShift = Math.abs(sourceRatio - targetRatio);
  const isWideStrip = targetRatio >= 2.2;
  const isWidescreen = targetRatio >= 1.5 && !isWideStrip;
  const isTallStory = targetRatio <= 0.65;

  const adaptedElements: CanvasElement[] = source.elements.map(el => {
    const isFullBackdrop =
      (el.type === 'image' || (el.type === 'shape' && el.shapeType === 'rectangle')) &&
      (el.width || 0) >= 92 &&
      (el.height || 0) >= 92;
    const isOuterFrame =
      (el.type === 'shape' && el.shapeType === 'frame' && (el.width || 0) >= 85) ||
      (el.type === 'illustration' && (el.width || 0) >= 85 && (el.height || 0) >= 80);

    if (isFullBackdrop) {
      return {
        ...el,
        x: 50,
        y: 50,
        width: 100,
        height: 100,
        ...(el.type === 'image' ? { objectFit: 'cover' as const } : {}),
      };
    }

    if (isOuterFrame) {
      return {
        ...el,
        x: 50,
        y: (minY + maxY) / 2,
        width: Math.min(94, safeWidthPct + 4),
        height: Math.min(94, safeHeightPct + 4),
      };
    }

    // Preserve full-bleed horizontal scrim/banner ribbons and full-height split rails
    const isFullWidthRibbon =
      el.type === 'shape' && el.shapeType === 'rectangle' && (el.width || 0) >= 96;
    const isFullHeightColumn =
      (el.type === 'shape' || el.type === 'image') && (el.height || 0) >= 96 && (el.width || 0) < 92;

    if (isFullWidthRibbon) {
      const ribbonY = minY + (el.y / 100) * safeHeightPct;
      const ribbonH = isTallStory ? Math.max(8, Math.round((el.height || 12) * 0.8)) : el.height;
      return {
        ...el,
        x: 50,
        y: Math.round(Math.min(95, Math.max(5, ribbonY)) * 10) / 10,
        width: 100,
        ...(ribbonH !== undefined ? { height: ribbonH } : {}),
      };
    }

    if (isFullHeightColumn) {
      return {
        ...el,
        y: 50,
        height: 100,
      };
    }

    // Re-map coordinates into platform safe-area envelope
    let nextY = minY + (el.y / 100) * safeHeightPct;
    let nextX = minX + (el.x / 100) * safeWidthPct;

    if (isWideStrip && el.type === 'text') {
      nextX = Math.min(maxX - 4, Math.max(minX + 4, el.x));
      nextY = el.y < 45 ? minY + safeHeightPct * 0.35 : el.y > 65 ? minY + safeHeightPct * 0.78 : 50;
    } else if (isTallStory && el.type === 'text') {
      nextY = Math.min(maxY - 4, Math.max(minY + 4, nextY));
    }

    let nextFontSize = el.fontSize;
    if (el.type === 'text' && el.fontSize) {
      const stripScale = isWideStrip
        ? 0.56
        : isWidescreen && sourceRatio <= 1.05
          ? 0.58
          : isTallStory
            ? 0.9
            : aspectShift > 0.45
              ? 0.84
              : 1;
      nextFontSize = Math.max(11, Math.min(110, Math.round(el.fontSize * stripScale)));
    }

    let nextWidth = el.width;
    let nextHeight = el.height;
    const isBrandLogoSeal =
      el.type === 'image' &&
      (el.id.endsWith('-logo') || el.id.endsWith('-logo-pad') || el.name.toLowerCase().includes('logo'));

    if (isBrandLogoSeal && nextWidth) {
      const sealScale = isWideStrip ? 0.55 : isWidescreen ? 0.65 : isTallStory ? 0.92 : 1;
      nextWidth = Math.max(6, Math.round(nextWidth * sealScale * 10) / 10);
      nextHeight = Math.min(26, Math.round(nextWidth * targetRatio * 10) / 10);
    } else if (el.type === 'logo' || el.type === 'illustration') {
      const iconScale = isWideStrip ? 0.55 : isWidescreen ? 0.75 : isTallStory ? 0.9 : 1;
      if (nextWidth) nextWidth = Math.max(8, Math.round(nextWidth * iconScale));
      if (nextHeight) nextHeight = Math.max(8, Math.round(nextHeight * iconScale));
    } else if (el.type === 'text' && nextWidth) {
      nextWidth = Math.min(nextWidth, safeWidthPct);
    }

    return {
      ...el,
      x: Math.round(Math.min(maxX, Math.max(minX, nextX)) * 10) / 10,
      y: Math.round(Math.min(maxY, Math.max(minY, nextY)) * 10) / 10,
      ...(nextFontSize !== undefined ? { fontSize: nextFontSize } : {}),
      ...(nextWidth !== undefined ? { width: Math.min(92, nextWidth) } : {}),
      ...(nextHeight !== undefined ? { height: Math.min(92, nextHeight) } : {}),
    };
  });

  return {
    ...source,
    id: `${source.id}-${targetFormat.id}-${Date.now()}`,
    name: `${source.name.replace(/\s+\[[^\]]+\]$/, '')} [${targetFormat.platform} · ${targetFormat.aspectLabel}]`,
    aspectRatio: targetFormat.canvasAspectRatio,
    width: targetFormat.width,
    height: targetFormat.height,
    elements: adaptedElements,
    updatedAt: now,
  };
}

function buildKeedoDesign(params: {
  id: string;
  name: string;
  format: MarketingFormatSpec;
  kicker: string;
  headline: string;
  subline: string;
  footer: string;
  category: string;
  image?: string;
  bgColor?: string;
  bgTheme?: CanvasDesign['backgroundTheme'];
  illustrationId?: string;
  accentColor?: string;
}): CanvasDesign {
  const {
    id,
    name,
    format,
    kicker,
    headline,
    subline,
    footer,
    category,
    image,
    bgColor = '#080808',
    bgTheme = 'black',
    illustrationId = 'edit_corner_brackets',
    accentColor = '#FF1E1E',
  } = params;
  const now = new Date().toISOString();
  const isWide = format.width / Math.max(1, format.height) >= 1.5;
  const isUltraWide = format.width / Math.max(1, format.height) >= 2.3;
  const topY = Math.max(12, format.safeAreaTopPct + 6);
  const bottomY = Math.min(90, 100 - format.safeAreaBottomPct - 4);
  const safeW = 100 - format.safeAreaSidePct * 2;
  const safeH = 100 - format.safeAreaTopPct - format.safeAreaBottomPct;

  const elements: CanvasElement[] = [];

  if (image) {
    elements.push({
      id: `${id}-backdrop`,
      type: 'image',
      name: 'Editorial Background Media',
      x: isWide && !isUltraWide ? 72 : 50,
      y: 50,
      width: isWide && !isUltraWide ? 56 : 100,
      height: 100,
      rotation: 0,
      opacity: isUltraWide ? 0.3 : 0.42,
      zIndex: 1,
      visible: true,
      src: image,
      objectFit: 'cover',
      filter: 'noir',
    });
  }

  elements.push({
    id: `${id}-frame`,
    type: 'shape',
    name: 'Safe-Zone Architectural Frame',
    shapeType: 'frame',
    x: 50,
    y: (format.safeAreaTopPct + (100 - format.safeAreaBottomPct)) / 2,
    width: Math.min(92, safeW),
    height: Math.min(92, safeH),
    rotation: 0,
    opacity: 0.65,
    zIndex: 2,
    visible: true,
    borderColor: '#2E2E2E',
    borderWidth: 2,
  });

  elements.push({
    id: `${id}-red-bar`,
    type: 'shape',
    name: 'KeedoHub Signal Red Bar',
    shapeType: 'rectangle',
    x: isWide ? 24 : 50,
    y: topY,
    width: isWide ? 18 : 26,
    height: isUltraWide ? 3 : 1,
    rotation: 0,
    opacity: 1,
    zIndex: 3,
    visible: true,
    fillColor: accentColor,
  });

  if (!isUltraWide && illustrationId) {
    elements.push({
      id: `${id}-vector`,
      type: 'illustration',
      name: 'Studio Graphic Element',
      illustrationId,
      x: isWide ? 80 : 50,
      y: isWide ? 48 : topY + 26,
      width: isWide ? 24 : 34,
      height: isWide ? 42 : 24,
      rotation: 0,
      opacity: 0.8,
      zIndex: 3,
      visible: true,
      strokeColor: accentColor,
      strokeWidth: 1.8,
    });
  }

  elements.push({
    id: `${id}-kicker`,
    type: 'text',
    name: 'Category & Pillar Kicker',
    x: isWide ? 12 : 50,
    y: topY + (isUltraWide ? 12 : 8),
    rotation: 0,
    opacity: 1,
    zIndex: 4,
    visible: true,
    text: kicker.toUpperCase(),
    fontFamily: 'mono',
    fontSize: isUltraWide ? 16 : 15,
    fontWeight: '700',
    textAlign: isWide ? 'left' : 'center',
    letterSpacing: 3,
    color: accentColor,
    textTransform: 'uppercase',
  });

  elements.push({
    id: `${id}-headline`,
    type: 'text',
    name: 'Primary Headline',
    x: isWide ? 12 : 50,
    y: isUltraWide ? 48 : isWide ? 46 : 48,
    rotation: 0,
    opacity: 1,
    zIndex: 5,
    visible: true,
    text: headline,
    fontFamily: 'sans',
    fontSize: isUltraWide ? 34 : isWide ? 46 : 50,
    fontWeight: '900',
    textAlign: isWide ? 'left' : 'center',
    letterSpacing: 0,
    lineHeight: 1.08,
    color: '#F3F3F3',
  });

  if (!isUltraWide) {
    elements.push({
      id: `${id}-subline`,
      type: 'text',
      name: 'Supporting Positioning Copy',
      x: isWide ? 12 : 50,
      y: isWide ? 67 : 66,
      rotation: 0,
      opacity: 0.9,
      zIndex: 6,
      visible: true,
      text: subline,
      fontFamily: 'sans',
      fontSize: isWide ? 18 : 20,
      fontWeight: '500',
      textAlign: isWide ? 'left' : 'center',
      lineHeight: 1.4,
      color: '#B5B5B5',
    });
  }

  elements.push({
    id: `${id}-footer`,
    type: 'text',
    name: 'KeedoHub Footer Attribution',
    x: isWide ? 12 : 50,
    y: bottomY,
    rotation: 0,
    opacity: 0.85,
    zIndex: 7,
    visible: true,
    text: footer.toUpperCase(),
    fontFamily: 'mono',
    fontSize: 13,
    fontWeight: '600',
    textAlign: isWide ? 'left' : 'center',
    letterSpacing: 2,
    color: '#FFFFFF',
    textTransform: 'uppercase',
  });

  const emblemWidthPct = isUltraWide ? 7 : isWide ? 7 : 11;
  const emblemHeightPct = Math.min(24, Math.max(7, Math.round(emblemWidthPct * (format.width / Math.max(1, format.height)))));
  elements.push({
    id: `${id}-brand-seal`,
    type: 'image',
    name: 'KeedoHub Official Logo Seal',
    x: Math.min(92, 100 - format.safeAreaSidePct - 4),
    y: isUltraWide ? 24 : format.safeAreaTopPct + 6,
    width: emblemWidthPct,
    height: emblemHeightPct,
    rotation: 0,
    opacity: 0.96,
    zIndex: 8,
    visible: true,
    src: keedohubLogoTransparent,
    objectFit: 'contain',
    filter: 'none',
  });

  return {
    id: `${id}-${Date.now()}`,
    workspaceId: 'keedohub-brand-room',
    name,
    aspectRatio: format.canvasAspectRatio,
    width: format.width,
    height: format.height,
    backgroundColor: bgColor,
    backgroundTheme: bgTheme,
    category,
    templateFamily: 'KeedoHub Brand Room',
    textureOverlay: 'vignette',
    textureOpacity: 0.35,
    createdAt: now,
    updatedAt: now,
    elements,
  };
}

export const MARKETING_MASTER_TEMPLATES: MarketingMasterTemplate[] = [
  ...buildCollection001MasterTemplates(adaptCanvasDesignToFormat),
  {
    id: 'mkt-tpl-meet-keedohub',
    title: 'Meet KeedoHub: The Creative Ecosystem',
    categoryArea: 'Social Media',
    topic: 'Creative production ecosystem',
    contentType: 'Carousel post',
    targetAudience: 'All Audiences',
    pillarId: 'pillar-brand-awareness',
    pillarName: 'Brand Awareness',
    seriesName: 'Meet KeedoHub',
    platform: 'Instagram',
    formatId: 'ig-feed-portrait',
    description: 'Flagship introduction frame positioning KeedoHub for Artists, Brands, and Businesses.',
    defaultCaption:
      'KeedoHub is built for artists, brands, and businesses that treat creative output as a serious operation. One studio ecosystem for visual identity, release graphics, production delivery, and ready-to-deploy creative assets.',
    defaultCallToAction: 'Explore services and workspaces at keedohub.com',
    defaultHashtags: ['#KeedoHub', '#CreativeEcosystem', '#BrandIdentity', '#MusicDirection', '#DesignSystems'],
    buildDesign: format =>
      buildKeedoDesign({
        id: 'mkt-meet-keedohub',
        name: 'Meet KeedoHub — Creative Ecosystem',
        format,
        kicker: 'MEET KEEDOHUB  //  SERIES 01',
        headline: 'A CREATIVE\nECOSYSTEM.',
        subline: 'Direction, design, and production\nfor Artists, Brands & Businesses.',
        footer: 'KEEDOHUB STUDIO  ·  CREATIVE OPERATIONS',
        category: 'Brand Awareness',
        image: lyricalStudioHero,
        illustrationId: 'edit_corner_brackets',
      }),
  },
  {
    id: 'mkt-tpl-artist-release-support',
    title: 'Music Release Visual Suite Promo',
    categoryArea: 'Artist Marketing',
    topic: 'Music release creative support',
    contentType: 'Service advertisement',
    targetAudience: 'Artists',
    pillarId: 'pillar-services-solutions',
    pillarName: 'Services & Solutions',
    seriesName: 'What We Create',
    platform: 'Instagram',
    formatId: 'ig-feed-portrait',
    description: 'High-impact artist service advertisement highlighting cover artwork, Spotify/Apple streaming kits, and EPKs.',
    defaultCaption:
      'Your music deserves visuals engineered for release day. KeedoHub builds master cover art (3000×3000), DSP streaming packs, lyric motion teasers, and electronic press kits in one unified production workflow.',
    defaultCallToAction: 'Book your next release visual suite at keedohub.com',
    defaultHashtags: ['#ArtistBranding', '#CoverArtwork', '#MusicMarketing', '#ReleaseDay', '#KeedoHubArtists'],
    buildDesign: format =>
      buildKeedoDesign({
        id: 'mkt-artist-release',
        name: 'Music Release Visual Suite Promo',
        format,
        kicker: 'ARTIST OS  //  RELEASE PRODUCTION',
        headline: 'RELEASE DAY\nVISUAL ARCHITECTURE.',
        subline: 'Cover art, DSP streaming graphics,\nEPKs & visualisers.',
        footer: 'KEEDOHUB  ·  ARTIST CREATIVE SUPPORT',
        category: 'Artist Marketing',
        image: artistShowcasePortrait,
        illustrationId: 'vinyl_record',
      }),
  },
  {
    id: 'mkt-tpl-artist-epk-kit',
    title: 'Artist EPK & Streaming Pack Launch',
    categoryArea: 'Artist Marketing',
    topic: 'Electronic press kits',
    contentType: 'Product advertisement',
    targetAudience: 'Artists',
    pillarId: 'pillar-creative-products',
    pillarName: 'Creative Products',
    seriesName: 'Inside KeedoHub',
    platform: 'Instagram',
    formatId: 'ig-story',
    description: 'Vertical promotion for Artist Creative Department packs including EPK spreads and DSP countdown stories.',
    defaultCaption:
      'Stop scrambling for press bio layouts and Spotify promo frames 48 hours before drop night. Unlock KeedoHub Artist Creative Packs directly inside your Artist Workspace.',
    defaultCallToAction: 'Create your Artist Workspace on KeedoHub',
    defaultHashtags: ['#EPK', '#SpotifyPromo', '#IndependentArtist', '#KeedoHub'],
    buildDesign: format =>
      buildKeedoDesign({
        id: 'mkt-artist-epk',
        name: 'Artist EPK & Streaming Pack',
        format,
        kicker: 'CREATIVE DEPARTMENT  //  ARTIST PACKS',
        headline: 'EPK & DSP\nPROMO SYSTEM.',
        subline: 'Print-ready press kits & sized\nSpotify · Apple Music · Audiomack graphics.',
        footer: 'AVAILABLE IN KEEDOHUB ARTIST WORKSPACES',
        category: 'Artist Marketing',
        illustrationId: 'mic_studio_condenser',
      }),
  },
  {
    id: 'mkt-tpl-brand-identity-ad',
    title: 'Brand Identity & Visual Guidelines Service',
    categoryArea: 'Brand & Business Marketing',
    topic: 'Brand identity',
    contentType: 'Service advertisement',
    targetAudience: 'Brands & Businesses',
    pillarId: 'pillar-services-solutions',
    pillarName: 'Services & Solutions',
    seriesName: 'Brand Breakdown',
    platform: 'LinkedIn',
    formatId: 'li-landscape',
    description: 'Executive B2B creative card highlighting custom logo suites, typography architecture, and brand manuals.',
    defaultCaption:
      'Consistency builds commercial authority. KeedoHub designs complete visual identity systems—marks, color calibration, typographic hierarchies, and multi-channel collateral built to scale across print and digital.',
    defaultCallToAction: 'Request a Brand Identity Scope via keedohub.com',
    defaultHashtags: ['#BrandIdentity', '#VisualSystems', '#CreativeAgency', '#BusinessBranding', '#KeedoHub'],
    buildDesign: format =>
      buildKeedoDesign({
        id: 'mkt-brand-identity',
        name: 'Brand Identity & Visual Guidelines',
        format,
        kicker: 'BRAND OS  //  IDENTITY SYSTEMS',
        headline: 'DISCIPLINED\nBRAND IDENTITY.',
        subline: 'Logo systems, guidelines, typography\n& cohesive commercial design.',
        footer: 'KEEDOHUB  ·  BRAND & BUSINESS STUDIO',
        category: 'Brand & Business Marketing',
        image: brandIdentitySystem,
        illustrationId: 'edit_celestial_rings',
      }),
  },
  {
    id: 'mkt-tpl-business-collateral',
    title: 'Business Documents & Executive Collateral',
    categoryArea: 'Brand & Business Marketing',
    topic: 'Business documents',
    contentType: 'Product advertisement',
    targetAudience: 'Businesses',
    pillarId: 'pillar-creative-products',
    pillarName: 'Creative Products',
    seriesName: 'Creative Business Notes',
    platform: 'LinkedIn',
    formatId: 'li-document-carousel',
    description: 'Promotes company profiles, proposals, quotations, invoices, and executive presentation decks.',
    defaultCaption:
      'Every proposal, company profile, invoice, and pitch deck shapes how clients value your organization. Explore KeedoHub Business Document systems and custom production services.',
    defaultCallToAction: 'Upgrade your company collateral in Brand OS',
    defaultHashtags: ['#CompanyProfile', '#ProposalDesign', '#BusinessCollateral', '#KeedoHub'],
    buildDesign: format =>
      buildKeedoDesign({
        id: 'mkt-business-docs',
        name: 'Business Documents & Executive Collateral',
        format,
        kicker: 'BUSINESS COLLATERAL  //  DOCUMENTS',
        headline: 'PROPOSALS.\nPROFILES.\nPRESENTATIONS.',
        subline: 'Structured stationery, quotations,\ninvoices & executive pitch decks.',
        footer: 'KEEDOHUB  ·  COMMERCIAL DESIGN',
        category: 'Brand & Business Marketing',
        image: lyricalBrandStationery,
        illustrationId: 'edit_corner_brackets',
      }),
  },
  {
    id: 'mkt-tpl-promo-offer',
    title: 'Special Studio Launch Offer Poster',
    categoryArea: 'Advertising & Promotions',
    topic: 'Special offers',
    contentType: 'Promotional poster',
    targetAudience: 'All Audiences',
    pillarId: 'pillar-promotions-offers',
    pillarName: 'Promotions & Special Offers',
    seriesName: 'Inside KeedoHub',
    platform: 'Instagram',
    formatId: 'ig-square',
    description: 'Lead-generation & seasonal promotion frame engineered for paid and organic studio campaigns.',
    defaultCaption:
      'Lock in structured creative direction and deliverables for your upcoming quarter. Priority onboarding now open for Artists, Labels, Brands, and Growth-Stage Companies.',
    defaultCallToAction: 'Submit your project brief at keedohub.com',
    defaultHashtags: ['#CreativeProduction', '#StudioBooking', '#KeedoHub', '#DesignServices'],
    buildDesign: format =>
      buildKeedoDesign({
        id: 'mkt-promo-offer',
        name: 'Special Studio Offer Graphic',
        format,
        kicker: 'LIMITED BOOKING WINDOW  //  Q4',
        headline: 'PRIORITY STUDIO\nONBOARDING.',
        subline: 'Full identity, release artwork, or brand\ncollateral turnaround in 7–14 days.',
        footer: 'START YOUR BRIEF AT KEEDOHUB.COM',
        category: 'Advertising & Promotions',
        bgColor: '#0A0A0A',
        illustrationId: 'stage_spotlight',
      }),
  },
  {
    id: 'mkt-tpl-portfolio-showcase',
    title: 'Portfolio Craft Showcase Frame',
    categoryArea: 'Portfolio & Showcases',
    topic: 'Completed design projects',
    contentType: 'Portfolio post',
    targetAudience: 'All Audiences',
    pillarId: 'pillar-portfolio-showcases',
    pillarName: 'Portfolio & Project Showcases',
    seriesName: 'From Concept to Creation',
    platform: 'Instagram',
    formatId: 'ig-feed-portrait',
    description: 'Showcase completed studio deliverables, tactile proofs, and before-to-after production stories.',
    defaultCaption:
      'From initial creative brief to final calibrated deliverables—built inside KeedoHub Studio.',
    defaultCallToAction: 'View full creative portfolio at keedohub.com',
    defaultHashtags: ['#CreativePortfolio', '#CaseStudy', '#VisualDirection', '#KeedoHub'],
    buildDesign: format =>
      buildKeedoDesign({
        id: 'mkt-portfolio-showcase',
        name: 'Portfolio Craft Showcase',
        format,
        kicker: 'SELECTED WORK  //  CASE STUDY',
        headline: 'BUILT IN\nTHE STUDIO.',
        subline: 'Physical print proofing, vinyl masters\n& digital brand systems.',
        footer: 'KEEDOHUB PORTFOLIO  ·  VIEW ARCHIVE',
        category: 'Portfolio & Showcases',
        image: creativeDirectorStudio,
        illustrationId: 'edit_aperture_ring',
      }),
  },
  {
    id: 'mkt-tpl-motion-video-cover',
    title: 'Vertical Motion & Visualizer Cover',
    categoryArea: 'Motion & Video',
    topic: 'Vertical promotional videos',
    contentType: 'Reel',
    targetAudience: 'All Audiences',
    pillarId: 'pillar-services-solutions',
    pillarName: 'Services & Solutions',
    seriesName: 'Behind the Work',
    platform: 'TikTok',
    formatId: 'tt-video-cover',
    description: '9:16 vertical motion reel & TikTok hook template clearing caption and engagement safe zones.',
    defaultCaption:
      'Kinetic typography, stage light studies, and audio-reactive visualisers engineered to command attention in the first two seconds.',
    defaultCallToAction: 'Commission custom motion graphics with KeedoHub',
    defaultHashtags: ['#MotionDesign', '#MusicVisualizer', '#ReelsCreative', '#KeedoHub'],
    buildDesign: format =>
      buildKeedoDesign({
        id: 'mkt-motion-reel',
        name: 'Vertical Motion & Visualizer Cover',
        format,
        kicker: 'MOTION LABS  //  9:16 REEL & TIKTOK',
        headline: 'KINETIC MOTION\nFOR STAGE & FEED.',
        subline: 'Looping visualisers, logo animations\n& high-impact vertical hooks.',
        footer: 'KEEDOHUB MOTION STUDIO',
        category: 'Motion & Video',
        image: motionVisualizerStage,
        illustrationId: 'distorted_waveform',
      }),
  },
  {
    id: 'mkt-tpl-youtube-thumb',
    title: 'YouTube Creative Breakdown Thumbnail',
    categoryArea: 'Motion & Video',
    topic: 'Video covers and thumbnails',
    contentType: 'Educational graphic',
    targetAudience: 'All Audiences',
    pillarId: 'pillar-creative-tips',
    pillarName: 'Creative Tips & Tutorials',
    seriesName: 'KeedoHub Creative Tips',
    platform: 'YouTube',
    formatId: 'yt-thumbnail',
    description: 'High-contrast 1280×720 YouTube thumbnail respecting bottom-right timestamp corner.',
    defaultCaption:
      'Inside the KeedoHub workflow: how cohesive visual systems elevate artists and companies alike.',
    defaultCallToAction: 'Watch the full studio breakdown',
    defaultHashtags: ['#DesignBreakdown', '#CreativeDirection', '#KeedoHub'],
    buildDesign: format =>
      buildKeedoDesign({
        id: 'mkt-yt-thumb',
        name: 'YouTube Breakdown Thumbnail',
        format,
        kicker: 'KEEDOHUB STUDIO BREAKDOWN',
        headline: 'WHY VISUAL\nSYSTEMS WIN.',
        subline: 'Identity · Release Art · Collateral',
        footer: 'WATCH ON KEEDOHUB',
        category: 'Motion & Video',
        image: creativeDirectorStudio,
        illustrationId: 'audio_waveform',
      }),
  },
  {
    id: 'mkt-tpl-web-email-banner',
    title: 'Website Hero & Email Campaign Header',
    categoryArea: 'Website & Email',
    topic: 'Email headers',
    contentType: 'Website banner',
    targetAudience: 'All Audiences',
    pillarId: 'pillar-company-announcements',
    pillarName: 'Company Announcements',
    seriesName: 'Inside KeedoHub',
    platform: 'Website & Email',
    formatId: 'email-header',
    description: 'Clean horizontal header built for email dispatches, website promotional strips, and newsletters.',
    defaultCaption: 'New Creative Department packs and studio booking slots available now inside KeedoHub.',
    defaultCallToAction: 'Open your workspace',
    defaultHashtags: ['#KeedoHubDispatch', '#CreativeOperations'],
    buildDesign: format =>
      buildKeedoDesign({
        id: 'mkt-web-email',
        name: 'Website & Email Campaign Header',
        format,
        kicker: 'KEEDOHUB DISPATCH',
        headline: 'CREATIVE DEPT\nNEW STUDIO PACKS LIVE',
        subline: 'Downloadable assets + bespoke agency production.',
        footer: 'KEEDOHUB.COM',
        category: 'Website & Email',
        illustrationId: 'cyber_wireframe_grid',
      }),
  },
  {
    id: 'mkt-tpl-print-poster',
    title: 'Print Exhibition & Studio Flyer / Poster',
    categoryArea: 'Print & Offline',
    topic: 'Posters',
    contentType: 'Print advertisement',
    targetAudience: 'All Audiences',
    pillarId: 'pillar-services-solutions',
    pillarName: 'Services & Solutions',
    seriesName: 'What We Create',
    platform: 'Print & Offline',
    formatId: 'print-poster-a3',
    description: '300-DPI proportional ISO A3/A4 poster & event flyer master with bleed-safe architectural frame.',
    defaultCaption: 'Print-calibrated flyers, event posters, and agency brochures engineered with Swiss grid discipline.',
    defaultCallToAction: 'Request print & offline production at keedohub.com',
    defaultHashtags: ['#PrintDesign', '#EditorialPoster', '#KeedoHub'],
    buildDesign: format =>
      buildKeedoDesign({
        id: 'mkt-print-poster',
        name: 'Print Exhibition Poster & Flyer',
        format,
        kicker: 'PRINT & OFFLINE  //  300 DPI MASTER',
        headline: 'TACTILE CRAFT.\nPHYSICAL PRESENCE.',
        subline: 'Event posters, brochures, flyers\n& executive stationery.',
        footer: 'KEEDOHUB PRINT ATELIER  ·  BLEED SAFE',
        category: 'Print & Offline',
        image: brandIdentitySystem,
        illustrationId: 'edit_corner_brackets',
      }),
  },
];

export function getTemplatesForCategoryArea(area: MarketingCategoryArea): MarketingMasterTemplate[] {
  return MARKETING_MASTER_TEMPLATES.filter(t => t.categoryArea === area);
}

export function createMarketingCanvasFromTemplate(
  template: MarketingMasterTemplate,
  formatOverride?: MarketingFormatSpec,
): CanvasDesign {
  const format = formatOverride || getFormatSpecById(template.formatId);
  const base = template.buildDesign(format);
  if (formatOverride && formatOverride.id !== template.formatId) {
    return adaptCanvasDesignToFormat(base, formatOverride);
  }
  return base;
}

export function isPrintFormat(format: MarketingFormatSpec): boolean {
  return format.platform === 'Print & Offline' || Boolean(format.printDpi);
}
