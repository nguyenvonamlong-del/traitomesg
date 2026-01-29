import { z } from "zod";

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
  dissolvedOxygen: number;
  temperature: number;
  pH: number;
  salinity?: number;
  turbidity?: number;
  treatments: Treatment[];
  supplements: Supplement[];
  diagnoses: ReportDiagnosis[];
  attachments?: Attachment[];
  observations?: string;
  submittedBy: string;
  submittedAt: string;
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

export const dailyReportSchema = z.object({
  pondId: z.string().min(1, "Pond is required"),
  date: z.string().min(1, "Date is required"),
  doc: z.number().min(1, "DOC must be at least 1"),
  sizeG: z.number().min(0, "Size must be positive"),
  adgGPerDay: z.number().min(0, "ADG must be positive"),
  foodAmount: z.number().min(0, "Food amount must be positive"),
  numberOfFeed: z.number().min(1, "Number of feeds must be at least 1"),
  feedTypeKey: z.string().optional(),
  healthStatus: z.enum(['GOOD', 'OBSERVING', 'BAD']).default('GOOD'),
  mortalityKg: z.number().min(0, "Mortality must be positive"),
  dissolvedOxygen: z.number().min(0).max(20, "DO must be between 0-20 mg/L"),
  temperature: z.number().min(20).max(40, "Temperature must be between 20-40°C"),
  pH: z.number().min(0).max(14, "pH must be between 0-14"),
  salinity: z.number().optional(),
  turbidity: z.number().optional(),
  observations: z.string().optional(),
  treatments: z.array(treatmentInputSchema).optional(),
  supplements: z.array(supplementInputSchema).optional(),
  diagnoses: z.array(reportDiagnosisSchema).optional(),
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
