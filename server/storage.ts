import { randomUUID } from "crypto";
import type {
  User,
  InsertUser,
  Pond,
  SensorReading,
  DailyReportData,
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
  PcrResult,
  DailyReportFeedType,
  HarvestSummarySettings,
  AuditLog,
  PondStatus,
  AlertSeverity,
  PcrResultValue,
} from "@shared/schema";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUsers(): Promise<User[]>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(username: string, updates: Partial<Omit<User, 'id' | 'password'>>): Promise<User | undefined>;
  deleteUser(username: string): Promise<boolean>;
  resetUserPassword(username: string, newPassword: string): Promise<User | undefined>;
  
  // Session operations
  getSession(sessionId: string): Promise<{ userId: string; username: string; expiresAt: Date } | undefined>;
  createSession(userId: string, username: string, expiresAt: Date): Promise<string>;
  deleteSession(sessionId: string): Promise<void>;
  
  // Pond operations
  getPonds(): Promise<Pond[]>;
  getPond(pondId: string): Promise<Pond | undefined>;
  createPond(pond: Omit<Pond, 'status' | 'isActive' | 'shrimpType'>): Promise<Pond>;
  updatePond(pondId: string, updates: Partial<Pond>): Promise<Pond | undefined>;
  
  // Sensor operations
  getSensorReadings(): Promise<SensorReading[]>;
  getSensorReading(pondId: string): Promise<SensorReading | undefined>;
  
  // Daily Report operations
  getDailyReports(): Promise<DailyReportData[]>;
  getDailyReportsByPond(pondId: string): Promise<DailyReportData[]>;
  createDailyReport(report: Omit<DailyReportData, 'id'>): Promise<DailyReportData>;
  
  // Daily Report Feed Types (child table)
  getDailyReportFeedTypes(dailyReportId: string): Promise<DailyReportFeedType[]>;
  createDailyReportFeedTypes(dailyReportId: string, feedTypeCodes: string[]): Promise<DailyReportFeedType[]>;
  
  // PCR Results (child table)
  getPcrResults(dailyReportId: string): Promise<PcrResult[]>;
  getPcrResultsByPond(pondId: string): Promise<PcrResult[]>;
  createPcrResult(result: Omit<PcrResult, 'id' | 'createdAt' | 'updatedAt'>): Promise<PcrResult>;
  
  // Pond Transfer operations
  getPondTransfers(): Promise<PondTransfer[]>;
  createPondTransfer(transfer: Omit<PondTransfer, 'id'>): Promise<PondTransfer>;
  
  // Alert operations
  getAlerts(): Promise<Alert[]>;
  createAlert(alert: Omit<Alert, 'id'>): Promise<Alert>;
  updateAlertStatus(alertId: string, status: string, resolvedAt?: string): Promise<Alert | undefined>;
  
  // Alert Rule operations
  getAlertRules(): Promise<AlertRule[]>;
  createAlertRule(rule: Omit<AlertRule, 'id'>): Promise<AlertRule>;
  updateAlertRule(ruleId: string, updates: Partial<AlertRule>): Promise<AlertRule | undefined>;
  deleteAlertRule(ruleId: string): Promise<boolean>;
  
  // Diagnosis operations
  getDiagnoses(): Promise<Diagnosis[]>;
  getDiagnosesByPond(pondId: string): Promise<Diagnosis[]>;
  
  // Catalog operations
  getShrimpTypes(): Promise<ShrimpType[]>;
  createShrimpType(type: ShrimpType): Promise<ShrimpType>;
  updateShrimpType(key: string, updates: Partial<ShrimpType>): Promise<ShrimpType | undefined>;
  deleteShrimpType(key: string): Promise<boolean>;
  getFeedTypes(): Promise<FeedType[]>;
  createFeedType(type: FeedType): Promise<FeedType>;
  updateFeedType(key: string, updates: Partial<FeedType>): Promise<FeedType | undefined>;
  deleteFeedType(key: string): Promise<boolean>;
  getTreatmentTypes(): Promise<TreatmentType[]>;
  createTreatmentType(type: TreatmentType): Promise<TreatmentType>;
  updateTreatmentType(key: string, updates: Partial<TreatmentType>): Promise<TreatmentType | undefined>;
  deleteTreatmentType(key: string): Promise<boolean>;
  getSupplementTypes(): Promise<SupplementType[]>;
  createSupplementType(type: SupplementType): Promise<SupplementType>;
  updateSupplementType(key: string, updates: Partial<SupplementType>): Promise<SupplementType | undefined>;
  deleteSupplementType(key: string): Promise<boolean>;
  getDiagnosisTypes(): Promise<DiagnosisType[]>;
  createDiagnosisType(type: DiagnosisType): Promise<DiagnosisType>;
  updateDiagnosisType(key: string, updates: Partial<DiagnosisType>): Promise<DiagnosisType | undefined>;
  deleteDiagnosisType(key: string): Promise<boolean>;

  // New catalog operations
  getShrimpStatuses(): Promise<ShrimpStatus[]>;
  createShrimpStatus(status: ShrimpStatus): Promise<ShrimpStatus>;
  updateShrimpStatus(code: string, updates: Partial<ShrimpStatus>): Promise<ShrimpStatus | undefined>;
  deleteShrimpStatus(code: string): Promise<boolean>;
  getPcrDiseases(): Promise<PcrDisease[]>;
  createPcrDisease(disease: PcrDisease): Promise<PcrDisease>;
  updatePcrDisease(diseaseCode: string, updates: Partial<PcrDisease>): Promise<PcrDisease | undefined>;
  deletePcrDisease(diseaseCode: string): Promise<boolean>;
  getFeedAdditives(): Promise<FeedAdditive[]>;
  createFeedAdditive(additive: FeedAdditive): Promise<FeedAdditive>;
  updateFeedAdditive(key: string, updates: Partial<FeedAdditive>): Promise<FeedAdditive | undefined>;
  deleteFeedAdditive(key: string): Promise<boolean>;

  getHarvestSummarySettings(): Promise<HarvestSummarySettings>;
  updateHarvestSummarySettings(settings: Partial<HarvestSummarySettings>): Promise<HarvestSummarySettings>;
  
  // Harvest operations
  getHarvests(): Promise<Harvest[]>;
  getHarvestsByPond(pondId: string): Promise<Harvest[]>;
  getHarvestByPublicId(publicId: string): Promise<Harvest | null>;
  createHarvest(harvest: Omit<Harvest, 'id'>): Promise<Harvest>;
  
  // Audit Log operations
  getAuditLogs(): Promise<AuditLog[]>;
  createAuditLog(log: Omit<AuditLog, 'id'>): Promise<AuditLog>;
}

// Generate mock ponds
function generatePonds(): Pond[] {
  const zones = ['A', 'B', 'C'];
  const shrimpTypes: Array<{ key: string; name: string }> = [
    { key: 'vannamei', name: 'Vannamei' },
    { key: 'black_tiger', name: 'Black Tiger' },
    { key: 'monodon', name: 'Monodon' },
  ];
  
  const ponds: Pond[] = [];
  
  zones.forEach((zone) => {
    for (let i = 1; i <= 12; i++) {
      const shrimpType = shrimpTypes[Math.floor(Math.random() * shrimpTypes.length)];
      const statusWeights = [0.6, 0.3, 0.1];
      const rand = Math.random();
      let status: PondStatus = 'GOOD';
      if (rand > statusWeights[0] + statusWeights[1]) {
        status = 'BAD';
      } else if (rand > statusWeights[0]) {
        status = 'WARNING';
      }
      
      const assignedUsers = ['admin', 'manager', 'employee'];
      const assignedTo = assignedUsers[Math.floor(Math.random() * assignedUsers.length)];
      
      ponds.push({
        pondId: `${zone}${i}`,
        groupZone: zone,
        currentShrimpTypeKey: shrimpType.key,
        shrimpType: shrimpType.name,
        status,
        sizeM2: 500 + Math.floor(Math.random() * 500),
        depthM: 1.2 + Math.random() * 0.6,
        isActive: true,
        assignedTo,
      });
    }
  });
  
  return ponds;
}

// Generate mock sensor readings
function generateSensorReadings(ponds: Pond[]): SensorReading[] {
  return ponds.map((pond) => ({
    id: `sensor-${pond.pondId}`,
    pondId: pond.pondId,
    temperature: 27 + Math.random() * 3,
    dissolvedOxygen: 5 + Math.random() * 3,
    pH: 7.5 + Math.random() * 1,
    timestamp: new Date().toISOString(),
  }));
}

// Generate mock daily reports
function generateDailyReports(): DailyReportData[] {
  const reports: DailyReportData[] = [];
  const pondIds = ['A1', 'A2', 'A3', 'B1', 'B2'];
  
  pondIds.forEach((pondId) => {
    for (let doc = 30; doc <= 60; doc++) {
      const date = new Date();
      date.setDate(date.getDate() - (60 - doc));
      
      reports.push({
        id: `report-${pondId}-${doc}`,
        pondId,
        date: date.toISOString().split('T')[0],
        doc,
        sizeG: 5 + doc * 0.3 + Math.random() * 2,
        adgGPerDay: 0.25 + Math.random() * 0.1,
        foodAmount: 50 + doc * 2 + Math.random() * 20,
        numberOfFeed: 4 + Math.floor(Math.random() * 2),
        mortalityKg: Math.random() > 0.7 ? Math.random() * 0.8 : 0,
        dissolvedOxygen: 5 + Math.random() * 3,
        temperature: 27 + Math.random() * 3,
        pH: 7.5 + Math.random() * 1,
        healthStatus: 'GOOD',
        treatments: [],
        supplements: [],
        diagnoses: [],
        submittedBy: 'system',
        submittedAt: date.toISOString(),
      });
    }
  });
  
  return reports;
}

// Generate mock alerts
function generateAlerts(ponds: Pond[]): Alert[] {
  const badPonds = ponds.filter((p) => p.status === 'BAD');
  const warningPonds = ponds.filter((p) => p.status === 'WARNING');
  
  const alerts: Alert[] = [];
  
  badPonds.forEach((pond, index) => {
    alerts.push({
      id: `alert-${index}`,
      type: 'Water Quality',
      severity: 'CRITICAL',
      pondId: pond.pondId,
      message: `Critical water quality issue detected in ${pond.pondId}`,
      status: 'OPEN',
      createdAt: new Date().toISOString(),
    });
  });
  
  warningPonds.slice(0, 3).forEach((pond, index) => {
    alerts.push({
      id: `alert-warning-${index}`,
      type: 'Temperature',
      severity: 'WARNING',
      pondId: pond.pondId,
      message: `Temperature fluctuation in ${pond.pondId}`,
      status: 'INVESTIGATING',
      assignedTo: 'manager',
      createdAt: new Date(Date.now() - 3600000).toISOString(),
    });
  });
  
  return alerts;
}

// Generate mock diagnoses
function generateDiagnoses(): Diagnosis[] {
  return [
    {
      id: 'diag-1',
      pondId: 'A1',
      doc: 45,
      typeKey: 'vibrio',
      typeName: 'Vibrio Infection',
      severity: 'HIGH',
      description: 'Signs of Vibrio infection detected',
      descriptionVi: 'Phát hiện dấu hiệu nhiễm Vibrio',
      diagnosedAt: new Date(Date.now() - 86400000 * 5).toISOString(),
    },
    {
      id: 'diag-2',
      pondId: 'A2',
      doc: 50,
      typeKey: 'white_spot',
      typeName: 'White Spot Disease',
      severity: 'MEDIUM',
      description: 'Early signs of white spot disease',
      descriptionVi: 'Dấu hiệu sớm của bệnh đốm trắng',
      diagnosedAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    },
    {
      id: 'diag-3',
      pondId: 'B1',
      doc: 38,
      typeKey: 'ems',
      typeName: 'Early Mortality Syndrome',
      severity: 'LOW',
      description: 'Monitoring for potential EMS',
      descriptionVi: 'Theo dõi nguy cơ EMS',
      diagnosedAt: new Date(Date.now() - 86400000 * 7).toISOString(),
    },
  ];
}

// Catalog data
const shrimpTypesCatalog: ShrimpType[] = [
  { key: 'vannamei', nameEn: 'Vannamei', nameVi: 'Tôm thẻ chân trắng', description: 'Pacific white shrimp' },
  { key: 'black_tiger', nameEn: 'Black Tiger', nameVi: 'Tôm sú', description: 'Giant tiger prawn' },
  { key: 'monodon', nameEn: 'Monodon', nameVi: 'Tôm Monodon', description: 'Monodon shrimp variety' },
];

const feedTypesCatalog: FeedType[] = [
  { key: 'starter', nameEn: 'Starter Feed', nameVi: 'Thức ăn khởi đầu', protein: 40, description: 'For early stage shrimp' },
  { key: 'grower', nameEn: 'Grower Feed', nameVi: 'Thức ăn tăng trưởng', protein: 35, description: 'For growing shrimp' },
  { key: 'finisher', nameEn: 'Finisher Feed', nameVi: 'Thức ăn hoàn thiện', protein: 32, description: 'For harvest-ready shrimp' },
];

const treatmentTypesCatalog: TreatmentType[] = [
  { key: 'lime', nameEn: 'Lime', nameVi: 'Vôi', category: 'Water Treatment', description: 'pH adjustment and disinfection' },
  { key: 'microbes', nameEn: 'Microbes', nameVi: 'Vi sinh', category: 'Probiotic', description: 'Beneficial microorganisms' },
  { key: 'psb', nameEn: 'PSB', nameVi: 'PSB', category: 'Probiotic', description: 'Photosynthetic bacteria' },
  { key: 'antibiotic_a', nameEn: 'Antibiotic A', nameVi: 'Kháng sinh A', category: 'Antibiotic', description: 'General antibiotic treatment' },
  { key: 'probiotic_b', nameEn: 'Probiotic B', nameVi: 'Lợi khuẩn B', category: 'Probiotic', description: 'Beneficial bacteria supplement' },
  { key: 'vitamin_c', nameEn: 'Vitamin C Boost', nameVi: 'Bổ sung Vitamin C', category: 'Vitamin', description: 'Immune system support' },
];

const supplementTypesCatalog: SupplementType[] = [
  { key: 'mineral', nameEn: 'Mineral', nameVi: 'Khoáng', category: 'Mineral', description: 'Essential minerals supplement' },
  { key: 'fermented_garlic', nameEn: 'Fermented Garlic', nameVi: 'Tỏi lên men', category: 'Immune Booster', description: 'Natural immune booster' },
  { key: 'balangut', nameEn: 'Balangut', nameVi: 'Balangut', category: 'Feed Additive', description: 'Feed enhancement additive' },
  { key: 'mineral_mix', nameEn: 'Mineral Mix', nameVi: 'Hỗn hợp khoáng', category: 'Mineral', description: 'Essential minerals' },
  { key: 'calcium', nameEn: 'Calcium Supplement', nameVi: 'Bổ sung canxi', category: 'Mineral', description: 'For shell development' },
  { key: 'oxygen_booster', nameEn: 'Oxygen Booster', nameVi: 'Tăng oxy', category: 'Water Quality', description: 'Increases dissolved oxygen' },
];

const diagnosisTypesCatalog: DiagnosisType[] = [
  { key: 'vibrio', nameEn: 'Vibrio Infection', nameVi: 'Nhiễm Vibrio', symptoms: 'Lethargy, reduced feeding', description: 'Bacterial infection' },
  { key: 'white_spot', nameEn: 'White Spot Disease', nameVi: 'Bệnh đốm trắng', symptoms: 'White spots on shell', description: 'Viral infection' },
  { key: 'ems', nameEn: 'Early Mortality Syndrome', nameVi: 'Hội chứng chết sớm', symptoms: 'High mortality in early stage', description: 'Acute hepatopancreatic necrosis' },
];

const shrimpStatusesCatalog: ShrimpStatus[] = [
  { code: 'GOOD', displayNameEn: 'Good', displayNameVi: 'Tốt', active: true },
  { code: 'WARNING', displayNameEn: 'Warning', displayNameVi: 'Cảnh báo', active: true },
  { code: 'BAD', displayNameEn: 'Bad', displayNameVi: 'Xấu', active: true },
  { code: 'STRESSED', displayNameEn: 'Stressed', displayNameVi: 'Căng thẳng', active: true },
  { code: 'SICK', displayNameEn: 'Sick', displayNameVi: 'Bệnh', active: true },
  { code: 'UNKNOWN', displayNameEn: 'Unknown', displayNameVi: 'Không xác định', active: true },
];

const pcrDiseasesCatalog: PcrDisease[] = [
  { diseaseCode: 'EHP', displayNameEn: 'EHP', displayNameVi: 'EHP', active: true },
  { diseaseCode: 'WSSV', displayNameEn: 'White Spot Syndrome', displayNameVi: 'Đốm trắng (WSSV)', active: true },
  { diseaseCode: 'AHPND', displayNameEn: 'Acute Hepatopancreatic Necrosis', displayNameVi: 'Hoại tử gan tụy cấp (AHPND)', active: true },
  { diseaseCode: 'IMNV', displayNameEn: 'Infectious Myonecrosis', displayNameVi: 'Hoại tử cơ (IMNV)', active: true },
  { diseaseCode: 'HPV', displayNameEn: 'Hepatopancreatic Parvovirus', displayNameVi: 'Parvovirus gan tụy (HPV)', active: true },
];

const feedAdditivesCatalog: FeedAdditive[] = [
  { key: 'VITAMIN', nameEn: 'Vitamin', nameVi: 'Vitamin', category: 'Supplement', description: 'Vitamin supplement for feed' },
  { key: 'KHOANG', nameEn: 'Mineral', nameVi: 'Khoáng', category: 'Mineral', description: 'Mineral supplement for feed' },
  { key: 'BALANGUT', nameEn: 'Balangut', nameVi: 'Balangut', category: 'Feed Additive', description: 'Feed enhancement additive' },
  { key: 'PSB', nameEn: 'PSB', nameVi: 'PSB', category: 'Probiotic', description: 'Photosynthetic bacteria additive' },
];

const defaultAlertRules: AlertRule[] = [
  { id: 'rule-1', field: 'temperature', ruleType: 'RANGE', minValue: 26, maxValue: 32, severity: 'WARNING', isActive: true, actionPolicy: 'Alert manager' },
  { id: 'rule-2', field: 'dissolvedOxygen', ruleType: 'MIN', minValue: 4, severity: 'CRITICAL', isActive: true, actionPolicy: 'Alert all staff' },
  { id: 'rule-3', field: 'pH', ruleType: 'RANGE', minValue: 7.0, maxValue: 8.5, severity: 'WARNING', isActive: true, actionPolicy: 'Alert manager' },
  { id: 'rule-4', field: 'mortality', ruleType: 'MAX', maxValue: 1.0, severity: 'CRITICAL', isActive: true, actionPolicy: 'Immediate inspection' },
];

// Mock users
const mockUsers: User[] = [
  {
    id: '1',
    username: 'admin',
    password: 'admin123',
    role: 'ADMIN',
    displayName: 'Admin User',
    mfaEnabled: false,
  },
  {
    id: '2',
    username: 'manager',
    password: 'manager123',
    role: 'MANAGER',
    displayName: 'Farm Manager',
    mfaEnabled: false,
  },
  {
    id: '3',
    username: 'employee',
    password: 'employee123',
    role: 'EMPLOYEE',
    displayName: 'Farm Employee',
    assignedPonds: ['B1', 'B2', 'C3'],
    mfaEnabled: false,
  },
];

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private ponds: Map<string, Pond>;
  private sensorReadings: Map<string, SensorReading>;
  private dailyReports: Map<string, DailyReportData>;
  private dailyReportFeedTypesMap: Map<string, DailyReportFeedType[]>;
  private pcrResultsMap: Map<string, PcrResult>;
  private pondTransfers: Map<string, PondTransfer>;
  private harvests: Map<string, Harvest>;
  private alerts: Map<string, Alert>;
  private alertRules: Map<string, AlertRule>;
  private diagnoses: Map<string, Diagnosis>;
  private auditLogs: Map<string, AuditLog>;
  
  constructor() {
    this.users = new Map();
    mockUsers.forEach(user => this.users.set(user.id, user));
    
    this.ponds = new Map();
    const ponds = generatePonds();
    ponds.forEach(pond => this.ponds.set(pond.pondId, pond));
    
    this.sensorReadings = new Map();
    const readings = generateSensorReadings(ponds);
    readings.forEach(reading => this.sensorReadings.set(reading.pondId, reading));
    
    this.dailyReports = new Map();
    const reports = generateDailyReports();
    reports.forEach(report => this.dailyReports.set(report.id, report));
    
    this.dailyReportFeedTypesMap = new Map();
    this.pcrResultsMap = new Map();
    this.pondTransfers = new Map();
    this.harvests = new Map();
    
    this.alerts = new Map();
    const alerts = generateAlerts(ponds);
    alerts.forEach(alert => this.alerts.set(alert.id, alert));
    
    this.alertRules = new Map();
    defaultAlertRules.forEach(rule => this.alertRules.set(rule.id, rule));
    
    this.diagnoses = new Map();
    const diagnoses = generateDiagnoses();
    diagnoses.forEach(diag => this.diagnoses.set(diag.id, diag));
    
    this.auditLogs = new Map();
  }
  
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }
  
  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.username === username);
  }
  
  async getUsers(): Promise<User[]> {
    return Array.from(this.users.values());
  }
  
  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = {
      id,
      username: insertUser.username,
      password: insertUser.password,
      role: insertUser.role || 'EMPLOYEE',
      displayName: insertUser.displayName || insertUser.username,
      assignedPonds: insertUser.assignedPonds,
      mfaEnabled: insertUser.mfaEnabled || false,
    };
    this.users.set(id, user);
    return user;
  }

  async updateUser(username: string, updates: Partial<Omit<User, 'id' | 'password'>>): Promise<User | undefined> {
    const user = Array.from(this.users.values()).find(u => u.username === username);
    if (!user) return undefined;
    const updated = { ...user, ...updates };
    this.users.set(user.id, updated);
    return updated;
  }

  async deleteUser(username: string): Promise<boolean> {
    const user = Array.from(this.users.values()).find(u => u.username === username);
    if (!user) return false;
    return this.users.delete(user.id);
  }

  async resetUserPassword(username: string, newPassword: string): Promise<User | undefined> {
    const user = Array.from(this.users.values()).find(u => u.username === username);
    if (!user) return undefined;
    const updated = { ...user, password: newPassword };
    this.users.set(user.id, updated);
    return updated;
  }
  
  async getPonds(): Promise<Pond[]> {
    return Array.from(this.ponds.values());
  }
  
  async getPond(pondId: string): Promise<Pond | undefined> {
    return this.ponds.get(pondId);
  }
  
  async createPond(pondData: Omit<Pond, 'status' | 'isActive' | 'shrimpType'>): Promise<Pond> {
    const shrimpTypes: Record<string, string> = {
      vannamei: 'Vannamei',
      black_tiger: 'Black Tiger',
      monodon: 'Monodon',
    };
    const pond: Pond = {
      ...pondData,
      shrimpType: shrimpTypes[pondData.currentShrimpTypeKey] || pondData.currentShrimpTypeKey,
      status: 'GOOD',
      isActive: true,
    };
    this.ponds.set(pond.pondId, pond);
    return pond;
  }
  
  async updatePond(pondId: string, updates: Partial<Pond>): Promise<Pond | undefined> {
    const pond = this.ponds.get(pondId);
    if (!pond) return undefined;
    
    if (updates.currentShrimpTypeKey) {
      const shrimpTypes: Record<string, string> = {
        vannamei: 'Vannamei',
        black_tiger: 'Black Tiger',
        monodon: 'Monodon',
      };
      updates.shrimpType = shrimpTypes[updates.currentShrimpTypeKey] || updates.currentShrimpTypeKey;
    }
    
    if (updates.pondId && updates.pondId !== pondId) {
      const updated = { ...pond, ...updates };
      this.ponds.delete(pondId);
      this.ponds.set(updates.pondId, updated);
      return updated;
    }
    
    const updated = { ...pond, ...updates };
    this.ponds.set(pondId, updated);
    return updated;
  }
  
  async getSensorReadings(): Promise<SensorReading[]> {
    return Array.from(this.sensorReadings.values());
  }
  
  async getSensorReading(pondId: string): Promise<SensorReading | undefined> {
    return this.sensorReadings.get(pondId);
  }
  
  async getDailyReports(): Promise<DailyReportData[]> {
    return Array.from(this.dailyReports.values());
  }
  
  async getDailyReportsByPond(pondId: string): Promise<DailyReportData[]> {
    return Array.from(this.dailyReports.values()).filter(r => r.pondId === pondId);
  }
  
  async createDailyReport(report: Omit<DailyReportData, 'id'>): Promise<DailyReportData> {
    const id = `report-${randomUUID()}`;
    const newReport = { ...report, id };
    this.dailyReports.set(id, newReport);
    return newReport;
  }

  async getDailyReportFeedTypes(dailyReportId: string): Promise<DailyReportFeedType[]> {
    return this.dailyReportFeedTypesMap.get(dailyReportId) || [];
  }

  async createDailyReportFeedTypes(dailyReportId: string, feedTypeCodes: string[]): Promise<DailyReportFeedType[]> {
    const entries: DailyReportFeedType[] = feedTypeCodes.map(code => ({
      id: `drft-${randomUUID()}`,
      dailyReportId,
      feedTypeCode: code,
      createdAt: new Date().toISOString(),
    }));
    this.dailyReportFeedTypesMap.set(dailyReportId, entries);
    return entries;
  }

  async getPcrResults(dailyReportId: string): Promise<PcrResult[]> {
    return Array.from(this.pcrResultsMap.values()).filter(r => r.dailyReportId === dailyReportId);
  }

  async getPcrResultsByPond(pondId: string): Promise<PcrResult[]> {
    return Array.from(this.pcrResultsMap.values()).filter(r => r.pondId === pondId);
  }

  async createPcrResult(result: Omit<PcrResult, 'id' | 'createdAt' | 'updatedAt'>): Promise<PcrResult> {
    const id = `pcr-${randomUUID()}`;
    const now = new Date().toISOString();
    const pcrResult: PcrResult = { ...result, id, createdAt: now, updatedAt: now };
    this.pcrResultsMap.set(id, pcrResult);
    return pcrResult;
  }
  
  async getPondTransfers(): Promise<PondTransfer[]> {
    return Array.from(this.pondTransfers.values());
  }
  
  async createPondTransfer(transfer: Omit<PondTransfer, 'id'>): Promise<PondTransfer> {
    const id = `transfer-${randomUUID()}`;
    const newTransfer = { ...transfer, id };
    this.pondTransfers.set(id, newTransfer);
    return newTransfer;
  }
  
  async getAlerts(): Promise<Alert[]> {
    return Array.from(this.alerts.values());
  }

  async createAlert(alert: Omit<Alert, 'id'>): Promise<Alert> {
    const id = `alert-${randomUUID()}`;
    const newAlert = { ...alert, id } as Alert;
    this.alerts.set(id, newAlert);
    return newAlert;
  }
  
  async updateAlertStatus(alertId: string, status: string, resolvedAt?: string): Promise<Alert | undefined> {
    const alert = this.alerts.get(alertId);
    if (!alert) return undefined;
    const updated = { ...alert, status: status as Alert['status'], resolvedAt };
    this.alerts.set(alertId, updated);
    return updated;
  }
  
  async getAlertRules(): Promise<AlertRule[]> {
    return Array.from(this.alertRules.values());
  }
  
  async createAlertRule(rule: Omit<AlertRule, 'id'>): Promise<AlertRule> {
    const id = `rule-${randomUUID()}`;
    const newRule = { ...rule, id };
    this.alertRules.set(id, newRule);
    return newRule;
  }
  
  async updateAlertRule(ruleId: string, updates: Partial<AlertRule>): Promise<AlertRule | undefined> {
    const rule = this.alertRules.get(ruleId);
    if (!rule) return undefined;
    const updated = { ...rule, ...updates };
    this.alertRules.set(ruleId, updated);
    return updated;
  }
  
  async deleteAlertRule(ruleId: string): Promise<boolean> {
    return this.alertRules.delete(ruleId);
  }
  
  async getDiagnoses(): Promise<Diagnosis[]> {
    return Array.from(this.diagnoses.values());
  }
  
  async getDiagnosesByPond(pondId: string): Promise<Diagnosis[]> {
    return Array.from(this.diagnoses.values()).filter(d => d.pondId === pondId);
  }
  
  // Catalog operations
  async getShrimpTypes(): Promise<ShrimpType[]> { return shrimpTypesCatalog; }
  async createShrimpType(type: ShrimpType): Promise<ShrimpType> { shrimpTypesCatalog.push(type); return type; }
  async updateShrimpType(key: string, updates: Partial<ShrimpType>): Promise<ShrimpType | undefined> {
    const idx = shrimpTypesCatalog.findIndex(t => t.key === key);
    if (idx === -1) return undefined;
    shrimpTypesCatalog[idx] = { ...shrimpTypesCatalog[idx], ...updates };
    return shrimpTypesCatalog[idx];
  }
  async deleteShrimpType(key: string): Promise<boolean> {
    const idx = shrimpTypesCatalog.findIndex(t => t.key === key);
    if (idx === -1) return false;
    shrimpTypesCatalog.splice(idx, 1);
    return true;
  }

  async getFeedTypes(): Promise<FeedType[]> { return feedTypesCatalog; }
  async createFeedType(type: FeedType): Promise<FeedType> { feedTypesCatalog.push(type); return type; }
  async updateFeedType(key: string, updates: Partial<FeedType>): Promise<FeedType | undefined> {
    const idx = feedTypesCatalog.findIndex(t => t.key === key);
    if (idx === -1) return undefined;
    feedTypesCatalog[idx] = { ...feedTypesCatalog[idx], ...updates };
    return feedTypesCatalog[idx];
  }
  async deleteFeedType(key: string): Promise<boolean> {
    const idx = feedTypesCatalog.findIndex(t => t.key === key);
    if (idx === -1) return false;
    feedTypesCatalog.splice(idx, 1);
    return true;
  }

  async getTreatmentTypes(): Promise<TreatmentType[]> { return treatmentTypesCatalog; }
  async createTreatmentType(type: TreatmentType): Promise<TreatmentType> { treatmentTypesCatalog.push(type); return type; }
  async updateTreatmentType(key: string, updates: Partial<TreatmentType>): Promise<TreatmentType | undefined> {
    const idx = treatmentTypesCatalog.findIndex(t => t.key === key);
    if (idx === -1) return undefined;
    treatmentTypesCatalog[idx] = { ...treatmentTypesCatalog[idx], ...updates };
    return treatmentTypesCatalog[idx];
  }
  async deleteTreatmentType(key: string): Promise<boolean> {
    const idx = treatmentTypesCatalog.findIndex(t => t.key === key);
    if (idx === -1) return false;
    treatmentTypesCatalog.splice(idx, 1);
    return true;
  }

  async getSupplementTypes(): Promise<SupplementType[]> { return supplementTypesCatalog; }
  async createSupplementType(type: SupplementType): Promise<SupplementType> { supplementTypesCatalog.push(type); return type; }
  async updateSupplementType(key: string, updates: Partial<SupplementType>): Promise<SupplementType | undefined> {
    const idx = supplementTypesCatalog.findIndex(t => t.key === key);
    if (idx === -1) return undefined;
    supplementTypesCatalog[idx] = { ...supplementTypesCatalog[idx], ...updates };
    return supplementTypesCatalog[idx];
  }
  async deleteSupplementType(key: string): Promise<boolean> {
    const idx = supplementTypesCatalog.findIndex(t => t.key === key);
    if (idx === -1) return false;
    supplementTypesCatalog.splice(idx, 1);
    return true;
  }

  async getDiagnosisTypes(): Promise<DiagnosisType[]> { return diagnosisTypesCatalog; }
  async createDiagnosisType(type: DiagnosisType): Promise<DiagnosisType> { diagnosisTypesCatalog.push(type); return type; }
  async updateDiagnosisType(key: string, updates: Partial<DiagnosisType>): Promise<DiagnosisType | undefined> {
    const idx = diagnosisTypesCatalog.findIndex(t => t.key === key);
    if (idx === -1) return undefined;
    diagnosisTypesCatalog[idx] = { ...diagnosisTypesCatalog[idx], ...updates };
    return diagnosisTypesCatalog[idx];
  }
  async deleteDiagnosisType(key: string): Promise<boolean> {
    const idx = diagnosisTypesCatalog.findIndex(t => t.key === key);
    if (idx === -1) return false;
    diagnosisTypesCatalog.splice(idx, 1);
    return true;
  }

  // New catalog operations
  async getShrimpStatuses(): Promise<ShrimpStatus[]> { return shrimpStatusesCatalog; }
  async createShrimpStatus(status: ShrimpStatus): Promise<ShrimpStatus> { shrimpStatusesCatalog.push(status); return status; }
  async updateShrimpStatus(code: string, updates: Partial<ShrimpStatus>): Promise<ShrimpStatus | undefined> {
    const idx = shrimpStatusesCatalog.findIndex(s => s.code === code);
    if (idx === -1) return undefined;
    shrimpStatusesCatalog[idx] = { ...shrimpStatusesCatalog[idx], ...updates };
    return shrimpStatusesCatalog[idx];
  }
  async deleteShrimpStatus(code: string): Promise<boolean> {
    const idx = shrimpStatusesCatalog.findIndex(s => s.code === code);
    if (idx === -1) return false;
    shrimpStatusesCatalog.splice(idx, 1);
    return true;
  }

  async getPcrDiseases(): Promise<PcrDisease[]> { return pcrDiseasesCatalog; }
  async createPcrDisease(disease: PcrDisease): Promise<PcrDisease> { pcrDiseasesCatalog.push(disease); return disease; }
  async updatePcrDisease(diseaseCode: string, updates: Partial<PcrDisease>): Promise<PcrDisease | undefined> {
    const idx = pcrDiseasesCatalog.findIndex(d => d.diseaseCode === diseaseCode);
    if (idx === -1) return undefined;
    pcrDiseasesCatalog[idx] = { ...pcrDiseasesCatalog[idx], ...updates };
    return pcrDiseasesCatalog[idx];
  }
  async deletePcrDisease(diseaseCode: string): Promise<boolean> {
    const idx = pcrDiseasesCatalog.findIndex(d => d.diseaseCode === diseaseCode);
    if (idx === -1) return false;
    pcrDiseasesCatalog.splice(idx, 1);
    return true;
  }

  async getFeedAdditives(): Promise<FeedAdditive[]> { return feedAdditivesCatalog; }
  async createFeedAdditive(additive: FeedAdditive): Promise<FeedAdditive> { feedAdditivesCatalog.push(additive); return additive; }
  async updateFeedAdditive(key: string, updates: Partial<FeedAdditive>): Promise<FeedAdditive | undefined> {
    const idx = feedAdditivesCatalog.findIndex(a => a.key === key);
    if (idx === -1) return undefined;
    feedAdditivesCatalog[idx] = { ...feedAdditivesCatalog[idx], ...updates };
    return feedAdditivesCatalog[idx];
  }
  async deleteFeedAdditive(key: string): Promise<boolean> {
    const idx = feedAdditivesCatalog.findIndex(a => a.key === key);
    if (idx === -1) return false;
    feedAdditivesCatalog.splice(idx, 1);
    return true;
  }

  async getHarvestSummarySettings(): Promise<HarvestSummarySettings> {
    return {
      id: 'default', maxPhotos: 5, maxVideos: 2,
      showTotalFeed: true, showTotalMortality: true, showBiomass: true,
      showWaterQuality: true, showShrimpType: true, showHarvestMethod: true,
      showDateRange: true, showNotes: true, mediaQuality: 'low',
    };
  }
  
  async updateHarvestSummarySettings(settings: Partial<HarvestSummarySettings>): Promise<HarvestSummarySettings> {
    const current = await this.getHarvestSummarySettings();
    return { ...current, ...settings };
  }

  // Harvest operations
  async getHarvests(): Promise<Harvest[]> {
    return Array.from(this.harvests.values());
  }

  async getHarvestsByPond(pondId: string): Promise<Harvest[]> {
    return Array.from(this.harvests.values()).filter(h => h.pondId === pondId);
  }

  async getHarvestByPublicId(publicId: string): Promise<Harvest | null> {
    return Array.from(this.harvests.values()).find(h => h.publicId === publicId) || null;
  }

  async createHarvest(harvest: Omit<Harvest, 'id'>): Promise<Harvest> {
    const id = `harvest-${randomUUID()}`;
    const newHarvest = { ...harvest, id };
    this.harvests.set(id, newHarvest);
    return newHarvest;
  }

  // Audit Log operations
  async getAuditLogs(): Promise<AuditLog[]> {
    return Array.from(this.auditLogs.values());
  }

  async createAuditLog(log: Omit<AuditLog, 'id'>): Promise<AuditLog> {
    const id = `audit-${randomUUID()}`;
    const newLog = { ...log, id };
    this.auditLogs.set(id, newLog);
    return newLog;
  }

  // Session operations (in-memory)
  private sessions = new Map<string, { userId: string; username: string; expiresAt: Date }>();

  async getSession(sessionId: string): Promise<{ userId: string; username: string; expiresAt: Date } | undefined> {
    return this.sessions.get(sessionId);
  }

  async createSession(userId: string, username: string, expiresAt: Date): Promise<string> {
    const id = randomUUID();
    this.sessions.set(id, { userId, username, expiresAt });
    return id;
  }

  async deleteSession(sessionId: string): Promise<void> {
    this.sessions.delete(sessionId);
  }
}

import { db } from "./db";
import { dbStorage } from "./db-storage";

export const storage: IStorage = db ? dbStorage : new MemStorage();
