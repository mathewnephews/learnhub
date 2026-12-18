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
/** Provider subscription plans. */
export type PlanId = "start" | "pro" | "premium";
/** Who a user account belongs to: Upwise staff (MCL), a training provider or a customer company. */
export type UserRole = "admin" | "provider" | "company";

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
  /** Commission on accepted in-company quotes, in basis points (750 = 7.5%). */
  inCompanyCommissionBps: integer("in_company_commission_bps").notNull().default(750),
  vatNumber: text("vat_number"),
  /** Subscription plan, see src/lib/commercial.ts. Never shown on the public site. */
  plan: text("plan").$type<PlanId>().notNull().default("start"),
  /** trial: free pilot months; active: invoiced monthly; cancelled: ends at the end of the month. */
  planStatus: text("plan_status").$type<"trial" | "active" | "cancelled">().notNull().default("trial"),
  /** Last day of the free trial, YYYY-MM-DD. */
  trialEndsOn: text("trial_ends_on"),
  /** Set when an admin suspends the provider; its offers disappear from the site. */
  suspendedAt: text("suspended_at"),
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
    /** The customer's company account, when the booking was made while logged in. */
    companyId: integer("company_id").references(() => companies.id, { onDelete: "set null" }),
    /** Commission on this booking in basis points, fixed at booking time. */
    commissionBps: integer("commission_bps"),
    cancelledAt: text("cancelled_at"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("bookings_reference_idx").on(t.reference), index("bookings_company_idx").on(t.companyId)],
);

export const participants = sqliteTable("participants", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  bookingId: integer("booking_id")
    .notNull()
    .references(() => bookings.id, { onDelete: "cascade" }),
  fullName: text("full_name").notNull(),
  email: text("email"),
  /** The company's employee record, when the participant is one. */
  employeeId: integer("employee_id").references(() => employees.id, { onDelete: "set null" }),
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
  companyId: integer("company_id").references(() => companies.id, { onDelete: "set null" }),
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

/** Customer companies with an account. Bookings without an account keep their own company fields. */
export const companies = sqliteTable("companies", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  vatNumber: text("vat_number"),
  address: text("address"),
  /** Where MCL Opleidingen sends invoices. */
  invoiceEmail: text("invoice_email"),
  createdAt: createdAt(),
});

/** A customer company's staff, so bookings and training history can be followed per person. */
export const employees = sqliteTable(
  "employees",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    companyId: integer("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    fullName: text("full_name").notNull(),
    email: text("email"),
    jobTitle: text("job_title"),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [index("employees_company_idx").on(t.companyId)],
);

/**
 * People who can log in. A user belongs to Upwise (admin), to one provider or to one company.
 * There are no passwords: users log in with a one-time link sent by e-mail.
 */
export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  role: text("role").$type<UserRole>().notNull(),
  providerId: integer("provider_id").references(() => providers.id, { onDelete: "cascade" }),
  companyId: integer("company_id").references(() => companies.id, { onDelete: "cascade" }),
  lastLoginAt: text("last_login_at"),
  createdAt: createdAt(),
});

/** One-time login links. Only a hash of the token is stored. */
export const loginTokens = sqliteTable("login_tokens", {
  tokenHash: text("token_hash").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  /** ISO timestamp. */
  expiresAt: text("expires_at").notNull(),
  usedAt: text("used_at"),
});

/** Logged-in browsers. The cookie holds the token; only its hash is stored. */
export const userSessions = sqliteTable("user_sessions", {
  tokenHash: text("token_hash").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: text("expires_at").notNull(),
  createdAt: createdAt(),
});

export type DocumentKind = "recognition" | "insurance" | "company" | "trainer" | "other";

/** Proof a provider uploads (recognitions, insurance, ...). An admin checks each one. */
export const providerDocuments = sqliteTable(
  "provider_documents",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    providerId: integer("provider_id")
      .notNull()
      .references(() => providers.id, { onDelete: "cascade" }),
    kind: text("kind").$type<DocumentKind>().notNull(),
    title: text("title").notNull(),
    /** Original file name and the key of the stored file (see src/lib/files.ts). */
    fileName: text("file_name"),
    fileKey: text("file_key"),
    /** Expiry date, YYYY-MM-DD, if the document has one. */
    validUntil: text("valid_until"),
    status: text("status").$type<"pending" | "approved" | "rejected">().notNull().default("pending"),
    reviewNote: text("review_note"),
    reviewedAt: text("reviewed_at"),
    createdAt: createdAt(),
  },
  (t) => [index("provider_documents_provider_idx").on(t.providerId)],
);

/** Complaints from customers, followed up by Upwise. */
export const complaints = sqliteTable("complaints", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  companyId: integer("company_id").references(() => companies.id, { onDelete: "set null" }),
  bookingId: integer("booking_id").references(() => bookings.id, { onDelete: "set null" }),
  providerId: integer("provider_id").references(() => providers.id, { onDelete: "set null" }),
  /** Who raised it, for the reply. */
  email: text("email").notNull(),
  subject: text("subject").notNull(),
  body: text("body").notNull(),
  status: text("status").$type<"open" | "in_progress" | "resolved">().notNull().default("open"),
  /** Upwise's answer, visible to the customer. */
  response: text("response"),
  resolvedAt: text("resolved_at"),
  createdAt: createdAt(),
});

/**
 * Invoices from MCL Opleidingen (the operator of Upwise) to customers, for a booking or an
 * accepted in-company quote. Amounts are in euro cents.
 */
export const invoices = sqliteTable(
  "invoices",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    /** Sequential number like UP-2026-0001. */
    number: text("number").notNull().unique(),
    companyId: integer("company_id").references(() => companies.id, { onDelete: "set null" }),
    bookingId: integer("booking_id").references(() => bookings.id, { onDelete: "set null" }),
    quoteId: integer("quote_id").references(() => quotes.id, { onDelete: "set null" }),
    customerName: text("customer_name").notNull(),
    customerVat: text("customer_vat"),
    customerEmail: text("customer_email").notNull(),
    description: text("description").notNull(),
    netCents: integer("net_cents").notNull(),
    vatRateBps: integer("vat_rate_bps").notNull(),
    vatCents: integer("vat_cents").notNull(),
    /** YYYY-MM-DD. */
    issueDate: text("issue_date").notNull(),
    dueDate: text("due_date").notNull(),
    status: text("status").$type<"open" | "paid" | "cancelled">().notNull().default("open"),
    paidAt: text("paid_at"),
    createdAt: createdAt(),
  },
  (t) => [index("invoices_company_idx").on(t.companyId)],
);
