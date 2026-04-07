import { randomUUID } from "crypto";
import { eq, desc, sql } from "drizzle-orm";
import { db } from "./db";
import {
  usersTable,
  pondsTable,
  sensorReadingsTable,
  dailyReportsTable,
  dailyReportFeedTypesTable,
  pcrResultsTable,
  pondTransfersTable,
  harvestsTable,
  alertsTable,
  alertRulesTable,
  diagnosesTable,
  shrimpTypesTable,
  feedTypesTable,
  treatmentTypesTable,
  supplementTypesTable,
  diagnosisTypesTable,
  shrimpStatusesTable,
  pcrDiseasesTable,
  feedAdditivesTable,
  harvestSummarySettingsTable,
  auditLogsTable,
  sessionsTable,
} from "@shared/schema";
import type {
  User,
  InsertUser,
  Pond,
  SensorReading,
  DailyReportData,
  DailyReportFeedType,
  PcrResult,
  PondTransfer,
  Harvest,
  Alert,
  AlertRule,
  Diagnosis,
  ShrimpType,
  FeedType,
  TreatmentType,
  SupplementType,
  DiagnosisType,
  ShrimpStatus,
  PcrDisease,
  FeedAdditive,
  HarvestSummarySettings,
  AuditLog,
  Treatment,
  Supplement,
  ReportDiagnosis,
  Attachment,
  PondStatus,
  HealthStatus,
  AlertSeverity,
  AlertStatus,
  DiagnosisSeverity,
  UserRole,
  PcrResultValue,
} from "@shared/schema";
import { IStorage } from "./storage";

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, id));
    if (!user) return undefined;
    return this.mapUser(user);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(usersTable).where(
      sql`LOWER(${usersTable.username}) = LOWER(${username})`
    );
    if (!user) return undefined;
    return this.mapUser(user);
  }

  async getUsers(): Promise<User[]> {
    const users = await db.select().from(usersTable);
    return users.map(u => this.mapUser(u));
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const [user] = await db.insert(usersTable).values({
      id,
      username: insertUser.username,
      password: insertUser.password,
      role: insertUser.role || 'EMPLOYEE',
      displayName: insertUser.displayName || insertUser.username,
      assignedPonds: insertUser.assignedPonds || null,
      mfaEnabled: insertUser.mfaEnabled || false,
    }).returning();
    return this.mapUser(user);
  }

  async updateUser(username: string, updates: Partial<Omit<User, 'id' | 'password'>>): Promise<User | undefined> {
    const updateData: Record<string, unknown> = {};
    if (updates.displayName !== undefined) updateData.displayName = updates.displayName;
    if (updates.role !== undefined) updateData.role = updates.role;
    if (updates.assignedPonds !== undefined) updateData.assignedPonds = updates.assignedPonds;
    if (updates.mfaEnabled !== undefined) updateData.mfaEnabled = updates.mfaEnabled;
    
    const [user] = await db.update(usersTable)
      .set(updateData)
      .where(eq(usersTable.username, username))
      .returning();
    if (!user) return undefined;
    return this.mapUser(user);
  }

  async deleteUser(username: string): Promise<boolean> {
    const result = await db.delete(usersTable).where(eq(usersTable.username, username)).returning();
    return result.length > 0;
  }

  async resetUserPassword(username: string, newPassword: string): Promise<User | undefined> {
    const [user] = await db.update(usersTable)
      .set({ password: newPassword })
      .where(eq(usersTable.username, username))
      .returning();
    if (!user) return undefined;
    return this.mapUser(user);
  }

  async getPonds(): Promise<Pond[]> {
    const ponds = await db.select().from(pondsTable);
    return ponds.map(p => this.mapPond(p));
  }

  async getPond(pondId: string): Promise<Pond | undefined> {
    const [pond] = await db.select().from(pondsTable).where(eq(pondsTable.pondId, pondId));
    if (!pond) return undefined;
    return this.mapPond(pond);
  }

  async createPond(pondData: Omit<Pond, 'status' | 'isActive' | 'shrimpType'>): Promise<Pond> {
    const shrimpTypes: Record<string, string> = {
      vannamei: 'Vannamei',
      black_tiger: 'Black Tiger',
      monodon: 'Monodon',
    };
    
    const [pond] = await db.insert(pondsTable).values({
      pondId: pondData.pondId,
      groupZone: pondData.groupZone,
      currentShrimpTypeKey: pondData.currentShrimpTypeKey,
      shrimpType: shrimpTypes[pondData.currentShrimpTypeKey] || pondData.currentShrimpTypeKey,
      status: 'GOOD',
      sizeM2: pondData.sizeM2,
      depthM: pondData.depthM,
      isActive: true,
      assignedTo: pondData.assignedTo || null,
    }).returning();
    return this.mapPond(pond);
  }

  async updatePond(pondId: string, updates: Partial<Pond>): Promise<Pond | undefined> {
    const updateData: Record<string, unknown> = {};
    
    if (updates.currentShrimpTypeKey) {
      const shrimpTypes: Record<string, string> = {
        vannamei: 'Vannamei',
        black_tiger: 'Black Tiger',
        monodon: 'Monodon',
      };
      updateData.currentShrimpTypeKey = updates.currentShrimpTypeKey;
      updateData.shrimpType = shrimpTypes[updates.currentShrimpTypeKey] || updates.currentShrimpTypeKey;
    }
    if (updates.status !== undefined) updateData.status = updates.status;
    if (updates.isActive !== undefined) updateData.isActive = updates.isActive;
    if (updates.sizeM2 !== undefined) updateData.sizeM2 = updates.sizeM2;
    if (updates.depthM !== undefined) updateData.depthM = updates.depthM;
    if (updates.groupZone !== undefined) updateData.groupZone = updates.groupZone;
    if (updates.assignedTo !== undefined) updateData.assignedTo = updates.assignedTo;
    if (updates.geneticLine !== undefined) updateData.geneticLine = updates.geneticLine;
    if (updates.hatchery !== undefined) updateData.hatchery = updates.hatchery;
    if (updates.postLarvaStage !== undefined) updateData.postLarvaStage = updates.postLarvaStage;
    if (updates.postLarvaAge !== undefined) updateData.postLarvaAge = updates.postLarvaAge;
    if (updates.farmSource !== undefined) updateData.farmSource = updates.farmSource;
    if (updates.harvestCategory !== undefined) updateData.harvestCategory = updates.harvestCategory;
    if (updates.mediaUrls !== undefined) updateData.mediaUrls = updates.mediaUrls;

    if (updates.pondId && updates.pondId !== pondId) {
      const [oldPond] = await db.select().from(pondsTable).where(eq(pondsTable.pondId, pondId));
      if (!oldPond) return undefined;
      
      await db.delete(pondsTable).where(eq(pondsTable.pondId, pondId));
      const [newPond] = await db.insert(pondsTable).values({
        ...oldPond,
        ...updateData,
        pondId: updates.pondId,
      }).returning();
      return this.mapPond(newPond);
    }

    const [pond] = await db.update(pondsTable)
      .set(updateData)
      .where(eq(pondsTable.pondId, pondId))
      .returning();
    if (!pond) return undefined;
    return this.mapPond(pond);
  }

  async getSensorReadings(): Promise<SensorReading[]> {
    const readings = await db.select().from(sensorReadingsTable);
    return readings.map(r => ({
      id: r.id,
      pondId: r.pondId,
      temperature: r.temperature,
      dissolvedOxygen: r.dissolvedOxygen,
      pH: r.pH,
      timestamp: r.timestamp.toISOString(),
    }));
  }

  async getSensorReading(pondId: string): Promise<SensorReading | undefined> {
    const [reading] = await db.select().from(sensorReadingsTable).where(eq(sensorReadingsTable.pondId, pondId));
    if (!reading) return undefined;
    return {
      id: reading.id,
      pondId: reading.pondId,
      temperature: reading.temperature,
      dissolvedOxygen: reading.dissolvedOxygen,
      pH: reading.pH,
      timestamp: reading.timestamp.toISOString(),
    };
  }

  async getDailyReports(): Promise<DailyReportData[]> {
    const reports = await db.select().from(dailyReportsTable);
    return reports.map(r => this.mapDailyReport(r));
  }

  async getDailyReportsByPond(pondId: string): Promise<DailyReportData[]> {
    const reports = await db.select().from(dailyReportsTable).where(eq(dailyReportsTable.pondId, pondId));
    return reports.map(r => this.mapDailyReport(r));
  }

  async createDailyReport(report: Omit<DailyReportData, 'id'>): Promise<DailyReportData> {
    const id = `report-${randomUUID()}`;
    const [newReport] = await db.insert(dailyReportsTable).values({
      id,
      pondId: report.pondId,
      date: report.date,
      doc: report.doc,
      sizeG: report.sizeG,
      adgGPerDay: report.adgGPerDay,
      foodAmount: report.foodAmount,
      numberOfFeed: report.numberOfFeed,
      feedTypeKey: report.feedTypeKey || null,
      healthStatus: report.healthStatus,
      mortalityKg: report.mortalityKg,
      harvestedAmountKg: report.harvestedAmountKg || 0,
      dissolvedOxygen: report.dissolvedOxygen,
      temperature: report.temperature,
      pH: report.pH,
      salinity: report.salinity || null,
      turbidity: report.turbidity || null,
      no2MgL: report.no2MgL || null,
      nh3MgL: report.nh3MgL || null,
      calciumMgL: report.calciumMgL || null,
      magnesiumMgL: report.magnesiumMgL || null,
      potassiumMgL: report.potassiumMgL || null,
      alkalinityMgL: report.alkalinityMgL || null,
      waterChangePercent: report.waterChangePercent || null,
      treatments: report.treatments as unknown as Record<string, unknown>,
      supplements: report.supplements as unknown as Record<string, unknown>,
      diagnoses: report.diagnoses as unknown as Record<string, unknown>,
      attachments: (report.attachments || []) as unknown as Record<string, unknown>,
      observations: report.observations || null,
      submittedBy: report.submittedBy,
      submittedAt: new Date(report.submittedAt),
    }).returning();
    return this.mapDailyReport(newReport);
  }

  async getDailyReportFeedTypes(dailyReportId: string): Promise<DailyReportFeedType[]> {
    const rows = await db.select().from(dailyReportFeedTypesTable)
      .where(eq(dailyReportFeedTypesTable.dailyReportId, dailyReportId));
    return rows.map(r => ({
      id: r.id,
      dailyReportId: r.dailyReportId,
      feedTypeCode: r.feedTypeCode,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  async createDailyReportFeedTypes(dailyReportId: string, feedTypeCodes: string[]): Promise<DailyReportFeedType[]> {
    if (feedTypeCodes.length === 0) return [];
    const values = feedTypeCodes.map(code => ({
      id: `drft-${randomUUID()}`,
      dailyReportId,
      feedTypeCode: code,
    }));
    const rows = await db.insert(dailyReportFeedTypesTable).values(values).returning();
    return rows.map(r => ({
      id: r.id,
      dailyReportId: r.dailyReportId,
      feedTypeCode: r.feedTypeCode,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  async getPcrResults(dailyReportId: string): Promise<PcrResult[]> {
    const rows = await db.select().from(pcrResultsTable)
      .where(eq(pcrResultsTable.dailyReportId, dailyReportId));
    return rows.map(r => this.mapPcrResult(r));
  }

  async getPcrResultsByPond(pondId: string): Promise<PcrResult[]> {
    const rows = await db.select().from(pcrResultsTable)
      .where(eq(pcrResultsTable.pondId, pondId))
      .orderBy(desc(pcrResultsTable.sampleDate));
    return rows.map(r => this.mapPcrResult(r));
  }

  async createPcrResult(result: Omit<PcrResult, 'id' | 'createdAt' | 'updatedAt'>): Promise<PcrResult> {
    const id = `pcr-${randomUUID()}`;
    const [row] = await db.insert(pcrResultsTable).values({
      id,
      dailyReportId: result.dailyReportId,
      pondId: result.pondId,
      sampleDate: result.sampleDate,
      diseaseCode: result.diseaseCode,
      result: result.result,
      labName: result.labName || null,
      notes: result.notes || null,
    }).returning();
    return this.mapPcrResult(row);
  }

  async getPondTransfers(): Promise<PondTransfer[]> {
    const transfers = await db.select().from(pondTransfersTable);
    return transfers.map(t => ({
      id: t.id,
      sourcePondId: t.sourcePondId,
      destinationPondId: t.destinationPondId,
      biomassKg: t.biomassKg,
      mortalityKg: t.mortalityKg,
      shrimpSizeG: t.shrimpSizeG ?? null,
      shrimpCount: t.shrimpCount ?? null,
      notes: t.notes || '',
      transferredBy: t.transferredBy,
      transferredAt: t.transferredAt.toISOString(),
    }));
  }

  async createPondTransfer(transfer: Omit<PondTransfer, 'id'>): Promise<PondTransfer> {
    const id = `transfer-${randomUUID()}`;
    const [newTransfer] = await db.insert(pondTransfersTable).values({
      id,
      sourcePondId: transfer.sourcePondId,
      destinationPondId: transfer.destinationPondId,
      biomassKg: transfer.biomassKg,
      mortalityKg: transfer.mortalityKg,
      shrimpSizeG: transfer.shrimpSizeG ?? null,
      shrimpCount: transfer.shrimpCount ?? null,
      notes: transfer.notes || null,
      transferredBy: transfer.transferredBy,
      transferredAt: new Date(transfer.transferredAt),
    }).returning();
    return {
      id: newTransfer.id,
      sourcePondId: newTransfer.sourcePondId,
      destinationPondId: newTransfer.destinationPondId,
      biomassKg: newTransfer.biomassKg,
      mortalityKg: newTransfer.mortalityKg,
      shrimpSizeG: newTransfer.shrimpSizeG ?? null,
      shrimpCount: newTransfer.shrimpCount ?? null,
      notes: newTransfer.notes || '',
      transferredBy: newTransfer.transferredBy,
      transferredAt: newTransfer.transferredAt.toISOString(),
    };
  }

  async getAlerts(): Promise<Alert[]> {
    const alerts = await db.select().from(alertsTable);
    return alerts.map(a => this.mapAlert(a));
  }

  async createAlert(alert: Omit<Alert, 'id'>): Promise<Alert> {
    const id = `alert-${randomUUID()}`;
    const [newAlert] = await db.insert(alertsTable).values({
      id,
      type: alert.type,
      severity: alert.severity,
      pondId: alert.pondId,
      message: alert.message,
      status: alert.status || 'OPEN',
      assignedTo: alert.assignedTo || null,
      createdAt: new Date(alert.createdAt),
    }).returning();
    return this.mapAlert(newAlert);
  }

  async updateAlertStatus(alertId: string, status: string, resolvedAt?: string): Promise<Alert | undefined> {
    const updateData: Record<string, unknown> = { status };
    if (resolvedAt) {
      updateData.resolvedAt = new Date(resolvedAt);
    }
    
    const [alert] = await db.update(alertsTable)
      .set(updateData)
      .where(eq(alertsTable.id, alertId))
      .returning();
    if (!alert) return undefined;
    return this.mapAlert(alert);
  }

  async getAlertRules(): Promise<AlertRule[]> {
    const rules = await db.select().from(alertRulesTable);
    return rules.map(r => ({
      id: r.id,
      field: r.field,
      ruleType: r.ruleType as 'MIN' | 'MAX' | 'RANGE',
      minValue: r.minValue || undefined,
      maxValue: r.maxValue || undefined,
      severity: r.severity as AlertSeverity,
      isActive: r.isActive,
      actionPolicy: r.actionPolicy,
    }));
  }

  async createAlertRule(rule: Omit<AlertRule, 'id'>): Promise<AlertRule> {
    const id = `rule-${randomUUID()}`;
    const [newRule] = await db.insert(alertRulesTable).values({
      id,
      field: rule.field,
      ruleType: rule.ruleType,
      minValue: rule.minValue || null,
      maxValue: rule.maxValue || null,
      severity: rule.severity,
      isActive: rule.isActive,
      actionPolicy: rule.actionPolicy,
    }).returning();
    return {
      id: newRule.id,
      field: newRule.field,
      ruleType: newRule.ruleType as 'MIN' | 'MAX' | 'RANGE',
      minValue: newRule.minValue || undefined,
      maxValue: newRule.maxValue || undefined,
      severity: newRule.severity as AlertSeverity,
      isActive: newRule.isActive,
      actionPolicy: newRule.actionPolicy,
    };
  }

  async updateAlertRule(ruleId: string, updates: Partial<AlertRule>): Promise<AlertRule | undefined> {
    const updateData: Record<string, unknown> = {};
    if (updates.field !== undefined) updateData.field = updates.field;
    if (updates.ruleType !== undefined) updateData.ruleType = updates.ruleType;
    if (updates.minValue !== undefined) updateData.minValue = updates.minValue;
    if (updates.maxValue !== undefined) updateData.maxValue = updates.maxValue;
    if (updates.severity !== undefined) updateData.severity = updates.severity;
    if (updates.isActive !== undefined) updateData.isActive = updates.isActive;
    if (updates.actionPolicy !== undefined) updateData.actionPolicy = updates.actionPolicy;
    
    const [rule] = await db.update(alertRulesTable)
      .set(updateData)
      .where(eq(alertRulesTable.id, ruleId))
      .returning();
    if (!rule) return undefined;
    return {
      id: rule.id,
      field: rule.field,
      ruleType: rule.ruleType as 'MIN' | 'MAX' | 'RANGE',
      minValue: rule.minValue || undefined,
      maxValue: rule.maxValue || undefined,
      severity: rule.severity as AlertSeverity,
      isActive: rule.isActive,
      actionPolicy: rule.actionPolicy,
    };
  }

  async deleteAlertRule(ruleId: string): Promise<boolean> {
    const result = await db.delete(alertRulesTable).where(eq(alertRulesTable.id, ruleId)).returning();
    return result.length > 0;
  }

  async getDiagnoses(): Promise<Diagnosis[]> {
    const diagnoses = await db.select().from(diagnosesTable);
    return diagnoses.map(d => ({
      id: d.id,
      pondId: d.pondId,
      doc: d.doc,
      typeKey: d.typeKey,
      typeName: d.typeName,
      severity: d.severity as DiagnosisSeverity,
      description: d.description,
      descriptionVi: d.descriptionVi,
      diagnosedAt: d.diagnosedAt.toISOString(),
    }));
  }

  async getDiagnosesByPond(pondId: string): Promise<Diagnosis[]> {
    const diagnoses = await db.select().from(diagnosesTable).where(eq(diagnosesTable.pondId, pondId));
    return diagnoses.map(d => ({
      id: d.id,
      pondId: d.pondId,
      doc: d.doc,
      typeKey: d.typeKey,
      typeName: d.typeName,
      severity: d.severity as DiagnosisSeverity,
      description: d.description,
      descriptionVi: d.descriptionVi,
      diagnosedAt: d.diagnosedAt.toISOString(),
    }));
  }

  async getShrimpTypes(): Promise<ShrimpType[]> {
    return await db.select().from(shrimpTypesTable);
  }
  async createShrimpType(type: ShrimpType): Promise<ShrimpType> {
    const [created] = await db.insert(shrimpTypesTable).values(type).returning();
    return created;
  }
  async updateShrimpType(key: string, updates: Partial<ShrimpType>): Promise<ShrimpType | undefined> {
    const [updated] = await db.update(shrimpTypesTable).set(updates).where(eq(shrimpTypesTable.key, key)).returning();
    return updated;
  }
  async deleteShrimpType(key: string): Promise<boolean> {
    const result = await db.delete(shrimpTypesTable).where(eq(shrimpTypesTable.key, key)).returning();
    return result.length > 0;
  }

  async getFeedTypes(): Promise<FeedType[]> {
    return await db.select().from(feedTypesTable);
  }
  async createFeedType(type: FeedType): Promise<FeedType> {
    const [created] = await db.insert(feedTypesTable).values(type).returning();
    return created;
  }
  async updateFeedType(key: string, updates: Partial<FeedType>): Promise<FeedType | undefined> {
    const [updated] = await db.update(feedTypesTable).set(updates).where(eq(feedTypesTable.key, key)).returning();
    return updated;
  }
  async deleteFeedType(key: string): Promise<boolean> {
    const result = await db.delete(feedTypesTable).where(eq(feedTypesTable.key, key)).returning();
    return result.length > 0;
  }

  async getTreatmentTypes(): Promise<TreatmentType[]> {
    return await db.select().from(treatmentTypesTable);
  }
  async createTreatmentType(type: TreatmentType): Promise<TreatmentType> {
    const [created] = await db.insert(treatmentTypesTable).values(type).returning();
    return created;
  }
  async updateTreatmentType(key: string, updates: Partial<TreatmentType>): Promise<TreatmentType | undefined> {
    const [updated] = await db.update(treatmentTypesTable).set(updates).where(eq(treatmentTypesTable.key, key)).returning();
    return updated;
  }
  async deleteTreatmentType(key: string): Promise<boolean> {
    const result = await db.delete(treatmentTypesTable).where(eq(treatmentTypesTable.key, key)).returning();
    return result.length > 0;
  }

  async getSupplementTypes(): Promise<SupplementType[]> {
    return await db.select().from(supplementTypesTable);
  }
  async createSupplementType(type: SupplementType): Promise<SupplementType> {
    const [created] = await db.insert(supplementTypesTable).values(type).returning();
    return created;
  }
  async updateSupplementType(key: string, updates: Partial<SupplementType>): Promise<SupplementType | undefined> {
    const [updated] = await db.update(supplementTypesTable).set(updates).where(eq(supplementTypesTable.key, key)).returning();
    return updated;
  }
  async deleteSupplementType(key: string): Promise<boolean> {
    const result = await db.delete(supplementTypesTable).where(eq(supplementTypesTable.key, key)).returning();
    return result.length > 0;
  }

  async getDiagnosisTypes(): Promise<DiagnosisType[]> {
    return await db.select().from(diagnosisTypesTable);
  }
  async createDiagnosisType(type: DiagnosisType): Promise<DiagnosisType> {
    const [created] = await db.insert(diagnosisTypesTable).values(type).returning();
    return created;
  }
  async updateDiagnosisType(key: string, updates: Partial<DiagnosisType>): Promise<DiagnosisType | undefined> {
    const [updated] = await db.update(diagnosisTypesTable).set(updates).where(eq(diagnosisTypesTable.key, key)).returning();
    return updated;
  }
  async deleteDiagnosisType(key: string): Promise<boolean> {
    const result = await db.delete(diagnosisTypesTable).where(eq(diagnosisTypesTable.key, key)).returning();
    return result.length > 0;
  }

  // New catalog operations
  async getShrimpStatuses(): Promise<ShrimpStatus[]> {
    return await db.select().from(shrimpStatusesTable);
  }
  async createShrimpStatus(status: ShrimpStatus): Promise<ShrimpStatus> {
    const [created] = await db.insert(shrimpStatusesTable).values(status).returning();
    return created;
  }
  async updateShrimpStatus(code: string, updates: Partial<ShrimpStatus>): Promise<ShrimpStatus | undefined> {
    const updateData: Record<string, unknown> = {};
    if (updates.displayNameEn !== undefined) updateData.displayNameEn = updates.displayNameEn;
    if (updates.displayNameVi !== undefined) updateData.displayNameVi = updates.displayNameVi;
    if (updates.active !== undefined) updateData.active = updates.active;
    const [updated] = await db.update(shrimpStatusesTable).set(updateData).where(eq(shrimpStatusesTable.code, code)).returning();
    return updated;
  }
  async deleteShrimpStatus(code: string): Promise<boolean> {
    const result = await db.delete(shrimpStatusesTable).where(eq(shrimpStatusesTable.code, code)).returning();
    return result.length > 0;
  }

  async getPcrDiseases(): Promise<PcrDisease[]> {
    return await db.select().from(pcrDiseasesTable);
  }
  async createPcrDisease(disease: PcrDisease): Promise<PcrDisease> {
    const [created] = await db.insert(pcrDiseasesTable).values(disease).returning();
    return created;
  }
  async updatePcrDisease(diseaseCode: string, updates: Partial<PcrDisease>): Promise<PcrDisease | undefined> {
    const updateData: Record<string, unknown> = {};
    if (updates.displayNameEn !== undefined) updateData.displayNameEn = updates.displayNameEn;
    if (updates.displayNameVi !== undefined) updateData.displayNameVi = updates.displayNameVi;
    if (updates.active !== undefined) updateData.active = updates.active;
    const [updated] = await db.update(pcrDiseasesTable).set(updateData).where(eq(pcrDiseasesTable.diseaseCode, diseaseCode)).returning();
    return updated;
  }
  async deletePcrDisease(diseaseCode: string): Promise<boolean> {
    const result = await db.delete(pcrDiseasesTable).where(eq(pcrDiseasesTable.diseaseCode, diseaseCode)).returning();
    return result.length > 0;
  }

  async getFeedAdditives(): Promise<FeedAdditive[]> {
    return await db.select().from(feedAdditivesTable);
  }
  async createFeedAdditive(additive: FeedAdditive): Promise<FeedAdditive> {
    const [created] = await db.insert(feedAdditivesTable).values(additive).returning();
    return created;
  }
  async updateFeedAdditive(key: string, updates: Partial<FeedAdditive>): Promise<FeedAdditive | undefined> {
    const updateData: Record<string, unknown> = {};
    if (updates.nameEn !== undefined) updateData.nameEn = updates.nameEn;
    if (updates.nameVi !== undefined) updateData.nameVi = updates.nameVi;
    if (updates.category !== undefined) updateData.category = updates.category;
    if (updates.description !== undefined) updateData.description = updates.description;
    const [updated] = await db.update(feedAdditivesTable).set(updateData).where(eq(feedAdditivesTable.key, key)).returning();
    return updated;
  }
  async deleteFeedAdditive(key: string): Promise<boolean> {
    const result = await db.delete(feedAdditivesTable).where(eq(feedAdditivesTable.key, key)).returning();
    return result.length > 0;
  }

  async getHarvestSummarySettings(): Promise<HarvestSummarySettings> {
    const [settings] = await db.select().from(harvestSummarySettingsTable).limit(1);
    if (!settings) {
      const defaultSettings: HarvestSummarySettings = {
        id: 'default',
        maxPhotos: 5,
        maxVideos: 2,
        showTotalFeed: true,
        showTotalMortality: true,
        showBiomass: true,
        showWaterQuality: true,
        showShrimpType: true,
        showHarvestMethod: true,
        showDateRange: true,
        showNotes: true,
        mediaQuality: 'low',
      };
      await db.insert(harvestSummarySettingsTable).values(defaultSettings);
      return defaultSettings;
    }
    return settings as HarvestSummarySettings;
  }

  async updateHarvestSummarySettings(settings: Partial<HarvestSummarySettings>): Promise<HarvestSummarySettings> {
    const existing = await this.getHarvestSummarySettings();
    const updated = { ...existing, ...settings, id: 'default' };
    await db.update(harvestSummarySettingsTable)
      .set(updated)
      .where(eq(harvestSummarySettingsTable.id, 'default'));
    return updated;
  }

  async getAuditLogs(): Promise<AuditLog[]> {
    const logs = await db.select().from(auditLogsTable).orderBy(desc(auditLogsTable.timestamp));
    return logs.map(l => ({
      id: l.id,
      timestamp: l.timestamp.toISOString(),
      userId: l.userId,
      username: l.username,
      action: l.action,
      entityType: l.entityType,
      entityId: l.entityId,
      changes: l.changes as Record<string, { old: unknown; new: unknown }>,
    }));
  }

  async createAuditLog(log: Omit<AuditLog, 'id'>): Promise<AuditLog> {
    const id = `audit-${randomUUID()}`;
    const [newLog] = await db.insert(auditLogsTable).values({
      id,
      timestamp: new Date(log.timestamp),
      userId: log.userId,
      username: log.username,
      action: log.action,
      entityType: log.entityType,
      entityId: log.entityId,
      changes: log.changes as unknown as Record<string, unknown>,
    }).returning();
    return {
      id: newLog.id,
      timestamp: newLog.timestamp.toISOString(),
      userId: newLog.userId,
      username: newLog.username,
      action: newLog.action,
      entityType: newLog.entityType,
      entityId: newLog.entityId,
      changes: newLog.changes as Record<string, { old: unknown; new: unknown }>,
    };
  }

  // Harvest operations
  async getHarvests(): Promise<Harvest[]> {
    const rows = await db.select().from(harvestsTable).orderBy(desc(harvestsTable.harvestedAt));
    return rows.map(this.mapHarvest);
  }

  async getHarvestsByPond(pondId: string): Promise<Harvest[]> {
    const rows = await db.select().from(harvestsTable).where(eq(harvestsTable.pondId, pondId)).orderBy(desc(harvestsTable.harvestedAt));
    return rows.map(this.mapHarvest);
  }

  async getHarvestByPublicId(publicId: string): Promise<Harvest | null> {
    const [harvest] = await db.select().from(harvestsTable).where(eq(harvestsTable.publicId, publicId));
    return harvest ? this.mapHarvest(harvest) : null;
  }

  async createHarvest(harvest: Omit<Harvest, 'id'>): Promise<Harvest> {
    const id = `harvest-${randomUUID()}`;
    const [newHarvest] = await db.insert(harvestsTable).values({
      id,
      pondId: harvest.pondId,
      harvestType: harvest.harvestType,
      methodType: harvest.methodType,
      amountKg: harvest.amountKg,
      mortalityKg: harvest.mortalityKg,
      notes: harvest.notes,
      harvestedBy: harvest.harvestedBy,
      harvestedAt: new Date(harvest.harvestedAt),
      startDate: harvest.startDate,
      endDate: harvest.endDate,
      dateRangeType: harvest.dateRangeType,
      totalFeedKg: harvest.totalFeedKg,
      totalMortalityKg: harvest.totalMortalityKg,
      biomassKg: harvest.biomassKg,
      shrimpTypeKey: harvest.shrimpTypeKey,
      shrimpSizeG: harvest.shrimpSizeG,
      dissolvedOxygen: harvest.dissolvedOxygen,
      temperature: harvest.temperature,
      pH: harvest.pH,
      mediaUrls: harvest.mediaUrls,
      publicId: harvest.publicId,
    }).returning();
    return this.mapHarvest(newHarvest);
  }

  private mapHarvest(h: typeof harvestsTable.$inferSelect): Harvest {
    return {
      id: h.id,
      pondId: h.pondId,
      harvestType: h.harvestType as 'PARTIAL' | 'COMPLETE',
      methodType: h.methodType,
      amountKg: h.amountKg,
      mortalityKg: h.mortalityKg,
      notes: h.notes || undefined,
      harvestedBy: h.harvestedBy,
      harvestedAt: h.harvestedAt.toISOString(),
      startDate: h.startDate || undefined,
      endDate: h.endDate || undefined,
      dateRangeType: h.dateRangeType as 'SINCE_LAST_HARVEST' | 'PAST_90_DAYS' | 'PAST_30_DAYS' | 'CUSTOM' | undefined,
      totalFeedKg: h.totalFeedKg || undefined,
      totalMortalityKg: h.totalMortalityKg || undefined,
      biomassKg: h.biomassKg || undefined,
      shrimpTypeKey: h.shrimpTypeKey || undefined,
      shrimpSizeG: h.shrimpSizeG || undefined,
      dissolvedOxygen: h.dissolvedOxygen || undefined,
      temperature: h.temperature || undefined,
      pH: h.pH || undefined,
      mediaUrls: h.mediaUrls as Array<{ url: string; type: string; date: string }> || undefined,
      publicId: h.publicId || undefined,
    };
  }

  async getSession(sessionId: string): Promise<{ userId: string; username: string; expiresAt: Date } | undefined> {
    const [session] = await db.select().from(sessionsTable).where(eq(sessionsTable.id, sessionId));
    if (!session) return undefined;
    if (new Date() > session.expiresAt) {
      await db.delete(sessionsTable).where(eq(sessionsTable.id, sessionId));
      return undefined;
    }
    return {
      userId: session.userId,
      username: session.username,
      expiresAt: session.expiresAt,
    };
  }

  async createSession(userId: string, username: string, expiresAt: Date): Promise<string> {
    const id = randomUUID();
    await db.insert(sessionsTable).values({
      id,
      userId,
      username,
      expiresAt,
    });
    return id;
  }

  async deleteSession(sessionId: string): Promise<void> {
    await db.delete(sessionsTable).where(eq(sessionsTable.id, sessionId));
  }

  private mapUser(u: typeof usersTable.$inferSelect): User {
    return {
      id: u.id,
      username: u.username,
      password: u.password,
      role: u.role as UserRole,
      displayName: u.displayName,
      assignedPonds: u.assignedPonds || undefined,
      mfaEnabled: u.mfaEnabled,
    };
  }

  private mapPond(p: typeof pondsTable.$inferSelect): Pond {
    return {
      pondId: p.pondId,
      groupZone: p.groupZone,
      currentShrimpTypeKey: p.currentShrimpTypeKey,
      shrimpType: p.shrimpType,
      status: p.status as PondStatus,
      sizeM2: p.sizeM2,
      depthM: p.depthM,
      isActive: p.isActive,
      assignedTo: p.assignedTo || undefined,
      stockingCount: p.stockingCount,
      isOriginalStock: p.isOriginalStock ?? true,
      geneticLine: p.geneticLine || undefined,
      hatchery: p.hatchery || undefined,
      postLarvaStage: p.postLarvaStage || undefined,
      postLarvaAge: p.postLarvaAge || undefined,
      farmSource: p.farmSource || undefined,
      harvestCategory: p.harvestCategory || undefined,
      mediaUrls: (p.mediaUrls as Array<{ url: string; type: string; label?: string }>) || undefined,
    };
  }

  private mapDailyReport(r: typeof dailyReportsTable.$inferSelect): DailyReportData {
    return {
      id: r.id,
      pondId: r.pondId,
      date: r.date,
      doc: r.doc,
      sizeG: r.sizeG,
      adgGPerDay: r.adgGPerDay,
      foodAmount: r.foodAmount,
      numberOfFeed: r.numberOfFeed,
      feedTypeKey: r.feedTypeKey || undefined,
      healthStatus: r.healthStatus as HealthStatus,
      mortalityKg: r.mortalityKg,
      harvestedAmountKg: r.harvestedAmountKg || undefined,
      dissolvedOxygen: r.dissolvedOxygen,
      temperature: r.temperature,
      pH: r.pH,
      salinity: r.salinity || undefined,
      turbidity: r.turbidity || undefined,
      no2MgL: r.no2MgL || undefined,
      nh3MgL: r.nh3MgL || undefined,
      calciumMgL: r.calciumMgL || undefined,
      magnesiumMgL: r.magnesiumMgL || undefined,
      potassiumMgL: r.potassiumMgL || undefined,
      alkalinityMgL: r.alkalinityMgL || undefined,
      waterChangePercent: r.waterChangePercent || undefined,
      treatments: (r.treatments as Treatment[]) || [],
      supplements: (r.supplements as Supplement[]) || [],
      diagnoses: (r.diagnoses as ReportDiagnosis[]) || [],
      attachments: (r.attachments as Attachment[]) || [],
      observations: r.observations || undefined,
      submittedBy: r.submittedBy,
      submittedAt: r.submittedAt.toISOString(),
    };
  }

  private mapPcrResult(r: typeof pcrResultsTable.$inferSelect): PcrResult {
    return {
      id: r.id,
      dailyReportId: r.dailyReportId,
      pondId: r.pondId,
      sampleDate: r.sampleDate,
      diseaseCode: r.diseaseCode,
      result: r.result as PcrResultValue,
      labName: r.labName || undefined,
      notes: r.notes || undefined,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    };
  }

  private mapAlert(a: typeof alertsTable.$inferSelect): Alert {
    return {
      id: a.id,
      type: a.type,
      severity: a.severity as AlertSeverity,
      pondId: a.pondId,
      message: a.message,
      status: a.status as AlertStatus,
      assignedTo: a.assignedTo || undefined,
      createdAt: a.createdAt.toISOString(),
      resolvedAt: a.resolvedAt?.toISOString(),
    };
  }
}

export const dbStorage = new DatabaseStorage();
