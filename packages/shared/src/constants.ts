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
/** Travel styles offered on the profile ('mixed' stays only in the DB enum for older profiles and is not shown). */
export const TRAVEL_STYLE_CHOICES = ['tent', 'caravan', 'bicycle', 'motorcycle', 'car', 'walking', 'public_transport', 'hitchhiking'] as const satisfies readonly TravelStyle[];
export const isTravelStyleChoice = (s: string): s is (typeof TRAVEL_STYLE_CHOICES)[number] => (TRAVEL_STYLE_CHOICES as readonly string[]).includes(s);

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

/** Skill cards (self-declared). Must match DB check `profiles_skills_allowed`. Labels: `skills.<key>`. */
export const SKILLS = [
  'first_aid',
  'bicycle_repair',
  'motorcycle_repair',
  'car_repair',
  'navigation',
  'camping',
  'mountaineering',
  'climbing',
  'diving',
  'swimming',
  'sailing',
  'kayaking',
  'fishing',
  'foraging',
  'cooking',
  'photography',
  'carpentry',
  'electrical',
  'sewing',
  'tour_guiding',
] as const;
export type Skill = (typeof SKILLS)[number];

/** Report reasons for people / posts / comments / messages. Must match DB enum `content_report_reason`. Labels: `report.reasons.<key>`. */
export const CONTENT_REPORT_REASONS = ['spam', 'inappropriate', 'harassment', 'other'] as const;
export type ContentReportReason = (typeof CONTENT_REPORT_REASONS)[number];

/** Languages offered in the picker (ISO 639-1). Labels live in i18n (`languages.<code>`). */
export const LANGUAGE_CODES = [
  'tr', 'en', 'de', 'fr', 'es', 'it', 'nl', 'pt', 'ru', 'ar', 'fa', 'ku', 'el', 'bg', 'ka', 'ja', 'zh',
] as const;
export type LanguageCode = (typeof LANGUAGE_CODES)[number];

/** App roles. Must match DB enum `app_role`. Guest = no session. */
export const APP_ROLES = ['traveler', 'verified_traveler', 'moderator', 'admin', 'business_owner'] as const;

/** Consent types (KVKK). Must match DB enum `consent_type`. */
export const CONSENT_TYPES = ['terms', 'privacy_notice', 'location', 'cross_border_transfer', 'marketing', 'age_confirmation'] as const;
export type ConsentType = (typeof CONSENT_TYPES)[number];

/**
 * Consents required to create an account. `privacy_notice` is not a checkbox: the notice is shown as a link and
 * recorded (with its version) as "informed"; `age_confirmation` is the "I am 18 or older" statement.
 */
export const REQUIRED_CONSENTS: readonly ConsentType[] = ['terms', 'privacy_notice', 'age_confirmation', 'cross_border_transfer'];

/** KVKK m.11 data-subject request kinds. Must match the `data_requests.kind` check. */
export const DATA_REQUEST_KINDS = ['access', 'rectify', 'erase', 'object', 'withdraw', 'other'] as const;

/**
 * Current version of each legal text (and of the 18+ statement). Bump only the text that changed:
 * terms and the cross-border transfer consent are accepted again; a new privacy notice is shown as "updated".
 */
export const LEGAL_VERSIONS = {
  terms: '2026-12-15-draft',
  privacy_notice: '2026-12-draft',
  cross_border_transfer: '2026-12-draft',
  age_confirmation: '2026-12-draft',
} as const satisfies Partial<Record<ConsentType, string>>;

/** Texts whose new version must be accepted again before using the app. */
export const RECONSENT_DOCS = ['terms', 'cross_border_transfer'] as const;
/** Texts whose new version is only shown (acknowledged with one tap): the privacy notice informs, it is not a consent. */
export const NOTICE_DOCS = ['privacy_notice'] as const;
export type LegalUpdateDoc = (typeof RECONSENT_DOCS)[number] | (typeof NOTICE_DOCS)[number];

export const RESERVED_USERNAMES = [
  'admin', 'administrator', 'moderator', 'mod', 'gezgin', 'support', 'destek', 'system', 'sistem',
  'root', 'help', 'yardim', 'official', 'resmi', 'null', 'undefined', 'me', 'settings', 'ayarlar',
] as const;

/**
 * Substrings that make a username look official (checked on a normalised "skeleton": Turkish letters → ASCII,
 * digit swaps like 1→i, separators removed). Mirrors private.is_reserved_username_v2 (migration 0012).
 */
export const RESERVED_USERNAME_PARTS = [
  'admin', 'yonetic', 'yonetim', 'moderat', 'official', 'offical', 'resmi', 'destek', 'support',
  'sysadmin', 'superuser', 'staff', 'gezginekip', 'gezginteam', 'gezginhq',
] as const;
export const RESERVED_USERNAME_SKELETONS = ['gezgin', 'gezgn', 'mod', 'root', 'system', 'sistem', 'yardim', 'help'] as const;

/** Profile accent keys (colours in @gezgin/design-tokens `profileAccents`). Must match the DB check (migration 0012). */
export const PROFILE_ACCENTS = ['forest', 'terracotta', 'slate', 'info', 'success', 'warning'] as const;
export type ProfileAccentKey = (typeof PROFILE_ACCENTS)[number];

/** Route travel modes and stop types. Must match DB enums `route_mode` / `route_stop_type` (migration 0015). */
export const ROUTE_MODES = ['walking', 'hiking', 'bicycle', 'motorcycle', 'car', 'public_transport', 'mixed', 'caravan', 'hitchhiking', 'bus', 'plane', 'ferry'] as const;
/** Travel types offered when creating a route (the others stay only for older routes). Several can be chosen. */
export const ROUTE_MODE_CHOICES = ['walking', 'bicycle', 'motorcycle', 'car', 'caravan', 'hitchhiking', 'bus', 'plane', 'ferry'] as const satisfies readonly (typeof ROUTE_MODES)[number][];
export type RouteMode = (typeof ROUTE_MODES)[number];
export const ROUTE_STOP_TYPES = ['waypoint', 'overnight', 'supply', 'sight'] as const;
export type RouteStopType = (typeof ROUTE_STOP_TYPES)[number];

export const LIMITS = {
  usernameMin: 3,
  usernameMax: 30,
  displayNameMax: 60,
  personNameMax: 40,
  cityMax: 80,
  minAge: 18,
  bioMax: 1000,
  passwordMin: 10,
  passwordMax: 72,
  maxInterests: 12,
  maxSkills: 10,
  maxCustomSkills: 3,
  customSkillMin: 2,
  customSkillMax: 40,
  maxLanguages: 10,
  avatarMaxBytes: 2 * 1024 * 1024,
  avatarMaxDimension: 1024,
} as const;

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
  reportDetailsMax: 1000,
  searchQueryMin: 2,
  searchQueryMax: 100,
} as const;


/** Area alert severities (labels in i18n `alerts.severity.<s>`). */
export const ALERT_SEVERITIES = ['info', 'warning', 'danger'] as const;
export type AlertSeverity = (typeof ALERT_SEVERITIES)[number];

/** Route budget categories (labels in i18n `routes.budget.categories.<c>`). */
export const BUDGET_CATEGORIES = ['accommodation', 'transport', 'food', 'entry', 'other'] as const;
export type BudgetCategory = (typeof BUDGET_CATEGORIES)[number];

/** Place price (entered by admins; labels in i18n `place.info.price.<k>`). */
export const PLACE_PRICE_KINDS = ['free', 'paid', 'donation'] as const;
export type PlacePriceKind = (typeof PLACE_PRICE_KINDS)[number];

/** Personal goals (labels in i18n `goals.metric.<k>` / `goals.period.<k>`). */
export const GOAL_METRICS = ['distance_km', 'journeys', 'places'] as const;
export type GoalMetric = (typeof GOAL_METRICS)[number];
export const GOAL_PERIODS = ['month', 'year'] as const;
export type GoalPeriod = (typeof GOAL_PERIODS)[number];
export const GOAL_TARGET_MAX = 100000;

/** Badges earned by reaching a threshold on one metric (labels in i18n `badges.<id>`). */
export const BADGE_METRICS = ['journeys', 'distance_km', 'visited', 'provinces', 'reviews', 'contributions'] as const;
export type BadgeMetric = (typeof BADGE_METRICS)[number];
export const BADGES: readonly { id: string; metric: BadgeMetric; threshold: number }[] = [
  { id: 'first_journey', metric: 'journeys', threshold: 1 },
  { id: 'journeys_10', metric: 'journeys', threshold: 10 },
  { id: 'journeys_50', metric: 'journeys', threshold: 50 },
  { id: 'km_50', metric: 'distance_km', threshold: 50 },
  { id: 'km_250', metric: 'distance_km', threshold: 250 },
  { id: 'km_1000', metric: 'distance_km', threshold: 1000 },
  { id: 'visited_5', metric: 'visited', threshold: 5 },
  { id: 'visited_25', metric: 'visited', threshold: 25 },
  { id: 'visited_100', metric: 'visited', threshold: 100 },
  { id: 'provinces_3', metric: 'provinces', threshold: 3 },
  { id: 'provinces_10', metric: 'provinces', threshold: 10 },
  { id: 'provinces_30', metric: 'provinces', threshold: 30 },
  { id: 'reviews_5', metric: 'reviews', threshold: 5 },
  { id: 'contrib_1', metric: 'contributions', threshold: 1 },
  { id: 'contrib_5', metric: 'contributions', threshold: 5 },
];
