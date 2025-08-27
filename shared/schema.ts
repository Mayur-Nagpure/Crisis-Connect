import { sql, relations } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  decimal,
  boolean,
  integer,
  uuid,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for authentication
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// Users table - handles both regular users and volunteers
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  name: varchar("name"),
  phone: varchar("phone"), // Indian phone number
  role: varchar("role", { enum: ['user', 'volunteer'] }).notNull().default('user'),
  profileImageUrl: varchar("profile_image_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Volunteer status and location tracking
export const volunteerStatus = pgTable("volunteer_status", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  isActive: boolean("is_active").default(false),
  currentLat: decimal("current_lat", { precision: 10, scale: 7 }),
  currentLng: decimal("current_lng", { precision: 10, scale: 7 }),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Emergency requests
export const emergencyRequests = pgTable("emergency_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: varchar("title").notNull(), // Emergency type
  description: text("description").notNull(),
  phone: varchar("phone").notNull(), // Requester phone
  location: text("location").notNull(), // Address/description
  latitude: decimal("latitude", { precision: 10, scale: 7 }),
  longitude: decimal("longitude", { precision: 10, scale: 7 }),
  requesterId: varchar("requester_id").references(() => users.id), // Optional - can be null for non-registered users
  status: varchar("status", { enum: ['active', 'responded', 'resolved', 'cancelled'] }).default('active'),
  priority: varchar("priority", { enum: ['low', 'medium', 'high', 'urgent'] }).default('high'),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Volunteer responses to emergency requests
export const emergencyResponses = pgTable("emergency_responses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  requestId: varchar("request_id").notNull().references(() => emergencyRequests.id, { onDelete: 'cascade' }),
  volunteerId: varchar("volunteer_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  status: varchar("status", { enum: ['accepted', 'en_route', 'arrived', 'completed'] }).default('accepted'),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Define relations
export const usersRelations = relations(users, ({ one, many }) => ({
  volunteerStatus: one(volunteerStatus, {
    fields: [users.id],
    references: [volunteerStatus.userId],
  }),
  emergencyRequests: many(emergencyRequests),
  emergencyResponses: many(emergencyResponses),
}));

export const volunteerStatusRelations = relations(volunteerStatus, ({ one }) => ({
  user: one(users, {
    fields: [volunteerStatus.userId],
    references: [users.id],
  }),
}));

export const emergencyRequestsRelations = relations(emergencyRequests, ({ one, many }) => ({
  requester: one(users, {
    fields: [emergencyRequests.requesterId],
    references: [users.id],
  }),
  responses: many(emergencyResponses),
}));

export const emergencyResponsesRelations = relations(emergencyResponses, ({ one }) => ({
  request: one(emergencyRequests, {
    fields: [emergencyResponses.requestId],
    references: [emergencyRequests.id],
  }),
  volunteer: one(users, {
    fields: [emergencyResponses.volunteerId],
    references: [users.id],
  }),
}));

// Zod schemas for validation
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertVolunteerStatusSchema = createInsertSchema(volunteerStatus).omit({
  id: true,
  updatedAt: true,
});

export const insertEmergencyRequestSchema = createInsertSchema(emergencyRequests)
  .extend({
    latitude: z.union([z.string(), z.number()]),
    longitude: z.union([z.string(), z.number()]),
  })
  .omit({
    id: true,
    createdAt: true,
    updatedAt: true,
  });

export const insertEmergencyResponseSchema = createInsertSchema(emergencyResponses).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type UpsertUser = typeof users.$inferInsert;

export type VolunteerStatus = typeof volunteerStatus.$inferSelect;
export type InsertVolunteerStatus = z.infer<typeof insertVolunteerStatusSchema>;

export type EmergencyRequest = typeof emergencyRequests.$inferSelect;
export type InsertEmergencyRequest = z.infer<typeof insertEmergencyRequestSchema>;

export type EmergencyResponse = typeof emergencyResponses.$inferSelect;
export type InsertEmergencyResponse = z.infer<typeof insertEmergencyResponseSchema>;
