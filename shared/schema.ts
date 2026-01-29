import { z } from "zod";

// User roles
export type UserRole = 'ADMIN' | 'MANAGER' | 'EMPLOYEE';

// Pond status
export type PondStatus = 'GOOD' | 'WARNING' | 'BAD';

// Alert severity
export type AlertSeverity = 'CRITICAL' | 'WARNING';

// Alert status
export type AlertStatus = 'OPEN' | 'INVESTIGATING' | 'IN_PROGRESS' | 'RESOLVED';

// Diagnosis severity
export type DiagnosisSeverity = 'LOW' | 'MEDIUM' | 'HIGH';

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
  mortalityKg: number;
  dissolvedOxygen: number;
  temperature: number;
  pH: number;
  salinity?: number;
  turbidity?: number;
  treatments: Treatment[];
  supplements: Supplement[];
  observations?: string;
  submittedBy: string;
  submittedAt: string;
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
  notes: string;
  transferredBy: string;
  transferredAt: string;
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

export const dailyReportSchema = z.object({
  pondId: z.string().min(1, "Pond is required"),
  date: z.string().min(1, "Date is required"),
  doc: z.number().min(1, "DOC must be at least 1"),
  sizeG: z.number().min(0, "Size must be positive"),
  adgGPerDay: z.number().min(0, "ADG must be positive"),
  foodAmount: z.number().min(0, "Food amount must be positive"),
  numberOfFeed: z.number().min(1, "Number of feeds must be at least 1"),
  dissolvedOxygen: z.number().min(0).max(20, "DO must be between 0-20 mg/L"),
  temperature: z.number().min(20).max(40, "Temperature must be between 20-40°C"),
  pH: z.number().min(0).max(14, "pH must be between 0-14"),
  mortalityKg: z.number().min(0, "Mortality must be positive"),
  salinity: z.number().optional(),
  turbidity: z.number().optional(),
  observations: z.string().optional(),
});

export type DailyReportInput = z.infer<typeof dailyReportSchema>;

export const pondTransferSchema = z.object({
  sourcePondId: z.string().min(1, "Source pond is required"),
  destinationPondId: z.string().min(1, "Destination pond is required"),
  biomassKg: z.number().min(0.1, "Biomass must be at least 0.1 kg"),
  mortalityKg: z.number().min(0, "Mortality must be positive"),
  notes: z.string().optional(),
});

export type PondTransferInput = z.infer<typeof pondTransferSchema>;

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
  | 'nav.catalogs'
  | 'nav.alerts'
  | 'nav.auditLogs'
  | 'nav.settings'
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
}
