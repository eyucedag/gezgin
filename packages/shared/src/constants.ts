/** Travel styles (PRD §8.1). Must match DB enum `travel_style`. */
export const TRAVEL_STYLES = [
  'tent',
  'caravan',
  'bicycle',
  'motorcycle',
  'car',
  'walking',
  'public_transport',
  'hitchhiking',
  'mixed',
] as const;
export type TravelStyle = (typeof TRAVEL_STYLES)[number];

/** Interest keys. Labels live in i18n (`interests.<key>`). */
export const INTERESTS = [
  'nature',
  'camping',
  'hiking',
  'cycling',
  'culture',
  'history',
  'local_food',
  'crafts',
  'photography',
  'volunteering',
  'sustainability',
  'remote_work',
] as const;
export type Interest = (typeof INTERESTS)[number];

/** Languages offered in the picker (ISO 639-1). Labels live in i18n (`languages.<code>`). */
export const LANGUAGE_CODES = [
  'tr', 'en', 'de', 'fr', 'es', 'it', 'nl', 'pt', 'ru', 'ar', 'fa', 'ku', 'el', 'bg', 'ka', 'ja', 'zh',
] as const;
export type LanguageCode = (typeof LANGUAGE_CODES)[number];

/** App roles. Must match DB enum `app_role`. Guest = no session. */
export const APP_ROLES = ['traveler', 'verified_traveler', 'moderator', 'admin', 'business_owner'] as const;
export type AppRole = (typeof APP_ROLES)[number];

/** Consent types (KVKK). Must match DB enum `consent_type`. */
export const CONSENT_TYPES = ['terms', 'privacy_notice', 'location', 'cross_border_transfer', 'marketing'] as const;
export type ConsentType = (typeof CONSENT_TYPES)[number];

/** Consents required to create an account. */
export const REQUIRED_CONSENTS: readonly ConsentType[] = ['terms', 'privacy_notice', 'cross_border_transfer'];

/** Current legal document version. Bump when texts change; users re-consent. */
export const LEGAL_DOCS_VERSION = '2026-11-draft';

export const RESERVED_USERNAMES = [
  'admin', 'administrator', 'moderator', 'mod', 'gezgin', 'support', 'destek', 'system', 'sistem',
  'root', 'help', 'yardim', 'official', 'resmi', 'null', 'undefined', 'me', 'settings', 'ayarlar',
] as const;

export const LIMITS = {
  usernameMin: 3,
  usernameMax: 30,
  displayNameMax: 60,
  bioMax: 1000,
  passwordMin: 10,
  passwordMax: 72,
  maxInterests: 12,
  maxLanguages: 10,
  avatarMaxBytes: 2 * 1024 * 1024,
  avatarMaxDimension: 1024,
} as const;

/** Place condition reports (active 14 days). Must match DB enum `place_condition`. Labels: `conditions.<key>`. */
export const PLACE_CONDITIONS = ['open', 'closed', 'dry', 'crowded', 'damaged', 'unsafe', 'other'] as const;
export type PlaceCondition = (typeof PLACE_CONDITIONS)[number];

/** Wrong-info report reasons. Must match DB enum `place_report_reason`. Labels: `placeReport.reasons.<key>`. */
export const PLACE_REPORT_REASONS = [
  'closed_permanently',
  'wrong_location',
  'wrong_info',
  'duplicate',
  'dangerous',
  'other',
] as const;
export type PlaceReportReason = (typeof PLACE_REPORT_REASONS)[number];

/** Must match DB enum `place_report_status`. */
export const PLACE_REPORT_STATUSES = ['open', 'resolved', 'dismissed'] as const;
export type PlaceReportStatus = (typeof PLACE_REPORT_STATUSES)[number];

export const INTERACTION_LIMITS = {
  reviewBodyMax: 1000,
  conditionNoteMax: 300,
  reportDetailsMax: 1000,
  searchQueryMin: 2,
  searchQueryMax: 100,
} as const;
