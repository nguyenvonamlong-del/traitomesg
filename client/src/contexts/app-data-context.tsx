import { createContext, useContext, ReactNode, useMemo, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import type {
  Pond,
  SensorReading,
  DailyReportData,
  PondTransfer,
  Alert,
  AlertRule,
  Diagnosis,
  ShrimpType,
  FeedType,
  TreatmentType,
  SupplementType,
  DiagnosisType,
  AuditLog,
  PondTransferInput,
  Harvest,
} from '@shared/schema';

interface AppDataContextType {
  ponds: Pond[];
  sensorReadings: SensorReading[];
  dailyReports: DailyReportData[];
  pondTransfers: PondTransfer[];
  alerts: Alert[];
  alertRules: AlertRule[];
  diagnoses: Diagnosis[];
  harvests: Harvest[];
  shrimpTypes: ShrimpType[];
  feedTypes: FeedType[];
  treatmentTypes: TreatmentType[];
  supplementTypes: SupplementType[];
  diagnosisTypes: DiagnosisType[];
  auditLogs: AuditLog[];
  isLoading: boolean;
  refreshData: () => void;
  addPondTransfer: (transfer: PondTransferInput, userId: string) => Promise<void>;
  updatePondData: (pondId: string, updates: Partial<Pond>) => Promise<void>;
  getLatestSensorReading: (pondId: string) => SensorReading | undefined;
  getPondReports: (pondId: string) => DailyReportData[];
}

const AppDataContext = createContext<AppDataContextType | undefined>(undefined);

export function AppDataProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();

  // Fetch ponds from API
  const { data: ponds = [], isLoading: pondsLoading } = useQuery<Pond[]>({
    queryKey: ['/api/ponds'],
  });

  // Fetch sensor readings from API
  const { data: sensorReadings = [], isLoading: sensorsLoading } = useQuery<SensorReading[]>({
    queryKey: ['/api/sensors'],
  });

  // Fetch daily reports from API
  const { data: dailyReports = [], isLoading: reportsLoading } = useQuery<DailyReportData[]>({
    queryKey: ['/api/reports'],
  });

  // Fetch pond transfers from API
  const { data: pondTransfers = [] } = useQuery<PondTransfer[]>({
    queryKey: ['/api/transfers'],
  });

  // Fetch alerts from API
  const { data: alerts = [] } = useQuery<Alert[]>({
    queryKey: ['/api/alerts'],
  });

  // Fetch alert rules from API
  const { data: alertRules = [] } = useQuery<AlertRule[]>({
    queryKey: ['/api/alert-rules'],
  });

  // Fetch diagnoses from API
  const { data: diagnoses = [] } = useQuery<Diagnosis[]>({
    queryKey: ['/api/diagnoses'],
  });

  // Fetch audit logs from API
  const { data: auditLogs = [] } = useQuery<AuditLog[]>({
    queryKey: ['/api/audit-logs'],
  });

  // Fetch harvests from API
  const { data: harvests = [] } = useQuery<Harvest[]>({
    queryKey: ['/api/harvests'],
  });

  // Fetch catalog data from APIs
  const { data: shrimpTypes = [] } = useQuery<ShrimpType[]>({
    queryKey: ['/api/catalogs/shrimp-types'],
  });

  const { data: feedTypes = [] } = useQuery<FeedType[]>({
    queryKey: ['/api/catalogs/feed-types'],
  });

  const { data: treatmentTypes = [] } = useQuery<TreatmentType[]>({
    queryKey: ['/api/catalogs/treatment-types'],
  });

  const { data: supplementTypes = [] } = useQuery<SupplementType[]>({
    queryKey: ['/api/catalogs/supplement-types'],
  });

  const { data: diagnosisTypes = [] } = useQuery<DiagnosisType[]>({
    queryKey: ['/api/catalogs/diagnosis-types'],
  });

  // Create pond transfer mutation
  const transferMutation = useMutation({
    mutationFn: async (data: { transfer: PondTransferInput; userId: string }) => {
      return apiRequest('POST', '/api/transfers', {
        ...data.transfer,
        transferredBy: data.userId,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/transfers'] });
      queryClient.invalidateQueries({ queryKey: ['/api/audit-logs'] });
    },
  });

  // Update pond mutation
  const updatePondMutation = useMutation({
    mutationFn: async (data: { pondId: string; updates: Partial<Pond> }) => {
      return apiRequest('PATCH', `/api/ponds/${data.pondId}`, data.updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/ponds'] });
    },
  });

  const isLoading = pondsLoading || sensorsLoading || reportsLoading;

  const refreshData = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['/api/ponds'] });
    queryClient.invalidateQueries({ queryKey: ['/api/sensors'] });
    queryClient.invalidateQueries({ queryKey: ['/api/reports'] });
    queryClient.invalidateQueries({ queryKey: ['/api/alerts'] });
  }, [queryClient]);

  const addPondTransfer = useCallback(
    async (transfer: PondTransferInput, userId: string) => {
      await transferMutation.mutateAsync({ transfer, userId });
    },
    [transferMutation]
  );

  const updatePondData = useCallback(
    async (pondId: string, updates: Partial<Pond>) => {
      await updatePondMutation.mutateAsync({ pondId, updates });
    },
    [updatePondMutation]
  );

  const getLatestSensorReading = useCallback(
    (pondId: string): SensorReading | undefined => {
      return sensorReadings.find((r) => r.pondId === pondId);
    },
    [sensorReadings]
  );

  const getPondReports = useCallback(
    (pondId: string): DailyReportData[] => {
      return dailyReports.filter((r) => r.pondId === pondId).sort((a, b) => a.doc - b.doc);
    },
    [dailyReports]
  );

  const contextValue = useMemo(
    () => ({
      ponds,
      sensorReadings,
      dailyReports,
      pondTransfers,
      alerts,
      alertRules,
      diagnoses,
      harvests,
      shrimpTypes,
      feedTypes,
      treatmentTypes,
      supplementTypes,
      diagnosisTypes,
      auditLogs,
      isLoading,
      refreshData,
      addPondTransfer,
      updatePondData,
      getLatestSensorReading,
      getPondReports,
    }),
    [
      ponds,
      sensorReadings,
      dailyReports,
      pondTransfers,
      alerts,
      alertRules,
      diagnoses,
      harvests,
      shrimpTypes,
      feedTypes,
      treatmentTypes,
      supplementTypes,
      diagnosisTypes,
      auditLogs,
      isLoading,
      refreshData,
      addPondTransfer,
      updatePondData,
      getLatestSensorReading,
      getPondReports,
    ]
  );

  return (
    <AppDataContext.Provider value={contextValue}>
      {children}
    </AppDataContext.Provider>
  );
}

export function useAppData() {
  const context = useContext(AppDataContext);
  if (!context) {
    throw new Error('useAppData must be used within an AppDataProvider');
  }
  return context;
}
