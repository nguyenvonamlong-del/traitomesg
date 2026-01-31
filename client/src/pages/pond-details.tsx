import { useState, useMemo } from 'react';
import { useRoute, Link } from 'wouter';
import { ArrowLeft, Waves, Thermometer, Droplets, Activity, TrendingUp, Calendar, Image, Video, ExternalLink, Eye, EyeOff, Stethoscope, Pill, Loader2, CheckCircle2, Copy, Share2, Sparkles } from 'lucide-react';
import { ShrimpIcon, FishNetIcon } from '@/components/custom-icons';
import { QRCodeSVG } from 'qrcode.react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useAuth } from '@/contexts/auth-context';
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useLanguage } from '@/contexts/language-context';
import { useAppData } from '@/contexts/app-data-context';
import { HarvestHistory } from '@/components/harvest-history';
import type { PondStatus } from '@shared/schema';

const CHART_COLORS = [
  'hsl(200, 85%, 45%)',
  'hsl(175, 70%, 40%)',
  'hsl(280, 60%, 55%)',
  'hsl(45, 90%, 55%)',
  'hsl(340, 75%, 55%)',
];

export default function PondDetailsPage() {
  const [match, params] = useRoute('/app/ponds/:pondId');
  const { t, language } = useLanguage();
  const { ponds, dailyReports, getLatestSensorReading, getPondReports, diagnoses, pondTransfers, diagnosisTypes, treatmentTypes, supplementTypes, harvests } = useAppData();
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  // Trending Analysis state
  const [selectedMetrics, setSelectedMetrics] = useState<string[]>(['sizeG', 'adgGPerDay']);
  const [selectedDiagnoses, setSelectedDiagnoses] = useState<string[]>([]);
  const [selectedTreatments, setSelectedTreatments] = useState<string[]>([]);
  const [selectedSupplements, setSelectedSupplements] = useState<string[]>([]);
  const [showDiagnoses, setShowDiagnoses] = useState(true);
  const [comparePonds, setComparePonds] = useState<string[]>([]);
  
  // Harvest modal state
  const [harvestModalOpen, setHarvestModalOpen] = useState(false);
  const [harvestType, setHarvestType] = useState<'PARTIAL' | 'COMPLETE'>('PARTIAL');
  const [harvestMethod, setHarvestMethod] = useState('');
  const [harvestAmount, setHarvestAmount] = useState('');
  const [harvestMortality, setHarvestMortality] = useState('');
  const [harvestNotes, setHarvestNotes] = useState('');
  const [harvestSuccessModalOpen, setHarvestSuccessModalOpen] = useState(false);
  const [createdHarvestPublicId, setCreatedHarvestPublicId] = useState<string | null>(null);
  
  // Date range state for Raw Data table
  type DateRangePreset = 'last7' | 'last30' | 'last90' | 'custom';
  const [rawDataDatePreset, setRawDataDatePreset] = useState<DateRangePreset>('last30');
  const [rawDataStartDate, setRawDataStartDate] = useState<string>('');
  const [rawDataEndDate, setRawDataEndDate] = useState<string>('');
  
  // Date range state for Summary table
  const [summaryDatePreset, setSummaryDatePreset] = useState<DateRangePreset>('last30');
  const [summaryStartDate, setSummaryStartDate] = useState<string>('');
  const [summaryEndDate, setSummaryEndDate] = useState<string>('');

  // Define pondId early for use in hooks (will be empty string if not matched)
  const pondId = params?.pondId || '';
  
  // Compute derived data (needed for hooks below)
  const pond = ponds.find((p) => p.pondId === pondId);
  const sensor = pondId ? getLatestSensorReading(pondId) : undefined;
  const reports = pondId ? getPondReports(pondId) : [];
  const pondDiagnoses = diagnoses.filter((d) => d.pondId === pondId);
  const transfers = pondTransfers.filter(
    (t) => t.sourcePondId === pondId || t.destinationPondId === pondId
  );
  
  // Get harvests for this pond
  const pondHarvests = harvests.filter((h) => h.pondId === pondId);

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

  // Filtered reports for Raw Data table with date range
  const rawDataDateRange = useMemo(() => getDateRange(rawDataDatePreset, rawDataStartDate, rawDataEndDate), 
    [rawDataDatePreset, rawDataStartDate, rawDataEndDate]);
  
  const rawDataFilteredReports = useMemo(() => {
    return reports.filter((r) => {
      const reportDate = r.date;
      const inDateRange = (!rawDataDateRange.start || reportDate >= rawDataDateRange.start) && 
                          (!rawDataDateRange.end || reportDate <= rawDataDateRange.end);
      return inDateRange;
    });
  }, [reports, rawDataDateRange]);

  // Create a map of harvests by date for easy lookup
  const harvestsByDate = useMemo(() => {
    const map = new Map<string, number>();
    pondHarvests.forEach((h) => {
      const harvestDate = h.harvestedAt.split('T')[0];
      map.set(harvestDate, (map.get(harvestDate) || 0) + h.amountKg);
    });
    return map;
  }, [pondHarvests]);

  // Filtered data for Summary table with date range
  const summaryDateRange = useMemo(() => getDateRange(summaryDatePreset, summaryStartDate, summaryEndDate), 
    [summaryDatePreset, summaryStartDate, summaryEndDate]);
  
  const summaryFilteredReports = useMemo(() => {
    return reports.filter((r) => {
      const reportDate = r.date;
      const inDateRange = (!summaryDateRange.start || reportDate >= summaryDateRange.start) && 
                          (!summaryDateRange.end || reportDate <= summaryDateRange.end);
      return inDateRange;
    });
  }, [reports, summaryDateRange]);

  const summaryFilteredHarvests = useMemo(() => {
    return pondHarvests.filter((h) => {
      const harvestDate = h.harvestedAt.split('T')[0];
      const inDateRange = (!summaryDateRange.start || harvestDate >= summaryDateRange.start) && 
                          (!summaryDateRange.end || harvestDate <= summaryDateRange.end);
      return inDateRange;
    });
  }, [pondHarvests, summaryDateRange]);

  // Calculate summary totals for this pond
  const pondSummaryTotals = useMemo(() => {
    const totalFood = summaryFilteredReports.reduce((sum, r) => sum + r.foodAmount * r.numberOfFeed, 0);
    const totalMortality = summaryFilteredReports.reduce((sum, r) => sum + r.mortalityKg, 0);
    const totalBiomass = totalFood - totalMortality;
    const totalHarvested = summaryFilteredHarvests.reduce((sum, h) => sum + h.amountKg, 0);
    return { totalFood, totalMortality, totalBiomass, totalHarvested };
  }, [summaryFilteredReports, summaryFilteredHarvests]);

  // Harvest mutation - must be before any early returns
  const harvestMutation = useMutation({
    mutationFn: async (data: { 
      pondId: string; 
      harvestType: 'PARTIAL' | 'COMPLETE'; 
      methodType: string; 
      amountKg: number; 
      mortalityKg: number; 
      notes?: string;
      dateRangeType: 'SINCE_LAST_HARVEST' | 'PAST_90_DAYS' | 'PAST_30_DAYS';
    }) => {
      const response = await apiRequest('POST', '/api/harvests', data);
      return response.json();
    },
    onSuccess: (data: { publicId?: string }) => {
      queryClient.invalidateQueries({ queryKey: ['/api/harvests'] });
      setHarvestModalOpen(false);
      setHarvestType('PARTIAL');
      setHarvestMethod('');
      setHarvestAmount('');
      setHarvestMortality('');
      setHarvestNotes('');
      
      // Show success modal with QR code if publicId is available
      if (data?.publicId) {
        setCreatedHarvestPublicId(data.publicId);
        setHarvestSuccessModalOpen(true);
      } else {
        toast({
          title: language === 'en' ? 'Harvest Recorded' : 'Đã ghi nhận thu hoạch',
          description: language === 'en' ? 'Harvest data has been saved successfully.' : 'Dữ liệu thu hoạch đã được lưu thành công.',
        });
      }
    },
    onError: (error: Error) => {
      toast({
        title: language === 'en' ? 'Error' : 'Lỗi',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Get all ponds with reports for comparison - hook must be before early returns
  const pondsWithReports = useMemo(() => {
    const pondIds = new Set(dailyReports.map((r) => r.pondId));
    return Array.from(pondIds).filter(id => id !== pondId).sort();
  }, [dailyReports, pondId]);

  // All selected ponds (current + comparison)
  const allSelectedPonds = useMemo(() => [pondId, ...comparePonds], [pondId, comparePonds]);

  // Filter reports for selected ponds
  const filteredReports = useMemo(() => {
    return dailyReports.filter((r) => allSelectedPonds.includes(r.pondId));
  }, [dailyReports, allSelectedPonds]);

  // Prepare chart data
  const chartData = useMemo(() => {
    const docMap = new Map<number, Record<string, number>>();

    filteredReports.forEach((report) => {
      if (!docMap.has(report.doc)) {
        docMap.set(report.doc, { doc: report.doc });
      }
      const entry = docMap.get(report.doc)!;
      
      const metrics = ['sizeG', 'adgGPerDay', 'foodAmount', 'mortalityKg', 'temperature', 'dissolvedOxygen', 'pH'];
      metrics.forEach((metric) => {
        if (selectedMetrics.includes(metric)) {
          const value = report[metric as keyof typeof report];
          if (typeof value === 'number') {
            entry[`${report.pondId}_${metric}`] = value;
          }
        }
      });
    });

    return Array.from(docMap.values()).sort((a, b) => a.doc - b.doc);
  }, [filteredReports, selectedMetrics]);

  // Get diagnosis events for reference lines
  const diagnosisEvents = useMemo(() => {
    const events: Array<{ doc: number; pondId: string; typeKey: string; severity: string }> = [];
    
    pondDiagnoses.forEach((d) => {
      if (selectedDiagnoses.includes(d.typeKey)) {
        events.push({
          doc: d.doc,
          pondId: d.pondId,
          typeKey: d.typeKey,
          severity: d.severity,
        });
      }
    });
    
    return events;
  }, [pondDiagnoses, selectedDiagnoses]);

  // Get diagnoses for selected ponds
  const relevantDiagnoses = useMemo(() => {
    return diagnoses.filter(
      (d) => allSelectedPonds.includes(d.pondId) && selectedDiagnoses.includes(d.typeKey)
    );
  }, [diagnoses, allSelectedPonds, selectedDiagnoses]);

  // Early returns AFTER all hooks
  if (!match || !pondId) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">{t('common.noData')}</p>
        <Button asChild className="mt-4">
          <Link href="/app/ponds">{language === 'en' ? 'Back to Ponds' : 'Quay lại Ao'}</Link>
        </Button>
      </div>
    );
  }

  if (!pond) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">{language === 'en' ? 'Pond not found' : 'Không tìm thấy ao'}</p>
        <Button asChild className="mt-4">
          <Link href="/app/ponds">{language === 'en' ? 'Back to Ponds' : 'Quay lại Ao'}</Link>
        </Button>
      </div>
    );
  }

  const getStatusColor = (status: PondStatus) => {
    switch (status) {
      case 'GOOD':
        return 'bg-green-500/10 text-green-600 border-green-500/30 dark:text-green-400';
      case 'WARNING':
        return 'bg-yellow-500/10 text-yellow-600 border-yellow-500/30 dark:text-yellow-400';
      case 'BAD':
        return 'bg-red-500/10 text-red-600 border-red-500/30 dark:text-red-400';
    }
  };

  const getStatusLabel = (status: PondStatus) => {
    switch (status) {
      case 'GOOD':
        return t('status.good');
      case 'WARNING':
        return t('status.warning');
      case 'BAD':
        return t('status.bad');
    }
  };

  const handleHarvestSubmit = () => {
    if (!harvestMethod || !harvestAmount) {
      toast({
        title: language === 'en' ? 'Missing Fields' : 'Thiếu thông tin',
        description: language === 'en' ? 'Please fill in all required fields.' : 'Vui lòng điền đầy đủ thông tin.',
        variant: 'destructive',
      });
      return;
    }
    harvestMutation.mutate({
      pondId,
      harvestType,
      methodType: harvestMethod,
      amountKg: parseFloat(harvestAmount) || 0,
      mortalityKg: parseFloat(harvestMortality) || 0,
      notes: harvestNotes || undefined,
      dateRangeType: 'SINCE_LAST_HARVEST', // Default to since last harvest
    });
  };

  // Metrics definition
  const metrics = [
    { key: 'sizeG', label: t('metrics.size') },
    { key: 'adgGPerDay', label: t('metrics.adg') },
    { key: 'foodAmount', label: t('metrics.feed') },
    { key: 'mortalityKg', label: t('metrics.mortality') },
    { key: 'temperature', label: t('metrics.temperature') },
    { key: 'dissolvedOxygen', label: t('metrics.dissolvedOxygen') },
    { key: 'pH', label: t('metrics.pH') },
  ];

  // Toggle functions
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

  const toggleComparePond = (id: string) => {
    setComparePonds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/app/ponds">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold" data-testid="text-pond-id">{pond.pondId}</h1>
            <Badge className={getStatusColor(pond.status)}>{getStatusLabel(pond.status)}</Badge>
          </div>
          <p className="text-muted-foreground">
            {t('ponds.zone')} {pond.groupZone} • {pond.shrimpType}
          </p>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            onClick={() => setHarvestModalOpen(true)}
            data-testid="button-harvest"
          >
            <FishNetIcon className="h-4 w-4 mr-2" />
            {language === 'en' ? 'Harvest' : 'Thu hoạch'}
          </Button>
          <Button asChild className="gradient-bg border-0">
            <Link href="/app/daily-report">
              {language === 'en' ? 'Add Report' : 'Thêm báo cáo'}
            </Link>
          </Button>
        </div>
      </div>

      {/* Harvest Modal */}
      <Dialog open={harvestModalOpen} onOpenChange={setHarvestModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{language === 'en' ? 'Record Harvest' : 'Ghi nhận thu hoạch'}</DialogTitle>
            <DialogDescription>
              {language === 'en' 
                ? `Record harvest data for pond ${pond.pondId}` 
                : `Ghi nhận dữ liệu thu hoạch cho ao ${pond.pondId}`}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>{language === 'en' ? 'Harvest Type' : 'Loại thu hoạch'}</Label>
              <Select value={harvestType} onValueChange={(v: 'PARTIAL' | 'COMPLETE') => setHarvestType(v)}>
                <SelectTrigger data-testid="select-harvest-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PARTIAL" data-testid="option-partial">
                    {language === 'en' ? 'Partial Harvest' : 'Thu hoạch một phần'}
                  </SelectItem>
                  <SelectItem value="COMPLETE" data-testid="option-complete">
                    {language === 'en' ? 'Complete Harvest' : 'Thu hoạch toàn bộ'}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label>{language === 'en' ? 'Method Type' : 'Phương pháp'}</Label>
              <Select value={harvestMethod} onValueChange={setHarvestMethod}>
                <SelectTrigger data-testid="select-harvest-method">
                  <SelectValue placeholder={language === 'en' ? 'Select method...' : 'Chọn phương pháp...'} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NET" data-testid="option-net">
                    {language === 'en' ? 'Net' : 'Lưới'}
                  </SelectItem>
                  <SelectItem value="DRAIN" data-testid="option-drain">
                    {language === 'en' ? 'Drain' : 'Xả nước'}
                  </SelectItem>
                  <SelectItem value="PUMP" data-testid="option-pump">
                    {language === 'en' ? 'Pump' : 'Bơm'}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label>{language === 'en' ? 'Amount (kg)' : 'Khối lượng (kg)'} *</Label>
              <Input
                type="number"
                step="0.1"
                min="0"
                value={harvestAmount}
                onChange={(e) => setHarvestAmount(e.target.value)}
                placeholder="0.0"
                data-testid="input-harvest-amount"
              />
            </div>
            
            <div className="space-y-2">
              <Label>{language === 'en' ? 'Mortality (kg)' : 'Hao hụt (kg)'}</Label>
              <Input
                type="number"
                step="0.1"
                min="0"
                value={harvestMortality}
                onChange={(e) => setHarvestMortality(e.target.value)}
                placeholder="0.0"
                data-testid="input-harvest-mortality"
              />
            </div>
            
            <div className="space-y-2">
              <Label>{language === 'en' ? 'Notes' : 'Ghi chú'}</Label>
              <Textarea
                value={harvestNotes}
                onChange={(e) => setHarvestNotes(e.target.value)}
                placeholder={language === 'en' ? 'Additional notes...' : 'Ghi chú thêm...'}
                rows={3}
                data-testid="textarea-harvest-notes"
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setHarvestModalOpen(false)}
              data-testid="button-cancel-harvest"
            >
              {language === 'en' ? 'Cancel' : 'Hủy'}
            </Button>
            <Button 
              onClick={handleHarvestSubmit}
              disabled={harvestMutation.isPending}
              data-testid="button-submit-harvest"
            >
              {harvestMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {language === 'en' ? 'Save Harvest' : 'Lưu thu hoạch'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Harvest Success Modal with QR Code */}
      <Dialog open={harvestSuccessModalOpen} onOpenChange={setHarvestSuccessModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader className="text-center">
            <div className="mx-auto mb-4">
              <CheckCircle2 className="h-12 w-12 text-green-500" />
            </div>
            <DialogTitle className="text-center">
              {language === 'en' ? 'Harvest Recorded Successfully!' : 'Đã ghi nhận thu hoạch thành công!'}
            </DialogTitle>
            <DialogDescription className="text-center">
              {language === 'en' 
                ? 'Scan the QR code or share the link to view the harvest summary.' 
                : 'Quét mã QR hoặc chia sẻ liên kết để xem tóm tắt thu hoạch.'}
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex flex-col items-center space-y-4 py-4">
            <div className="p-4 bg-white rounded-lg shadow-sm">
              <QRCodeSVG 
                value={`${window.location.origin}/harvest/${createdHarvestPublicId}`}
                size={180}
                level="M"
                includeMargin
              />
            </div>
            
            <div className="flex items-center gap-2 w-full">
              <Input 
                readOnly 
                value={`${window.location.origin}/harvest/${createdHarvestPublicId}`}
                className="text-sm"
                data-testid="input-public-harvest-url"
              />
              <Button 
                size="icon" 
                variant="outline"
                onClick={() => {
                  navigator.clipboard.writeText(`${window.location.origin}/harvest/${createdHarvestPublicId}`);
                  toast({
                    title: language === 'en' ? 'Copied!' : 'Đã sao chép!',
                    description: language === 'en' ? 'Link copied to clipboard.' : 'Liên kết đã được sao chép.',
                  });
                }}
                data-testid="button-copy-harvest-link"
              >
                <Copy className="h-4 w-4" />
              </Button>
            </div>
          </div>
          
          <DialogFooter className="flex gap-2 sm:gap-2">
            <Button
              variant="outline"
              onClick={() => setHarvestSuccessModalOpen(false)}
              data-testid="button-close-harvest-success"
            >
              {language === 'en' ? 'Close' : 'Đóng'}
            </Button>
            <Button
              onClick={() => {
                window.open(`/harvest/${createdHarvestPublicId}`, '_blank');
              }}
              data-testid="button-view-harvest-summary"
            >
              <ExternalLink className="h-4 w-4 mr-2" />
              {language === 'en' ? 'View Summary' : 'Xem tóm tắt'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Pond Info & Sensor Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
              <Waves className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">{t('ponds.size')}</p>
              <p className="text-xl font-bold">{pond.sizeM2} m²</p>
            </div>
          </CardContent>
        </Card>

        {sensor && (
          <>
            <Card>
              <CardContent className="p-4 flex items-center gap-4">
                <div className="h-12 w-12 rounded-lg bg-orange-500/10 flex items-center justify-center">
                  <Thermometer className="h-6 w-6 text-orange-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{t('metrics.temperature')}</p>
                  <p className="text-xl font-bold">{sensor.temperature.toFixed(1)}°C</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4 flex items-center gap-4">
                <div className="h-12 w-12 rounded-lg bg-blue-500/10 flex items-center justify-center">
                  <Droplets className="h-6 w-6 text-blue-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{t('metrics.dissolvedOxygen')}</p>
                  <p className="text-xl font-bold">{sensor.dissolvedOxygen.toFixed(1)} mg/L</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4 flex items-center gap-4">
                <div className="h-12 w-12 rounded-lg bg-green-500/10 flex items-center justify-center">
                  <Activity className="h-6 w-6 text-green-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{t('metrics.pH')}</p>
                  <p className="text-xl font-bold">{sensor.pH.toFixed(2)}</p>
                </div>
              </CardContent>
            </Card>
          </>
        )}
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
                {language === 'en' ? `360° view of ${pondId} - compare with other ponds` : `Góc nhìn 360° về ${pondId} - so sánh với ao khác`}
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
          {/* Selectors Row */}
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Compare Ponds Selection */}
            <div>
              <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                <Waves className="h-4 w-4" />
                {language === 'en' ? 'Compare with Ponds' : 'So sánh với ao'}
              </h4>
              <ScrollArea className="h-40 border rounded-lg p-3">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 pb-2 border-b">
                    <Checkbox checked disabled />
                    <label className="text-sm font-medium">{pondId} ({language === 'en' ? 'current' : 'hiện tại'})</label>
                  </div>
                  {pondsWithReports.map((id) => (
                    <div key={id} className="flex items-center gap-2">
                      <Checkbox
                        id={`compare-pond-${id}`}
                        checked={comparePonds.includes(id)}
                        onCheckedChange={() => toggleComparePond(id)}
                        data-testid={`checkbox-compare-pond-${id}`}
                      />
                      <label htmlFor={`compare-pond-${id}`} className="text-sm cursor-pointer">
                        {id}
                      </label>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>

            {/* Metrics Selection */}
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

          {/* Chart */}
          <div className="w-full">
            {chartData.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">{t('common.noData')}</div>
            ) : (
              <div className="h-80">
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
                    {allSelectedPonds.flatMap((id, pondIndex) =>
                      selectedMetrics.map((metric, metricIndex) => (
                        <Line
                          key={`${id}_${metric}`}
                          type="monotone"
                          dataKey={`${id}_${metric}`}
                          name={`${id} - ${metrics.find((m) => m.key === metric)?.label || metric}`}
                          stroke={CHART_COLORS[(pondIndex + metricIndex) % CHART_COLORS.length]}
                          strokeWidth={2}
                          dot={false}
                        />
                      ))
                    )}
                    {/* Diagnosis markers */}
                    {showDiagnoses && relevantDiagnoses.map((d) => (
                      <ReferenceLine
                        key={d.id}
                        x={d.doc}
                        stroke={d.severity === 'HIGH' ? 'hsl(0, 72%, 51%)' : d.severity === 'MEDIUM' ? 'hsl(45, 93%, 47%)' : 'hsl(200, 85%, 45%)'}
                        strokeDasharray="5 5"
                        strokeWidth={2}
                        label={{
                          value: d.severity === 'HIGH' ? '!' : d.severity === 'MEDIUM' ? '?' : 'i',
                          position: 'top',
                          fill: d.severity === 'HIGH' ? 'hsl(0, 72%, 51%)' : d.severity === 'MEDIUM' ? 'hsl(45, 93%, 47%)' : 'hsl(200, 85%, 45%)',
                          fontSize: 14,
                        }}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Diagnoses Legend */}
            {showDiagnoses && relevantDiagnoses.length > 0 && (
              <div className="mt-4 p-3 bg-muted/50 rounded-lg">
                <h5 className="text-sm font-medium mb-2 flex items-center gap-2">
                  <Stethoscope className="h-4 w-4" />
                  {language === 'en' ? 'Diagnosis Events' : 'Sự kiện chẩn đoán'}
                </h5>
                <div className="grid sm:grid-cols-2 gap-2">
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

            {/* Hint */}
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

      {/* Harvest History Section */}
      <HarvestHistory 
        pondId={pondId}
        showPondColumn={false}
        defaultOpen={true}
      />

      {/* Raw Data Table */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4">
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              {language === 'en' ? 'Raw Data' : 'Dữ liệu chi tiết'}
            </CardTitle>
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
                  data-testid="button-pond-raw-last7"
                >
                  {language === 'en' ? 'Last 7 days' : '7 ngày'}
                </Button>
                <Button 
                  size="sm" 
                  variant={rawDataDatePreset === 'last30' ? 'default' : 'outline'} 
                  onClick={() => setRawDataDatePreset('last30')}
                  data-testid="button-pond-raw-last30"
                >
                  {language === 'en' ? 'Last 30 days' : '30 ngày'}
                </Button>
                <Button 
                  size="sm" 
                  variant={rawDataDatePreset === 'last90' ? 'default' : 'outline'} 
                  onClick={() => setRawDataDatePreset('last90')}
                  data-testid="button-pond-raw-last90"
                >
                  {language === 'en' ? 'Last 90 days' : '90 ngày'}
                </Button>
                <Button 
                  size="sm" 
                  variant={rawDataDatePreset === 'custom' ? 'default' : 'outline'} 
                  onClick={() => setRawDataDatePreset('custom')}
                  data-testid="button-pond-raw-custom"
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
                    data-testid="input-pond-raw-start-date"
                  />
                  <span className="text-muted-foreground">-</span>
                  <Input
                    type="date"
                    value={rawDataEndDate}
                    onChange={(e) => setRawDataEndDate(e.target.value)}
                    className="h-8 w-32"
                    data-testid="input-pond-raw-end-date"
                  />
                </div>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="border rounded-lg overflow-hidden">
            <ScrollArea className="h-80">
              {rawDataFilteredReports.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">{t('common.noData')}</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{language === 'en' ? 'Date' : 'Ngày'}</TableHead>
                      <TableHead>DOC</TableHead>
                      <TableHead>Size</TableHead>
                      <TableHead>ADG</TableHead>
                      <TableHead>Feed</TableHead>
                      <TableHead>Feeds</TableHead>
                      <TableHead>Mortality</TableHead>
                      <TableHead>{language === 'en' ? 'Harvested' : 'Thu hoạch'}</TableHead>
                      <TableHead>DO</TableHead>
                      <TableHead>Temp</TableHead>
                      <TableHead>pH</TableHead>
                      <TableHead>{language === 'en' ? 'Treat.' : 'Đ.Trị'}</TableHead>
                      <TableHead>{language === 'en' ? 'Suppl.' : 'B.Sung'}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rawDataFilteredReports.slice().reverse().map((report) => {
                      const harvestedAmount = harvestsByDate.get(report.date) || 0;
                      return (
                        <TableRow key={report.id}>
                          <TableCell className="text-muted-foreground">{report.date}</TableCell>
                          <TableCell className="font-medium">{report.doc}</TableCell>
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
              )}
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
              <p className="text-sm text-muted-foreground mt-1">
                {language === 'en' ? 'Total Food = (Food Amount × Number of Feeds) - Mortality' : 'Tổng thức ăn = (Lượng thức ăn × Số lần cho ăn) - Hao hụt'}
              </p>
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
                  data-testid="button-pond-summary-last7"
                >
                  {language === 'en' ? 'Last 7 days' : '7 ngày'}
                </Button>
                <Button 
                  size="sm" 
                  variant={summaryDatePreset === 'last30' ? 'default' : 'outline'} 
                  onClick={() => setSummaryDatePreset('last30')}
                  data-testid="button-pond-summary-last30"
                >
                  {language === 'en' ? 'Last 30 days' : '30 ngày'}
                </Button>
                <Button 
                  size="sm" 
                  variant={summaryDatePreset === 'last90' ? 'default' : 'outline'} 
                  onClick={() => setSummaryDatePreset('last90')}
                  data-testid="button-pond-summary-last90"
                >
                  {language === 'en' ? 'Last 90 days' : '90 ngày'}
                </Button>
                <Button 
                  size="sm" 
                  variant={summaryDatePreset === 'custom' ? 'default' : 'outline'} 
                  onClick={() => setSummaryDatePreset('custom')}
                  data-testid="button-pond-summary-custom"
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
                    data-testid="input-pond-summary-start-date"
                  />
                  <span className="text-muted-foreground">-</span>
                  <Input
                    type="date"
                    value={summaryEndDate}
                    onChange={(e) => setSummaryEndDate(e.target.value)}
                    className="h-8 w-32"
                    data-testid="input-pond-summary-end-date"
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
                  <TableHead>{language === 'en' ? 'Total Food Fed' : 'Tổng thức ăn'}</TableHead>
                  <TableHead>{language === 'en' ? 'Total Mortality' : 'Tổng hao hụt'}</TableHead>
                  <TableHead>{language === 'en' ? 'Net Biomass' : 'Sinh khối ròng'}</TableHead>
                  <TableHead>{language === 'en' ? 'Total Harvested' : 'Tổng thu hoạch'}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell>{pondSummaryTotals.totalFood.toFixed(1)} kg</TableCell>
                  <TableCell className={pondSummaryTotals.totalMortality > 10 ? 'text-destructive font-medium' : ''}>
                    {pondSummaryTotals.totalMortality.toFixed(2)} kg
                  </TableCell>
                  <TableCell>{pondSummaryTotals.totalBiomass.toFixed(1)} kg</TableCell>
                  <TableCell>
                    {pondSummaryTotals.totalHarvested > 0 ? (
                      <Badge variant="secondary" className="text-xs">
                        <ShrimpIcon className="h-3 w-3 mr-1" />
                        {pondSummaryTotals.totalHarvested.toFixed(1)} kg
                      </Badge>
                    ) : '-'}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Diagnoses History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Stethoscope className="h-5 w-5" />
            {language === 'en' ? 'Diagnoses History' : 'Lịch sử chẩn đoán'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-64">
            {pondDiagnoses.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                {language === 'en' ? 'No diagnoses recorded' : 'Không có chẩn đoán'}
              </div>
            ) : (
              <div className="space-y-3">
                {pondDiagnoses.map((diag) => (
                  <div
                    key={diag.id}
                    className="p-3 rounded-lg border bg-card"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium">{diag.typeName}</span>
                      <Badge
                        variant={
                          diag.severity === 'HIGH' ? 'destructive' :
                          diag.severity === 'MEDIUM' ? 'secondary' : 'outline'
                        }
                      >
                        {diag.severity}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {language === 'en' ? diag.description : diag.descriptionVi}
                    </p>
                    <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                      <span>DOC {diag.doc}</span>
                      <span>{new Date(diag.diagnosedAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Transfer History */}
      {transfers.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>{language === 'en' ? 'Transfer History' : 'Lịch sử chuyển'}</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{language === 'en' ? 'From' : 'Từ'}</TableHead>
                  <TableHead>{language === 'en' ? 'To' : 'Đến'}</TableHead>
                  <TableHead>{language === 'en' ? 'Biomass' : 'Sinh khối'}</TableHead>
                  <TableHead>{language === 'en' ? 'Mortality' : 'Hao hụt'}</TableHead>
                  <TableHead>{language === 'en' ? 'Date' : 'Ngày'}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transfers.map((transfer) => (
                  <TableRow key={transfer.id}>
                    <TableCell className="font-medium">{transfer.sourcePondId}</TableCell>
                    <TableCell>{transfer.destinationPondId}</TableCell>
                    <TableCell>{transfer.biomassKg.toFixed(1)} kg</TableCell>
                    <TableCell className={transfer.mortalityKg > 0 ? 'text-destructive' : ''}>
                      {transfer.mortalityKg.toFixed(2)} kg
                    </TableCell>
                    <TableCell>{new Date(transfer.transferredAt).toLocaleDateString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Photos & Videos */}
      {(() => {
        const allAttachments = reports.flatMap((report) =>
          (report.attachments || []).map((attachment) => ({
            ...attachment,
            reportDate: report.date,
            submittedBy: report.submittedBy,
            submittedAt: report.submittedAt,
            doc: report.doc,
          }))
        ).sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());

        if (allAttachments.length === 0) {
          return (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2" data-testid="title-media-section">
                  <Image className="h-5 w-5" />
                  {language === 'en' ? 'Photos & Videos' : 'Hình ảnh & Video'}
                </CardTitle>
                <CardDescription data-testid="text-media-description">
                  {language === 'en' 
                    ? 'All media uploaded for this pond from daily reports'
                    : 'Tất cả hình ảnh và video đã tải lên từ báo cáo hàng ngày'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground text-center py-8" data-testid="text-media-empty">
                  {language === 'en' 
                    ? 'No photos or videos have been uploaded for this pond yet.'
                    : 'Chưa có hình ảnh hoặc video nào được tải lên cho ao này.'}
                </p>
              </CardContent>
            </Card>
          );
        }

        return (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2" data-testid="title-media-section">
                <Image className="h-5 w-5" />
                {language === 'en' ? 'Photos & Videos' : 'Hình ảnh & Video'}
                <Badge variant="secondary" className="ml-2" data-testid="badge-media-count">{allAttachments.length}</Badge>
              </CardTitle>
              <CardDescription data-testid="text-media-description">
                {language === 'en' 
                  ? 'All media uploaded for this pond from daily reports'
                  : 'Tất cả hình ảnh và video đã tải lên từ báo cáo hàng ngày'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {allAttachments.map((attachment, index) => (
                  <div 
                    key={`${attachment.url}-${index}`}
                    className="border rounded-md overflow-hidden bg-muted/30"
                    data-testid={`attachment-item-${index}`}
                  >
                    <div className="aspect-video relative bg-muted flex items-center justify-center">
                      {attachment.type === 'image' ? (
                        <img 
                          src={attachment.url} 
                          alt={attachment.name}
                          className="w-full h-full object-cover"
                          data-testid={`img-attachment-thumbnail-${index}`}
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                            e.currentTarget.nextElementSibling?.classList.remove('hidden');
                          }}
                        />
                      ) : (
                        <video 
                          src={attachment.url}
                          className="w-full h-full object-cover"
                          controls={false}
                          muted
                          data-testid={`video-attachment-thumbnail-${index}`}
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                            e.currentTarget.nextElementSibling?.classList.remove('hidden');
                          }}
                        />
                      )}
                      <div className="hidden absolute inset-0 flex items-center justify-center bg-muted">
                        {attachment.type === 'image' ? (
                          <Image className="h-12 w-12 text-muted-foreground" />
                        ) : (
                          <Video className="h-12 w-12 text-muted-foreground" />
                        )}
                      </div>
                      <div className="absolute top-2 left-2">
                        <Badge variant="secondary" className="text-xs" data-testid={`badge-attachment-type-${index}`}>
                          {attachment.type === 'image' ? (
                            <><Image className="h-3 w-3 mr-1" /> {language === 'en' ? 'Photo' : 'Ảnh'}</>
                          ) : (
                            <><Video className="h-3 w-3 mr-1" /> Video</>
                          )}
                        </Badge>
                      </div>
                      <a 
                        href={attachment.url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="absolute top-2 right-2"
                        data-testid={`link-attachment-external-${index}`}
                      >
                        <Button variant="secondary" size="icon" data-testid={`button-attachment-external-${index}`}>
                          <ExternalLink className="h-4 w-4" />
                        </Button>
                      </a>
                    </div>
                    <div className="p-3 space-y-1">
                      <p className="font-medium text-sm truncate" title={attachment.name} data-testid={`text-attachment-name-${index}`}>
                        {attachment.name}
                      </p>
                      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span data-testid={`text-attachment-doc-${index}`}>DOC {attachment.doc}</span>
                        <span data-testid={`text-attachment-date-${index}`}>{new Date(attachment.submittedAt).toLocaleDateString()}</span>
                      </div>
                      <p className="text-xs text-muted-foreground" data-testid={`text-attachment-owner-${index}`}>
                        {language === 'en' ? 'By' : 'Bởi'}: {attachment.submittedBy}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        );
      })()}
    </div>
  );
}
