import { useState, useMemo } from 'react';
import { useRoute, Link } from 'wouter';
import { ArrowLeft, Waves, Thermometer, Droplets, TrendingUp, Calendar, Image, Video, ExternalLink, Loader2, CheckCircle2, Copy, Share2, Stethoscope, Sparkles, Pill, Activity } from 'lucide-react';
import { ShrimpIcon, FishNetIcon } from '@/components/custom-icons';
import { QRCodeSVG } from 'qrcode.react';
import { TrendingAnalysisChart } from '@/components/trending-analysis-chart';
import { RawDataTable } from '@/components/raw-data-table';
import { FeedMortalitySummary } from '@/components/feed-mortality-summary';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useAuth } from '@/contexts/auth-context';
import { useLanguage } from '@/contexts/language-context';
import { useAppData } from '@/contexts/app-data-context';
import { HarvestHistory } from '@/components/harvest-history';
import type { PondStatus } from '@shared/schema';

export default function PondDetailsPage() {
  const [match, params] = useRoute('/app/ponds/:pondId');
  const { t, language } = useLanguage();
  const { ponds, dailyReports, getLatestSensorReading, getPondReports, diagnoses, pondTransfers, diagnosisTypes, treatmentTypes, supplementTypes, harvests } = useAppData();
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  // Harvest modal state
  const [harvestModalOpen, setHarvestModalOpen] = useState(false);
  const [harvestType, setHarvestType] = useState<'PARTIAL' | 'COMPLETE'>('PARTIAL');
  const [harvestMethod, setHarvestMethod] = useState('');
  const [harvestAmount, setHarvestAmount] = useState('');
  const [harvestMortality, setHarvestMortality] = useState('');
  const [harvestNotes, setHarvestNotes] = useState('');
  const [harvestSuccessModalOpen, setHarvestSuccessModalOpen] = useState(false);
  const [createdHarvestPublicId, setCreatedHarvestPublicId] = useState<string | null>(null);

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
            {pond.stockingCount ? ` • ${language === 'en' ? (pond.isOriginalStock !== false ? 'Stocked' : 'Received') : (pond.isOriginalStock !== false ? 'Thả' : 'Nhận')}: ${pond.stockingCount.toLocaleString()}` : ''}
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
      {(() => {
        const latestReport = reports.length > 0 ? reports.reduce((a, b) => a.doc > b.doc ? a : b) : null;
        const temp = sensor?.temperature ?? latestReport?.temperature ?? null;
        const doVal = sensor?.dissolvedOxygen ?? latestReport?.dissolvedOxygen ?? null;
        const phVal = sensor?.pH ?? latestReport?.pH ?? null;
        const latestDOC = latestReport?.doc ?? null;
        const latestSize = latestReport?.sizeG ?? null;
        return (
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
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

            <Card>
              <CardContent className="p-4 flex items-center gap-4">
                <div className="h-12 w-12 rounded-lg bg-violet-500/10 flex items-center justify-center">
                  <Calendar className="h-6 w-6 text-violet-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">DOC</p>
                  <p className="text-xl font-bold">{latestDOC !== null ? latestDOC : '-'}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4 flex items-center gap-4">
                <div className="h-12 w-12 rounded-lg bg-orange-500/10 flex items-center justify-center">
                  <Thermometer className="h-6 w-6 text-orange-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{t('metrics.temperature')}</p>
                  <p className="text-xl font-bold">{temp !== null && temp > 0 ? `${temp.toFixed(1)}°C` : '-'}</p>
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
                  <p className="text-xl font-bold">{doVal !== null && doVal > 0 ? `${doVal.toFixed(1)} mg/L` : '-'}</p>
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
                  <p className="text-xl font-bold">{phVal !== null && phVal > 0 ? phVal.toFixed(2) : '-'}</p>
                </div>
              </CardContent>
            </Card>
          </div>
        );
      })()}

      {/* Trending Analysis - Using shared component */}
      <TrendingAnalysisChart
        lockedPonds={[pondId]}
        title={t('dashboard.trendingAnalysis')}
        description={language === 'en' ? `360° view of ${pondId} - compare with other ponds` : `Góc nhìn 360° về ${pondId} - so sánh với ao khác`}
      />

      {/* Harvest History Section */}
      <HarvestHistory 
        pondId={pondId}
        showPondColumn={false}
        defaultOpen={true}
      />

      {/* Transfer History */}
      {transfers.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              {language === 'en' ? 'Transfer History' : 'Lịch sử chuyển ao'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{language === 'en' ? 'Date' : 'Ngày'}</TableHead>
                    <TableHead>{language === 'en' ? 'From' : 'Từ ao'}</TableHead>
                    <TableHead>{language === 'en' ? 'To' : 'Đến ao'}</TableHead>
                    <TableHead className="text-right">{language === 'en' ? 'Biomass (kg)' : 'Sinh khối (kg)'}</TableHead>
                    <TableHead className="text-right">{language === 'en' ? 'Size (g)' : 'Kích thước (g)'}</TableHead>
                    <TableHead className="text-right">{language === 'en' ? 'Count' : 'Số lượng'}</TableHead>
                    <TableHead>{language === 'en' ? 'Notes' : 'Ghi chú'}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transfers
                    .sort((a, b) => new Date(b.transferredAt).getTime() - new Date(a.transferredAt).getTime())
                    .map((transfer) => (
                    <TableRow key={transfer.id} data-testid={`row-transfer-${transfer.id}`}>
                      <TableCell className="text-muted-foreground">{transfer.transferredAt.split('T')[0]}</TableCell>
                      <TableCell>
                        <Badge variant={transfer.sourcePondId === pondId ? 'default' : 'outline'}>
                          {transfer.sourcePondId}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={transfer.destinationPondId === pondId ? 'default' : 'outline'}>
                          {transfer.destinationPondId}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-medium">{transfer.biomassKg > 0 ? transfer.biomassKg.toFixed(1) : '-'}</TableCell>
                      <TableCell className="text-right">{transfer.shrimpSizeG ? `${transfer.shrimpSizeG.toFixed(1)}g` : '-'}</TableCell>
                      <TableCell className="text-right">{transfer.shrimpCount ? transfer.shrimpCount.toLocaleString() : '-'}</TableCell>
                      <TableCell className="text-sm text-muted-foreground max-w-48 truncate">{transfer.notes || '-'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Raw Data Table - Using shared component */}
      <RawDataTable 
        pondId={pondId}
        idPrefix="pond"
      />

      {/* Feed, Mortality, Biomass, & Harvested Summary - Using shared component */}
      <FeedMortalitySummary 
        pondId={pondId}
        idPrefix="pond"
      />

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
