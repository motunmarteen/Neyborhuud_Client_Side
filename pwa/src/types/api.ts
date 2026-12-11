/**
 * Complete TypeScript Type Definitions for NeyborHuud API
 * Version 1.0
 */

// ==================== Core API Response Types ====================

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
  errors?: Record<string, string[]>;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasMore: boolean;
  };
}

/** Feed metadata returned by backend */
export type FeedTab = "your_huud" | "street_radar" | "following_places";

/** Content type for filtering posts in the feed */
export type ContentType =
  | "post"
  | "fyi"
  | "gossip"
  | "help_request"
  | "job"
  | "emergency"
  | "event"
  | "marketplace"
  | "services";

/** Supported languages */
export type AppLanguage = "en" | "ha" | "yo" | "ig";

export interface FeedPlaceContext {
  id: string;
  kind: string;
  kindLabel: string;
  label: string;
  lga?: string;
  state?: string;
  ward?: string;
  neighborhood?: string;
  formattedAddress?: string;
  distanceKm: number;
  lat: number;
  lng: number;
}

export interface FeedMeta {
  feedType: "chronological" | "ranked" | "smart" | "trending";
  boostedCategories: string[];
  hasPinnedBulletins?: boolean;
  pinnedCount?: number;
  feedTab?: FeedTab;
  localLgas?: string[];
  biasedLga?: string | null;
  placeContext?: FeedPlaceContext | null;
  blendRatio?: {
    local: number;
    extended: number;
    explore: number;
  };
  hasExtendedContent?: boolean;
  hasExploreContent?: boolean;
  missedAlerts?: {
    count: number;
    highestSeverity: "low" | "medium" | "critical";
    latestCreatedAt: string;
    lgas: string[];
    reminderSent: boolean;
  } | null;
}

/** Feed/list response from GET /feed or GET /content/posts – use response.data.content */
export interface FeedResponse<T> {
  content: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasMore: boolean;
  };
  meta?: FeedMeta;
}

/** Author shape returned by backend for posts (feed and create-post) */
export interface PostAuthor {
  id: string;
  name: string;
  username: string;
  avatarUrl: string | null;
  profilePicture?: string | null;
  isVerified?: boolean;
  emailVerified?: boolean;
  identityVerified?: boolean;
  trustScore?: number | null;
  firstName?: string | null;
  middleName?: string | null;
  lastName?: string | null;
  phoneNumber?: string | null;
  points?: number | null;
  vouchCount?: number | null;
  verificationTier?: 'none' | 'bronze' | 'silver' | 'gold' | 'diamond' | 'platinum';
  bio?: string | null;
  assignedCommunityId?: string | null;
  createdAt?: string | null;
  verificationBadge?: 'neighbor' | 'business' | 'emergency_responder' | 'community_leader';
}

// ==================== User & Authentication Types ====================

export interface LocationData {
  latitude: number;
  longitude: number;
  state?: string;
  lga?: string;
  ward?: string;
  neighborhood?: string;
  formattedAddress?: string;
  resolutionSource?: "gps" | "ip" | "manual" | "geocoded";
}

export interface GamificationData {
  level: number;
  /** Phase 7 ladder name for the level (server 2026-10-18). */
  standing?: { level: number; name: string; emoji: string; impact: number };
  points: number;
  trustScore: number;
  badges: Badge[];
  achievements: Achievement[];
  streak: number;
  tier: "bronze" | "silver" | "gold" | "platinum";
}

export interface UserSettings {
  language: "en" | "yo" | "ig" | "ha" | "pcm";
  notifications: {
    email: boolean;
    push: boolean;
    sms: boolean;
    chat: boolean;
    mentions: boolean;
    likes: boolean;
    comments: boolean;
    follows?: boolean;
    events?: boolean;
    jobs?: boolean;
    safety?: boolean;
    gamification?: boolean;
  };
  contentRadius?: number;
  privacy: {
    profileVisibility: "public" | "friends" | "private";
    showLocation: boolean;
    showPhone: boolean;
    showEmail: boolean;
  };
  accessibility: {
    liteMode: boolean;
    textSize: "small" | "medium" | "large";
    highContrast: boolean;
  };
}

/** Geo community returned with auth (id = Mongo ObjectId for /geo/communities/:id/...). */
export interface CommunitySummary {
  id?: string;
  locationKey?: string;
  communityName?: string;
  name?: string;
  state?: string;
  lga?: string;
  ward?: string;
}

export interface User {
  id: string;
  username: string;
  email: string;
  /** Set by backend after location-based assignment (Mongo Community _id). */
  assignedCommunityId?: string | null;
  firstName?: string;
  lastName?: string;
  middleName?: string;
  phoneNumber?: string;
  profilePicture?: string;
  avatarUrl?: string | null; // Added for consistency with comments author shape
  coverPhoto?: string;
  bio?: string;
  gender?: "male" | "female" | "other";
  dateOfBirth?: string;
  location: LocationData;
  verificationStatus: "unverified" | "pending" | "verified";
  verificationTier?: 'none' | 'bronze' | 'silver' | 'gold' | 'diamond' | 'platinum';
  verificationProgress?: {
    tier: 'none' | 'bronze' | 'silver' | 'gold' | 'diamond' | 'platinum';
    nextTier: 'none' | 'bronze' | 'silver' | 'gold' | 'diamond' | 'platinum' | null;
    percentToNext: number;
    axes: Array<{ id: string; label: string; percent: number; done: boolean; detail: string }>;
    blockers: string[];
    tooltip: string;
  };
  vouchCount?: number;
  streakDays?: number;
  walletSpendCount?: number;
  earnedHuudCoins90d?: number;
  leaderboardPercentile?: number;
  identityVerified: boolean;
  isAdmin: boolean;
  role: "user" | "moderator" | "admin" | "super_admin";
  trustScore?: number;
  gamification: GamificationData;
  settings: UserSettings;
  createdAt: string;
  updatedAt: string;
}

// ==================== Content Types ====================

export interface MediaItem {
  id: string;
  type: "image" | "video" | "audio" | "document";
  url: string;
  thumbnailUrl?: string;
  width?: number;
  height?: number;
  duration?: number;
  size: number;
  mimeType: string;
  caption?: string;
}

/** Post shape from backend: id, author (id/name/username/avatarUrl), content, media (URLs or items), createdAt, etc. */
export interface Post {
  id: string;
  _id?: string;
  userId?: string;
  authorId?: string;
  /** Backend returns author with id, name, username, avatarUrl (same shape for feed and create-post) */
  author: (User & { name?: string; avatarUrl?: string | null }) | PostAuthor;
  type?: "text" | "image" | "video" | "poll" | "event" | "article";
  contentType?:
    | "post"
    | "fyi"
    | "gossip"
    | "help_request"
    | "job"
    | "emergency"
    | "event"
    | "marketplace"
    | "services";
  mood?: string;
  severity?: "low" | "medium" | "critical";
  emergencyType?: string;
  verificationStatus?:
    | "unverified"
    | "verified"
    | "community_confirmed"
    | "disputed";
  cardStyle?:
    | "default"
    | "emergency_red"
    | "fyi_blue"
    | "gossip_neutral"
    | "marketplace_green"
    | "event_purple";
  _feedLayer?: "local" | "extended" | "explore";
  availableActions?: string[];
  savedCollection?: string | null;
  parentId?: string;
  quotedPost?: Post;
  repostedBy?: {
    id: string;
    name: string;
    username: string;
    avatarUrl?: string | null;
  };
  repostId?: string;
  _isSimpleRepostUnrolled?: boolean;
  /** Post body – prefer content; backend sends both (GET /feed, GET /content/posts) */
  content: string;
  body?: string;
  /** Backend returns mediaUrls (array of URLs) or media (array of items); normalized to media */
  media?: (MediaItem | string)[];
  location?:
    | LocationData
    | { lat?: number; lng?: number; lga?: string; [k: string]: unknown };
  visibility?: "public" | "friends" | "neighborhood" | "ward" | "lga" | "state";
  tags?: string[];
  mentions?: string[];
  priority?: "low" | "normal" | "high" | "critical";
  culturalContext?: string[];
  targetAudience?: {
    ageRange?: { min?: number; max?: number };
    gender?: string;
    interests?: string[];
  };
  helpfulCount?: number;
  isHelpful?: boolean;
  fyiSubtype?:
    | "safety_notice"
    | "lost_found"
    | "community_announcement"
    | "local_news"
    | "alert";
  fyiStatus?:
    | "active"
    | "found"
    | "returned"
    | "resolved"
    | "expired"
    | "outdated"
    | "closed";
  expiresAt?: string;
  endorsements?: Array<{
    endorserId: string;
    authorityTitle: string;
    note?: string;
    createdAt: string;
  }>;
  metadata?: Record<string, any>;
  // Marketplace fields
  price?: number;
  currency?: string;
  itemCondition?: "new" | "used" | "refurbished" | "free";
  isNegotiable?: boolean;
  deliveryOption?: "pickup" | "delivery" | "both";
  availability?: "available" | "sold" | "reserved";
  itemCategory?: string;
  contactMethod?: string;
  // Help Request fields
  targetAmount?: number;
  amountReceived?: number;
  helpRequestPayment?: {
    accountName: string;
    accountNumber: string;
    bankName: string;
  };
  helpCategory?: string;
  // Event fields (in metadata)
  eventDate?: string;
  eventTime?: string;
  venue?: { name: string; address?: string; lat?: number; lng?: number };
  ticketInfo?: "free" | "paid";
  ticketPrice?: number;
  capacity?: number;
  rsvpEnabled?: boolean;
  organizer?: string;
  eventCategory?: string;
  likes: number;
  comments: number;
  shares: number;
  views: number;
  isLiked?: boolean;
  isSaved?: boolean;
  isShared?: boolean;
  isAcknowledged?: boolean;
  isAware?: boolean;
  isNearby?: boolean;
  isSafe?: boolean;
  confirmDisputeAction?: "confirm" | "dispute" | null;
  isPinned?: boolean;
  isReported?: boolean;
  status?: "active" | "pending" | "removed" | "archived";
  createdAt: string;
  updatedAt?: string;
  /** Direct parent repost's author — populated by the feed for chain-of-post display */
  sharedFrom?: {
    id: string;
    username: string;
    name?: string;
    avatarUrl?: string | null;
  } | null;
}

export interface Comment {
  id: string;
  _id?: string; // Support for MongoDB _id
  postId?: string;
  userId:
    | string
    | {
        id?: string;
        _id?: string;
        username: string;
        avatarUrl?: string | null;
        avatar?: string | null;
        firstName?: string;
        lastName?: string;
      };
  user?: {
    id?: string;
    _id?: string;
    username: string;
    avatarUrl?: string | null;
    avatar?: string | null;
    firstName?: string;
    lastName?: string;
  };
  author?: {
    id?: string;
    _id?: string;
    username: string;
    avatarUrl?: string | null;
    avatar?: string | null;
    firstName?: string;
    lastName?: string;
  };
  content?: string;
  body: string; // The backend uses 'body' for the text content
  /** Posted from the sticker picker: show as a sticker, not a photo with text. */
  sticker?: boolean;
  mediaUrls?: string[];
  parentId?: string;
  replies?: Comment[];
  likes: number;
  likesCount?: number; // Marketplace comments use likesCount
  isLiked?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface PostDetails {
  content: Post;
  comments: Comment[];
}

// ==================== Marketplace Types ====================

export interface Order {
  id: string;
  _id?: string;
  buyerId: string;
  buyer?: User;
  sellerId: string;
  seller?: User;
  productId: string;
  product?: MarketplaceItem;
  amount: number;
  status:
    | "pending"
    | "accepted"
    | "payment_pending"
    | "paid"
    | "in_transit"
    | "delivered"
    | "completed"
    | "cancelled";
  offerId?: string;
  offer?: MarketplaceOffer;
  conversationId?: string;
  paymentMethod?: string;
  paymentProofUrl?: string;
  paymentConfirmedAt?: string;
  deliveryMethod?: string;
  deliveryAddress?: string;
  deliveryFee?: number;
  trackingNumber?: string;
  buyerConfirmedAt?: string;
  sellerConfirmedAt?: string;
  completedAt?: string;
  cancelledAt?: string;
  cancelReason?: string;
  cancelledBy?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface MarketplaceOffer {
  id: string;
  _id?: string;
  productId: string;
  product?: MarketplaceItem;
  buyerId: string;
  buyer?: User;
  sellerId: string;
  seller?: User;
  offerAmount: number;
  counterOfferAmount?: number;
  status:
    | "pending"
    | "accepted"
    | "rejected"
    | "countered"
    | "expired"
    | "cancelled";
  orderId?: string;
  /** Chat thread shared between buyer and seller for this product. */
  conversationId?: string;
  acceptedAt?: string;
  expiresAt?: string;
  createdAt: string;
  updatedAt?: string;
}

// ==================== Chat Types ====================

/**
 * All possible chat message content types.
 *
 * MUST stay in sync with the Mongoose enum in NeyborHuud-ServerSide's
 * src/models/Chat.ts (IMessage.type), the Joi enum in
 * src/modules/chat/chat.validation.ts, and the plain DTO in
 * src/modules/chat/chat.model.ts — all four were grepped and updated
 * together when the Phase 2 attachment types were added.
 */
export type ChatMessageType =
  | "text"
  | "image"
  | "video"
  | "audio"
  | "file"
  | "document"
  | "location"
  | "system"
  | "event"
  | "marketplace"
  | "contact"
  | "poll"
  | "kidnapping_info"
  | "tracking"
  | "sos"
  | "contact_share"
  | "product_share"
  | "event_share"
  | "job_share"
  | "post_share"
  | "trip_share"
  | "emergency_share";

/** Rich metadata carried by non-text message types */
export interface ChatMessageMeta {
  // avatar sticker (the caption is drawn on the picture)
  sticker?: boolean;
  caption?: string;
  // location
  latitude?: number;
  longitude?: number;
  address?: string;
  /** Live location share duration, in minutes (15/60/480 presets, WhatsApp-style). Send-time only. */
  durationMinutes?: number;
  /** Set by the server when the live location card was auto-created by an active SOS. */
  incidentLive?: boolean;
  // event (legacy ad-hoc "event" type)
  eventId?: string;
  title?: string;
  time?: string;
  // marketplace (legacy ad-hoc "marketplace" type)
  itemId?: string;
  price?: number;
  // contact (legacy manual-entry "contact" type)
  name?: string;
  phone?: string;
  // poll — real backing model (PollVote collection on the server)
  question?: string;
  options?: string[];
  /** Single-choice (default) vs multiple-choice poll. */
  allowMultiple?: boolean;
  /** Whether individual voters are hidden from other participants (default true). */
  isAnonymous?: boolean;
  votes?: Record<string, { count: number; userIds: string[] }>; // optionIndex → aggregate
  // kidnapping_info
  lastKnownLocation?: { latitude: number; longitude: number; address?: string };
  status?: string;
  // tracking
  live?: boolean;
  // sos
  severity?: string;
  // offer events
  offerAction?: "new" | "accept" | "reject" | "counter" | "withdrawn" | "expired";
  /** Widened for the service-booking negotiation card, which uses client/provider. */
  actorRole?: "buyer" | "seller" | "client" | "provider";
  offerAmount?: number;
  counterAmount?: number | null;
  offerId?: string;
  /** Optional note the buyer attached when placing the offer. */
  message?: string;
  // ── Plain marketplace deal-status updates ──
  /**
   * The deal stage this message represents. Mirrors the Order status chain in
   * NeyborHuud-ServerSide's marketplace.controller.ts:
   *   accepted → paid → paid_confirmed → shipped → completed
   * "started" is the legacy pre-countdown card, kept so old threads still render.
   */
  dealAction?:
    | "started"
    | "accepted"
    | "paid"
    | "paid_confirmed"
    | "shipped"
    | "completed"
    | "cancelled"
    | "disputed";
  /** Order id this deal belongs to (used to drive the action buttons). */
  orderId?: string;
  amount?: number;
  buyerId?: string;
  sellerId?: string;
  /** Buyer's uploaded proof-of-payment image, when present. */
  proofUrl?: string | null;
  /** Coins awarded on completion. */
  reward?: number;
  /** ISO deadline for the buyer to attest payment (dealAction: "accepted"). */
  paymentWindowExpiresAt?: string;
  paymentWindowMinutes?: number;
  /** Seller's bank details, inlined on the "accepted" card so the buyer sees
   * where to pay in the same chat turn the deal is agreed. */
  payoutDetails?: {
    bankName: string;
    accountNumber: string;
    accountName: string;
  } | null;
  /** Set on the "shipped" card when the seller supplied one. */
  trackingNumber?: string;
  deliveryMethod?: "pickup" | "delivery" | "shipping";
  /** Why an order was cancelled, e.g. "payment_window_expired". */
  cancelReason?: string;
  /** "service" on a booking-sourced deal card — DealStatusCard reads this to
   * show serviceTitle/scheduledAt instead of assuming a marketplace product. */
  dealKind?: "marketplace" | "service";
  serviceTitle?: string;
  /** ISO appointment time, set once a booking is accepted into an Order. */
  scheduledAt?: string;

  // ── Service booking negotiation card (date/time haggle, mirrors offerAction) ──
  bookingAction?: "new" | "accept" | "reject" | "propose" | "withdrawn" | "expired" | "closed";
  bookingOfferId?: string;
  serviceId?: string;
  /** The time on the table right now — null once rejected. */
  pendingDateTime?: string | null;
  /** The client's original ask, kept for context alongside a counter-proposal. */
  proposedDateTime?: string;
  /** Set only on a "propose" card — the new time being put forward. */
  counterProposedDateTime?: string | null;
  priceAtBooking?: number;
  negotiationRounds?: number;
  clientId?: string;
  providerId?: string;
  nextActorRole?: "client" | "provider";
  canClose?: boolean;
  note?: string;

  // ── Event RSVP card (auto-created event thread) ──
  /**
   * Present on the interactive RSVP card posted into an event's chat thread.
   * The event details alongside it are snapshotted at post time so the card
   * renders without a live fetch.
   */
  rsvpAction?: "going" | "maybe" | "not_going";
  eventTitle?: string;
  eventStartDate?: string;
  eventVenue?: string;
  organizerId?: string;
  /** Who this particular RSVP announcement is about. */
  actorId?: string;
  actorName?: string;
  /** Live tallies at post time; refreshed in place via the socket update. */
  goingCount?: number;
  maybeCount?: number;
  /** Set on an organizer's broadcast update message. */
  eventUpdate?: boolean;

  // ── Phase 2 rich-card shares — server snapshots these at send time ──
  // contact_share: a real NeyborHuud user's profile shared as a card.
  userId?: string;
  username?: string;
  avatarUrl?: string | null;
  // product_share
  productId?: string;
  currency?: string;
  thumbnail?: string | null;
  // event_share
  startDate?: string;
  // job_share
  jobId?: string;
  type?: string;
  workMode?: string;
  salary?: { min?: number; max?: number; currency?: string; period?: string };
  // post_share
  postId?: string;
  snippet?: string;
  authorName?: string;
  authorId?: string;
  // trip_share
  tripId?: string;
  origin?: string;
  destination?: string;
  currentLocation?: { lat?: number; lng?: number; address?: string };
  expectedArrival?: string;
  // emergency_share
  emergencyId?: string;
  location?: { lat?: number; lng?: number; address?: string };
  reportedAt?: string;

  [key: string]: unknown;
}

export interface ChatMessage {
  id: string;
  _id?: string;
  conversationId: string;
  senderId: string;
  sender?: {
    id?: string;
    _id?: string;
    username?: string;
    firstName?: string;
    lastName?: string;
    avatarUrl?: string | null;
  };
  content: string;
  type: ChatMessageType;
  mediaUrl?: string;
  thumbnailUrl?: string;
  /** Document metadata (Phase 2 `type: "document"` shares). */
  fileName?: string;
  fileSize?: number;
  locationSnapshot?: {
    latitude: number;
    longitude: number;
    address?: string;
    isLive?: boolean;
    expiresAt?: string;
    stoppedAt?: string;
    lastUpdatedAt?: string;
  };
  /** Rich metadata for non-text message types */
  meta?: ChatMessageMeta;
  media?: MediaItem[];
  /** ID of the message this one is replying to (WhatsApp/Telegram-style quoted reply). */
  replyTo?: string;
  /**
   * Server-computed, decrypted preview of the quoted message — always
   * reflects the CURRENT state of that message (shows "[Message deleted]"
   * if it was later deleted, rather than stale content).
   */
  replyToPreview?: {
    id: string;
    senderId: string;
    senderName?: string;
    contentPreview: string;
    type: string;
    isDeleted: boolean;
  } | null;
  readBy?: string[];
  deliveredTo?: string[];
  isEdited: boolean;
  isDeleted: boolean;
  /** Set by the server when this message was forwarded from another chat. */
  isForwarded?: boolean;
  /** Forward hops; >= 5 shows "Forwarded many times". */
  forwardCount?: number;
  /** True for end-to-end encrypted messages (they can't be edited or forwarded). */
  e2ee?: boolean;
  /** Server-set from conversation type. "emergency" for incident conversations. */
  priority: "normal" | "emergency";
  /** This phone's own key for a message, kept when the server copy replaces the one being sent. */
  localKey?: string;
  /** "sending" and "failed" exist only on this phone, until the server has the message. */
  status: "sending" | "sent" | "delivered" | "read" | "failed";
  reactions?: Record<string, { count: number; userIds: string[] }>;
  /** UUID v4 idempotency key generated by client for dedup. */
  clientMessageId?: string;
  emergencyRef?: string;
  trackingSessionRef?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ConversationContext {
  productId?: string;
  orderId?: string;
  transactionId?: string;
  productTitle?: string;
  productPrice?: number;
  productCurrency?: string;
  productThumbnail?: string;
  origin?: string;
  label?: string;
  jobId?: string;
  jobTitle?: string;
  applicationId?: string;
}

export type ConversationContextType =
  | "general"
  | "marketplace"
  | "incident"
  | "community"
  | "jobs"
  | "services"
  | "events";

export interface Conversation {
  id: string;
  _id?: string;
  /** Backend list endpoint returns this field as the conversation's ObjectId. */
  conversationId?: string;
  type: "direct" | "group" | "community" | "incident";
  emergencyId?: string;
  name?: string;
  groupName?: string;
  groupPhoto?: string;
  imageUrl?: string;
  participants?: any[];
  /** Populated for direct conversations: the other person's profile */
  otherParticipant?: {
    id: string;
    name: string;
    username: string;
    avatarUrl?: string | null;
    isVerified?: boolean;
  };
  lastMessage?: ChatMessage | null;
  lastMessageAt?: string;
  unreadCount: number;
  isPinned: boolean;
  isMuted: boolean;
  participantRole?: "admin" | "member" | "moderator";
  isActive?: boolean;
  /** Origin/topic of the conversation. "marketplace" chats carry product context. */
  contextType?: ConversationContextType;
  /** Structured metadata describing what the conversation is about. */
  context?: ConversationContext | null;
  /** Pre-rendered label like "Marketplace • iPhone 13" for chat list rows. */
  contextLabel?: string | null;
  createdAt: string;
  updatedAt?: string;
}

// ─── E2EE Key Verification ─────────────────────────────────────────────────

export interface KeyVerificationStatus {
  targetUserId: string;
  verified: boolean;
  verifiedAt?: string;
  verifiedFingerprint?: string;
  /** false when the target rotated their key after last verification — re-verify needed */
  fingerprintStillCurrent?: boolean;
  currentFingerprint?: string | null;
  currentKeyPresent?: boolean;
}

// ─── Incident Replay ───────────────────────────────────────────────────────

export interface TimelineEntry {
  timestamp: string;
  type: "location_ping" | "chat_message" | "system_event";
  source: string;
  data: Record<string, any>;
  clockDriftFlagged?: boolean;
}

export interface IncidentSummary {
  sosEventId: string;
  status: "pending" | "triggered" | "active" | "resolved" | "cancelled";
  visibilityMode: "normal" | "silent";
  /** True when this incident was a "Run a guardian drill" practice run, not a real emergency. */
  isDrill?: boolean;
  cancelledDuringPending: boolean;
  cancelReason: string | null;
  startedAt: string;
  resolvedAt: string | null;
  durationMs: number;
  location: { lat: number; lng: number; address?: string; lga?: string; state?: string };
  guardians: {
    total: number;
    notifiedCount: number;
    acknowledgedCount: number;
    fastestResponseMs: number | null;
    details: Array<{
      guardianId: string;
      notifiedAt: string | null;
      acknowledgedAt: string | null;
      responseMs: number | null;
      /** Escalation tier (1 = highest priority, notified first) this guardian belongs to. */
      priorityLevel: number | null;
    }>;
    /** Distinct escalation tiers that were actually notified during this incident. */
    tiersNotified?: number[];
  };
  tracking: { pingsLogged: number };
  /** null when no Emergency record is linked to this SOS (most SOS events never escalate to agency dispatch). */
  agencyDispatch: {
    agency: string | null;
    status: "pending" | "sent" | "failed" | "not_required";
    dispatchedAt: string | null;
  } | null;
  timeline: Array<{
    at: string;
    event:
      | "sos_created"
      | "countdown_ended"
      | "guardian_notified"
      | "guardian_acknowledged_alert"
      | "guardian_viewed_location"
      | "guardian_ignored_alert"
      | "guardian_called_emergency"
      | "agency_dispatched"
      | "sos_resolved"
      | "sos_cancelled";
    meta?: Record<string, unknown>;
  }>;
  /** Optional short personal note the user attached after the fact (e.g. "this was a training exercise"). */
  note?: string | null;
  noteUpdatedAt?: string | null;
}

export interface IncidentReplay {
  emergencyId: string;
  emergencyType: string;
  severity: string;
  startedAt: string;
  resolvedAt: string | null;
  durationSeconds: number | null;
  status: string;
  assignedAgency: string | null;
  summary: {
    totalEvents: number;
    locationPings: number;
    chatMessages: number;
    systemEvents: number;
    clockDriftFlaggedPings: number;
    hasIncidentConversation: boolean;
  };
  timeline: TimelineEntry[];
}

// ==================== Events Types ====================

export interface Event {
  id: string;
  _id?: string;
  organizerId: string;
  organizer?: User;
  title: string;
  description: string;
  type:
    | "community"
    | "social"
    | "sports"
    | "cultural"
    | "educational"
    | "business"
    | "other";
  location: LocationData;
  venue?: string;
  startDate: string;
  endDate?: string;
  coverImage?: string;
  capacity?: number;
  /** @deprecated use attendeesCount */
  attendees?: number;
  attendeesCount?: number;
  sharesCount?: number;
  isAttending?: boolean;
  isFree: boolean;
  ticketPrice?: number;
  tags?: string[];
  status?: "active" | "completed" | "cancelled";
  cancelReason?: string;
  communityId?: string;
  visibility: "public" | "private" | "neighborhood";
  createdAt: string;
  updatedAt?: string;
}

// ==================== Jobs Types ====================

export interface Job {
  id: string;
  employerId: string;
  employer?: User;
  title: string;
  description: string;
  type: "full-time" | "part-time" | "contract" | "freelance" | "internship";
  category: string;
  location: LocationData;
  workMode: "on-site" | "remote" | "hybrid";
  salary?: {
    min: number;
    max: number;
    currency: string;
    period: "hourly" | "daily" | "weekly" | "monthly" | "yearly";
  };
  requirements: string[];
  skills: string[];
  applications?: number;
  hasApplied?: boolean;
  status?: "active" | "filled" | "closed";
  expiresAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface JobApplication {
  id: string;
  jobId: string;
  applicantId: string;
  applicant: User;
  coverLetter?: string;
  resumeUrl?: string;
  status: "pending" | "reviewing" | "accepted" | "rejected" | "withdrawn";
  createdAt: string;
  updatedAt: string;
}

// ==================== Marketplace Types ====================

export interface MarketplaceItem {
  id: string;
  _id?: string;
  sellerId: string;
  seller?: User;
  title: string;
  description: string;
  category: string;
  price: number;
  currency?: string;
  condition?: "new" | "like-new" | "good" | "fair" | "poor";
  images: string[];
  location?: LocationData;
  delivery?: {
    available: boolean;
    fee?: number;
    methods: string[];
  };
  negotiable: boolean;
  quantity?: number;
  views?: number;
  likes?: number;
  engagement?: {
    likesCount: number;
    commentsCount: number;
    isLiked?: boolean;
  };
  isLiked?: boolean;
  isSaved?: boolean;
  status: "available" | "sold" | "reserved" | "removed" | "active" | "pending";
  isBoosted?: boolean;
  boostedUntil?: string;
  createdAt: string;
  updatedAt?: string;
}

// ==================== Services Types ====================

export interface Service {
  id: string;
  providerId: string;
  provider: User;
  title: string;
  description: string;
  category: string;
  subcategory?: string;
  pricing: {
    type: "fixed" | "hourly" | "custom";
    amount?: number;
    currency: string;
  };
  location: LocationData;
  availability: {
    days: string[];
    hours: string;
  };
  images: string[];
  rating: number;
  reviews: number;
  completedJobs: number;
  isVerified: boolean;
  isFavorited?: boolean;
  status: "active" | "inactive" | "suspended";
  createdAt: string;
  updatedAt: string;
}

/** @deprecated LEGACY — pre-negotiation booking rows. bookService no longer creates these; see ServiceBookingOffer. */
export interface ServiceBooking {
  id: string;
  serviceId: string;
  service: Service;
  clientId: string;
  client: User;
  date: string;
  notes?: string;
  status: "pending" | "confirmed" | "completed" | "cancelled";
  createdAt: string;
  updatedAt: string;
}

/**
 * A service booking negotiation (date/time haggle) — what bookService now
 * creates. Once accepted it converts into an Order (source: "service") and
 * the rest of the deal is tracked there, same as marketplace.
 */
export interface ServiceBookingOffer {
  id: string;
  _id?: string;
  serviceId: string | { _id: string; title: string; images?: string[]; category?: string; pricing?: Service["pricing"] };
  providerId: string;
  clientId: string;
  proposedDateTime: string;
  counterProposedDateTime?: string | null;
  priceAtBooking: number;
  currency?: string;
  status: "pending" | "accepted" | "rejected" | "countered" | "expired" | "cancelled";
  lastActionBy: "client" | "provider";
  negotiationRounds?: number;
  expiresAt?: string;
  orderId?: string;
  conversationId?: string;
  note?: string;
  createdAt: string;
  updatedAt: string;
}

// ==================== Notification Types ====================

export interface Notification {
  id: string;
  userId: string;
  // Kept loose — the backend writes many more values than are worth
  // enumerating (offer_received, order_received, job_status, security, …).
  // Known values get a dedicated icon in typeIcon (notifications/page.tsx);
  // anything else falls back to a generic bell.
  type:
    | "like"
    | "comment"
    | "mention"
    | "follow"
    | "message"
    | "event"
    | "job"
    | "system"
    | "red_zone"
    | (string & {});
  title: string;
  message: string;
  data?: Record<string, any>;
  actionUrl?: string;
  isRead: boolean;
  priority: "low" | "normal" | "high" | "urgent";
  createdAt: string;
}

// ==================== Gamification Types ====================

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  rarity: "common" | "uncommon" | "rare" | "epic" | "legendary";
  earnedAt?: string;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  progress: number;
  goal: number;
  completed: boolean;
  reward: {
    points: number;
    badge?: string;
  };
}

export interface LeaderboardEntry {
  userId: string;
  user: User;
  points: number;
  level: number;
  rank: number;
}

// ==================== Report Types ====================

export interface Report {
  id: string;
  reporterId: string;
  reporter: User;
  targetType:
    | "user"
    | "post"
    | "comment"
    | "message"
    | "marketplace"
    | "service"
    | "event";
  targetId: string;
  reason: string;
  description?: string;
  evidence?: string[];
  status: "pending" | "under_review" | "resolved" | "dismissed";
  createdAt: string;
  updatedAt: string;
}

// ==================== Payment Types ====================
// All platform transactions are denominated in HuudCredit.
// No external payment gateway is integrated.

export interface Payment {
  id: string;
  userId: string;
  type:
    | "listing_boost"
    | "job_boost"
    | "service_boost"
    | "event_boost"
    | "tip_user"
    | "event_ticket"
    | "marketplace_pledge"
    | "service_payment";
  coinsSpent: number;
  /** Always "HuudCredit" */
  currency: string;
  status: "completed" | "failed" | "refunded";
  /** Always "huudcoins" — no external gateway */
  provider: string;
  reference: string;
  description: string;
  metadata?: Record<string, any>;
  /** Populated for tip_user payments */
  recipientId?: string;
  createdAt: string;
  updatedAt: string;
}

// ==================== Social/Friends Types ====================

export interface FriendRequest {
  id: string;
  senderId: string;
  sender: User;
  receiverId: string;
  receiver: User;
  status: "pending" | "accepted" | "rejected";
  createdAt: string;
  updatedAt: string;
}

export interface Friendship {
  id: string;
  userId: string;
  friendId: string;
  friend: User;
  createdAt: string;
}

// ==================== Search Types ====================

export interface SearchResult {
  type: "user" | "post" | "event" | "job" | "marketplace" | "service";
  data: User | Post | Event | Job | MarketplaceItem | Service;
  score: number;
}

// ==================== Analytics Types ====================

export interface AnalyticsData {
  totalUsers: number;
  activeUsers: number;
  totalPosts: number;
  totalEvents: number;
  totalJobs: number;
  totalMarketplaceItems: number;
  engagement: {
    likes: number;
    comments: number;
    shares: number;
  };
  trends: {
    date: string;
    value: number;
  }[];
}

// ==================== Request Payload Types ====================

export type ConsentType =
  | "marketing"
  | "analytics"
  | "third_party"
  | "data_processing";

export interface UserConsentRecord {
  _id?: string;
  userId?: string;
  consentType: ConsentType;
  granted: boolean;
  grantedAt?: string;
  revokedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  location: {
    latitude: number;
    longitude: number;
    state?: string;
    lga?: string;
    ward?: string;
    neighborhood?: string;
  };
  agreeToTerms: boolean;
  /** NDPR / Privacy Policy — required by API */
  agreeToPrivacy: boolean;
  consentMarketing?: boolean;
  consentAnalytics?: boolean;
  consentThirdParty?: boolean;
  referralCode?: string;
}

export interface LoginPayload {
  identifier: string; // username, email, or phone
  password: string;
}

export interface CreatePostPayload {
  type: "text" | "image" | "video" | "poll" | "article";
  contentType?:
    | "post"
    | "fyi"
    | "gossip"
    | "help_request"
    | "job"
    | "emergency"
    | "event"
    | "marketplace";
  content: string;
  mood?: string;
  media?: File[];
  visibility: "public" | "friends" | "neighborhood" | "ward" | "lga" | "state";
  tags?: string[];
  mentions?: string[];
  language?: "en" | "ha" | "yo" | "ig" | "pcm";
  priority?: "low" | "normal" | "high" | "critical";
  culturalContext?: string[];
  targetAudience?: {
    ageRange?: { min?: number; max?: number };
    gender?: string;
    interests?: string[];
  };
  location?: {
    latitude: number;
    longitude: number;
  };
  // Event fields
  eventDate?: string;
  eventTime?: string;
  venue?: { name: string; address?: string; lat?: number; lng?: number };
  ticketInfo?: "free" | "paid";
  ticketPrice?: number;
  capacity?: number;
  rsvpEnabled?: boolean;
  organizer?: string;
  eventCategory?: string;
  // Marketplace fields
  price?: number;
  currency?: "NGN" | "USD";
  itemCondition?: "new" | "used" | "refurbished" | "free";
  isNegotiable?: boolean;
  deliveryOption?: "pickup" | "delivery" | "both";
  itemCategory?: string;
  contactMethod?: string;
  // Help Request fields
  targetAmount?: number;
  helpRequestPayment?: {
    accountName?: string;
    accountNumber?: string;
    bankName?: string;
  };
  helpCategory?: string;
}

export interface CreateEventPayload {
  title: string;
  description: string;
  type:
    | "community"
    | "social"
    | "sports"
    | "cultural"
    | "educational"
    | "business"
    | "other";
  location: {
    latitude: number;
    longitude: number;
    formattedAddress?: string;
  };
  venue?: string;
  startDate: string;
  endDate: string;
  coverImage?: File;
  capacity?: number;
  isFree: boolean;
  ticketPrice?: number;
  visibility: "public" | "private" | "neighborhood";
  tags?: string[];
}

export interface CreateJobPayload {
  title: string;
  description: string;
  type: "full-time" | "part-time" | "contract" | "freelance" | "internship";
  category: string;
  location: {
    latitude: number;
    longitude: number;
    formattedAddress?: string;
  };
  workMode: "on-site" | "remote" | "hybrid";
  salary?: {
    min: number;
    max: number;
    currency: string;
    period: "hourly" | "daily" | "weekly" | "monthly" | "yearly";
  };
  requirements: string[];
  skills: string[];
  expiresAt?: string;
}

export interface CreateMarketplaceItemPayload {
  title: string;
  description: string;
  category: string;
  price: number;
  currency: string;
  condition: "new" | "like-new" | "good" | "fair" | "poor";
  images: File[];
  location: {
    latitude: number;
    longitude: number;
    formattedAddress?: string;
  };
  delivery: {
    available: boolean;
    fee?: number;
    methods: string[];
  };
  negotiable: boolean;
  quantity: number;
}

// ==================== Department Types ====================

export interface HuudCoinReward {
  action: string;
  amount: number;
  description: string;
  dailyCap?: number;
}

export interface DepartmentMetadata {
  huudcoinRewards: HuudCoinReward[];
  recommendedServiceCategories: string[];
  useCases: string[];
  featuredActions: string[];
  analyticsDimensions: string[];
  contentTypes: string[];
}

export interface Department {
  _id: string;
  departmentId: string;
  label: string;
  description: string;
  tagline?: string;
  aliases: string[];
  iconUrl?: string;
  color?: string;
  isSafetyCritical: boolean;
  isActive: boolean;
  sortOrder: number;
  metadata: DepartmentMetadata;
  serviceCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface DepartmentServicesResponse {
  services: Service[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface HuudCoinTransaction {
  id: string;
  userId: string;
  type: "earn" | "spend" | "transfer" | "bonus";
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  description: string;
  referenceType?: "check_in" | "boost" | "achievement" | "post" | "review" | "tip";
  referenceId?: string;
  createdAt: string;
}

export interface HuudCoinWallet {
  balance: number;
  lifetimeEarned: number;
  lifetimeSpent: number;
  transactions: HuudCoinTransaction[];
}
