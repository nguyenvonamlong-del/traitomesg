import { useState, useMemo } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { Waves, Activity, Stethoscope, Pill, Eye, EyeOff, Calendar } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { LazyChart } from '@/components/lazy-chart';
import { useLanguage } from '@/contexts/language-context';
import { useAppData } from '@/contexts/app-data-context';

const CHART_COLORS = [
  'hsl(var(--chart-1))',
  'hsl(var(--chart-2))',
  'hsl(var(--chart-3))',
  'hsl(var(--chart-4))',
  'hsl(var(--chart-5))',
  'hsl(210, 70%, 50%)',
  'hsl(280, 60%, 55%)',
  'hsl(30, 80%, 50%)',
];

interface TrendingAnalysisChartProps {
  defaultSelectedPonds?: string[];
  lockedPonds?: string[];
  singlePondMode?: boolean;
  title?: string;
  description?: string;
}

function getDateRange(preset: string, startDate: string, endDate: string) {
  const today = new Date().toISOString().split('T')[0];
  switch (preset) {
    case 'last7':
      return {
        start: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        end: today,
      };
    case 'last30':
      return {
        start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        end: today,
      };
    case 'last90':
      return {
        start: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        end: today,
      };
    case 'custom':
      return { start: startDate, end: endDate };
    default:
      return { start: '', end: '' };
  }
}

export function TrendingAnalysisChart({
  defaultSelectedPonds,
  lockedPonds = [],
  singlePondMode = false,
  title,
  description,
}: TrendingAnalysisChartProps) {
  const { t, language } = useLanguage();
  const { dailyReports, harvests, diagnoses, diagnosisTypes, treatmentTypes, supplementTypes } = useAppData();

  // Get all pond IDs from daily reports
  const pondIds = useMemo(() => {
    const ids = new Set(dailyReports.map(r => r.pondId));
    return Array.from(ids).sort();
  }, [dailyReports]);

  const [selectedPonds, setSelectedPonds] = useState<string[]>(
    defaultSelectedPonds ? defaultSelectedPonds : (lockedPonds.length > 0 ? lockedPonds : (pondIds.length > 0 ? [pondIds[0]] : []))
  );
  const [selectedMetrics, setSelectedMetrics] = useState<string[]>(['sizeG', 'temperature']);
  const [selectedDiagnoses, setSelectedDiagnoses] = useState<string[]>([]);
  const [selectedTreatments, setSelectedTreatments] = useState<string[]>([]);
  const [selectedSupplements, setSelectedSupplements] = useState<string[]>([]);
  const [showDiagnoses, setShowDiagnoses] = useState(true);
  const [datePreset, setDatePreset] = useState<'all' | 'last7' | 'last30' | 'last90' | 'custom'>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const metrics = [
    { key: 'sizeG', label: t('metrics.size') },
    { key: 'adgGPerDay', label: t('metrics.adg') },
    { key: 'foodAmount', label: t('metrics.feed') },
    { key: 'mortalityKg', label: t('metrics.mortality') },
    { key: 'harvestedAmount', label: language === 'en' ? 'Harvested Amount' : 'Sản lượng thu hoạch' },
    { key: 'temperature', label: t('metrics.temperature') },
    { key: 'dissolvedOxygen', label: t('metrics.dissolvedOxygen') },
    { key: 'pH', label: t('metrics.pH') },
  ];

  const togglePond = (pondId: string) => {
    if (lockedPonds.includes(pondId)) return;
    setSelectedPonds((prev) =>
      prev.includes(pondId) ? prev.filter((p) => p !== pondId) : [...prev, pondId]
    );
  };

  const toggleMetric = (metric: string) => {
    setSelectedMetrics((prev) =>
      prev.includes(metric) ? prev.filter((m) => m !== metric) : [...prev, metric]
    );
  };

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

  const harvestsByPondDate = useMemo(() => {
    const map = new Map<string, number>();
    harvests.forEach((h) => {
      const key = `${h.pondId}_${h.harvestedAt.split('T')[0]}`;
      map.set(key, (map.get(key) || 0) + h.amountKg);
    });
    return map;
  }, [harvests]);

  const dateRange = useMemo(
    () => getDateRange(datePreset, startDate, endDate),
    [datePreset, startDate, endDate]
  );

  const filteredReports = useMemo(() => {
    return dailyReports.filter((r) => {
      const reportDate = r.date;
      const inDateRange =
        (!dateRange.start || reportDate >= dateRange.start) &&
        (!dateRange.end || reportDate <= dateRange.end);
      return selectedPonds.includes(r.pondId) && inDateRange;
    });
  }, [dailyReports, dateRange, selectedPonds]);

  const chartData = useMemo(() => {
    const docMap = new Map<number, Record<string, number>>();

    filteredReports.forEach((report) => {
      if (!docMap.has(report.doc)) {
        docMap.set(report.doc, { doc: report.doc });
      }
      const entry = docMap.get(report.doc)!;

      selectedMetrics.forEach((metric) => {
        if (metric === 'harvestedAmount') {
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

      if (selectedTreatments.length > 0) {
        const treatments = (report as any).treatments as Array<{ typeKey: string; dosage?: number }> || [];
        selectedTreatments.forEach((treatKey) => {
          const match = treatments.find((t) => t.typeKey === treatKey);
          if (match && match.dosage) {
            entry[`${report.pondId}_treat_${treatKey}`] = match.dosage;
          }
        });
      }

      if (selectedSupplements.length > 0) {
        const supplements = (report as any).supplements as Array<{ typeKey: string; dosage?: number }> || [];
        selectedSupplements.forEach((suppKey) => {
          const match = supplements.find((s) => s.typeKey === suppKey);
          if (match && match.dosage) {
            entry[`${report.pondId}_supp_${suppKey}`] = match.dosage;
          }
        });
      }
    });

    return Array.from(docMap.values()).sort((a, b) => a.doc - b.doc);
  }, [filteredReports, selectedMetrics, selectedTreatments, selectedSupplements, harvestsByPondDate]);

  const relevantDiagnoses = useMemo(() => {
    if (selectedDiagnoses.length === 0) return [];
    return diagnoses
      .filter(
        (d) => selectedPonds.includes(d.pondId) && selectedDiagnoses.includes(d.typeKey)
      )
      .map((d) => ({
        ...d,
        doc: d.doc,
        severity: d.severity,
      }));
  }, [diagnoses, selectedPonds, selectedDiagnoses]);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4 pb-2">
        <div>
          <CardTitle className="text-lg">{title || t('dashboard.trendingAnalysis')}</CardTitle>
          {description && <p className="text-sm text-muted-foreground mt-1">{description}</p>}
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowDiagnoses(!showDiagnoses)}
          className="text-xs"
          data-testid="button-toggle-diagnoses"
        >
          {showDiagnoses ? (
            <>
              <EyeOff className="h-3 w-3 mr-1" />
              {language === 'en' ? 'Hide Events' : 'Ẩn sự kiện'}
            </>
          ) : (
            <>
              <Eye className="h-3 w-3 mr-1" />
              {language === 'en' ? 'Show Events' : 'Hiện sự kiện'}
            </>
          )}
        </Button>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className={`grid gap-4 ${singlePondMode ? 'md:grid-cols-3' : 'md:grid-cols-2 lg:grid-cols-4'}`}>
          {!singlePondMode && (
            <div>
              <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                <Waves className="h-4 w-4" />
                {lockedPonds.length > 0 ? (language === 'en' ? 'Compare with Ponds' : 'So sánh với ao') : t('dashboard.selectPonds')}
              </h4>
              <ScrollArea className="h-40 border rounded-lg p-3">
                <div className="space-y-2">
                  {lockedPonds.length > 0 && lockedPonds.map((id) => (
                    <div key={id} className="flex items-center gap-2 pb-2 border-b">
                      <Checkbox checked disabled />
                      <label className="text-sm font-medium">{id} ({language === 'en' ? 'current' : 'hiện tại'})</label>
                    </div>
                  ))}
                  {pondIds.filter(id => !lockedPonds.includes(id)).map((pondId) => (
                    <div key={pondId} className="flex items-center gap-2">
                      <Checkbox
                        id={`trend-pond-${pondId}`}
                        checked={selectedPonds.includes(pondId)}
                        onCheckedChange={() => togglePond(pondId)}
                        data-testid={`checkbox-trend-pond-${pondId}`}
                      />
                      <label htmlFor={`trend-pond-${pondId}`} className="text-sm cursor-pointer">
                        {pondId}
                      </label>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
          )}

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
                      id={`trend-metric-${metric.key}`}
                      checked={selectedMetrics.includes(metric.key)}
                      onCheckedChange={() => toggleMetric(metric.key)}
                      data-testid={`checkbox-trend-metric-${metric.key}`}
                    />
                    <label htmlFor={`trend-metric-${metric.key}`} className="text-sm cursor-pointer">
                      {metric.label}
                    </label>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>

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
                      id={`trend-diag-${type.key}`}
                      checked={selectedDiagnoses.includes(type.key)}
                      onCheckedChange={() => toggleDiagnosis(type.key)}
                      data-testid={`checkbox-trend-diagnosis-${type.key}`}
                    />
                    <label htmlFor={`trend-diag-${type.key}`} className="text-sm cursor-pointer">
                      {language === 'en' ? type.nameEn : type.nameVi}
                    </label>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>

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
                      id={`trend-treat-${type.key}`}
                      checked={selectedTreatments.includes(type.key)}
                      onCheckedChange={() => toggleTreatment(type.key)}
                      data-testid={`checkbox-trend-treatment-${type.key}`}
                    />
                    <label htmlFor={`trend-treat-${type.key}`} className="text-sm cursor-pointer">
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
                      id={`trend-supp-${type.key}`}
                      checked={selectedSupplements.includes(type.key)}
                      onCheckedChange={() => toggleSupplement(type.key)}
                      data-testid={`checkbox-trend-supplement-${type.key}`}
                    />
                    <label htmlFor={`trend-supp-${type.key}`} className="text-sm cursor-pointer">
                      {language === 'en' ? type.nameEn : type.nameVi}
                    </label>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">
              {language === 'en' ? 'Date Range:' : 'Khoảng thời gian:'}
            </span>
            <div className="flex gap-1">
              <Badge
                variant={datePreset === 'all' ? 'default' : 'outline'}
                className="cursor-pointer"
                onClick={() => setDatePreset('all')}
                data-testid="badge-trend-all"
              >
                {language === 'en' ? 'All' : 'Tất cả'}
              </Badge>
              {(['last7', 'last30', 'last90'] as const).map((preset) => (
                <Badge
                  key={preset}
                  variant={datePreset === preset ? 'default' : 'outline'}
                  className="cursor-pointer"
                  onClick={() => setDatePreset(preset)}
                  data-testid={`badge-trend-${preset}`}
                >
                  {preset === 'last7'
                    ? language === 'en'
                      ? 'Last 7 Days'
                      : '7 ngày'
                    : preset === 'last30'
                    ? language === 'en'
                      ? 'Last 30 Days'
                      : '30 ngày'
                    : language === 'en'
                    ? 'Last 90 Days'
                    : '90 ngày'}
                </Badge>
              ))}
              <Badge
                variant={datePreset === 'custom' ? 'default' : 'outline'}
                className="cursor-pointer"
                onClick={() => setDatePreset('custom')}
                data-testid="badge-trend-custom"
              >
                {language === 'en' ? 'Custom' : 'Tùy chọn'}
              </Badge>
            </div>
          </div>
          {datePreset === 'custom' && (
            <div className="flex items-center gap-2">
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-36"
                data-testid="input-trend-start-date"
              />
              <span className="text-sm text-muted-foreground">-</span>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-36"
                data-testid="input-trend-end-date"
              />
            </div>
          )}
        </div>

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
                {selectedPonds.flatMap((pondId, pondIndex) => {
                  let lineIndex = 0;
                  const lines = [];
                  for (const metric of selectedMetrics) {
                    lines.push(
                      <Line
                        key={`${pondId}_${metric}`}
                        type="monotone"
                        dataKey={`${pondId}_${metric}`}
                        name={`${pondId} - ${metrics.find((m) => m.key === metric)?.label || metric}`}
                        stroke={CHART_COLORS[(pondIndex + lineIndex) % CHART_COLORS.length]}
                        strokeWidth={2}
                        dot={false}
                      />
                    );
                    lineIndex++;
                  }
                  for (const treatKey of selectedTreatments) {
                    const treatType = treatmentTypes.find((t) => t.key === treatKey);
                    const label = treatType ? (language === 'en' ? treatType.nameEn : treatType.nameVi) : treatKey;
                    lines.push(
                      <Line
                        key={`${pondId}_treat_${treatKey}`}
                        type="monotone"
                        dataKey={`${pondId}_treat_${treatKey}`}
                        name={`${pondId} - ${label}`}
                        stroke={CHART_COLORS[(pondIndex + lineIndex) % CHART_COLORS.length]}
                        strokeWidth={2}
                        strokeDasharray="6 3"
                        dot={false}
                      />
                    );
                    lineIndex++;
                  }
                  for (const suppKey of selectedSupplements) {
                    const suppType = supplementTypes.find((s) => s.key === suppKey);
                    const label = suppType ? (language === 'en' ? suppType.nameEn : suppType.nameVi) : suppKey;
                    lines.push(
                      <Line
                        key={`${pondId}_supp_${suppKey}`}
                        type="monotone"
                        dataKey={`${pondId}_supp_${suppKey}`}
                        name={`${pondId} - ${label}`}
                        stroke={CHART_COLORS[(pondIndex + lineIndex) % CHART_COLORS.length]}
                        strokeWidth={2}
                        strokeDasharray="3 3"
                        dot={false}
                      />
                    );
                    lineIndex++;
                  }
                  return lines;
                })}
                {showDiagnoses &&
                  relevantDiagnoses.map((d) => (
                    <ReferenceLine
                      key={d.id}
                      x={d.doc}
                      stroke={
                        d.severity === 'HIGH'
                          ? 'hsl(0, 72%, 51%)'
                          : d.severity === 'MEDIUM'
                          ? 'hsl(45, 93%, 47%)'
                          : 'hsl(200, 85%, 45%)'
                      }
                      strokeDasharray="5 5"
                      strokeWidth={2}
                      label={{
                        value: '⚠',
                        position: 'top',
                        fill:
                          d.severity === 'HIGH'
                            ? 'hsl(0, 72%, 51%)'
                            : d.severity === 'MEDIUM'
                            ? 'hsl(45, 93%, 47%)'
                            : 'hsl(200, 85%, 45%)',
                        fontSize: 16,
                      }}
                    />
                  ))}
              </LineChart>
            </ResponsiveContainer>
          </LazyChart>
        </div>

        {showDiagnoses && relevantDiagnoses.length > 0 && (
          <div className="mt-4 p-3 bg-muted/50 rounded-lg">
            <h5 className="text-sm font-medium mb-2 flex items-center gap-2">
              <Stethoscope className="h-4 w-4" />
              {language === 'en'
                ? 'Diagnosis Events (shown as markers)'
                : 'Sự kiện chẩn đoán (hiển thị trên biểu đồ)'}
            </h5>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {relevantDiagnoses.map((d) => {
                const diagType = diagnosisTypes.find((t) => t.key === d.typeKey);
                return (
                  <div
                    key={d.id}
                    className="flex items-center gap-2 text-xs p-2 rounded bg-background"
                  >
                    <Badge
                      variant={
                        d.severity === 'HIGH'
                          ? 'destructive'
                          : d.severity === 'MEDIUM'
                          ? 'secondary'
                          : 'outline'
                      }
                      className="text-xs"
                    >
                      {d.severity}
                    </Badge>
                    <span>
                      {d.pondId} - DOC {d.doc}:{' '}
                      {language === 'en' ? diagType?.nameEn : diagType?.nameVi}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
