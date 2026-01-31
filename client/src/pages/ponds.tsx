import { useState, useMemo } from 'react';
import { Link } from 'wouter';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Search, Waves, Thermometer, Droplets, Activity, ArrowRightLeft, Eye, Plus, Edit, Power, PowerOff, Loader2, CheckCircle2, Copy, ExternalLink } from 'lucide-react';
import { FishNetIcon } from '@/components/custom-icons';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useLanguage } from '@/contexts/language-context';
import { useAppData } from '@/contexts/app-data-context';
import { useAuth } from '@/contexts/auth-context';
import { useToast } from '@/hooks/use-toast';
import { TransferPondModal } from '@/components/transfer-pond-modal';
import { HarvestHistory } from '@/components/harvest-history';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { pondCreateSchema, type Pond, type PondStatus } from '@shared/schema';
import { z } from 'zod';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { DialogFooter } from '@/components/ui/dialog';
import { QRCodeSVG } from 'qrcode.react';

interface UserWithoutPassword {
  id: string;
  username: string;
  role: string;
  displayName: string;
  mfaEnabled: boolean;
  assignedPonds?: string[];
}

const editPondSchema = z.object({
  pondId: z.string().min(1, "Pond ID is required"),
  sizeM2: z.number().min(1, "Size must be at least 1 m²"),
  depthM: z.number().min(0.5, "Depth must be at least 0.5 m"),
  currentShrimpTypeKey: z.string().min(1, "Shrimp type is required"),
  status: z.enum(['GOOD', 'WARNING', 'BAD']),
  assignedTo: z.string().optional(),
});

export default function PondsPage() {
  const { t, language } = useLanguage();
  const { ponds, shrimpTypes } = useAppData();
  const { canAccessPond, hasPermission, user } = useAuth();
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<PondStatus | 'ALL' | 'INACTIVE'>('ALL');
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedPond, setSelectedPond] = useState<Pond | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  
  // Harvest modal state
  const [harvestModalOpen, setHarvestModalOpen] = useState(false);
  const [harvestPond, setHarvestPond] = useState<Pond | null>(null);
  const [harvestFromHeader, setHarvestFromHeader] = useState(false);
  const [harvestType, setHarvestType] = useState<'PARTIAL' | 'COMPLETE'>('PARTIAL');
  const [harvestMethod, setHarvestMethod] = useState('');
  const [harvestAmount, setHarvestAmount] = useState('');
  const [harvestMortality, setHarvestMortality] = useState('');
  const [harvestNotes, setHarvestNotes] = useState('');
  const [harvestSuccessModalOpen, setHarvestSuccessModalOpen] = useState(false);
  const [createdHarvestPublicId, setCreatedHarvestPublicId] = useState<string | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);

  const canManagePonds = user?.role === 'ADMIN' || user?.role === 'MANAGER';

  const { data: users = [] } = useQuery<UserWithoutPassword[]>({
    queryKey: ['/api/users'],
  });

  const createForm = useForm({
    resolver: zodResolver(pondCreateSchema),
    defaultValues: {
      pondId: '',
      groupZone: 'A',
      currentShrimpTypeKey: 'vannamei',
      sizeM2: 500,
      depthM: 1.5,
    },
  });

  const editForm = useForm({
    resolver: zodResolver(editPondSchema),
    defaultValues: {
      pondId: '',
      sizeM2: 500,
      depthM: 1.5,
      currentShrimpTypeKey: 'vannamei',
      status: 'GOOD' as PondStatus,
      assignedTo: '',
    },
  });

  const filteredPonds = useMemo(() => {
    return ponds.filter((pond) => {
      const matchesSearch = pond.pondId.toLowerCase().includes(search.toLowerCase()) ||
        pond.shrimpType.toLowerCase().includes(search.toLowerCase());
      
      let matchesStatus = true;
      if (statusFilter === 'INACTIVE') {
        matchesStatus = pond.isActive === false;
      } else if (statusFilter !== 'ALL') {
        matchesStatus = pond.status === statusFilter && pond.isActive !== false;
      } else {
        matchesStatus = pond.isActive !== false;
      }
      
      const hasAccess = canAccessPond(pond.pondId);
      return matchesSearch && matchesStatus && hasAccess;
    });
  }, [ponds, search, statusFilter, canAccessPond]);

  const getStatusColor = (status: PondStatus, isActive?: boolean) => {
    if (isActive === false) {
      return 'bg-gray-500/10 text-gray-600 border-gray-500/30 dark:text-gray-400';
    }
    switch (status) {
      case 'GOOD':
        return 'bg-green-500/10 text-green-600 border-green-500/30 dark:text-green-400';
      case 'WARNING':
        return 'bg-yellow-500/10 text-yellow-600 border-yellow-500/30 dark:text-yellow-400';
      case 'BAD':
        return 'bg-red-500/10 text-red-600 border-red-500/30 dark:text-red-400';
    }
  };

  const getStatusLabel = (status: PondStatus, isActive?: boolean) => {
    if (isActive === false) {
      return language === 'en' ? 'Inactive' : 'Không hoạt động';
    }
    switch (status) {
      case 'GOOD':
        return t('status.good');
      case 'WARNING':
        return t('status.warning');
      case 'BAD':
        return t('status.bad');
    }
  };

  const handleCreatePond = async (data: z.infer<typeof pondCreateSchema>) => {
    setIsLoading(true);
    try {
      await apiRequest('POST', '/api/ponds', data);
      await queryClient.invalidateQueries({ queryKey: ['/api/ponds'] });
      toast({
        title: language === 'en' ? 'Pond Created' : 'Ao đã được tạo',
        description: language === 'en' ? `Pond ${data.pondId} has been created.` : `Ao ${data.pondId} đã được tạo.`,
      });
      setIsCreateModalOpen(false);
      createForm.reset();
    } catch (error: any) {
      toast({
        title: language === 'en' ? 'Error' : 'Lỗi',
        description: error.message || (language === 'en' ? 'Failed to create pond' : 'Không thể tạo ao'),
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditPond = async (data: z.infer<typeof editPondSchema>) => {
    if (!selectedPond) return;
    setIsLoading(true);
    try {
      await apiRequest('PATCH', `/api/ponds/${selectedPond.pondId}`, data);
      await queryClient.invalidateQueries({ queryKey: ['/api/ponds'] });
      toast({
        title: language === 'en' ? 'Pond Updated' : 'Ao đã được cập nhật',
        description: language === 'en' ? `Pond ${data.pondId} has been updated.` : `Ao ${data.pondId} đã được cập nhật.`,
      });
      setIsEditModalOpen(false);
      setSelectedPond(null);
    } catch (error: any) {
      toast({
        title: language === 'en' ? 'Error' : 'Lỗi',
        description: error.message || (language === 'en' ? 'Failed to update pond' : 'Không thể cập nhật ao'),
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleActive = async (pond: Pond) => {
    setIsLoading(true);
    try {
      await apiRequest('PATCH', `/api/ponds/${pond.pondId}`, { isActive: !pond.isActive });
      await queryClient.invalidateQueries({ queryKey: ['/api/ponds'] });
      toast({
        title: pond.isActive 
          ? (language === 'en' ? 'Pond Deactivated' : 'Ao đã ngừng hoạt động')
          : (language === 'en' ? 'Pond Activated' : 'Ao đã kích hoạt'),
        description: pond.isActive
          ? (language === 'en' ? `Pond ${pond.pondId} is now inactive.` : `Ao ${pond.pondId} hiện không hoạt động.`)
          : (language === 'en' ? `Pond ${pond.pondId} is now active.` : `Ao ${pond.pondId} hiện đang hoạt động.`),
      });
    } catch (error: any) {
      toast({
        title: language === 'en' ? 'Error' : 'Lỗi',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const openEditModal = (pond: Pond, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedPond(pond);
    editForm.reset({
      pondId: pond.pondId,
      sizeM2: pond.sizeM2,
      depthM: pond.depthM,
      currentShrimpTypeKey: pond.currentShrimpTypeKey,
      status: pond.status,
      assignedTo: pond.assignedTo || '',
    });
    setIsEditModalOpen(true);
  };

  // Harvest functionality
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
      setHarvestPond(null);
      setHarvestFromHeader(false);
      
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

  const openHarvestModal = (pond: Pond, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setHarvestPond(pond);
    setHarvestFromHeader(false);
    setHarvestModalOpen(true);
  };

  const handleHarvestSubmit = () => {
    if (!harvestPond || !harvestAmount) {
      toast({
        title: language === 'en' ? 'Missing Fields' : 'Thiếu thông tin',
        description: language === 'en' ? 'Please fill in all required fields.' : 'Vui lòng điền đầy đủ thông tin.',
        variant: 'destructive',
      });
      return;
    }

    harvestMutation.mutate({
      pondId: harvestPond.pondId,
      harvestType,
      methodType: harvestMethod || 'NET',
      amountKg: parseFloat(harvestAmount),
      mortalityKg: parseFloat(harvestMortality) || 0,
      notes: harvestNotes,
      dateRangeType: 'SINCE_LAST_HARVEST',
    });
  };

  const getPublicHarvestUrl = () => {
    if (!createdHarvestPublicId) return '';
    return `${window.location.origin}/harvest/${createdHarvestPublicId}`;
  };

  const copyHarvestLink = async () => {
    const url = getPublicHarvestUrl();
    if (url) {
      await navigator.clipboard.writeText(url);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    }
  };

  const { getLatestSensorReading } = useAppData();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-ponds-title">
            {t('ponds.title')} ({filteredPonds.length})
          </h1>
          <p className="text-muted-foreground">
            {language === 'en' ? 'Manage and monitor all ponds' : 'Quản lý và giám sát tất cả ao'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canManagePonds && (
            <Button
              className="gradient-bg border-0"
              onClick={() => setIsCreateModalOpen(true)}
              data-testid="button-create-pond"
            >
              <Plus className="h-4 w-4 mr-2" />
              {language === 'en' ? 'Create Pond' : 'Tạo ao'}
            </Button>
          )}
          {hasPermission('bulk_operations') && (
            <Button
              variant="outline"
              onClick={() => setIsTransferModalOpen(true)}
              data-testid="button-transfer-pond"
            >
              <ArrowRightLeft className="h-4 w-4 mr-2" />
              {t('ponds.transfer')}
            </Button>
          )}
          <Button
            variant="outline"
            onClick={() => {
              setHarvestPond(null);
              setHarvestFromHeader(true);
              setHarvestModalOpen(true);
            }}
            data-testid="button-harvest-header"
          >
            <FishNetIcon className="h-4 w-4 mr-2" />
            {language === 'en' ? 'Harvest' : 'Thu hoạch'}
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={t('ponds.search')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
            data-testid="input-pond-search"
          />
        </div>
        <Select
          value={statusFilter}
          onValueChange={(value) => setStatusFilter(value as PondStatus | 'ALL' | 'INACTIVE')}
        >
          <SelectTrigger className="w-full sm:w-48" data-testid="select-status-filter">
            <SelectValue placeholder={t('ponds.filterStatus')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">{t('common.all')}</SelectItem>
            <SelectItem value="GOOD">{t('status.good')}</SelectItem>
            <SelectItem value="WARNING">{t('status.warning')}</SelectItem>
            <SelectItem value="BAD">{t('status.bad')}</SelectItem>
            <SelectItem value="INACTIVE">{language === 'en' ? 'Inactive' : 'Không hoạt động'}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Pond Grid */}
      {filteredPonds.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          {t('common.noData')}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredPonds.map((pond) => {
            const sensor = getLatestSensorReading(pond.pondId);
            return (
              <Link key={pond.pondId} href={`/app/ponds/${pond.pondId}`}>
                <Card
                  className={`cursor-pointer transition-all hover:shadow-lg hover:-translate-y-0.5 ${pond.isActive === false ? 'opacity-60' : ''}`}
                  data-testid={`card-pond-${pond.pondId}`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                          <Waves className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-lg">{pond.pondId}</h3>
                          <p className="text-xs text-muted-foreground">
                            {t('ponds.zone')} {pond.groupZone}
                          </p>
                        </div>
                      </div>
                      <Badge className={getStatusColor(pond.status, pond.isActive)}>
                        {getStatusLabel(pond.status, pond.isActive)}
                      </Badge>
                    </div>

                    <div className="space-y-2 mb-4">
                      <p className="text-sm">
                        <span className="text-muted-foreground">{language === 'en' ? 'Shrimp:' : 'Loại tôm:'}</span>{' '}
                        <span className="font-medium">{pond.shrimpType}</span>
                      </p>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span>{pond.sizeM2} m²</span>
                        <span>{pond.depthM.toFixed(1)} m</span>
                      </div>
                    </div>

                    {sensor && pond.isActive !== false && (
                      <div className="grid grid-cols-3 gap-2 pt-3 border-t">
                        <div className="flex items-center gap-1.5">
                          <Thermometer className="h-3.5 w-3.5 text-orange-500" />
                          <span className="text-xs">{sensor.temperature.toFixed(1)}°C</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Droplets className="h-3.5 w-3.5 text-blue-500" />
                          <span className="text-xs">{sensor.dissolvedOxygen.toFixed(1)}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Activity className="h-3.5 w-3.5 text-green-500" />
                          <span className="text-xs">pH {sensor.pH.toFixed(1)}</span>
                        </div>
                      </div>
                    )}

                    <div className="flex items-center gap-2 mt-3">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="flex-1"
                        data-testid={`button-view-${pond.pondId}`}
                      >
                        <Eye className="h-4 w-4 mr-2" />
                        {t('ponds.viewDetails')}
                      </Button>
                      {pond.isActive !== false && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={(e) => openHarvestModal(pond, e)}
                          data-testid={`button-harvest-${pond.pondId}`}
                          title={language === 'en' ? 'Record Harvest' : 'Ghi nhận thu hoạch'}
                        >
                          <FishNetIcon className="h-4 w-4 text-orange-500" />
                        </Button>
                      )}
                      {canManagePonds && (
                        <>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={(e) => openEditModal(pond, e)}
                            data-testid={`button-edit-${pond.pondId}`}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              handleToggleActive(pond);
                            }}
                            data-testid={`button-toggle-${pond.pondId}`}
                          >
                            {pond.isActive === false ? (
                              <Power className="h-4 w-4 text-green-500" />
                            ) : (
                              <PowerOff className="h-4 w-4 text-red-500" />
                            )}
                          </Button>
                        </>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}

      {/* Harvest History Section */}
      <HarvestHistory 
        showPondColumn={true}
        defaultOpen={false}
      />

      {/* Transfer Modal */}
      <TransferPondModal
        isOpen={isTransferModalOpen}
        onClose={() => setIsTransferModalOpen(false)}
      />

      {/* Create Pond Modal */}
      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{language === 'en' ? 'Create New Pond' : 'Tạo ao mới'}</DialogTitle>
            <DialogDescription>
              {language === 'en' ? 'Add a new pond to the farm.' : 'Thêm ao mới vào trang trại.'}
            </DialogDescription>
          </DialogHeader>
          <Form {...createForm}>
            <form onSubmit={createForm.handleSubmit(handleCreatePond)} className="space-y-4">
              <FormField
                control={createForm.control}
                name="pondId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{language === 'en' ? 'Pond ID' : 'Mã ao'}</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., D1" {...field} data-testid="input-create-pond-id" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={createForm.control}
                name="groupZone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{language === 'en' ? 'Zone' : 'Vùng'}</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-create-zone">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="A">Zone A</SelectItem>
                        <SelectItem value="B">Zone B</SelectItem>
                        <SelectItem value="C">Zone C</SelectItem>
                        <SelectItem value="D">Zone D</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={createForm.control}
                name="currentShrimpTypeKey"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{language === 'en' ? 'Shrimp Type' : 'Loại tôm'}</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-create-shrimp">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {shrimpTypes.map((type) => (
                          <SelectItem key={type.key} value={type.key}>
                            {language === 'en' ? type.nameEn : type.nameVi}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={createForm.control}
                  name="sizeM2"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{language === 'en' ? 'Size (m²)' : 'Diện tích (m²)'}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={1}
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          data-testid="input-create-size"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={createForm.control}
                  name="depthM"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{language === 'en' ? 'Depth (m)' : 'Độ sâu (m)'}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.1"
                          min={0.5}
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          data-testid="input-create-depth"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={() => setIsCreateModalOpen(false)}>
                  {t('common.cancel')}
                </Button>
                <Button type="submit" disabled={isLoading} className="gradient-bg border-0">
                  {language === 'en' ? 'Create Pond' : 'Tạo ao'}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Edit Pond Modal */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{language === 'en' ? 'Edit Pond' : 'Sửa ao'}</DialogTitle>
            <DialogDescription>
              {language === 'en' ? 'Update pond information.' : 'Cập nhật thông tin ao.'}
            </DialogDescription>
          </DialogHeader>
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(handleEditPond)} className="space-y-4">
              <FormField
                control={editForm.control}
                name="pondId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{language === 'en' ? 'Pond ID' : 'Mã ao'}</FormLabel>
                    <FormControl>
                      <Input {...field} data-testid="input-edit-pond-id" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="currentShrimpTypeKey"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{language === 'en' ? 'Shrimp Type' : 'Loại tôm'}</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-edit-shrimp">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {shrimpTypes.map((type) => (
                          <SelectItem key={type.key} value={type.key}>
                            {language === 'en' ? type.nameEn : type.nameVi}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{language === 'en' ? 'Status' : 'Trạng thái'}</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-edit-status">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="GOOD">{t('status.good')}</SelectItem>
                        <SelectItem value="WARNING">{t('status.warning')}</SelectItem>
                        <SelectItem value="BAD">{t('status.bad')}</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="assignedTo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{language === 'en' ? 'Assigned To' : 'Phân công cho'}</FormLabel>
                    <Select 
                      onValueChange={(val) => field.onChange(val === '__unassigned__' ? '' : val)} 
                      value={field.value || '__unassigned__'}
                    >
                      <FormControl>
                        <SelectTrigger data-testid="select-edit-assigned-to">
                          <SelectValue placeholder={language === 'en' ? 'Select user' : 'Chọn người dùng'} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="__unassigned__">{language === 'en' ? 'Unassigned' : 'Chưa phân công'}</SelectItem>
                        {users.map((u) => (
                          <SelectItem key={u.username} value={u.username}>
                            {u.displayName} ({u.username})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={editForm.control}
                  name="sizeM2"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{language === 'en' ? 'Size (m²)' : 'Diện tích (m²)'}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={1}
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          data-testid="input-edit-size"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={editForm.control}
                  name="depthM"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{language === 'en' ? 'Depth (m)' : 'Độ sâu (m)'}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.1"
                          min={0.5}
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          data-testid="input-edit-depth"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={() => setIsEditModalOpen(false)}>
                  {t('common.cancel')}
                </Button>
                <Button type="submit" disabled={isLoading} className="gradient-bg border-0">
                  {t('common.save')}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Harvest Modal */}
      <Dialog open={harvestModalOpen} onOpenChange={setHarvestModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{language === 'en' ? 'Record Harvest' : 'Ghi nhận thu hoạch'}</DialogTitle>
            <DialogDescription>
              {harvestPond 
                ? (language === 'en' 
                    ? `Record harvest data for pond ${harvestPond.pondId}` 
                    : `Ghi nhận dữ liệu thu hoạch cho ao ${harvestPond.pondId}`)
                : (language === 'en' 
                    ? 'Select a pond and record harvest data' 
                    : 'Chọn ao và ghi nhận dữ liệu thu hoạch')}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            {harvestFromHeader && (
              <div className="space-y-2">
                <Label>{language === 'en' ? 'Select Pond' : 'Chọn ao'} *</Label>
                <Select 
                  value={harvestPond?.pondId || ''} 
                  onValueChange={(v) => {
                    const pond = ponds.find(p => p.pondId === v);
                    if (pond) setHarvestPond(pond);
                  }}
                >
                  <SelectTrigger data-testid="select-harvest-pond">
                    <SelectValue placeholder={language === 'en' ? 'Select pond...' : 'Chọn ao...'} />
                  </SelectTrigger>
                  <SelectContent>
                    {ponds.filter(p => p.isActive !== false).map((pond) => (
                      <SelectItem key={pond.pondId} value={pond.pondId} data-testid={`option-harvest-pond-${pond.pondId}`}>
                        {pond.pondId} - {pond.shrimpType}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            
            <div className="space-y-2">
              <Label>{language === 'en' ? 'Harvest Type' : 'Loại thu hoạch'}</Label>
              <Select value={harvestType} onValueChange={(v: 'PARTIAL' | 'COMPLETE') => setHarvestType(v)}>
                <SelectTrigger data-testid="select-pond-harvest-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PARTIAL" data-testid="option-pond-partial">
                    {language === 'en' ? 'Partial Harvest' : 'Thu hoạch một phần'}
                  </SelectItem>
                  <SelectItem value="COMPLETE" data-testid="option-pond-complete">
                    {language === 'en' ? 'Complete Harvest' : 'Thu hoạch toàn bộ'}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label>{language === 'en' ? 'Method Type' : 'Phương pháp'}</Label>
              <Select value={harvestMethod} onValueChange={setHarvestMethod}>
                <SelectTrigger data-testid="select-pond-harvest-method">
                  <SelectValue placeholder={language === 'en' ? 'Select method...' : 'Chọn phương pháp...'} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NET" data-testid="option-pond-net">
                    {language === 'en' ? 'Net' : 'Lưới'}
                  </SelectItem>
                  <SelectItem value="DRAIN" data-testid="option-pond-drain">
                    {language === 'en' ? 'Drain' : 'Xả nước'}
                  </SelectItem>
                  <SelectItem value="PUMP" data-testid="option-pond-pump">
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
                data-testid="input-pond-harvest-amount"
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
                data-testid="input-pond-harvest-mortality"
              />
            </div>
            
            <div className="space-y-2">
              <Label>{language === 'en' ? 'Notes' : 'Ghi chú'}</Label>
              <Textarea
                value={harvestNotes}
                onChange={(e) => setHarvestNotes(e.target.value)}
                placeholder={language === 'en' ? 'Additional notes...' : 'Ghi chú thêm...'}
                rows={3}
                data-testid="textarea-pond-harvest-notes"
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setHarvestModalOpen(false)}
              data-testid="button-cancel-pond-harvest"
            >
              {language === 'en' ? 'Cancel' : 'Hủy'}
            </Button>
            <Button 
              onClick={handleHarvestSubmit}
              disabled={harvestMutation.isPending}
              data-testid="button-submit-pond-harvest"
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
            <div className="bg-white p-4 rounded-lg">
              <QRCodeSVG 
                value={getPublicHarvestUrl()} 
                size={200}
                level="H"
              />
            </div>
            
            <div className="flex items-center gap-2 w-full">
              <Input
                readOnly
                value={getPublicHarvestUrl()}
                className="text-sm"
                data-testid="input-pond-harvest-url"
              />
              <Button
                variant="outline"
                size="icon"
                onClick={copyHarvestLink}
                data-testid="button-copy-pond-harvest-link"
              >
                {linkCopied ? <CheckCircle2 className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => window.open(getPublicHarvestUrl(), '_blank')}
                data-testid="button-open-pond-harvest-link"
              >
                <ExternalLink className="h-4 w-4" />
              </Button>
            </div>
          </div>
          
          <DialogFooter>
            <Button 
              onClick={() => setHarvestSuccessModalOpen(false)}
              className="w-full"
              data-testid="button-close-pond-harvest-success"
            >
              {language === 'en' ? 'Close' : 'Đóng'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
