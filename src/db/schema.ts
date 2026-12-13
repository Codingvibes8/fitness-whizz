import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  boolean,
  timestamp,
  pgEnum,
  uniqueIndex,
  index,
  jsonb,
  numeric,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const roleEnum = pgEnum('role', ['COACH', 'CLIENT']);
export const bookingStatusEnum = pgEnum('booking_status', ['PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED']);
export const locationTypeEnum = pgEnum('location_type', ['IN_PERSON', 'ONLINE', 'HYBRID']);

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  name: varchar('name', { length: 255 }),
  role: roleEnum('role').notNull().default('CLIENT'),
  timezone: varchar('timezone', { length: 50 }).notNull().default('UTC'),
  stripeAccountId: varchar('stripe_account_id', { length: 255 }),
  stripeCustomerId: varchar('stripe_customer_id', { length: 255 }),
  avatarUrl: varchar('avatar_url', { length: 500 }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  emailIdx: uniqueIndex('users_email_idx').on(table.email),
  roleIdx: index('users_role_idx').on(table.role),
}));

export const coachProfiles = pgTable('coach_profiles', {
  userId: uuid('user_id').primaryKey().references(() => users.id, { onDelete: 'cascade' }),
  slug: varchar('slug', { length: 100 }).notNull().unique(),
  headline: varchar('headline', { length: 255 }),
  bio: text('bio'),
  avatarUrl: varchar('avatar_url', { length: 500 }),
  cancellationWindowHours: integer('cancellation_window_hours').notNull().default(24),
  isVerified: boolean('is_verified').notNull().default(false),
  specialties: text('specialties').array(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  slugIdx: uniqueIndex('coach_profiles_slug_idx').on(table.slug),
}));

export const services = pgTable('services', {
  id: uuid('id').primaryKey().defaultRandom(),
  coachId: uuid('coach_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description'),
  durationMins: integer('duration_mins').notNull(),
  priceCents: integer('price_cents').notNull().default(0),
  currency: varchar('currency', { length: 3 }).notNull().default('USD'),
  bufferMins: integer('buffer_mins').notNull().default(15),
  locationType: locationTypeEnum('location_type').notNull().default('ONLINE'),
  address: text('address'),
  videoLink: varchar('video_link', { length: 500 }),
  isActive: boolean('is_active').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  stripePriceId: varchar('stripe_price_id', { length: 255 }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  coachIdx: index('services_coach_idx').on(table.coachId),
  activeIdx: index('services_active_idx').on(table.isActive),
}));

export const availabilityRules = pgTable('availability_rules', {
  id: uuid('id').primaryKey().defaultRandom(),
  coachId: uuid('coach_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  dayOfWeek: integer('day_of_week').notNull(), // 0 = Sunday, 6 = Saturday
  startTime: varchar('start_time', { length: 5 }).notNull(), // HH:mm format in coach's timezone
  endTime: varchar('end_time', { length: 5 }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  coachDayIdx: uniqueIndex('availability_rules_coach_day_idx').on(table.coachId, table.dayOfWeek),
  coachIdx: index('availability_rules_coach_idx').on(table.coachId),
}));

export const availabilityOverrides = pgTable('availability_overrides', {
  id: uuid('id').primaryKey().defaultRandom(),
  coachId: uuid('coach_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  date: varchar('date', { length: 10 }).notNull(), // YYYY-MM-DD
  isUnavailable: boolean('is_unavailable').notNull().default(false),
  startTime: varchar('start_time', { length: 5 }),
  endTime: varchar('end_time', { length: 5 }),
  note: varchar('note', { length: 255 }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  coachDateIdx: uniqueIndex('availability_overrides_coach_date_idx').on(table.coachId, table.date),
  coachIdx: index('availability_overrides_coach_idx').on(table.coachId),
}));

export const bookings = pgTable('bookings', {
  id: uuid('id').primaryKey().defaultRandom(),
  serviceId: uuid('service_id').notNull().references(() => services.id, { onDelete: 'cascade' }),
  coachId: uuid('coach_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  clientName: varchar('client_name', { length: 255 }).notNull(),
  clientEmail: varchar('client_email', { length: 255 }).notNull(),
  clientPhone: varchar('client_phone', { length: 50 }),
  intakeNotes: text('intake_notes'),
  startTimeUtc: timestamp('start_time_utc', { withTimezone: true }).notNull(),
  endTimeUtc: timestamp('end_time_utc', { withTimezone: true }).notNull(),
  status: bookingStatusEnum('status').notNull().default('PENDING'),
  stripeSessionId: varchar('stripe_session_id', { length: 255 }),
  manageToken: varchar('manage_token', { length: 255 }).notNull().unique(),
  cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
  cancellationReason: text('cancellation_reason'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  coachIdx: index('bookings_coach_idx').on(table.coachId),
  serviceIdx: index('bookings_service_idx').on(table.serviceId),
  statusIdx: index('bookings_status_idx').on(table.status),
  startTimeIdx: index('bookings_start_time_idx').on(table.startTimeUtc),
  manageTokenIdx: uniqueIndex('bookings_manage_token_idx').on(table.manageToken),
  stripeSessionIdx: index('bookings_stripe_session_idx').on(table.stripeSessionId),
}));

// Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  coachProfile: one(coachProfiles, {
    fields: [users.id],
    references: [coachProfiles.userId],
  }),
  services: many(services),
  availabilityRules: many(availabilityRules),
  availabilityOverrides: many(availabilityOverrides),
  bookingsAsCoach: many(bookings, { relationName: 'coachBookings' }),
}));

export const coachProfilesRelations = relations(coachProfiles, ({ one }) => ({
  user: one(users, {
    fields: [coachProfiles.userId],
    references: [users.id],
  }),
}));

export const servicesRelations = relations(services, ({ one, many }) => ({
  coach: one(users, {
    fields: [services.coachId],
    references: [users.id],
  }),
  bookings: many(bookings),
}));

export const availabilityRulesRelations = relations(availabilityRules, ({ one }) => ({
  coach: one(users, {
    fields: [availabilityRules.coachId],
    references: [users.id],
  }),
}));

export const availabilityOverridesRelations = relations(availabilityOverrides, ({ one }) => ({
  coach: one(users, {
    fields: [availabilityOverrides.coachId],
    references: [users.id],
  }),
}));

export const bookingsRelations = relations(bookings, ({ one }) => ({
  service: one(services, {
    fields: [bookings.serviceId],
    references: [services.id],
  }),
  coach: one(users, {
    fields: [bookings.coachId],
    references: [users.id],
    relationName: 'coachBookings',
  }),
}));

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type CoachProfile = typeof coachProfiles.$inferSelect;
export type NewCoachProfile = typeof coachProfiles.$inferInsert;
export type Service = typeof services.$inferSelect;
export type NewService = typeof services.$inferInsert;
export type AvailabilityRule = typeof availabilityRules.$inferSelect;
export type NewAvailabilityRule = typeof availabilityRules.$inferInsert;
export type AvailabilityOverride = typeof availabilityOverrides.$inferSelect;
export type NewAvailabilityOverride = typeof availabilityOverrides.$inferInsert;
export type Booking = typeof bookings.$inferSelect;
export type NewBooking = typeof bookings.$inferInsert;