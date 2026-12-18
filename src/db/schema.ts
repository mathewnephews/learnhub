import { sql } from "drizzle-orm";
import { integer, sqliteTable, text, index, uniqueIndex } from "drizzle-orm/sqlite-core";

/** Countries we operate in. */
export type Country = "BE" | "NL";
/** How a course is delivered. */
export type CourseFormat = "classroom" | "online" | "blended";
/** Belgian regions, used for the region filter. */
export type Region = "flanders" | "brussels" | "wallonia";
/** Teaching language of an offer. */
export type TeachLanguage = "nl" | "fr" | "en";

const createdAt = () =>
  text("created_at")
    .notNull()
    .default(sql`(CURRENT_TIMESTAMP)`);

/** Course categories, e.g. "Safety and VCA". Names are stored per site language. */
export const categories = sqliteTable("categories", {
  id: text("id").primaryKey(),
  icon: text("icon").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  nameNl: text("name_nl").notNull(),
  nameFr: text("name_fr").notNull(),
  nameEn: text("name_en").notNull(),
  descNl: text("desc_nl").notNull(),
  descFr: text("desc_fr").notNull(),
  descEn: text("desc_en").notNull(),
});

/** Training companies that sell seats on the platform (partners). */
export const providers = sqliteTable("providers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  country: text("country").$type<Country>().notNull(),
  website: text("website"),
  email: text("email").notNull(),
  /** Commission the platform keeps on open bookings, in basis points (1000 = 10%). See src/lib/commercial.ts. */
  commissionBps: integer("commission_bps").notNull().default(1500),
  verified: integer("verified", { mode: "boolean" }).notNull().default(false),
  /** Main training location, shown on the provider page. */
  city: text("city"),
  aboutNl: text("about_nl"),
  aboutFr: text("about_fr"),
  aboutEn: text("about_en"),
  /** Recognitions and approvals, one per line (e.g. "VCA-examencentrum"). Checked before publishing. */
  recognitions: text("recognitions"),
  /**
   * Paid visibility. Sponsored providers are always labelled as such and never ranked
   * higher in search results without that label.
   */
  sponsored: integer("sponsored", { mode: "boolean" }).notNull().default(false),
  createdAt: createdAt(),
});

/** A course type, e.g. "VCA Basic". Several providers can offer the same course. */
export const courses = sqliteTable(
  "courses",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    slug: text("slug").notNull().unique(),
    categoryId: text("category_id")
      .notNull()
      .references(() => categories.id),
    titleNl: text("title_nl").notNull(),
    titleFr: text("title_fr").notNull(),
    titleEn: text("title_en").notNull(),
    summaryNl: text("summary_nl"),
    summaryFr: text("summary_fr"),
    summaryEn: text("summary_en"),
    durationNl: text("duration_nl"),
    durationFr: text("duration_fr"),
    durationEn: text("duration_en"),
    certificateNl: text("certificate_nl"),
    certificateFr: text("certificate_fr"),
    certificateEn: text("certificate_en"),
    /** Who the course is for. */
    audienceNl: text("audience_nl"),
    audienceFr: text("audience_fr"),
    audienceEn: text("audience_en"),
    /** Entry requirements, if any. */
    requirementsNl: text("requirements_nl"),
    requirementsFr: text("requirements_fr"),
    requirementsEn: text("requirements_en"),
    /** The provider's own course or recognition code, e.g. ODB-0000171-001. */
    code: text("code"),
  },
  (t) => [index("courses_category_idx").on(t.categoryId)],
);

/** One provider's offer for a course: where, how, in which language and at what price. */
export const offers = sqliteTable(
  "offers",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    courseId: integer("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    providerId: integer("provider_id")
      .notNull()
      .references(() => providers.id, { onDelete: "cascade" }),
    /** City name, or null for online offers. */
    city: text("city"),
    country: text("country").$type<Country>().notNull(),
    /** Region within the country (Belgium only), or null for online offers. */
    region: text("region").$type<Region>(),
    format: text("format").$type<CourseFormat>().notNull(),
    language: text("language").$type<TeachLanguage>().notNull(),
    /** Price per participant in euro cents, excluding VAT; null means "price on request". */
    priceCents: integer("price_cents"),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
  },
  (t) => [index("offers_course_idx").on(t.courseId), index("offers_provider_idx").on(t.providerId)],
);

/** A dated session of an offer with a limited number of seats. */
export const sessions = sqliteTable(
  "sessions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    offerId: integer("offer_id")
      .notNull()
      .references(() => offers.id, { onDelete: "cascade" }),
    /** Start date as YYYY-MM-DD (local date at the venue). */
    startDate: text("start_date").notNull(),
    seatsTotal: integer("seats_total").notNull(),
    seatsTaken: integer("seats_taken").notNull().default(0),
    /** The session's id in the provider's own registration system, if known. */
    externalId: text("external_id"),
  },
  (t) => [index("sessions_offer_idx").on(t.offerId), index("sessions_date_idx").on(t.startDate)],
);

/** A company's booking of one or more seats in a session. */
export const bookings = sqliteTable(
  "bookings",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    reference: text("reference").notNull(),
    sessionId: integer("session_id")
      .notNull()
      .references(() => sessions.id),
    companyName: text("company_name").notNull(),
    vatNumber: text("vat_number"),
    contactName: text("contact_name").notNull(),
    email: text("email").notNull(),
    phone: text("phone"),
    purchaseOrder: text("purchase_order"),
    seats: integer("seats").notNull(),
    /** Null when the offer had no listed price: the provider confirms the price. */
    unitPriceCents: integer("unit_price_cents"),
    vatRateBps: integer("vat_rate_bps").notNull(),
    /** Site language the customer booked in, used for e-mails. */
    locale: text("locale").$type<TeachLanguage>().notNull(),
    status: text("status").$type<"confirmed" | "cancelled">().notNull().default("confirmed"),
    /**
     * Online payment: none (price on request or invoice), open (waiting for the customer),
     * paid, or failed (cancelled, expired or refused; the seats are released).
     */
    paymentStatus: text("payment_status").$type<"none" | "open" | "paid" | "failed">().notNull().default("none"),
    /** Payment id at the payment provider (Mollie), or "test_…" in test mode. */
    paymentId: text("payment_id"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("bookings_reference_idx").on(t.reference)],
);

export const participants = sqliteTable("participants", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  bookingId: integer("booking_id")
    .notNull()
    .references(() => bookings.id, { onDelete: "cascade" }),
  fullName: text("full_name").notNull(),
  email: text("email"),
});

/** Requests for training at the customer's own site, sent to matching providers. */
export const quoteRequests = sqliteTable("quote_requests", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  topic: text("topic").notNull(),
  participants: integer("participants").notNull(),
  period: text("period"),
  postcode: text("postcode").notNull(),
  country: text("country").$type<Country>().notNull(),
  language: text("language").$type<TeachLanguage>().notNull(),
  notes: text("notes"),
  companyName: text("company_name").notNull(),
  email: text("email").notNull(),
  /** Secret part of the link where the customer follows the request and compares quotes. */
  token: text("token").unique(),
  /** Site language of the customer, used for e-mails. */
  locale: text("locale").$type<TeachLanguage>().notNull().default("nl"),
  /** new: not sent yet; sent: providers invited; accepted: the customer chose a quote; closed. */
  status: text("status").$type<"new" | "sent" | "accepted" | "closed">().notNull().default("new"),
  createdAt: createdAt(),
});

/** A provider invited to quote on an in-company request. The token is its private link. */
export const quoteInvites = sqliteTable(
  "quote_invites",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    requestId: integer("request_id")
      .notNull()
      .references(() => quoteRequests.id, { onDelete: "cascade" }),
    providerId: integer("provider_id")
      .notNull()
      .references(() => providers.id, { onDelete: "cascade" }),
    token: text("token").notNull().unique(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("quote_invites_request_provider_idx").on(t.requestId, t.providerId)],
);

/** A provider's quote for an in-company request. */
export const quotes = sqliteTable(
  "quotes",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    requestId: integer("request_id")
      .notNull()
      .references(() => quoteRequests.id, { onDelete: "cascade" }),
    providerId: integer("provider_id")
      .notNull()
      .references(() => providers.id, { onDelete: "cascade" }),
    /** Total price for the whole group, in euro cents excluding VAT. */
    totalCents: integer("total_cents").notNull(),
    /** Proposed dates or period, as the provider writes it. */
    dates: text("dates").notNull(),
    message: text("message"),
    status: text("status").$type<"open" | "accepted" | "declined">().notNull().default("open"),
    /** Commission on the accepted quote, in basis points (in-company rate at the time). */
    commissionBps: integer("commission_bps"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("quotes_request_provider_idx").on(t.requestId, t.providerId)],
);

/**
 * Every e-mail the platform sends. Without a mail service configured (test mode),
 * mails are only stored here and printed in the server log.
 */
export const emails = sqliteTable("emails", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  to: text("to").notNull(),
  subject: text("subject").notNull(),
  body: text("body").notNull(),
  status: text("status").$type<"logged" | "sent" | "failed">().notNull(),
  createdAt: createdAt(),
});

/** Training providers who apply to join the platform. */
export const providerApplications = sqliteTable("provider_applications", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  organisation: text("organisation").notNull(),
  website: text("website"),
  contactName: text("contact_name").notNull(),
  email: text("email").notNull(),
  country: text("country").$type<Country>().notNull(),
  topics: text("topics"),
  courseCount: integer("course_count"),
  recognitions: text("recognitions"),
  status: text("status").$type<"new" | "approved" | "rejected">().notNull().default("new"),
  createdAt: createdAt(),
});
