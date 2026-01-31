import { useState, useMemo } from 'react';
import {
  Waves,
  AlertTriangle,
  FileText,
  TrendingUp,
  Thermometer,
  Droplets,
  Activity,
  Copy,
  Check,
  Eye,
  EyeOff,
  Stethoscope,
  Pill,
  Sparkles,
  Clock,
  User,
  ArrowRight,
  Calendar,
} from 'lucide-react';
import { ShrimpIcon } from '@/components/custom-icons';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  ReferenceLine,
  ReferenceDot,
} from 'recharts';
import { useLanguage } from '@/contexts/language-context';
import { useAppData } from '@/contexts/app-data-context';
import { LazyChart } from '@/components/lazy-chart';

const COLORS = {
  good: 'hsl(160, 84%, 39%)',
  warning: 'hsl(45, 93%, 47%)',
  bad: 'hsl(0, 72%, 51%)',
};

const CHART_COLORS = [
  'hsl(200, 85%, 45%)',
  'hsl(175, 70%, 40%)',
  'hsl(280, 60%, 55%)',
  'hsl(45, 90%, 55%)',
  'hsl(340, 75%, 55%)',
];

type DateRangePreset = 'last7' | 'last30' | 'last90' | 'custom';

export default function DashboardPage() {
  const { t, language } = useLanguage();
  const { ponds, alerts, dailyReports, diagnoses, diagnosisTypes, treatmentTypes, supplementTypes, harvests } = useAppData();
  const [selectedPonds, setSelectedPonds] = useState<string[]>(['A1', 'A2', 'A3']);
  const [selectedMetrics, setSelectedMetrics] = useState<string[]>(['sizeG', 'adgGPerDay']);
  const [selectedDiagnoses, setSelectedDiagnoses] = useState<string[]>([]);
  const [selectedTreatments, setSelectedTreatments] = useState<string[]>([]);
  const [selectedSupplements, setSelectedSupplements] = useState<string[]>([]);
  const [showDiagnoses, setShowDiagnoses] = useState(true);
  const [copied, setCopied] = useState(false);
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null);
  
  // Date range state for Raw Data table
  const [rawDataDatePreset, setRawDataDatePreset] = useState<DateRangePreset>('last30');
  const [rawDataStartDate, setRawDataStartDate] = useState<string>('');
  const [rawDataEndDate, setRawDataEndDate] = useState<string>('');
  
  // Date range state for Summary table
  const [summaryDatePreset, setSummaryDatePreset] = useState<DateRangePreset>('last30');
  const [summaryStartDate, setSummaryStartDate] = useState<string>('');
  const [summaryEndDate, setSummaryEndDate] = useState<string>('');
  
  // Date range state for Trending Analysis
  const [trendingDatePreset, setTrendingDatePreset] = useState<DateRangePreset>('last30');
  const [trendingStartDate, setTrendingStartDate] = useState<string>('');
  const [trendingEndDate, setTrendingEndDate] = useState<string>('');

  // Helper function to calculate date range
  const getDateRange = (preset: DateRangePreset, customStart: string, customEnd: string) => {
    const today = new Date();
    if (preset === 'custom') {
      return { start: customStart, end: customEnd };
    }
    const days = preset === 'last7' ? 7 : preset === 'last30' ? 30 : 90;
    const startDate = new Date(today);
    startDate.setDate(today.getDate() - days);
    return {
      start: startDate.toISOString().split('T')[0],
      end: today.toISOString().split('T')[0],
    };
  };

  // Calculate metrics
  const totalPonds = ponds.length;
  const activePonds = ponds.filter((p) => p.status !== 'BAD').length;
  const criticalAlerts = alerts.filter((a) => a.severity === 'CRITICAL' && a.status === 'OPEN').length;
  const reportsToday = dailyReports.filter(
    (r) => r.date === new Date().toISOString().split('T')[0]
  ).length;

  // Pie chart data
  const statusData = [
    { name: t('status.good'), value: ponds.filter((p) => p.status === 'GOOD').length, color: COLORS.good },
    { name: t('status.warning'), value: ponds.filter((p) => p.status === 'WARNING').length, color: COLORS.warning },
    { name: t('status.bad'), value: ponds.filter((p) => p.status === 'BAD').length, color: COLORS.bad },
  ];

  // Recent Activities data
  const today = new Date().toISOString().split('T')[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  
  // Get recent reports with status info
  const recentReports = useMemo(() => {
    // Build a lookup map for yesterday's reports by pondId for O(1) access
    const yesterdayReportsMap = new Map<string, string | null>();
    dailyReports.forEach(r => {
      if (r.date === yesterday) {
        yesterdayReportsMap.set(r.pondId, r.healthStatus || null);
      }
    });

    return [...dailyReports]
      .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
      .slice(0, 10)
      .map(report => ({
        ...report,
        yesterdayStatus: yesterdayReportsMap.get(report.pondId) || null,
      }));
  }, [dailyReports, yesterday]);

  // Count ponds without reports today
  const activePondIds = ponds.filter(p => p.isActive).map(p => p.pondId);
  const pondsWithReportsToday = new Set(
    dailyReports.filter(r => r.date === today).map(r => r.pondId)
  );
  const pondsWithoutReportsToday = activePondIds.filter(id => !pondsWithReportsToday.has(id));

  // Filter reports for selected ponds
  const filteredReports = useMemo(() => {
    return dailyReports.filter((r) => selectedPonds.includes(r.pondId));
  }, [dailyReports, selectedPonds]);

  // Filtered reports for Raw Data table with date range (also filters by selected ponds)
  const rawDataDateRange = useMemo(() => getDateRange(rawDataDatePreset, rawDataStartDate, rawDataEndDate), 
    [rawDataDatePreset, rawDataStartDate, rawDataEndDate]);
  
  const rawDataFilteredReports = useMemo(() => {
    return dailyReports.filter((r) => {
      const reportDate = r.date;
      const inDateRange = (!rawDataDateRange.start || reportDate >= rawDataDateRange.start) && 
                          (!rawDataDateRange.end || reportDate <= rawDataDateRange.end);
      return selectedPonds.includes(r.pondId) && inDateRange;
    });
  }, [dailyReports, rawDataDateRange, selectedPonds]);

  // Create a map of harvests by report ID for easy lookup
  const harvestsByPondDate = useMemo(() => {
    const map = new Map<string, number>();
    harvests.forEach((h) => {
      const key = `${h.pondId}_${h.harvestedAt.split('T')[0]}`;
      map.set(key, (map.get(key) || 0) + h.amountKg);
    });
    return map;
  }, [harvests]);

  // Filtered data for Summary table with date range
  const summaryDateRange = useMemo(() => getDateRange(summaryDatePreset, summaryStartDate, summaryEndDate), 
    [summaryDatePreset, summaryStartDate, summaryEndDate]);
  
  const summaryFilteredReports = useMemo(() => {
    return dailyReports.filter((r) => {
      const reportDate = r.date;
      const inDateRange = (!summaryDateRange.start || reportDate >= summaryDateRange.start) && 
                          (!summaryDateRange.end || reportDate <= summaryDateRange.end);
      return inDateRange;
    });
  }, [dailyReports, summaryDateRange]);

  const summaryFilteredHarvests = useMemo(() => {
    return harvests.filter((h) => {
      const harvestDate = h.harvestedAt.split('T')[0];
      const inDateRange = (!summaryDateRange.start || harvestDate >= summaryDateRange.start) && 
                          (!summaryDateRange.end || harvestDate <= summaryDateRange.end);
      return inDateRange;
    });
  }, [harvests, summaryDateRange]);

  // Prepare chart data
  // Trending Analysis date range filter
  const trendingDateRange = useMemo(() => getDateRange(trendingDatePreset, trendingStartDate, trendingEndDate), 
    [trendingDatePreset, trendingStartDate, trendingEndDate]);
  
  const trendingFilteredReports = useMemo(() => {
    return dailyReports.filter((r) => {
      const reportDate = r.date;
      const inDateRange = (!trendingDateRange.start || reportDate >= trendingDateRange.start) && 
                          (!trendingDateRange.end || reportDate <= trendingDateRange.end);
      return selectedPonds.includes(r.pondId) && inDateRange;
    });
  }, [dailyReports, trendingDateRange, selectedPonds]);

  const chartData = useMemo(() => {
    const docMap = new Map<number, Record<string, number>>();

    trendingFilteredReports.forEach((report) => {
      if (!docMap.has(report.doc)) {
        docMap.set(report.doc, { doc: report.doc });
      }
      const entry = docMap.get(report.doc)!;
      
      selectedMetrics.forEach((metric) => {
        if (metric === 'harvestedAmount') {
          // Special handling for harvested amount
          const harvestKey = `${report.pondId}_${report.date}`;
          const harvestedValue = harvestsByPondDate.get(harvestKey) || 0;
          entry[`${report.pondId}_${metric}`] = harvestedValue;
        } else {
          const value = report[metric as keyof typeof report];
          if (typeof value === 'number') {
            entry[`${report.pondId}_${metric}`] = value;
          }
        }
      });
    });

    return Array.from(docMap.values()).sort((a, b) => a.doc - b.doc);
  }, [trendingFilteredReports, selectedMetrics, harvestsByPondDate]);

  // Get unique ponds with reports
  const pondsWithReports = useMemo(() => {
    const pondIds = new Set(dailyReports.map((r) => r.pondId));
    return Array.from(pondIds).sort();
  }, [dailyReports]);

  const metrics = [
    { key: 'sizeG', label: t('metrics.size'), category: 'metrics' },
    { key: 'adgGPerDay', label: t('metrics.adg'), category: 'metrics' },
    { key: 'foodAmount', label: t('metrics.feed'), category: 'metrics' },
    { key: 'mortalityKg', label: t('metrics.mortality'), category: 'metrics' },
    { key: 'harvestedAmount', label: language === 'en' ? 'Harvested Amount' : 'Sản lượng thu hoạch', category: 'metrics' },
    { key: 'temperature', label: t('metrics.temperature'), category: 'metrics' },
    { key: 'dissolvedOxygen', label: t('metrics.dissolvedOxygen'), category: 'metrics' },
    { key: 'pH', label: t('metrics.pH'), category: 'metrics' },
  ];

  const toggleDiagnosis = (key: string) => {
    setSelectedDiagnoses((prev) =>
      prev.includes(key) ? prev.filter((d) => d !== key) : [...prev, key]
    );
  };

  const toggleTreatment = (key: string) => {
    setSelectedTreatments((prev) =>
      prev.includes(key) ? prev.filter((t) => t !== key) : [...prev, key]
    );
  };

  const toggleSupplement = (key: string) => {
    setSelectedSupplements((prev) =>
      prev.includes(key) ? prev.filter((s) => s !== key) : [...prev, key]
    );
  };

  // Get diagnoses for selected ponds that match the selected diagnosis types
  const relevantDiagnoses = useMemo(() => {
    return diagnoses.filter(
      (d) => selectedPonds.includes(d.pondId) && selectedDiagnoses.includes(d.typeKey)
    );
  }, [diagnoses, selectedPonds, selectedDiagnoses]);

  const togglePond = (pondId: string) => {
    setSelectedPonds((prev) =>
      prev.includes(pondId)
        ? prev.filter((p) => p !== pondId)
        : [...prev, pondId]
    );
  };

  const toggleMetric = (metric: string) => {
    setSelectedMetrics((prev) =>
      prev.includes(metric)
        ? prev.filter((m) => m !== metric)
        : [...prev, metric]
    );
  };

  // Sorted table data
  // Sorted and filtered reports for Raw Data table (uses date-filtered data)
  const sortedReports = useMemo(() => {
    const sorted = [...rawDataFilteredReports];
    if (sortConfig) {
      sorted.sort((a, b) => {
        const aValue = a[sortConfig.key as keyof typeof a];
        const bValue = b[sortConfig.key as keyof typeof b];
        if (typeof aValue === 'number' && typeof bValue === 'number') {
          return sortConfig.direction === 'asc' ? aValue - bValue : bValue - aValue;
        }
        if (typeof aValue === 'string' && typeof bValue === 'string') {
          return sortConfig.direction === 'asc'
            ? aValue.localeCompare(bValue)
            : bValue.localeCompare(aValue);
        }
        return 0;
      });
    }
    return sorted;
  }, [rawDataFilteredReports, sortConfig]);

  const handleSort = (key: string) => {
    setSortConfig((prev) => {
      if (prev?.key === key) {
        return { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' };
      }
      return { key, direction: 'asc' };
    });
  };

  const copyTableData = () => {
    const headers = ['Pond', 'Date', 'DOC', 'Size', 'ADG', 'Feed', 'Feeds', 'Mortality', 'Harvested', 'DO', 'Temp', 'pH', 'Treatments', 'Supplements'];
    const rows = sortedReports.map((r) => {
      const harvestKey = `${r.pondId}_${r.date}`;
      const harvestedAmount = harvestsByPondDate.get(harvestKey) || 0;
      return [
        r.pondId,
        r.date,
        r.doc,
        r.sizeG.toFixed(2),
        r.adgGPerDay.toFixed(3),
        r.foodAmount.toFixed(1),
        r.numberOfFeed,
        r.mortalityKg.toFixed(2),
        harvestedAmount.toFixed(1),
        r.dissolvedOxygen.toFixed(1),
        r.temperature.toFixed(1),
        r.pH.toFixed(2),
        r.treatments?.length || 0,
        r.supplements?.length || 0,
      ].join('\t');
    });
    const text = [headers.join('\t'), ...rows].join('\n');
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Calculate feed & mortality summary (now includes harvest totals)
  const feedMortalitySummary = useMemo(() => {
    const summary = new Map<string, { totalFood: number; totalMortality: number; totalBiomass: number; totalHarvested: number }>();

    // Calculate feed, mortality, and biomass from reports
    summaryFilteredReports.forEach((report) => {
      const existing = summary.get(report.pondId) || { totalFood: 0, totalMortality: 0, totalBiomass: 0, totalHarvested: 0 };
      existing.totalFood += report.foodAmount * report.numberOfFeed;
      existing.totalMortality += report.mortalityKg;
      existing.totalBiomass += report.foodAmount * report.numberOfFeed - report.mortalityKg;
      summary.set(report.pondId, existing);
    });

    // Add harvests to the summary
    summaryFilteredHarvests.forEach((harvest) => {
      const existing = summary.get(harvest.pondId) || { totalFood: 0, totalMortality: 0, totalBiomass: 0, totalHarvested: 0 };
      existing.totalHarvested += harvest.amountKg;
      summary.set(harvest.pondId, existing);
    });

    return Array.from(summary.entries()).map(([pondId, data]) => ({
      pondId,
      ...data,
    })).sort((a, b) => a.pondId.localeCompare(b.pondId));
  }, [summaryFilteredReports, summaryFilteredHarvests]);

  const grandTotals = useMemo(() => {
    return feedMortalitySummary.reduce(
      (acc, row) => ({
        totalFood: acc.totalFood + row.totalFood,
        totalMortality: acc.totalMortality + row.totalMortality,
        totalBiomass: acc.totalBiomass + row.totalBiomass,
        totalHarvested: acc.totalHarvested + row.totalHarvested,
      }),
      { totalFood: 0, totalMortality: 0, totalBiomass: 0, totalHarvested: 0 }
    );
  }, [feedMortalitySummary]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-dashboard-title">{t('dashboard.title')}</h1>
        <p className="text-muted-foreground">
          {language === 'en' ? 'Overview of your shrimp farm operations' : 'Tổng quan hoạt động trang trại tôm'}
        </p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
              <Waves className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">{t('dashboard.totalPonds')}</p>
              <p className="text-2xl font-bold" data-testid="text-total-ponds">{totalPonds}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="h-12 w-12 rounded-lg bg-green-500/10 flex items-center justify-center">
              <Activity className="h-6 w-6 text-green-500" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">{t('dashboard.activePonds')}</p>
              <p className="text-2xl font-bold" data-testid="text-active-ponds">{activePonds}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="h-12 w-12 rounded-lg bg-destructive/10 flex items-center justify-center">
              <AlertTriangle className="h-6 w-6 text-destructive" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">{t('dashboard.criticalAlerts')}</p>
              <p className="text-2xl font-bold" data-testid="text-critical-alerts">{criticalAlerts}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="h-12 w-12 rounded-lg bg-accent/10 flex items-center justify-center">
              <FileText className="h-6 w-6 text-accent" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">{t('dashboard.reportsToday')}</p>
              <p className="text-2xl font-bold" data-testid="text-reports-today">{reportsToday}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activities */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-primary" />
              <CardTitle className="text-lg" data-testid="title-recent-activities">
                {language === 'en' ? 'Recent Activities' : 'Hoạt động gần đây'}
              </CardTitle>
            </div>
            {pondsWithoutReportsToday.length > 0 && (
              <Badge variant="destructive" data-testid="badge-missing-reports">
                {pondsWithoutReportsToday.length} {language === 'en' ? 'ponds without reports today' : 'ao chưa có báo cáo hôm nay'}
              </Badge>
            )}
          </div>
          <CardDescription>
            {language === 'en' 
              ? 'Recent daily report submissions with health status changes'
              : 'Các báo cáo hàng ngày gần đây với thay đổi trạng thái sức khỏe'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {recentReports.length === 0 ? (
            <div className="text-center text-muted-foreground py-8">
              {language === 'en' ? 'No reports submitted yet.' : 'Chưa có báo cáo nào được gửi.'}
            </div>
          ) : (
            <div className="h-64 overflow-auto">
              <Table className="min-w-[600px]">
                <TableHeader>
                  <TableRow>
                    <TableHead className="whitespace-nowrap">{language === 'en' ? 'Timestamp' : 'Thời gian'}</TableHead>
                    <TableHead className="whitespace-nowrap">{language === 'en' ? 'Owner' : 'Người gửi'}</TableHead>
                    <TableHead className="whitespace-nowrap">{language === 'en' ? 'Pond' : 'Ao'}</TableHead>
                    <TableHead className="whitespace-nowrap">{language === 'en' ? 'DOC' : 'DOC'}</TableHead>
                    <TableHead className="whitespace-nowrap">{language === 'en' ? 'Status Change' : 'Thay đổi TT'}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentReports.map((report) => {
                    const getStatusBadge = (status: string | null) => {
                      if (!status) return null;
                      const variant = status === 'GOOD' ? 'default' : status === 'OBSERVING' ? 'secondary' : 'destructive';
                      const label = status === 'GOOD' 
                        ? (language === 'en' ? 'Good' : 'Tốt')
                        : status === 'OBSERVING' 
                          ? (language === 'en' ? 'Observing' : 'Theo dõi')
                          : (language === 'en' ? 'Bad' : 'Kém');
                      return <Badge variant={variant} className="text-xs">{label}</Badge>;
                    };
                    
                    return (
                      <TableRow key={report.id} data-testid={`row-activity-${report.id}`}>
                        <TableCell className="text-xs">
                          {new Date(report.submittedAt).toLocaleString()}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <User className="h-3 w-3 text-muted-foreground" />
                            <span className="text-sm" data-testid={`text-activity-owner-${report.id}`}>{report.submittedBy}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" data-testid={`badge-activity-pond-${report.id}`}>{report.pondId}</Badge>
                        </TableCell>
                        <TableCell className="text-sm">{report.doc}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            {report.yesterdayStatus ? (
                              <>
                                {getStatusBadge(report.yesterdayStatus)}
                                <ArrowRight className="h-3 w-3 text-muted-foreground" />
                                {getStatusBadge(report.healthStatus)}
                              </>
                            ) : (
                              getStatusBadge(report.healthStatus)
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
          {pondsWithoutReportsToday.length > 0 && (
            <div className="mt-4 p-3 rounded-lg bg-muted/50 border">
              <p className="text-sm font-medium mb-2" data-testid="text-missing-reports-title">
                {language === 'en' 
                  ? `${pondsWithoutReportsToday.length} ponds without daily reports today:`
                  : `${pondsWithoutReportsToday.length} ao chưa có báo cáo hôm nay:`}
              </p>
              <div className="flex flex-wrap gap-1">
                {pondsWithoutReportsToday.slice(0, 20).map(pondId => (
                  <Badge key={pondId} variant="outline" className="text-xs" data-testid={`badge-missing-pond-${pondId}`}>
                    {pondId}
                  </Badge>
                ))}
                {pondsWithoutReportsToday.length > 20 && (
                  <Badge variant="secondary" className="text-xs">
                    +{pondsWithoutReportsToday.length - 20} {language === 'en' ? 'more' : 'nữa'}
                  </Badge>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pond Status & Recent Alerts */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Pond Status Pie Chart */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">{t('dashboard.pondStatus')}</CardTitle>
          </CardHeader>
          <CardContent>
            <LazyChart height="h-64" className="flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </LazyChart>
            <div className="flex justify-center gap-6 mt-2">
              {statusData.map((item) => (
                <div key={item.name} className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-sm">{item.name}: {item.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Recent Alerts */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">{t('dashboard.recentAlerts')}</CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-72">
              {alerts.length === 0 ? (
                <div className="text-center text-muted-foreground py-8">
                  {t('common.noData')}
                </div>
              ) : (
                <div className="space-y-3">
                  {alerts.slice(0, 5).map((alert) => (
                    <div
                      key={alert.id}
                      className={`p-3 rounded-lg border ${
                        alert.severity === 'CRITICAL'
                          ? 'bg-destructive/5 border-destructive/30'
                          : 'bg-yellow-500/5 border-yellow-500/30'
                      }`}
                      data-testid={`alert-${alert.id}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <AlertTriangle
                            className={`h-4 w-4 ${
                              alert.severity === 'CRITICAL' ? 'text-destructive' : 'text-yellow-500'
                            }`}
                          />
                          <Badge
                            variant={alert.severity === 'CRITICAL' ? 'destructive' : 'secondary'}
                            className="text-xs"
                          >
                            {alert.severity}
                          </Badge>
                        </div>
                        <Badge variant="outline" className="text-xs">
                          {alert.pondId}
                        </Badge>
                      </div>
                      <p className="text-sm mt-2">{alert.message}</p>
                      <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
                        <div className="flex items-center gap-2">
                          <span>{alert.status}</span>
                          {alert.assignedTo && (
                            <span className="text-muted-foreground">
                              {language === 'en' ? 'Assigned:' : 'Giao:'} {alert.assignedTo}
                            </span>
                          )}
                        </div>
                        <span>{new Date(alert.createdAt).toLocaleString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* Trending Analysis */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                {t('dashboard.trendingAnalysis')}
              </CardTitle>
              <CardDescription>
                {language === 'en' ? 'Compare metrics across ponds over time' : 'So sánh chỉ số giữa các ao theo thời gian'}
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowDiagnoses(!showDiagnoses)}
              data-testid="button-toggle-diagnoses"
            >
              {showDiagnoses ? <EyeOff className="h-4 w-4 mr-2" /> : <Eye className="h-4 w-4 mr-2" />}
              {language === 'en' ? 'Show Markers' : 'Hiển thị đánh dấu'}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Selectors Row - Side by Side */}
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Pond Selection */}
            <div>
              <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                <Waves className="h-4 w-4" />
                {t('dashboard.selectPonds')}
              </h4>
              <ScrollArea className="h-40 border rounded-lg p-3">
                <div className="space-y-2">
                  {pondsWithReports.map((pondId) => (
                    <div key={pondId} className="flex items-center gap-2">
                      <Checkbox
                        id={`pond-${pondId}`}
                        checked={selectedPonds.includes(pondId)}
                        onCheckedChange={() => togglePond(pondId)}
                        data-testid={`checkbox-pond-${pondId}`}
                      />
                      <label htmlFor={`pond-${pondId}`} className="text-sm cursor-pointer">
                        {pondId}
                      </label>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>

            {/* Standard Metrics Selection */}
            <div>
              <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                <Activity className="h-4 w-4" />
                {t('dashboard.selectMetrics')}
              </h4>
              <ScrollArea className="h-40 border rounded-lg p-3">
                <div className="space-y-2">
                  {metrics.map((metric) => (
                    <div key={metric.key} className="flex items-center gap-2">
                      <Checkbox
                        id={`metric-${metric.key}`}
                        checked={selectedMetrics.includes(metric.key)}
                        onCheckedChange={() => toggleMetric(metric.key)}
                        data-testid={`checkbox-metric-${metric.key}`}
                      />
                      <label htmlFor={`metric-${metric.key}`} className="text-sm cursor-pointer">
                        {metric.label}
                      </label>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>

            {/* Diagnoses Selection */}
            <div>
              <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                <Stethoscope className="h-4 w-4 text-red-500" />
                {language === 'en' ? 'Diagnoses' : 'Chẩn đoán'}
              </h4>
              <ScrollArea className="h-40 border rounded-lg p-3">
                <div className="space-y-2">
                  {diagnosisTypes.map((type) => (
                    <div key={type.key} className="flex items-center gap-2">
                      <Checkbox
                        id={`diag-${type.key}`}
                        checked={selectedDiagnoses.includes(type.key)}
                        onCheckedChange={() => toggleDiagnosis(type.key)}
                        data-testid={`checkbox-diagnosis-${type.key}`}
                      />
                      <label htmlFor={`diag-${type.key}`} className="text-sm cursor-pointer">
                        {language === 'en' ? type.nameEn : type.nameVi}
                      </label>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>

            {/* Treatments & Supplements Selection */}
            <div>
              <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                <Pill className="h-4 w-4 text-blue-500" />
                {language === 'en' ? 'Treatments & Supplements' : 'Điều trị & Bổ sung'}
              </h4>
              <ScrollArea className="h-40 border rounded-lg p-3">
                <div className="space-y-2">
                  <div className="text-xs font-medium text-muted-foreground mb-1">
                    {language === 'en' ? 'Treatments' : 'Điều trị'}
                  </div>
                  {treatmentTypes.map((type) => (
                    <div key={type.key} className="flex items-center gap-2">
                      <Checkbox
                        id={`treat-${type.key}`}
                        checked={selectedTreatments.includes(type.key)}
                        onCheckedChange={() => toggleTreatment(type.key)}
                        data-testid={`checkbox-treatment-${type.key}`}
                      />
                      <label htmlFor={`treat-${type.key}`} className="text-sm cursor-pointer">
                        {language === 'en' ? type.nameEn : type.nameVi}
                      </label>
                    </div>
                  ))}
                  <div className="text-xs font-medium text-muted-foreground mt-3 mb-1">
                    {language === 'en' ? 'Supplements' : 'Bổ sung'}
                  </div>
                  {supplementTypes.map((type) => (
                    <div key={type.key} className="flex items-center gap-2">
                      <Checkbox
                        id={`supp-${type.key}`}
                        checked={selectedSupplements.includes(type.key)}
                        onCheckedChange={() => toggleSupplement(type.key)}
                        data-testid={`checkbox-supplement-${type.key}`}
                      />
                      <label htmlFor={`supp-${type.key}`} className="text-sm cursor-pointer">
                        {language === 'en' ? type.nameEn : type.nameVi}
                      </label>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
          </div>

          {/* Date Range Filter for Trending Analysis */}
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">{language === 'en' ? 'Date Range:' : 'Khoảng thời gian:'}</span>
              <div className="flex gap-1">
                {(['last7', 'last30', 'last90'] as const).map((preset) => (
                  <Badge
                    key={preset}
                    variant={trendingDatePreset === preset ? 'default' : 'outline'}
                    className="cursor-pointer"
                    onClick={() => setTrendingDatePreset(preset)}
                    data-testid={`badge-trending-${preset}`}
                  >
                    {preset === 'last7' ? (language === 'en' ? 'Last 7 Days' : '7 ngày') :
                     preset === 'last30' ? (language === 'en' ? 'Last 30 Days' : '30 ngày') :
                     (language === 'en' ? 'Last 90 Days' : '90 ngày')}
                  </Badge>
                ))}
                <Badge
                  variant={trendingDatePreset === 'custom' ? 'default' : 'outline'}
                  className="cursor-pointer"
                  onClick={() => setTrendingDatePreset('custom')}
                  data-testid="badge-trending-custom"
                >
                  {language === 'en' ? 'Custom' : 'Tùy chọn'}
                </Badge>
              </div>
            </div>
            {trendingDatePreset === 'custom' && (
              <div className="flex items-center gap-2">
                <Input
                  type="date"
                  value={trendingStartDate}
                  onChange={(e) => setTrendingStartDate(e.target.value)}
                  className="w-36"
                  data-testid="input-trending-start-date"
                />
                <span className="text-sm text-muted-foreground">-</span>
                <Input
                  type="date"
                  value={trendingEndDate}
                  onChange={(e) => setTrendingEndDate(e.target.value)}
                  className="w-36"
                  data-testid="input-trending-end-date"
                />
              </div>
            )}
          </div>

          {/* Chart - Full Width (Lazy Loaded) */}
          <div className="w-full">
            <LazyChart height="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis
                    dataKey="doc"
                    label={{ value: t('metrics.doc'), position: 'insideBottom', offset: -5 }}
                    className="text-xs"
                  />
                  <YAxis className="text-xs" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                    }}
                  />
                  <Legend />
                  {selectedPonds.flatMap((pondId, pondIndex) =>
                    selectedMetrics.map((metric, metricIndex) => (
                      <Line
                        key={`${pondId}_${metric}`}
                        type="monotone"
                        dataKey={`${pondId}_${metric}`}
                        name={`${pondId} - ${metrics.find((m) => m.key === metric)?.label || metric}`}
                        stroke={CHART_COLORS[(pondIndex + metricIndex) % CHART_COLORS.length]}
                        strokeWidth={2}
                        dot={false}
                      />
                    ))
                  )}
                  {/* Diagnosis markers as reference lines */}
                  {showDiagnoses && relevantDiagnoses.map((d) => (
                    <ReferenceLine
                      key={d.id}
                      x={d.doc}
                      stroke={d.severity === 'HIGH' ? 'hsl(0, 72%, 51%)' : d.severity === 'MEDIUM' ? 'hsl(45, 93%, 47%)' : 'hsl(200, 85%, 45%)'}
                      strokeDasharray="5 5"
                      strokeWidth={2}
                      label={{
                        value: '⚠',
                        position: 'top',
                        fill: d.severity === 'HIGH' ? 'hsl(0, 72%, 51%)' : d.severity === 'MEDIUM' ? 'hsl(45, 93%, 47%)' : 'hsl(200, 85%, 45%)',
                        fontSize: 16,
                      }}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </LazyChart>

            {/* Diagnoses Legend */}
            {showDiagnoses && relevantDiagnoses.length > 0 && (
              <div className="mt-4 p-3 bg-muted/50 rounded-lg">
                <h5 className="text-sm font-medium mb-2 flex items-center gap-2">
                  <Stethoscope className="h-4 w-4" />
                  {language === 'en' ? 'Diagnosis Events (shown as markers)' : 'Sự kiện chẩn đoán (hiển thị trên biểu đồ)'}
                </h5>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {relevantDiagnoses.map((d) => (
                    <div key={d.id} className="flex items-center gap-2 text-sm p-2 bg-background rounded">
                      <Badge
                        variant={
                          d.severity === 'HIGH' ? 'destructive' :
                          d.severity === 'MEDIUM' ? 'secondary' : 'outline'
                        }
                        className="text-xs"
                      >
                        {d.severity}
                      </Badge>
                      <span className="text-muted-foreground">DOC {d.doc}:</span>
                      <span className="truncate">{d.pondId} - {language === 'en' ? d.typeName : d.typeName}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Show hint if no diagnoses selected */}
            {selectedDiagnoses.length === 0 && (
              <p className="text-sm text-muted-foreground mt-2 text-center">
                {language === 'en' 
                  ? 'Select diagnoses above to see markers on the chart'
                  : 'Chọn chẩn đoán ở trên để xem đánh dấu trên biểu đồ'}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Raw Data Table */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <CardTitle className="text-lg">
                {language === 'en' ? 'Raw Data' : 'Dữ liệu chi tiết'}
              </CardTitle>
              <Button variant="outline" size="sm" onClick={copyTableData} data-testid="button-copy-data">
                {copied ? <Check className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
                {copied ? (language === 'en' ? 'Copied!' : 'Đã sao chép!') : (language === 'en' ? 'Copy' : 'Sao chép')}
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">{language === 'en' ? 'Date Range:' : 'Khoảng thời gian:'}</span>
              </div>
              <div className="flex flex-wrap gap-1">
                <Button 
                  size="sm" 
                  variant={rawDataDatePreset === 'last7' ? 'default' : 'outline'} 
                  onClick={() => setRawDataDatePreset('last7')}
                  data-testid="button-raw-last7"
                >
                  {language === 'en' ? 'Last 7 days' : '7 ngày'}
                </Button>
                <Button 
                  size="sm" 
                  variant={rawDataDatePreset === 'last30' ? 'default' : 'outline'} 
                  onClick={() => setRawDataDatePreset('last30')}
                  data-testid="button-raw-last30"
                >
                  {language === 'en' ? 'Last 30 days' : '30 ngày'}
                </Button>
                <Button 
                  size="sm" 
                  variant={rawDataDatePreset === 'last90' ? 'default' : 'outline'} 
                  onClick={() => setRawDataDatePreset('last90')}
                  data-testid="button-raw-last90"
                >
                  {language === 'en' ? 'Last 90 days' : '90 ngày'}
                </Button>
                <Button 
                  size="sm" 
                  variant={rawDataDatePreset === 'custom' ? 'default' : 'outline'} 
                  onClick={() => setRawDataDatePreset('custom')}
                  data-testid="button-raw-custom"
                >
                  {language === 'en' ? 'Custom' : 'Tùy chỉnh'}
                </Button>
              </div>
              {rawDataDatePreset === 'custom' && (
                <div className="flex items-center gap-2">
                  <Input
                    type="date"
                    value={rawDataStartDate}
                    onChange={(e) => setRawDataStartDate(e.target.value)}
                    className="h-8 w-32"
                    data-testid="input-raw-start-date"
                  />
                  <span className="text-muted-foreground">-</span>
                  <Input
                    type="date"
                    value={rawDataEndDate}
                    onChange={(e) => setRawDataEndDate(e.target.value)}
                    className="h-8 w-32"
                    data-testid="input-raw-end-date"
                  />
                </div>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="border rounded-lg overflow-hidden">
            <ScrollArea className="h-80">
              <Table>
                <TableHeader>
                  <TableRow>
                    {['pondId', 'date', 'doc', 'sizeG', 'adgGPerDay', 'foodAmount', 'numberOfFeed', 'mortalityKg', 'harvestedKg', 'dissolvedOxygen', 'temperature', 'pH', 'treatments', 'supplements'].map((key) => (
                      <TableHead
                        key={key}
                        className="cursor-pointer hover:bg-muted/50"
                        onClick={() => handleSort(key)}
                      >
                        <div className="flex items-center gap-1">
                          {key === 'pondId' ? 'Pond' :
                           key === 'date' ? (language === 'en' ? 'Date' : 'Ngày') :
                           key === 'doc' ? 'DOC' :
                           key === 'sizeG' ? 'Size' :
                           key === 'adgGPerDay' ? 'ADG' :
                           key === 'foodAmount' ? 'Feed' :
                           key === 'numberOfFeed' ? 'Feeds' :
                           key === 'mortalityKg' ? 'Mortality' :
                           key === 'harvestedKg' ? (language === 'en' ? 'Harvested' : 'Thu hoạch') :
                           key === 'dissolvedOxygen' ? 'DO' :
                           key === 'temperature' ? 'Temp' :
                           key === 'pH' ? 'pH' :
                           key === 'treatments' ? (language === 'en' ? 'Treat.' : 'Đ.Trị') :
                           (language === 'en' ? 'Suppl.' : 'B.Sung')}
                          {sortConfig?.key === key && (
                            <span className="text-xs">{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
                          )}
                        </div>
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedReports.slice(0, 100).map((report) => {
                    const harvestKey = `${report.pondId}_${report.date}`;
                    const harvestedAmount = harvestsByPondDate.get(harvestKey) || 0;
                    return (
                      <TableRow key={report.id}>
                        <TableCell className="font-medium">{report.pondId}</TableCell>
                        <TableCell className="text-muted-foreground">{report.date}</TableCell>
                        <TableCell>{report.doc}</TableCell>
                        <TableCell>{report.sizeG.toFixed(2)}</TableCell>
                        <TableCell>{report.adgGPerDay.toFixed(3)}</TableCell>
                        <TableCell>{report.foodAmount.toFixed(1)}</TableCell>
                        <TableCell>{report.numberOfFeed}</TableCell>
                        <TableCell className={report.mortalityKg > 0.6 ? 'text-destructive font-medium' : report.mortalityKg > 0.4 ? 'text-yellow-500' : ''}>
                          {report.mortalityKg.toFixed(2)}
                        </TableCell>
                        <TableCell>
                          {harvestedAmount > 0 ? (
                            <Badge variant="secondary" className="text-xs">
                              <ShrimpIcon className="h-3 w-3 mr-1" />
                              {harvestedAmount.toFixed(1)}
                            </Badge>
                          ) : '-'}
                        </TableCell>
                        <TableCell>{report.dissolvedOxygen.toFixed(1)}</TableCell>
                        <TableCell>{report.temperature.toFixed(1)}</TableCell>
                        <TableCell>{report.pH.toFixed(2)}</TableCell>
                        <TableCell>
                          {report.treatments?.length ? (
                            <Badge variant="outline" className="text-xs">
                              <Pill className="h-3 w-3 mr-1" />
                              {report.treatments.length}
                            </Badge>
                          ) : '-'}
                        </TableCell>
                        <TableCell>
                          {report.supplements?.length ? (
                            <Badge variant="outline" className="text-xs">
                              <Sparkles className="h-3 w-3 mr-1" />
                              {report.supplements.length}
                            </Badge>
                          ) : '-'}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </ScrollArea>
          </div>
        </CardContent>
      </Card>

      {/* Feed, Mortality, Biomass, & Harvested Summary */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4">
            <div>
              <CardTitle className="text-lg">
                {language === 'en' ? 'Feed, Mortality, Biomass, & Harvested Summary' : 'Tóm tắt Thức ăn, Hao hụt, Sinh khối & Thu hoạch'}
              </CardTitle>
              <CardDescription>
                {language === 'en' ? 'Total Food = (Food Amount × Number of Feeds) - Mortality' : 'Tổng thức ăn = (Lượng thức ăn × Số lần cho ăn) - Hao hụt'}
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">{language === 'en' ? 'Date Range:' : 'Khoảng thời gian:'}</span>
              </div>
              <div className="flex flex-wrap gap-1">
                <Button 
                  size="sm" 
                  variant={summaryDatePreset === 'last7' ? 'default' : 'outline'} 
                  onClick={() => setSummaryDatePreset('last7')}
                  data-testid="button-summary-last7"
                >
                  {language === 'en' ? 'Last 7 days' : '7 ngày'}
                </Button>
                <Button 
                  size="sm" 
                  variant={summaryDatePreset === 'last30' ? 'default' : 'outline'} 
                  onClick={() => setSummaryDatePreset('last30')}
                  data-testid="button-summary-last30"
                >
                  {language === 'en' ? 'Last 30 days' : '30 ngày'}
                </Button>
                <Button 
                  size="sm" 
                  variant={summaryDatePreset === 'last90' ? 'default' : 'outline'} 
                  onClick={() => setSummaryDatePreset('last90')}
                  data-testid="button-summary-last90"
                >
                  {language === 'en' ? 'Last 90 days' : '90 ngày'}
                </Button>
                <Button 
                  size="sm" 
                  variant={summaryDatePreset === 'custom' ? 'default' : 'outline'} 
                  onClick={() => setSummaryDatePreset('custom')}
                  data-testid="button-summary-custom"
                >
                  {language === 'en' ? 'Custom' : 'Tùy chỉnh'}
                </Button>
              </div>
              {summaryDatePreset === 'custom' && (
                <div className="flex items-center gap-2">
                  <Input
                    type="date"
                    value={summaryStartDate}
                    onChange={(e) => setSummaryStartDate(e.target.value)}
                    className="h-8 w-32"
                    data-testid="input-summary-start-date"
                  />
                  <span className="text-muted-foreground">-</span>
                  <Input
                    type="date"
                    value={summaryEndDate}
                    onChange={(e) => setSummaryEndDate(e.target.value)}
                    className="h-8 w-32"
                    data-testid="input-summary-end-date"
                  />
                </div>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Pond ID</TableHead>
                  <TableHead className="text-right">{language === 'en' ? 'Total Food Fed' : 'Tổng thức ăn'}</TableHead>
                  <TableHead className="text-right">{language === 'en' ? 'Total Mortality' : 'Tổng hao hụt'}</TableHead>
                  <TableHead className="text-right">{language === 'en' ? 'Net Biomass' : 'Sinh khối ròng'}</TableHead>
                  <TableHead className="text-right">{language === 'en' ? 'Total Harvested' : 'Tổng thu hoạch'}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {feedMortalitySummary.map((row) => (
                  <TableRow key={row.pondId}>
                    <TableCell className="font-medium">{row.pondId}</TableCell>
                    <TableCell className="text-right">{row.totalFood.toFixed(1)} kg</TableCell>
                    <TableCell className={`text-right ${row.totalMortality > 10 ? 'text-destructive font-medium' : ''}`}>
                      {row.totalMortality.toFixed(2)} kg
                    </TableCell>
                    <TableCell className="text-right">{row.totalBiomass.toFixed(1)} kg</TableCell>
                    <TableCell className="text-right">
                      {row.totalHarvested > 0 ? (
                        <Badge variant="secondary" className="text-xs">
                          <ShrimpIcon className="h-3 w-3 mr-1" />
                          {row.totalHarvested.toFixed(1)} kg
                        </Badge>
                      ) : '-'}
                    </TableCell>
                  </TableRow>
                ))}
                <TableRow className="bg-muted/50 font-medium">
                  <TableCell>{language === 'en' ? 'Grand Total' : 'Tổng cộng'}</TableCell>
                  <TableCell className="text-right">{grandTotals.totalFood.toFixed(1)} kg</TableCell>
                  <TableCell className={`text-right ${grandTotals.totalMortality > 30 ? 'text-destructive' : ''}`}>
                    {grandTotals.totalMortality.toFixed(2)} kg
                  </TableCell>
                  <TableCell className="text-right">{grandTotals.totalBiomass.toFixed(1)} kg</TableCell>
                  <TableCell className="text-right">
                    {grandTotals.totalHarvested > 0 ? (
                      <Badge variant="secondary" className="text-xs">
                        <ShrimpIcon className="h-3 w-3 mr-1" />
                        {grandTotals.totalHarvested.toFixed(1)} kg
                      </Badge>
                    ) : '-'}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
