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
  const { t, language, text } = useLanguage();
  const { ponds, dailyReports, getLatestSensorReading, getPondReports, diagnoses, pondTransfers, diagnosisTypes, treatmentTypes, supplementTypes, harvests } = useAppData();
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  // Pond info edit modal state
  const [pondInfoModalOpen, setPondInfoModalOpen] = useState(false);
  const [editGeneticLine, setEditGeneticLine] = useState('');
  const [editHatchery, setEditHatchery] = useState('');
  const [editPostLarvaStage, setEditPostLarvaStage] = useState('');
  const [editPostLarvaAge, setEditPostLarvaAge] = useState('');
  const [editFarmSource, setEditFarmSource] = useState('');
  const [editHarvestCategory, setEditHarvestCategory] = useState('');

  // Harvest modal state
  const [harvestModalOpen, setHarvestModalOpen] = useState(false);
  const [harvestType, setHarvestType] = useState<'PARTIAL' | 'COMPLETE'>('PARTIAL');
  const [harvestMethod, setHarvestMethod] = useState('');
  const [harvestAmount, setHarvestAmount] = useState('');
  const [harvestMortality, setHarvestMortality] = useState('');
  const [harvestShrimpSize, setHarvestShrimpSize] = useState('');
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
      shrimpSizeG?: number;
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
      setHarvestShrimpSize('');
      setHarvestNotes('');
      
      // Show success modal with QR code if publicId is available
      if (data?.publicId) {
        setCreatedHarvestPublicId(data.publicId);
        setHarvestSuccessModalOpen(true);
      } else {
        toast({
          title: text('Harvest Recorded', 'Đã ghi nhận thu hoạch'),
          description: text('Harvest data has been saved successfully.', 'Dữ liệu thu hoạch đã được lưu thành công.'),
        });
      }
    },
    onError: (error: Error) => {
      toast({
        title: text('Error', 'Lỗi'),
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const pondInfoMutation = useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const response = await apiRequest('PATCH', `/api/ponds/${pondId}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/ponds'] });
      setPondInfoModalOpen(false);
      toast({
        title: text('Pond Info Updated', 'Đã cập nhật thông tin ao'),
        description: text('Pond details have been saved successfully.', 'Thông tin ao đã được lưu thành công.'),
      });
    },
  });

  // Early returns AFTER all hooks
  if (!match || !pondId) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">{t('common.noData')}</p>
        <Button asChild className="mt-4">
          <Link href="/app/ponds">{text('Back to Ponds', 'Quay lại Ao')}</Link>
        </Button>
      </div>
    );
  }

  if (!pond) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">{text('Pond not found', 'Không tìm thấy ao')}</p>
        <Button asChild className="mt-4">
          <Link href="/app/ponds">{text('Back to Ponds', 'Quay lại Ao')}</Link>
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
        title: text('Missing Fields', 'Thiếu thông tin'),
        description: text('Please fill in all required fields.', 'Vui lòng điền đầy đủ thông tin.'),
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
      shrimpSizeG: harvestShrimpSize ? parseFloat(harvestShrimpSize) : undefined,
      notes: harvestNotes || undefined,
      dateRangeType: 'SINCE_LAST_HARVEST',
    });
  };

  const handleOpenPondInfoModal = () => {
    if (pond) {
      setEditGeneticLine(pond.geneticLine || '');
      setEditHatchery(pond.hatchery || '');
      setEditPostLarvaStage(pond.postLarvaStage || '');
      setEditPostLarvaAge(pond.postLarvaAge ? String(pond.postLarvaAge) : '');
      setEditFarmSource(pond.farmSource || '');
      setEditHarvestCategory(pond.harvestCategory || '');
    }
    setPondInfoModalOpen(true);
  };

  const handleSavePondInfo = () => {
    pondInfoMutation.mutate({
      geneticLine: editGeneticLine || undefined,
      hatchery: editHatchery || undefined,
      postLarvaStage: editPostLarvaStage || undefined,
      postLarvaAge: editPostLarvaAge ? parseInt(editPostLarvaAge) : undefined,
      farmSource: editFarmSource || undefined,
      harvestCategory: editHarvestCategory || undefined,
    });
  };

  // Media upload handler
  const handleMediaUpload = async (file: File) => {
    try {
      const response = await apiRequest('POST', '/api/uploads/request-url', {
        name: file.name,
        size: file.size,
        contentType: file.type,
      });
      const { uploadURL, objectPath } = await response.json();

      await fetch(uploadURL, {
        method: 'PUT',
        body: file,
        headers: { 'Content-Type': file.type },
      });

      const newMedia = {
        url: objectPath,
        type: file.type.startsWith('video/') ? 'video' : 'image',
        label: file.name,
      };

      const currentMedia = pond?.mediaUrls || [];
      await apiRequest('PATCH', `/api/ponds/${pondId}`, {
        mediaUrls: [...currentMedia, newMedia],
      });

      queryClient.invalidateQueries({ queryKey: ['/api/ponds'] });
      toast({
        title: text('Media Uploaded', 'Đã tải lên'),
        description: text('File uploaded successfully.', 'Tệp đã được tải lên thành công.'),
      });
    } catch (error) {
      toast({
        title: text('Upload Failed', 'Tải lên thất bại'),
        description: text('Could not upload the file.', 'Không thể tải lên tệp.'),
        variant: 'destructive',
      });
    }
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
            {text('Harvest', 'Thu hoạch')}
          </Button>
          <Button asChild className="gradient-bg border-0">
            <Link href="/app/daily-report">
              {text('Add Report', 'Thêm báo cáo')}
            </Link>
          </Button>
        </div>
      </div>

      {/* Harvest Modal */}
      <Dialog open={harvestModalOpen} onOpenChange={setHarvestModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{text('Record Harvest', 'Ghi nhận thu hoạch')}</DialogTitle>
            <DialogDescription>
              {text(`Record harvest data for pond ${pond.pondId}`, `Ghi nhận dữ liệu thu hoạch cho ao ${pond.pondId}`)}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>{text('Harvest Type', 'Loại thu hoạch')}</Label>
              <Select value={harvestType} onValueChange={(v: 'PARTIAL' | 'COMPLETE') => setHarvestType(v)}>
                <SelectTrigger data-testid="select-harvest-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PARTIAL" data-testid="option-partial">
                    {text('Partial Harvest', 'Thu hoạch một phần')}
                  </SelectItem>
                  <SelectItem value="COMPLETE" data-testid="option-complete">
                    {text('Complete Harvest', 'Thu hoạch toàn bộ')}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label>{text('Method Type', 'Phương pháp')}</Label>
              <Select value={harvestMethod} onValueChange={setHarvestMethod}>
                <SelectTrigger data-testid="select-harvest-method">
                  <SelectValue placeholder={text('Select method...', 'Chọn phương pháp...')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NET" data-testid="option-net">
                    {text('Net', 'Lưới')}
                  </SelectItem>
                  <SelectItem value="DRAIN" data-testid="option-drain">
                    {text('Drain', 'Xả nước')}
                  </SelectItem>
                  <SelectItem value="PUMP" data-testid="option-pump">
                    {text('Pump', 'Bơm')}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label>{text('Amount (kg)', 'Khối lượng (kg)')} *</Label>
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
              <Label>{text('Mortality (kg)', 'Hao hụt (kg)')}</Label>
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
              <Label>{text('Shrimp Size (g)', 'Kích cỡ tôm (g)')}</Label>
              <Input
                type="number"
                step="0.1"
                min="0"
                value={harvestShrimpSize}
                onChange={(e) => setHarvestShrimpSize(e.target.value)}
                placeholder={text('e.g. 4.0', 'VD: 4.0')}
                data-testid="input-pond-harvest-shrimp-size"
              />
            </div>
            
            <div className="space-y-2">
              <Label>{text('Notes', 'Ghi chú')}</Label>
              <Textarea
                value={harvestNotes}
                onChange={(e) => setHarvestNotes(e.target.value)}
                placeholder={text('Additional notes...', 'Ghi chú thêm...')}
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
              {text('Cancel', 'Hủy')}
            </Button>
            <Button 
              onClick={handleHarvestSubmit}
              disabled={harvestMutation.isPending}
              data-testid="button-submit-harvest"
            >
              {harvestMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {text('Save Harvest', 'Lưu thu hoạch')}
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
              {text('Harvest Recorded Successfully!', 'Đã ghi nhận thu hoạch thành công!')}
            </DialogTitle>
            <DialogDescription className="text-center">
              {text('Scan the QR code or share the link to view the harvest summary.', 'Quét mã QR hoặc chia sẻ liên kết để xem tóm tắt thu hoạch.')}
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
                    title: text('Copied!', 'Đã sao chép!'),
                    description: text('Link copied to clipboard.', 'Liên kết đã được sao chép.'),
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
              {text('Close', 'Đóng')}
            </Button>
            <Button
              onClick={() => {
                window.open(`/harvest/${createdHarvestPublicId}`, '_blank');
              }}
              data-testid="button-view-harvest-summary"
            >
              <ExternalLink className="h-4 w-4 mr-2" />
              {text('View Summary', 'Xem tóm tắt')}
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

      {/* Pond Source & Media Info */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5" />
              {text('Pond Source Information', 'Thông tin nguồn ao')}
            </CardTitle>
            <CardDescription>
              {text('Genetic, hatchery, post-larva, and farm details', 'Chi tiết di truyền, trại giống, hậu ấu trùng, và trang trại')}
            </CardDescription>
          </div>
          <Button variant="outline" onClick={handleOpenPondInfoModal} data-testid="button-edit-pond-info">
            {text('Edit', 'Sửa')}
          </Button>
        </CardHeader>
        <CardContent>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <p className="text-sm text-muted-foreground">{text('Genetic Line', 'Dòng di truyền')}</p>
              <p className="font-medium" data-testid="text-genetic-line">{pond.geneticLine || '-'}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">{text('Hatchery', 'Trại giống')}</p>
              <p className="font-medium" data-testid="text-hatchery">{pond.hatchery || '-'}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">{text('Post Larva Stage', 'Giai đoạn hậu ấu trùng')}</p>
              <p className="font-medium" data-testid="text-post-larva-stage">{pond.postLarvaStage || '-'}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">{text('Post Larva Age (days)', 'Tuổi hậu ấu trùng (ngày)')}</p>
              <p className="font-medium" data-testid="text-post-larva-age">{pond.postLarvaAge ?? '-'}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">{text('Farm Source', 'Nguồn trang trại')}</p>
              <p className="font-medium" data-testid="text-farm-source">{pond.farmSource || '-'}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">{text('Harvest Category', 'Loại thu hoạch')}</p>
              <p className="font-medium" data-testid="text-harvest-category">{pond.harvestCategory || '-'}</p>
            </div>
          </div>

          {/* Media Section */}
          <div className="mt-6 border-t pt-4">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-medium flex items-center gap-2">
                <Image className="h-4 w-4" />
                {text('Media', 'Hình ảnh / Video')}
              </h4>
              <label className="cursor-pointer">
                <input
                  type="file"
                  accept="image/*,video/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleMediaUpload(file);
                    e.target.value = '';
                  }}
                  data-testid="input-media-upload"
                />
                <span className="inline-flex items-center px-3 py-1.5 border rounded-md text-sm hover:bg-accent cursor-pointer">
                  {text('Upload', 'Tải lên')}
                </span>
              </label>
            </div>
            {pond.mediaUrls && pond.mediaUrls.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {pond.mediaUrls.map((media, index) => (
                  <div key={index} className="relative rounded-lg overflow-hidden border aspect-video bg-muted" data-testid={`media-item-${index}`}>
                    {media.type === 'video' ? (
                      <video src={media.url} className="w-full h-full object-cover" controls />
                    ) : (
                      <img src={media.url} alt={media.label || ''} className="w-full h-full object-cover" />
                    )}
                    {media.label && (
                      <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-xs p-1 truncate">
                        {media.label}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">{text('No media uploaded yet.', 'Chưa có hình ảnh / video.')}</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Pond Info Edit Modal */}
      <Dialog open={pondInfoModalOpen} onOpenChange={setPondInfoModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{text('Edit Pond Source Info', 'Sửa thông tin nguồn ao')}</DialogTitle>
            <DialogDescription>
              {text('Update genetic, hatchery, and farm details for this pond.', 'Cập nhật thông tin di truyền, trại giống, và trang trại cho ao này.')}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>{text('Genetic Line', 'Dòng di truyền')}</Label>
              <Input
                value={editGeneticLine}
                onChange={(e) => setEditGeneticLine(e.target.value)}
                placeholder={text('e.g. SPF Vannamei G12', 'VD: SPF Vannamei G12')}
                data-testid="input-genetic-line"
              />
            </div>
            <div className="space-y-2">
              <Label>{text('Hatchery', 'Trại giống')}</Label>
              <Input
                value={editHatchery}
                onChange={(e) => setEditHatchery(e.target.value)}
                placeholder={text('e.g. CP Hatchery', 'VD: CP Hatchery')}
                data-testid="input-hatchery"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{text('Post Larva Stage', 'Giai đoạn PL')}</Label>
                <Input
                  value={editPostLarvaStage}
                  onChange={(e) => setEditPostLarvaStage(e.target.value)}
                  placeholder={text('e.g. PL12', 'VD: PL12')}
                  data-testid="input-post-larva-stage"
                />
              </div>
              <div className="space-y-2">
                <Label>{text('Post Larva Age (days)', 'Tuổi PL (ngày)')}</Label>
                <Input
                  type="number"
                  min="0"
                  value={editPostLarvaAge}
                  onChange={(e) => setEditPostLarvaAge(e.target.value)}
                  placeholder="12"
                  data-testid="input-post-larva-age"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>{text('Farm Source', 'Nguồn trang trại')}</Label>
              <Input
                value={editFarmSource}
                onChange={(e) => setEditFarmSource(e.target.value)}
                placeholder={text('e.g. Farm A - Bac Lieu', 'VD: Trại A - Bạc Liêu')}
                data-testid="input-farm-source"
              />
            </div>
            <div className="space-y-2">
              <Label>{text('Harvest Category', 'Loại thu hoạch')}</Label>
              <Input
                value={editHarvestCategory}
                onChange={(e) => setEditHarvestCategory(e.target.value)}
                placeholder={text('e.g. Export Grade', 'VD: Loại xuất khẩu')}
                data-testid="input-harvest-category"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPondInfoModalOpen(false)} data-testid="button-cancel-pond-info">
              {text('Cancel', 'Hủy')}
            </Button>
            <Button
              onClick={handleSavePondInfo}
              disabled={pondInfoMutation.isPending}
              data-testid="button-save-pond-info"
            >
              {pondInfoMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {text('Save', 'Lưu')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Trending Analysis - Using shared component */}
      <TrendingAnalysisChart
        lockedPonds={[pondId]}
        title={t('dashboard.trendingAnalysis')}
        description={text(`360° view of ${pondId} - compare with other ponds`, `Góc nhìn 360° về ${pondId} - so sánh với ao khác`)}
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
              {text('Transfer History', 'Lịch sử chuyển ao')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{text('Date', 'Ngày')}</TableHead>
                    <TableHead>{text('From', 'Từ ao')}</TableHead>
                    <TableHead>{text('To', 'Đến ao')}</TableHead>
                    <TableHead className="text-right">{text('Biomass (kg)', 'Sinh khối (kg)')}</TableHead>
                    <TableHead className="text-right">{text('Size (g)', 'Kích thước (g)')}</TableHead>
                    <TableHead className="text-right">{text('Count', 'Số lượng')}</TableHead>
                    <TableHead>{text('Notes', 'Ghi chú')}</TableHead>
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
            {text('Diagnoses History', 'Lịch sử chẩn đoán')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-64">
            {pondDiagnoses.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                {text('No diagnoses recorded', 'Không có chẩn đoán')}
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
            <CardTitle>{text('Transfer History', 'Lịch sử chuyển')}</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{text('From', 'Từ')}</TableHead>
                  <TableHead>{text('To', 'Đến')}</TableHead>
                  <TableHead>{text('Biomass', 'Sinh khối')}</TableHead>
                  <TableHead>{text('Mortality', 'Hao hụt')}</TableHead>
                  <TableHead>{text('Date', 'Ngày')}</TableHead>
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
                  {text('Photos & Videos', 'Hình ảnh & Video')}
                </CardTitle>
                <CardDescription data-testid="text-media-description">
                  {text('All media uploaded for this pond from daily reports', 'Tất cả hình ảnh và video đã tải lên từ báo cáo hàng ngày')}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground text-center py-8" data-testid="text-media-empty">
                  {text('No photos or videos have been uploaded for this pond yet.', 'Chưa có hình ảnh hoặc video nào được tải lên cho ao này.')}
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
                {text('Photos & Videos', 'Hình ảnh & Video')}
                <Badge variant="secondary" className="ml-2" data-testid="badge-media-count">{allAttachments.length}</Badge>
              </CardTitle>
              <CardDescription data-testid="text-media-description">
                {text('All media uploaded for this pond from daily reports', 'Tất cả hình ảnh và video đã tải lên từ báo cáo hàng ngày')}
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
                            <><Image className="h-3 w-3 mr-1" /> {text('Photo', 'Ảnh')}</>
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
                        {text('By', 'Bởi')}: {attachment.submittedBy}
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
