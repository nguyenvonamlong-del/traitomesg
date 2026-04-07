import { z } from "zod";
import { pgTable, text, varchar, integer, real, boolean, timestamp, jsonb, serial } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

// Database Tables (Drizzle ORM)
export const usersTable = pgTable("users", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
  username: varchar("username", { length: 50 }).notNull().unique(),
  password: varchar("password", { length: 255 }).notNull(),
  role: varchar("role", { length: 20 }).notNull().default("EMPLOYEE"),
  displayName: varchar("display_name", { length: 100 }).notNull(),
  assignedPonds: text("assigned_ponds").array(),
  mfaEnabled: boolean("mfa_enabled").notNull().default(false),
});

export const pondsTable = pgTable("ponds", {
  pondId: varchar("pond_id", { length: 10 }).primaryKey(),
  groupZone: varchar("group_zone", { length: 5 }).notNull(),
  currentShrimpTypeKey: varchar("current_shrimp_type_key", { length: 50 }).notNull(),
  shrimpType: varchar("shrimp_type", { length: 50 }).notNull(),
  status: varchar("status", { length: 20 }).notNull().default("GOOD"),
  sizeM2: integer("size_m2").notNull(),
  depthM: real("depth_m").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  assignedTo: varchar("assigned_to", { length: 50 }),
  stockingCount: integer("stocking_count"),
  isOriginalStock: boolean("is_original_stock").default(true),
  geneticLine: varchar("genetic_line", { length: 200 }),
  hatchery: varchar("hatchery", { length: 200 }),
  postLarvaStage: varchar("post_larva_stage", { length: 100 }),
  postLarvaAge: integer("post_larva_age"),
  farmSource: varchar("farm_source", { length: 200 }),
  harvestCategory: varchar("harvest_category", { length: 100 }),
  mediaUrls: jsonb("media_urls").default([]),
});

export const sensorReadingsTable = pgTable("sensor_readings", {
  id: varchar("id", { length: 100 }).primaryKey(),
  pondId: varchar("pond_id", { length: 10 }).notNull(),
  temperature: real("temperature").notNull(),
  dissolvedOxygen: real("dissolved_oxygen").notNull(),
  pH: real("ph").notNull(),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
});

export const dailyReportsTable = pgTable("daily_reports", {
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
  harvestedAmountKg: real("harvested_amount_kg").default(0),
  dissolvedOxygen: real("dissolved_oxygen").notNull(),
  temperature: real("temperature").notNull(),
  pH: real("ph").notNull(),
  salinity: real("salinity"),
  turbidity: real("turbidity"),
  no2MgL: real("no2_mg_l"),
  nh3MgL: real("nh3_mg_l"),
  calciumMgL: real("calcium_mg_l"),
  magnesiumMgL: real("magnesium_mg_l"),
  potassiumMgL: real("potassium_mg_l"),
  alkalinityMgL: real("alkalinity_mg_l"),
  waterChangePercent: real("water_change_percent"),
  treatments: jsonb("treatments").notNull().default([]),
  supplements: jsonb("supplements").notNull().default([]),
  diagnoses: jsonb("diagnoses").notNull().default([]),
  attachments: jsonb("attachments").default([]),
  observations: text("observations"),
  submittedBy: varchar("submitted_by", { length: 50 }).notNull(),
  submittedAt: timestamp("submitted_at").notNull().defaultNow(),
});

export const dailyReportFeedTypesTable = pgTable("daily_report_feed_types", {
  id: varchar("id", { length: 100 }).primaryKey(),
  dailyReportId: varchar("daily_report_id", { length: 100 }).notNull(),
  feedTypeCode: varchar("feed_type_code", { length: 50 }).notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const pcrResultsTable = pgTable("pcr_results", {
  id: varchar("id", { length: 100 }).primaryKey(),
  dailyReportId: varchar("daily_report_id", { length: 100 }).notNull(),
  pondId: varchar("pond_id", { length: 10 }).notNull(),
  sampleDate: varchar("sample_date", { length: 10 }).notNull(),
  diseaseCode: varchar("disease_code", { length: 50 }).notNull(),
  result: varchar("result", { length: 20 }).notNull(),
  labName: varchar("lab_name", { length: 100 }),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const pondTransfersTable = pgTable("pond_transfers", {
  id: varchar("id", { length: 100 }).primaryKey(),
  sourcePondId: varchar("source_pond_id", { length: 10 }).notNull(),
  destinationPondId: varchar("destination_pond_id", { length: 10 }).notNull(),
  biomassKg: real("biomass_kg").notNull(),
  mortalityKg: real("mortality_kg").notNull().default(0),
  shrimpSizeG: real("shrimp_size_g"),
  shrimpCount: integer("shrimp_count"),
  notes: text("notes"),
  transferredBy: varchar("transferred_by", { length: 50 }).notNull(),
  transferredAt: timestamp("transferred_at").notNull().defaultNow(),
});

export const harvestsTable = pgTable("harvests", {
  id: varchar("id", { length: 100 }).primaryKey(),
  pondId: varchar("pond_id", { length: 10 }).notNull(),
  harvestType: varchar("harvest_type", { length: 20 }).notNull(),
  methodType: varchar("method_type", { length: 50 }).notNull(),
  amountKg: real("amount_kg").notNull(),
  mortalityKg: real("mortality_kg").notNull().default(0),
  notes: text("notes"),
  harvestedBy: varchar("harvested_by", { length: 50 }).notNull(),
  harvestedAt: timestamp("harvested_at").notNull().defaultNow(),
  startDate: varchar("start_date", { length: 10 }),
  endDate: varchar("end_date", { length: 10 }),
  dateRangeType: varchar("date_range_type", { length: 30 }).default('SINCE_LAST_HARVEST'),
  totalFeedKg: real("total_feed_kg").default(0),
  totalMortalityKg: real("total_mortality_kg").default(0),
  biomassKg: real("biomass_kg").default(0),
  shrimpTypeKey: varchar("shrimp_type_key", { length: 50 }),
  shrimpSizeG: real("shrimp_size_g"),
  dissolvedOxygen: real("dissolved_oxygen"),
  temperature: real("temperature"),
  pH: real("ph"),
  mediaUrls: jsonb("media_urls").default([]),
  publicId: varchar("public_id", { length: 100 }),
});

export const alertsTable = pgTable("alerts", {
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

export const alertRulesTable = pgTable("alert_rules", {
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

export const shrimpTypesTable = pgTable("shrimp_types", {
  key: varchar("key", { length: 50 }).primaryKey(),
  nameEn: varchar("name_en", { length: 100 }).notNull(),
  nameVi: varchar("name_vi", { length: 100 }).notNull(),
  description: text("description").notNull(),
});

export const feedTypesTable = pgTable("feed_types", {
  key: varchar("key", { length: 50 }).primaryKey(),
  nameEn: varchar("name_en", { length: 100 }).notNull(),
  nameVi: varchar("name_vi", { length: 100 }).notNull(),
  protein: integer("protein").notNull(),
  description: text("description").notNull(),
});

export const treatmentTypesTable = pgTable("treatment_types", {
  key: varchar("key", { length: 50 }).primaryKey(),
  nameEn: varchar("name_en", { length: 100 }).notNull(),
  nameVi: varchar("name_vi", { length: 100 }).notNull(),
  category: varchar("category", { length: 50 }).notNull(),
  description: text("description").notNull(),
});

export const supplementTypesTable = pgTable("supplement_types", {
  key: varchar("key", { length: 50 }).primaryKey(),
  nameEn: varchar("name_en", { length: 100 }).notNull(),
  nameVi: varchar("name_vi", { length: 100 }).notNull(),
  category: varchar("category", { length: 50 }).notNull(),
  description: text("description").notNull(),
});

export const diagnosisTypesTable = pgTable("diagnosis_types", {
  key: varchar("key", { length: 50 }).primaryKey(),
  nameEn: varchar("name_en", { length: 100 }).notNull(),
  nameVi: varchar("name_vi", { length: 100 }).notNull(),
  symptoms: text("symptoms").notNull(),
  description: text("description").notNull(),
});

export const shrimpStatusesTable = pgTable("shrimp_statuses", {
  code: varchar("code", { length: 30 }).primaryKey(),
  displayNameEn: varchar("display_name_en", { length: 100 }).notNull(),
  displayNameVi: varchar("display_name_vi", { length: 100 }).notNull(),
  active: boolean("active").notNull().default(true),
});

export const pcrDiseasesTable = pgTable("pcr_diseases", {
  diseaseCode: varchar("disease_code", { length: 50 }).primaryKey(),
  displayNameEn: varchar("display_name_en", { length: 100 }).notNull(),
  displayNameVi: varchar("display_name_vi", { length: 100 }).notNull(),
  active: boolean("active").notNull().default(true),
});

export const feedAdditivesTable = pgTable("feed_additives", {
  key: varchar("key", { length: 50 }).primaryKey(),
  nameEn: varchar("name_en", { length: 100 }).notNull(),
  nameVi: varchar("name_vi", { length: 100 }).notNull(),
  category: varchar("category", { length: 50 }).notNull(),
  description: text("description").notNull(),
});

export const harvestSummarySettingsTable = pgTable("harvest_summary_settings", {
  id: varchar("id", { length: 50 }).primaryKey().default('default'),
  maxPhotos: integer("max_photos").notNull().default(5),
  maxVideos: integer("max_videos").notNull().default(2),
  showTotalFeed: boolean("show_total_feed").notNull().default(true),
  showTotalMortality: boolean("show_total_mortality").notNull().default(true),
  showBiomass: boolean("show_biomass").notNull().default(true),
  showWaterQuality: boolean("show_water_quality").notNull().default(true),
  showShrimpType: boolean("show_shrimp_type").notNull().default(true),
  showHarvestMethod: boolean("show_harvest_method").notNull().default(true),
  showDateRange: boolean("show_date_range").notNull().default(true),
  showNotes: boolean("show_notes").notNull().default(true),
  mediaQuality: varchar("media_quality", { length: 20 }).notNull().default('low'),
});

export const auditLogsTable = pgTable("audit_logs", {
  id: varchar("id", { length: 100 }).primaryKey(),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
  userId: varchar("user_id", { length: 36 }).notNull(),
  username: varchar("username", { length: 50 }).notNull(),
  action: varchar("action", { length: 50 }).notNull(),
  entityType: varchar("entity_type", { length: 50 }).notNull(),
  entityId: varchar("entity_id", { length: 100 }).notNull(),
  changes: jsonb("changes").notNull().default({}),
});

export const sessionsTable = pgTable("sessions", {
  id: varchar("id", { length: 100 }).primaryKey(),
  userId: varchar("user_id", { length: 36 }).notNull(),
  username: varchar("username", { length: 50 }).notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// User roles
export type UserRole = 'ADMIN' | 'MANAGER' | 'EMPLOYEE';

// Pond status
export type PondStatus = 'GOOD' | 'WARNING' | 'BAD';

// Health status for daily reports
export type HealthStatus = 'GOOD' | 'OBSERVING' | 'BAD';

// Alert severity
export type AlertSeverity = 'CRITICAL' | 'WARNING';

// Alert status
export type AlertStatus = 'OPEN' | 'INVESTIGATING' | 'IN_PROGRESS' | 'RESOLVED';

// Diagnosis severity
export type DiagnosisSeverity = 'LOW' | 'MEDIUM' | 'HIGH';

// PCR result values
export type PcrResultValue = 'POSITIVE' | 'NEGATIVE';

// User interface
export interface User {
  id: string;
  username: string;
  password: string;
  role: UserRole;
  displayName: string;
  assignedPonds?: string[];
  mfaEnabled: boolean;
}

// Pond interface
export interface Pond {
  pondId: string;
  groupZone: string;
  currentShrimpTypeKey: string;
  shrimpType: string;
  status: PondStatus;
  sizeM2: number;
  depthM: number;
  isActive: boolean;
  assignedTo?: string;
  stockingCount?: number | null;
  isOriginalStock?: boolean;
  geneticLine?: string;
  hatchery?: string;
  postLarvaStage?: string;
  postLarvaAge?: number;
  farmSource?: string;
  harvestCategory?: string;
  mediaUrls?: Array<{ url: string; type: string; label?: string }>;
}

// Sensor reading interface
export interface SensorReading {
  id: string;
  pondId: string;
  temperature: number;
  dissolvedOxygen: number;
  pH: number;
  timestamp: string;
}

// Attachment interface
export interface Attachment {
  name: string;
  url: string;
  type: 'image' | 'video';
}

// Daily report data
export interface DailyReportData {
  id: string;
  pondId: string;
  date: string;
  doc: number;
  sizeG: number;
  adgGPerDay: number;
  foodAmount: number;
  numberOfFeed: number;
  feedTypeKey?: string;
  healthStatus: HealthStatus;
  mortalityKg: number;
  harvestedAmountKg?: number;
  dissolvedOxygen: number;
  temperature: number;
  pH: number;
  salinity?: number;
  turbidity?: number;
  no2MgL?: number;
  nh3MgL?: number;
  calciumMgL?: number;
  magnesiumMgL?: number;
  potassiumMgL?: number;
  alkalinityMgL?: number;
  waterChangePercent?: number;
  treatments: Treatment[];
  supplements: Supplement[];
  diagnoses: ReportDiagnosis[];
  attachments?: Attachment[];
  observations?: string;
  submittedBy: string;
  submittedAt: string;
  feedTypes?: DailyReportFeedType[];
  pcrResults?: PcrResult[];
}

// Daily report feed type child record
export interface DailyReportFeedType {
  id: string;
  dailyReportId: string;
  feedTypeCode: string;
  createdAt: string;
}

// PCR result child record
export interface PcrResult {
  id: string;
  dailyReportId: string;
  pondId: string;
  sampleDate: string;
  diseaseCode: string;
  result: PcrResultValue;
  labName?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// Report diagnosis entry
export interface ReportDiagnosis {
  typeKey: string;
  typeName: string;
  severity: DiagnosisSeverity;
  notes?: string;
}

// Treatment interface
export interface Treatment {
  id: string;
  typeKey: string;
  typeName: string;
  dosage: number;
  unit: string;
  notes?: string;
}

// Supplement interface
export interface Supplement {
  id: string;
  typeKey: string;
  typeName: string;
  dosage: number;
  unit: string;
  notes?: string;
}

// Pond transfer interface
export interface PondTransfer {
  id: string;
  sourcePondId: string;
  destinationPondId: string;
  biomassKg: number;
  mortalityKg: number;
  shrimpSizeG: number | null;
  shrimpCount: number | null;
  notes: string;
  transferredBy: string;
  transferredAt: string;
}

// Harvest type
export type HarvestType = 'PARTIAL' | 'COMPLETE';

// Harvest interface
export interface Harvest {
  id: string;
  pondId: string;
  harvestType: HarvestType;
  methodType: string;
  amountKg: number;
  mortalityKg: number;
  notes?: string;
  harvestedBy: string;
  harvestedAt: string;
  startDate?: string;
  endDate?: string;
  dateRangeType?: 'SINCE_LAST_HARVEST' | 'PAST_90_DAYS' | 'PAST_30_DAYS' | 'CUSTOM';
  totalFeedKg?: number;
  totalMortalityKg?: number;
  biomassKg?: number;
  shrimpTypeKey?: string;
  shrimpSizeG?: number;
  dissolvedOxygen?: number;
  temperature?: number;
  pH?: number;
  mediaUrls?: Array<{ url: string; type: string; date: string }>;
  publicId?: string;
}

// Alert interface
export interface Alert {
  id: string;
  type: string;
  severity: AlertSeverity;
  pondId: string;
  message: string;
  status: AlertStatus;
  assignedTo?: string;
  createdAt: string;
  resolvedAt?: string;
}

// Alert rule interface
export interface AlertRule {
  id: string;
  field: string;
  ruleType: 'MIN' | 'MAX' | 'RANGE';
  minValue?: number;
  maxValue?: number;
  severity: AlertSeverity;
  isActive: boolean;
  actionPolicy: string;
}

// Diagnosis interface
export interface Diagnosis {
  id: string;
  pondId: string;
  doc: number;
  typeKey: string;
  typeName: string;
  severity: DiagnosisSeverity;
  description: string;
  descriptionVi: string;
  diagnosedAt: string;
}

// Catalog types
export interface ShrimpType {
  key: string;
  nameEn: string;
  nameVi: string;
  description: string;
}

export interface FeedType {
  key: string;
  nameEn: string;
  nameVi: string;
  protein: number;
  description: string;
}

export interface TreatmentType {
  key: string;
  nameEn: string;
  nameVi: string;
  category: string;
  description: string;
}

export interface SupplementType {
  key: string;
  nameEn: string;
  nameVi: string;
  category: string;
  description: string;
}

export interface DiagnosisType {
  key: string;
  nameEn: string;
  nameVi: string;
  symptoms: string;
  description: string;
}

export interface ShrimpStatus {
  code: string;
  displayNameEn: string;
  displayNameVi: string;
  active: boolean;
}

export interface PcrDisease {
  diseaseCode: string;
  displayNameEn: string;
  displayNameVi: string;
  active: boolean;
}

export interface FeedAdditive {
  key: string;
  nameEn: string;
  nameVi: string;
  category: string;
  description: string;
}

// Harvest summary settings interface
export interface HarvestSummarySettings {
  id: string;
  maxPhotos: number;
  maxVideos: number;
  showTotalFeed: boolean;
  showTotalMortality: boolean;
  showBiomass: boolean;
  showWaterQuality: boolean;
  showShrimpType: boolean;
  showHarvestMethod: boolean;
  showDateRange: boolean;
  showNotes: boolean;
  mediaQuality: 'low' | 'medium' | 'high';
}

// Audit log interface
export interface AuditLog {
  id: string;
  timestamp: string;
  userId: string;
  username: string;
  action: string;
  entityType: string;
  entityId: string;
  changes: Record<string, { old: unknown; new: unknown }>;
}

// Chat message interface
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  suggestions?: string[];
}

// Zod schemas for validation
export const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
  rememberMe: z.boolean().optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const reportDiagnosisSchema = z.object({
  typeKey: z.string().min(1, "Disease type is required"),
  severity: z.enum(['LOW', 'MEDIUM', 'HIGH']),
  notes: z.string().optional(),
});

export const treatmentInputSchema = z.object({
  typeKey: z.string().min(1, "Treatment type is required"),
  dosage: z.number().min(0),
  unit: z.string(),
  notes: z.string().optional(),
});

export const supplementInputSchema = z.object({
  typeKey: z.string().min(1, "Supplement type is required"),
  dosage: z.number().min(0),
  unit: z.string(),
  notes: z.string().optional(),
});

export const attachmentSchema = z.object({
  name: z.string(),
  url: z.string(),
  type: z.enum(['image', 'video']),
});

export const pcrResultInputSchema = z.object({
  diseaseCode: z.string().min(1, "Disease code is required"),
  result: z.enum(['POSITIVE', 'NEGATIVE', 'INCONCLUSIVE']),
  labName: z.string().optional(),
  notes: z.string().optional(),
});

export type PcrResultInput = z.infer<typeof pcrResultInputSchema>;

export const dailyReportSchema = z.object({
  pondId: z.string().min(1, "Pond is required"),
  date: z.string().min(1, "Date is required"),
  doc: z.number().min(1, "DOC must be at least 1"),
  sizeG: z.number().min(0, "Size must be positive"),
  adgGPerDay: z.number().min(0, "ADG must be positive"),
  foodAmount: z.number().min(0, "Food amount must be positive"),
  numberOfFeed: z.number().min(1, "Number of feeds must be at least 1"),
  feedTypeKey: z.string().optional(),
  feedTypeCodes: z.array(z.string()).optional(),
  healthStatus: z.enum(['GOOD', 'OBSERVING', 'BAD']).default('GOOD'),
  mortalityKg: z.number().min(0, "Mortality must be positive"),
  harvestedAmountKg: z.number().min(0).optional(),
  dissolvedOxygen: z.number().min(0).max(20, "DO must be between 0-20 mg/L"),
  temperature: z.number().min(20).max(40, "Temperature must be between 20-40°C"),
  pH: z.number().min(0).max(14, "pH must be between 0-14"),
  salinity: z.number().optional(),
  turbidity: z.number().optional(),
  no2MgL: z.number().min(0).optional(),
  nh3MgL: z.number().min(0).optional(),
  calciumMgL: z.number().min(0).optional(),
  magnesiumMgL: z.number().min(0).optional(),
  potassiumMgL: z.number().min(0).optional(),
  alkalinityMgL: z.number().min(0).optional(),
  waterChangePercent: z.number().min(0).max(100).optional(),
  observations: z.string().optional(),
  treatments: z.array(treatmentInputSchema).optional(),
  supplements: z.array(supplementInputSchema).optional(),
  diagnoses: z.array(reportDiagnosisSchema).optional(),
  pcrResults: z.array(pcrResultInputSchema).optional(),
  attachments: z.array(attachmentSchema).optional(),
});

export type DailyReportInput = z.infer<typeof dailyReportSchema>;

export const pondCreateSchema = z.object({
  pondId: z.string().min(1, "Pond ID is required"),
  groupZone: z.string().min(1, "Zone is required"),
  currentShrimpTypeKey: z.string().min(1, "Shrimp type is required"),
  sizeM2: z.number().min(1, "Size must be at least 1 m²"),
  depthM: z.number().min(0.5, "Depth must be at least 0.5 m"),
});

export type PondCreateInput = z.infer<typeof pondCreateSchema>;

export const pondUpdateSchema = z.object({
  pondId: z.string().min(1, "Pond ID is required").optional(),
  status: z.enum(['GOOD', 'WARNING', 'BAD']).optional(),
  currentShrimpTypeKey: z.string().optional(),
  sizeM2: z.number().positive().optional(),
  depthM: z.number().positive().optional(),
  isActive: z.boolean().optional(),
  geneticLine: z.string().optional(),
  hatchery: z.string().optional(),
  postLarvaStage: z.string().optional(),
  postLarvaAge: z.number().int().min(0).optional(),
  farmSource: z.string().optional(),
  harvestCategory: z.string().optional(),
  mediaUrls: z.array(z.object({
    url: z.string(),
    type: z.string(),
    label: z.string().optional(),
  })).optional(),
});

export type PondUpdateInput = z.infer<typeof pondUpdateSchema>;

export const pondTransferSchema = z.object({
  sourcePondId: z.string().min(1, "Source pond is required"),
  destinationPondId: z.string().min(1, "Destination pond is required"),
  biomassKg: z.number().min(0.1, "Biomass must be at least 0.1 kg"),
  mortalityKg: z.number().min(0, "Mortality must be positive"),
  notes: z.string().optional(),
});

export type PondTransferInput = z.infer<typeof pondTransferSchema>;

export const harvestSchema = z.object({
  pondId: z.string().min(1, "Pond is required"),
  harvestType: z.enum(['PARTIAL', 'COMPLETE']),
  methodType: z.string().min(1, "Method type is required"),
  amountKg: z.number().min(0.1, "Amount must be at least 0.1 kg"),
  mortalityKg: z.number().min(0, "Mortality must be positive").default(0),
  shrimpSizeG: z.number().min(0).optional(),
  notes: z.string().optional(),
  dateRangeType: z.enum(['SINCE_LAST_HARVEST', 'PAST_90_DAYS', 'PAST_30_DAYS']).default('SINCE_LAST_HARVEST'),
});

export type HarvestInput = z.infer<typeof harvestSchema>;

// Settings for configurable values
export interface AppSettings {
  harvestSummaryPhotoCount: number;
  harvestSummaryVideoCount: number;
}

export const alertRuleSchema = z.object({
  field: z.string().min(1, "Field is required"),
  ruleType: z.enum(['MIN', 'MAX', 'RANGE']),
  minValue: z.number().optional(),
  maxValue: z.number().optional(),
  severity: z.enum(['CRITICAL', 'WARNING']),
  actionPolicy: z.string().min(1, "Action policy is required"),
});

export type AlertRuleInput = z.infer<typeof alertRuleSchema>;

// Translations type
export type TranslationKey = 
  | 'app.title'
  | 'nav.dashboard'
  | 'nav.ponds'
  | 'nav.dailyReport'
  | 'nav.bulkReport'
  | 'nav.inventory'
  | 'nav.catalogs'
  | 'nav.alerts'
  | 'nav.auditLogs'
  | 'nav.settings'
  | 'nav.orientation'
  | 'nav.logout'
  | 'auth.login'
  | 'auth.username'
  | 'auth.password'
  | 'auth.rememberMe'
  | 'auth.loginButton'
  | 'auth.invalidCredentials'
  | 'dashboard.title'
  | 'dashboard.totalPonds'
  | 'dashboard.activePonds'
  | 'dashboard.criticalAlerts'
  | 'dashboard.reportsToday'
  | 'dashboard.pondStatus'
  | 'dashboard.recentAlerts'
  | 'dashboard.trendingAnalysis'
  | 'dashboard.selectPonds'
  | 'dashboard.selectMetrics'
  | 'ponds.title'
  | 'ponds.transfer'
  | 'ponds.search'
  | 'ponds.filterStatus'
  | 'ponds.viewDetails'
  | 'ponds.zone'
  | 'ponds.size'
  | 'ponds.depth'
  | 'status.good'
  | 'status.warning'
  | 'status.bad'
  | 'metrics.temperature'
  | 'metrics.dissolvedOxygen'
  | 'metrics.pH'
  | 'metrics.size'
  | 'metrics.adg'
  | 'metrics.feed'
  | 'metrics.mortality'
  | 'metrics.doc'
  | 'report.title'
  | 'report.pond'
  | 'report.date'
  | 'report.submit'
  | 'report.treatments'
  | 'report.supplements'
  | 'report.addTreatment'
  | 'report.addSupplement'
  | 'transfer.title'
  | 'transfer.source'
  | 'transfer.destination'
  | 'transfer.biomass'
  | 'transfer.mortality'
  | 'transfer.notes'
  | 'transfer.confirm'
  | 'transfer.success'
  | 'common.save'
  | 'common.cancel'
  | 'common.delete'
  | 'common.edit'
  | 'common.add'
  | 'common.search'
  | 'common.filter'
  | 'common.all'
  | 'common.loading'
  | 'common.noData'
  | 'chatbot.title'
  | 'chatbot.placeholder'
  | 'chatbot.greeting';

// Permission keys
export type PermissionKey = 
  | 'bulk_operations'
  | 'edit_catalogs'
  | 'edit_alerts'
  | 'view_audit'
  | '*';

// InsertUser type for storage compatibility
export interface InsertUser {
  username: string;
  password: string;
  role?: UserRole;
  displayName?: string;
  assignedPonds?: string[];
  mfaEnabled?: boolean;
}

// User update schema
export const userUpdateSchema = z.object({
  displayName: z.string().min(1).optional(),
  role: z.enum(['ADMIN', 'MANAGER', 'EMPLOYEE']).optional(),
  assignedPonds: z.array(z.string()).optional(),
  mfaEnabled: z.boolean().optional(),
});

// User create schema
export const userCreateSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  displayName: z.string().min(1, "Display name is required"),
  role: z.enum(['ADMIN', 'MANAGER', 'EMPLOYEE']),
  assignedPonds: z.array(z.string()).optional(),
  mfaEnabled: z.boolean().optional(),
});

// Password reset schema
export const passwordResetSchema = z.object({
  newPassword: z.string().min(6, "Password must be at least 6 characters"),
});

// Import logs table for Excel migration tracking
export const importLogsTable = pgTable("import_logs", {
  id: serial("id").primaryKey(),
  fileName: varchar("file_name", { length: 255 }).notNull(),
  sheetName: varchar("sheet_name", { length: 100 }).notNull(),
  pondId: varchar("pond_id", { length: 10 }).notNull(),
  rowNumber: integer("row_number").notNull(),
  status: varchar("status", { length: 20 }).notNull(),
  reason: text("reason"),
  dailyReportId: varchar("daily_report_id", { length: 100 }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type ImportLog = typeof importLogsTable.$inferSelect;
