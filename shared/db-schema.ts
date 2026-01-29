import { pgTable, text, varchar, integer, real, boolean, timestamp, jsonb, serial } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const users = pgTable("users", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
  username: varchar("username", { length: 50 }).notNull().unique(),
  password: varchar("password", { length: 255 }).notNull(),
  role: varchar("role", { length: 20 }).notNull().default("EMPLOYEE"),
  displayName: varchar("display_name", { length: 100 }).notNull(),
  assignedPonds: text("assigned_ponds").array(),
  mfaEnabled: boolean("mfa_enabled").notNull().default(false),
});

export const ponds = pgTable("ponds", {
  pondId: varchar("pond_id", { length: 10 }).primaryKey(),
  groupZone: varchar("group_zone", { length: 5 }).notNull(),
  currentShrimpTypeKey: varchar("current_shrimp_type_key", { length: 50 }).notNull(),
  shrimpType: varchar("shrimp_type", { length: 50 }).notNull(),
  status: varchar("status", { length: 20 }).notNull().default("GOOD"),
  sizeM2: integer("size_m2").notNull(),
  depthM: real("depth_m").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  assignedTo: varchar("assigned_to", { length: 50 }),
});

export const sensorReadings = pgTable("sensor_readings", {
  id: varchar("id", { length: 100 }).primaryKey(),
  pondId: varchar("pond_id", { length: 10 }).notNull(),
  temperature: real("temperature").notNull(),
  dissolvedOxygen: real("dissolved_oxygen").notNull(),
  pH: real("ph").notNull(),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
});

export const dailyReports = pgTable("daily_reports", {
  id: varchar("id", { length: 100 }).primaryKey(),
  pondId: varchar("pond_id", { length: 10 }).notNull(),
  date: varchar("date", { length: 10 }).notNull(),
  doc: integer("doc").notNull(),
  sizeG: real("size_g").notNull(),
  adgGPerDay: real("adg_g_per_day").notNull(),
  foodAmount: real("food_amount").notNull(),
  numberOfFeed: integer("number_of_feed").notNull(),
  feedTypeKey: varchar("feed_type_key", { length: 50 }),
  healthStatus: varchar("health_status", { length: 20 }).notNull().default("GOOD"),
  mortalityKg: real("mortality_kg").notNull().default(0),
  dissolvedOxygen: real("dissolved_oxygen").notNull(),
  temperature: real("temperature").notNull(),
  pH: real("ph").notNull(),
  salinity: real("salinity"),
  turbidity: real("turbidity"),
  treatments: jsonb("treatments").notNull().default([]),
  supplements: jsonb("supplements").notNull().default([]),
  diagnoses: jsonb("diagnoses").notNull().default([]),
  attachments: jsonb("attachments").default([]),
  observations: text("observations"),
  submittedBy: varchar("submitted_by", { length: 50 }).notNull(),
  submittedAt: timestamp("submitted_at").notNull().defaultNow(),
});

export const pondTransfers = pgTable("pond_transfers", {
  id: varchar("id", { length: 100 }).primaryKey(),
  sourcePondId: varchar("source_pond_id", { length: 10 }).notNull(),
  destinationPondId: varchar("destination_pond_id", { length: 10 }).notNull(),
  biomassKg: real("biomass_kg").notNull(),
  mortalityKg: real("mortality_kg").notNull().default(0),
  notes: text("notes"),
  transferredBy: varchar("transferred_by", { length: 50 }).notNull(),
  transferredAt: timestamp("transferred_at").notNull().defaultNow(),
});

export const alerts = pgTable("alerts", {
  id: varchar("id", { length: 100 }).primaryKey(),
  type: varchar("type", { length: 50 }).notNull(),
  severity: varchar("severity", { length: 20 }).notNull(),
  pondId: varchar("pond_id", { length: 10 }).notNull(),
  message: text("message").notNull(),
  status: varchar("status", { length: 20 }).notNull().default("OPEN"),
  assignedTo: varchar("assigned_to", { length: 50 }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  resolvedAt: timestamp("resolved_at"),
});

export const alertRules = pgTable("alert_rules", {
  id: varchar("id", { length: 100 }).primaryKey(),
  field: varchar("field", { length: 50 }).notNull(),
  ruleType: varchar("rule_type", { length: 20 }).notNull(),
  minValue: real("min_value"),
  maxValue: real("max_value"),
  severity: varchar("severity", { length: 20 }).notNull(),
  isActive: boolean("is_active").notNull().default(true),
  actionPolicy: text("action_policy").notNull(),
});

export const diagnosesTable = pgTable("diagnoses", {
  id: varchar("id", { length: 100 }).primaryKey(),
  pondId: varchar("pond_id", { length: 10 }).notNull(),
  doc: integer("doc").notNull(),
  typeKey: varchar("type_key", { length: 50 }).notNull(),
  typeName: varchar("type_name", { length: 100 }).notNull(),
  severity: varchar("severity", { length: 20 }).notNull(),
  description: text("description").notNull(),
  descriptionVi: text("description_vi").notNull(),
  diagnosedAt: timestamp("diagnosed_at").notNull().defaultNow(),
});

export const shrimpTypes = pgTable("shrimp_types", {
  key: varchar("key", { length: 50 }).primaryKey(),
  nameEn: varchar("name_en", { length: 100 }).notNull(),
  nameVi: varchar("name_vi", { length: 100 }).notNull(),
  description: text("description").notNull(),
});

export const feedTypes = pgTable("feed_types", {
  key: varchar("key", { length: 50 }).primaryKey(),
  nameEn: varchar("name_en", { length: 100 }).notNull(),
  nameVi: varchar("name_vi", { length: 100 }).notNull(),
  protein: integer("protein").notNull(),
  description: text("description").notNull(),
});

export const treatmentTypes = pgTable("treatment_types", {
  key: varchar("key", { length: 50 }).primaryKey(),
  nameEn: varchar("name_en", { length: 100 }).notNull(),
  nameVi: varchar("name_vi", { length: 100 }).notNull(),
  category: varchar("category", { length: 50 }).notNull(),
  description: text("description").notNull(),
});

export const supplementTypes = pgTable("supplement_types", {
  key: varchar("key", { length: 50 }).primaryKey(),
  nameEn: varchar("name_en", { length: 100 }).notNull(),
  nameVi: varchar("name_vi", { length: 100 }).notNull(),
  category: varchar("category", { length: 50 }).notNull(),
  description: text("description").notNull(),
});

export const diagnosisTypes = pgTable("diagnosis_types", {
  key: varchar("key", { length: 50 }).primaryKey(),
  nameEn: varchar("name_en", { length: 100 }).notNull(),
  nameVi: varchar("name_vi", { length: 100 }).notNull(),
  symptoms: text("symptoms").notNull(),
  description: text("description").notNull(),
});

export const auditLogs = pgTable("audit_logs", {
  id: varchar("id", { length: 100 }).primaryKey(),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
  userId: varchar("user_id", { length: 36 }).notNull(),
  username: varchar("username", { length: 50 }).notNull(),
  action: varchar("action", { length: 50 }).notNull(),
  entityType: varchar("entity_type", { length: 50 }).notNull(),
  entityId: varchar("entity_id", { length: 100 }).notNull(),
  changes: jsonb("changes").notNull().default({}),
});

export const sessions = pgTable("sessions", {
  id: varchar("id", { length: 100 }).primaryKey(),
  userId: varchar("user_id", { length: 36 }).notNull(),
  username: varchar("username", { length: 50 }).notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});
