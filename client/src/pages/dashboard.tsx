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
} from 'lucide-react';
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
} from 'recharts';
import { useLanguage } from '@/contexts/language-context';
import { useAppData } from '@/contexts/app-data-context';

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

export default function DashboardPage() {
  const { t, language } = useLanguage();
  const { ponds, alerts, dailyReports, diagnoses } = useAppData();
  const [selectedPonds, setSelectedPonds] = useState<string[]>(['A1', 'A2', 'A3']);
  const [selectedMetrics, setSelectedMetrics] = useState<string[]>(['sizeG', 'adgGPerDay']);
  const [showDiagnoses, setShowDiagnoses] = useState(true);
  const [copied, setCopied] = useState(false);
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null);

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

  // Filter reports for selected ponds
  const filteredReports = useMemo(() => {
    return dailyReports.filter((r) => selectedPonds.includes(r.pondId));
  }, [dailyReports, selectedPonds]);

  // Prepare chart data
  const chartData = useMemo(() => {
    const docMap = new Map<number, Record<string, number>>();

    filteredReports.forEach((report) => {
      if (!docMap.has(report.doc)) {
        docMap.set(report.doc, { doc: report.doc });
      }
      const entry = docMap.get(report.doc)!;
      
      selectedMetrics.forEach((metric) => {
        const value = report[metric as keyof typeof report];
        if (typeof value === 'number') {
          entry[`${report.pondId}_${metric}`] = value;
        }
      });
    });

    return Array.from(docMap.values()).sort((a, b) => a.doc - b.doc);
  }, [filteredReports, selectedMetrics]);

  // Get unique ponds with reports
  const pondsWithReports = useMemo(() => {
    const pondIds = new Set(dailyReports.map((r) => r.pondId));
    return Array.from(pondIds).sort();
  }, [dailyReports]);

  const metrics = [
    { key: 'sizeG', label: t('metrics.size') },
    { key: 'adgGPerDay', label: t('metrics.adg') },
    { key: 'foodAmount', label: t('metrics.feed') },
    { key: 'mortalityKg', label: t('metrics.mortality') },
    { key: 'temperature', label: t('metrics.temperature') },
    { key: 'dissolvedOxygen', label: t('metrics.dissolvedOxygen') },
    { key: 'pH', label: t('metrics.pH') },
  ];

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
  const sortedReports = useMemo(() => {
    const sorted = [...filteredReports];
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
  }, [filteredReports, sortConfig]);

  const handleSort = (key: string) => {
    setSortConfig((prev) => {
      if (prev?.key === key) {
        return { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' };
      }
      return { key, direction: 'asc' };
    });
  };

  const copyTableData = () => {
    const headers = ['Pond', 'DOC', 'Size', 'ADG', 'Feed', 'Feeds', 'Mortality', 'DO', 'Temp', 'pH'];
    const rows = sortedReports.map((r) =>
      [
        r.pondId,
        r.doc,
        r.sizeG.toFixed(2),
        r.adgGPerDay.toFixed(3),
        r.foodAmount.toFixed(1),
        r.numberOfFeed,
        r.mortalityKg.toFixed(2),
        r.dissolvedOxygen.toFixed(1),
        r.temperature.toFixed(1),
        r.pH.toFixed(2),
      ].join('\t')
    );
    const text = [headers.join('\t'), ...rows].join('\n');
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Calculate feed & mortality summary
  const feedMortalitySummary = useMemo(() => {
    const summary = new Map<string, { totalFood: number; totalMortality: number; totalBiomass: number }>();

    filteredReports.forEach((report) => {
      const existing = summary.get(report.pondId) || { totalFood: 0, totalMortality: 0, totalBiomass: 0 };
      existing.totalFood += report.foodAmount * report.numberOfFeed;
      existing.totalMortality += report.mortalityKg;
      existing.totalBiomass += report.foodAmount * report.numberOfFeed - report.mortalityKg;
      summary.set(report.pondId, existing);
    });

    return Array.from(summary.entries()).map(([pondId, data]) => ({
      pondId,
      ...data,
    }));
  }, [filteredReports]);

  const grandTotals = useMemo(() => {
    return feedMortalitySummary.reduce(
      (acc, row) => ({
        totalFood: acc.totalFood + row.totalFood,
        totalMortality: acc.totalMortality + row.totalMortality,
        totalBiomass: acc.totalBiomass + row.totalBiomass,
      }),
      { totalFood: 0, totalMortality: 0, totalBiomass: 0 }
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

      {/* Pond Status & Recent Alerts */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Pond Status Pie Chart */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">{t('dashboard.pondStatus')}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 flex items-center justify-center">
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
                    label={({ name, value }) => `${name}: ${value}`}
                    labelLine={false}
                  >
                    {statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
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
                        <span>{alert.status}</span>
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
              {language === 'en' ? 'Diagnoses' : 'Chẩn đoán'}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid lg:grid-cols-4 gap-6">
            {/* Pond Selection */}
            <div>
              <h4 className="text-sm font-medium mb-3">{t('dashboard.selectPonds')}</h4>
              <ScrollArea className="h-48 border rounded-lg p-3">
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

            {/* Metric Selection */}
            <div>
              <h4 className="text-sm font-medium mb-3">{t('dashboard.selectMetrics')}</h4>
              <ScrollArea className="h-48 border rounded-lg p-3">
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

            {/* Chart */}
            <div className="lg:col-span-2">
              <div className="h-64">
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
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Diagnoses Legend */}
              {showDiagnoses && diagnoses.length > 0 && (
                <div className="mt-4 p-3 bg-muted/50 rounded-lg">
                  <h5 className="text-sm font-medium mb-2">
                    {language === 'en' ? 'Diagnoses Events' : 'Sự kiện chẩn đoán'}
                  </h5>
                  <div className="space-y-1">
                    {diagnoses.filter((d) => selectedPonds.includes(d.pondId)).map((d) => (
                      <div key={d.id} className="flex items-center gap-2 text-sm">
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
                        <span>{d.pondId} - {language === 'en' ? d.description : d.descriptionVi}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Raw Data Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">
              {language === 'en' ? 'Raw Data' : 'Dữ liệu chi tiết'}
            </CardTitle>
            <Button variant="outline" size="sm" onClick={copyTableData} data-testid="button-copy-data">
              {copied ? <Check className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
              {copied ? (language === 'en' ? 'Copied!' : 'Đã sao chép!') : (language === 'en' ? 'Copy' : 'Sao chép')}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="border rounded-lg overflow-hidden">
            <ScrollArea className="h-80">
              <Table>
                <TableHeader>
                  <TableRow>
                    {['pondId', 'doc', 'sizeG', 'adgGPerDay', 'foodAmount', 'numberOfFeed', 'mortalityKg', 'dissolvedOxygen', 'temperature', 'pH'].map((key) => (
                      <TableHead
                        key={key}
                        className="cursor-pointer hover:bg-muted/50"
                        onClick={() => handleSort(key)}
                      >
                        <div className="flex items-center gap-1">
                          {key === 'pondId' ? 'Pond' :
                           key === 'doc' ? 'DOC' :
                           key === 'sizeG' ? 'Size' :
                           key === 'adgGPerDay' ? 'ADG' :
                           key === 'foodAmount' ? 'Feed' :
                           key === 'numberOfFeed' ? 'Feeds' :
                           key === 'mortalityKg' ? 'Mortality' :
                           key === 'dissolvedOxygen' ? 'DO' :
                           key === 'temperature' ? 'Temp' :
                           'pH'}
                          {sortConfig?.key === key && (
                            <span className="text-xs">{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
                          )}
                        </div>
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedReports.slice(0, 50).map((report) => (
                    <TableRow key={report.id}>
                      <TableCell className="font-medium">{report.pondId}</TableCell>
                      <TableCell>{report.doc}</TableCell>
                      <TableCell>{report.sizeG.toFixed(2)}</TableCell>
                      <TableCell>{report.adgGPerDay.toFixed(3)}</TableCell>
                      <TableCell>{report.foodAmount.toFixed(1)}</TableCell>
                      <TableCell>{report.numberOfFeed}</TableCell>
                      <TableCell className={report.mortalityKg > 0.6 ? 'text-destructive font-medium' : report.mortalityKg > 0.4 ? 'text-yellow-500' : ''}>
                        {report.mortalityKg.toFixed(2)}
                      </TableCell>
                      <TableCell>{report.dissolvedOxygen.toFixed(1)}</TableCell>
                      <TableCell>{report.temperature.toFixed(1)}</TableCell>
                      <TableCell>{report.pH.toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          </div>
        </CardContent>
      </Card>

      {/* Feed & Mortality Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            {language === 'en' ? 'Feed & Mortality Summary' : 'Tóm tắt Thức ăn & Hao hụt'}
          </CardTitle>
          <CardDescription>
            {language === 'en' ? 'Total Food = (Food Amount × Number of Feeds) - Mortality' : 'Tổng thức ăn = (Lượng thức ăn × Số lần cho ăn) - Hao hụt'}
          </CardDescription>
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
                  </TableRow>
                ))}
                <TableRow className="bg-muted/50 font-medium">
                  <TableCell>{language === 'en' ? 'Grand Total' : 'Tổng cộng'}</TableCell>
                  <TableCell className="text-right">{grandTotals.totalFood.toFixed(1)} kg</TableCell>
                  <TableCell className={`text-right ${grandTotals.totalMortality > 30 ? 'text-destructive' : ''}`}>
                    {grandTotals.totalMortality.toFixed(2)} kg
                  </TableCell>
                  <TableCell className="text-right">{grandTotals.totalBiomass.toFixed(1)} kg</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
