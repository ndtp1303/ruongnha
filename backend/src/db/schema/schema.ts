import { pgTable, uuid, text, timestamp, decimal, integer, jsonb, boolean } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').unique(),
  phone: text('phone'),
  name: text('name').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  lastLogin: timestamp('last_login', { withTimezone: true }),
});

export const farmerProfiles = pgTable('farmer_profiles', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id),
  province: text('province'),
  district: text('district'),
  area: text('area'),
  salinity: text('salinity'),
  soilType: text('soil_type'),
  waterSource: text('water_source'),
  crops: jsonb('crops'),
  productionModel: text('production_model'),
  seasonsPerYear: integer('seasons_per_year'),
  avgYield: text('avg_yield'),
  notes: text('notes'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const consultations = pgTable('consultations', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  status: text('status').default('active').notNull(),
});

export const messages = pgTable('messages', {
  id: uuid('id').primaryKey().defaultRandom(),
  consultationId: uuid('consultation_id').notNull().references(() => consultations.id),
  role: text('role').notNull(),
  content: text('content').notNull(),
  timestamp: timestamp('timestamp', { withTimezone: true }).defaultNow().notNull(),
});

export const experts = pgTable('experts', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  email: text('email').unique(),
  phone: text('phone'),
  specialty: text('specialty').notNull(),
  bio: text('bio'),
  experienceYears: integer('experience_years'),
  location: text('location'),
  pricePerSession: integer('price_per_session'),
  ratingAvg: decimal('rating_avg').default('0'),
  totalReviews: integer('total_reviews').default(0),
  totalConsultations: integer('total_consultations').default(0),
  isActive: boolean('is_active').default(true),
});

export const contactRequests = pgTable('contact_requests', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id),
  expertId: uuid('expert_id').notNull().references(() => experts.id),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  contactMethod: text('contact_method').notNull(),
  preferredTime: text('preferred_time'),
  status: text('status').default('pending').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// Relations
export const userRelations = relations(users, ({ one, many }) => ({
  farmerProfile: one(farmerProfiles, {
    fields: [users.id],
    references: [farmerProfiles.userId],
  }),
  consultations: many(consultations),
  contactRequests: many(contactRequests),
}));

export const consultationRelations = relations(consultations, ({ one, many }) => ({
  user: one(users, {
    fields: [consultations.userId],
    references: [users.id],
  }),
  messages: many(messages),
}));

export const messageRelations = relations(messages, ({ one }) => ({
  consultation: one(consultations, {
    fields: [messages.consultationId],
    references: [consultations.id],
  }),
}));

export const contactRequestRelations = relations(contactRequests, ({ one }) => ({
  user: one(users, {
    fields: [contactRequests.userId],
    references: [users.id],
  }),
  expert: one(experts, {
    fields: [contactRequests.expertId],
    references: [experts.id],
  }),
}));

export const expertRelations = relations(experts, ({ many }) => ({
  contactRequests: many(contactRequests),
}));
