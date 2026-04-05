import { useState } from 'react';
import { BookOpen, Plus, Edit, Trash2, Settings, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useLanguage } from '@/contexts/language-context';
import { useAppData } from '@/contexts/app-data-context';
import { useAuth } from '@/contexts/auth-context';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import type { HarvestSummarySettings, ShrimpType, FeedType, TreatmentType, SupplementType, DiagnosisType, ShrimpStatus, PcrDisease, FeedAdditive } from '@shared/schema';

type CatalogTab = 'shrimp' | 'feed' | 'treatment' | 'supplement' | 'diagnosis' | 'shrimp-status' | 'pcr-disease' | 'feed-additive' | 'harvest-summary';

const TAB_TO_API: Record<string, string> = {
  shrimp: '/api/catalogs/shrimp-types',
  feed: '/api/catalogs/feed-types',
  treatment: '/api/catalogs/treatment-types',
  supplement: '/api/catalogs/supplement-types',
  diagnosis: '/api/catalogs/diagnosis-types',
  'shrimp-status': '/api/catalogs/shrimp-statuses',
  'pcr-disease': '/api/catalogs/pcr-diseases',
  'feed-additive': '/api/catalogs/feed-additives',
};

interface FormState {
  key: string;
  nameEn: string;
  nameVi: string;
  description: string;
  protein: string;
  category: string;
  symptoms: string;
}

const emptyForm: FormState = { key: '', nameEn: '', nameVi: '', description: '', protein: '', category: '', symptoms: '' };

export default function CatalogsPage() {
  const { language } = useLanguage();
  const { shrimpTypes, feedTypes, treatmentTypes, supplementTypes, diagnosisTypes } = useAppData();
  const { hasPermission } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<CatalogTab>('shrimp');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState<{ key: string; tab: CatalogTab } | null>(null);

  const { data: shrimpStatusesData = [] } = useQuery<ShrimpStatus[]>({
    queryKey: ['/api/catalogs/shrimp-statuses'],
  });

  const { data: pcrDiseasesData = [] } = useQuery<PcrDisease[]>({
    queryKey: ['/api/catalogs/pcr-diseases'],
  });

  const { data: feedAdditivesData = [] } = useQuery<FeedAdditive[]>({
    queryKey: ['/api/catalogs/feed-additives'],
  });

  const { data: harvestSettings, isLoading: isLoadingSettings } = useQuery<HarvestSummarySettings>({
    queryKey: ['/api/catalogs/harvest-summary-settings'],
  });

  const updateSettingsMutation = useMutation({
    mutationFn: async (settings: Partial<HarvestSummarySettings>) => {
      const res = await apiRequest('PATCH', '/api/catalogs/harvest-summary-settings', settings);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/catalogs/harvest-summary-settings'] });
      toast({
        title: language === 'en' ? 'Settings saved' : 'Đã lưu cài đặt',
        description: language === 'en' ? 'Harvest summary settings have been updated.' : 'Cài đặt tóm tắt thu hoạch đã được cập nhật.',
      });
    },
  });

  const createMutation = useMutation({
    mutationFn: async ({ tab, data }: { tab: CatalogTab; data: Record<string, unknown> }) => {
      const res = await apiRequest('POST', TAB_TO_API[tab], data);
      return res.json();
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: [TAB_TO_API[variables.tab]] });
      setIsModalOpen(false);
      toast({
        title: language === 'en' ? 'Created successfully' : 'Tạo thành công',
      });
    },
    onError: (err: Error) => {
      toast({ title: language === 'en' ? 'Error' : 'Lỗi', description: err.message, variant: 'destructive' });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ tab, key, data }: { tab: CatalogTab; key: string; data: Record<string, unknown> }) => {
      const res = await apiRequest('PATCH', `${TAB_TO_API[tab]}/${key}`, data);
      return res.json();
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: [TAB_TO_API[variables.tab]] });
      setIsModalOpen(false);
      toast({
        title: language === 'en' ? 'Updated successfully' : 'Cập nhật thành công',
      });
    },
    onError: (err: Error) => {
      toast({ title: language === 'en' ? 'Error' : 'Lỗi', description: err.message, variant: 'destructive' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async ({ tab, key }: { tab: CatalogTab; key: string }) => {
      const res = await apiRequest('DELETE', `${TAB_TO_API[tab]}/${key}`);
      return res.json();
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: [TAB_TO_API[variables.tab]] });
      setDeleteTarget(null);
      toast({
        title: language === 'en' ? 'Deleted successfully' : 'Xóa thành công',
      });
    },
    onError: (err: Error) => {
      toast({ title: language === 'en' ? 'Error' : 'Lỗi', description: err.message, variant: 'destructive' });
    },
  });

  const handleSettingChange = (key: keyof HarvestSummarySettings, value: boolean | number | string) => {
    updateSettingsMutation.mutate({ [key]: value });
  };

  if (!hasPermission('edit_catalogs')) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">
          {language === 'en' ? 'You do not have permission to access this page.' : 'Bạn không có quyền truy cập trang này.'}
        </p>
      </div>
    );
  }

  const handleAdd = () => {
    setEditingKey(null);
    setForm(emptyForm);
    setIsModalOpen(true);
  };

  const handleEdit = (item: ShrimpType | FeedType | TreatmentType | SupplementType | DiagnosisType | ShrimpStatus | PcrDisease | FeedAdditive) => {
    if (activeTab === 'shrimp-status') {
      const s = item as ShrimpStatus;
      setEditingKey(s.code);
      setForm({ key: s.code, nameEn: s.displayNameEn, nameVi: s.displayNameVi, description: '', protein: '', category: '', symptoms: '' });
    } else if (activeTab === 'pcr-disease') {
      const d = item as PcrDisease;
      setEditingKey(d.diseaseCode);
      setForm({ key: d.diseaseCode, nameEn: d.displayNameEn, nameVi: d.displayNameVi, description: '', protein: '', category: '', symptoms: '' });
    } else if (activeTab === 'feed-additive') {
      const a = item as FeedAdditive;
      setEditingKey(a.key);
      setForm({ key: a.key, nameEn: a.nameEn, nameVi: a.nameVi, description: a.description || '', protein: '', category: a.category || '', symptoms: '' });
    } else {
      const std = item as ShrimpType | FeedType | TreatmentType | SupplementType | DiagnosisType;
      setEditingKey(std.key);
      setForm({
        key: std.key,
        nameEn: std.nameEn,
        nameVi: std.nameVi,
        description: std.description || '',
        protein: 'protein' in std ? String(std.protein) : '',
        category: 'category' in std ? std.category : '',
        symptoms: 'symptoms' in std ? std.symptoms : '',
      });
    }
    setIsModalOpen(true);
  };

  const handleSave = () => {
    if (!form.key.trim() || !form.nameEn.trim() || !form.nameVi.trim()) {
      toast({ title: language === 'en' ? 'Please fill required fields' : 'Vui lòng điền các trường bắt buộc', variant: 'destructive' });
      return;
    }

    let data: Record<string, unknown> = {};

    if (activeTab === 'shrimp-status') {
      data = { code: form.key.trim().toUpperCase(), displayNameEn: form.nameEn.trim(), displayNameVi: form.nameVi.trim() };
    } else if (activeTab === 'pcr-disease') {
      data = { diseaseCode: form.key.trim().toUpperCase(), displayNameEn: form.nameEn.trim(), displayNameVi: form.nameVi.trim() };
    } else if (activeTab === 'feed-additive') {
      data = { key: form.key.trim().toUpperCase(), nameEn: form.nameEn.trim(), nameVi: form.nameVi.trim(), category: form.category.trim(), description: form.description.trim() };
    } else {
      data = {
        key: form.key.trim().toLowerCase().replace(/\s+/g, '_'),
        nameEn: form.nameEn.trim(),
        nameVi: form.nameVi.trim(),
        description: form.description.trim(),
      };
      if (activeTab === 'feed') {
        data.protein = parseInt(form.protein) || 0;
      } else if (activeTab === 'treatment' || activeTab === 'supplement') {
        data.category = form.category.trim();
      } else if (activeTab === 'diagnosis') {
        data.symptoms = form.symptoms.trim();
      }
    }

    if (editingKey) {
      updateMutation.mutate({ tab: activeTab, key: editingKey, data });
    } else {
      createMutation.mutate({ tab: activeTab, data });
    }
  };

  const isSaving = createMutation.isPending || updateMutation.isPending;

  const renderTable = (
    tab: CatalogTab,
    items: Array<ShrimpType | FeedType | TreatmentType | SupplementType | DiagnosisType>,
    titleEn: string,
    titleVi: string,
    extraColumns?: { headerEn: string; headerVi: string; render: (item: any) => React.ReactNode }[]
  ) => (
    <TabsContent value={tab} className="mt-0">
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-medium">{language === 'en' ? titleEn : titleVi} ({items.length})</h3>
        <Button size="sm" onClick={handleAdd} data-testid={`button-add-${tab}`}>
          <Plus className="h-4 w-4 mr-2" />
          {language === 'en' ? 'Add Type' : 'Thêm loại'}
        </Button>
      </div>
      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Key</TableHead>
              <TableHead>{language === 'en' ? 'Name (EN)' : 'Tên (EN)'}</TableHead>
              <TableHead>{language === 'en' ? 'Name (VI)' : 'Tên (VI)'}</TableHead>
              {extraColumns?.map((col, i) => (
                <TableHead key={i}>{language === 'en' ? col.headerEn : col.headerVi}</TableHead>
              ))}
              <TableHead>{language === 'en' ? 'Description' : 'Mô tả'}</TableHead>
              <TableHead className="w-24">{language === 'en' ? 'Actions' : 'Thao tác'}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.key} data-testid={`row-catalog-${item.key}`}>
                <TableCell><Badge variant="outline">{item.key}</Badge></TableCell>
                <TableCell>{item.nameEn}</TableCell>
                <TableCell>{item.nameVi}</TableCell>
                {extraColumns?.map((col, i) => (
                  <TableCell key={i}>{col.render(item)}</TableCell>
                ))}
                <TableCell className="text-muted-foreground">{item.description}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" onClick={() => handleEdit(item)} data-testid={`button-edit-${item.key}`}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="text-destructive" onClick={() => setDeleteTarget({ key: item.key, tab })} data-testid={`button-delete-${item.key}`}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </TabsContent>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2" data-testid="text-catalogs-title">
          <BookOpen className="h-6 w-6" />
          {language === 'en' ? 'Catalogs' : 'Danh mục'}
        </h1>
        <p className="text-muted-foreground">
          {language === 'en' ? 'Manage system catalogs and reference data' : 'Quản lý danh mục và dữ liệu tham chiếu'}
        </p>
      </div>

      <Card>
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as CatalogTab)}>
          <CardHeader className="border-b pb-0">
            <div className="overflow-x-auto">
              <TabsList className="flex w-max gap-1">
                <TabsTrigger value="shrimp" data-testid="tab-shrimp">
                  {language === 'en' ? 'Shrimp Types' : 'Loại tôm'}
                </TabsTrigger>
                <TabsTrigger value="feed" data-testid="tab-feed">
                  {language === 'en' ? 'Feed Types' : 'Thức ăn'}
                </TabsTrigger>
                <TabsTrigger value="treatment" data-testid="tab-treatment">
                  {language === 'en' ? 'Treatments' : 'Điều trị'}
                </TabsTrigger>
                <TabsTrigger value="supplement" data-testid="tab-supplement">
                  {language === 'en' ? 'Supplements' : 'Bổ sung'}
                </TabsTrigger>
                <TabsTrigger value="diagnosis" data-testid="tab-diagnosis">
                  {language === 'en' ? 'Diagnoses' : 'Chẩn đoán'}
                </TabsTrigger>
                <TabsTrigger value="shrimp-status" data-testid="tab-shrimp-status">
                  {language === 'en' ? 'Shrimp Status' : 'Trạng thái tôm'}
                </TabsTrigger>
                <TabsTrigger value="pcr-disease" data-testid="tab-pcr-disease">
                  {language === 'en' ? 'PCR Diseases' : 'Bệnh PCR'}
                </TabsTrigger>
                <TabsTrigger value="feed-additive" data-testid="tab-feed-additive">
                  {language === 'en' ? 'Feed Additives' : 'Phụ gia thức ăn'}
                </TabsTrigger>
                <TabsTrigger value="harvest-summary" data-testid="tab-harvest-summary">
                  {language === 'en' ? 'Harvest Summary' : 'Tóm tắt thu hoạch'}
                </TabsTrigger>
              </TabsList>
            </div>
          </CardHeader>

          <CardContent className="pt-6">
            {renderTable('shrimp', shrimpTypes, 'Shrimp Types', 'Loại tôm')}

            {renderTable('feed', feedTypes, 'Feed Types', 'Loại thức ăn', [
              { headerEn: 'Protein %', headerVi: 'Protein %', render: (item: FeedType) => `${item.protein}%` },
            ])}

            {renderTable('treatment', treatmentTypes, 'Treatment Types', 'Loại điều trị', [
              { headerEn: 'Category', headerVi: 'Danh mục', render: (item: TreatmentType) => <Badge>{item.category}</Badge> },
            ])}

            {renderTable('supplement', supplementTypes, 'Supplement Types', 'Loại bổ sung', [
              { headerEn: 'Category', headerVi: 'Danh mục', render: (item: SupplementType) => <Badge variant="secondary">{item.category}</Badge> },
            ])}

            {renderTable('diagnosis', diagnosisTypes, 'Diagnosis Types', 'Loại chẩn đoán', [
              { headerEn: 'Symptoms', headerVi: 'Triệu chứng', render: (item: DiagnosisType) => <span className="text-muted-foreground text-sm">{item.symptoms}</span> },
            ])}

            <TabsContent value="shrimp-status" className="mt-0">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-medium">{language === 'en' ? 'Shrimp Statuses' : 'Trạng thái tôm'} ({shrimpStatusesData.length})</h3>
                <Button size="sm" onClick={handleAdd} data-testid="button-add-shrimp-status">
                  <Plus className="h-4 w-4 mr-2" />
                  {language === 'en' ? 'Add Status' : 'Thêm trạng thái'}
                </Button>
              </div>
              <div className="border rounded-lg">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{language === 'en' ? 'Code' : 'Mã'}</TableHead>
                      <TableHead>{language === 'en' ? 'Name (EN)' : 'Tên (EN)'}</TableHead>
                      <TableHead>{language === 'en' ? 'Name (VI)' : 'Tên (VI)'}</TableHead>
                      <TableHead>{language === 'en' ? 'Active' : 'Hoạt động'}</TableHead>
                      <TableHead className="w-24">{language === 'en' ? 'Actions' : 'Thao tác'}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {shrimpStatusesData.map((item) => (
                      <TableRow key={item.code} data-testid={`row-shrimp-status-${item.code}`}>
                        <TableCell><Badge variant="outline">{item.code}</Badge></TableCell>
                        <TableCell>{item.displayNameEn}</TableCell>
                        <TableCell>{item.displayNameVi}</TableCell>
                        <TableCell><Badge variant={item.active ? 'default' : 'secondary'}>{item.active ? (language === 'en' ? 'Yes' : 'Có') : (language === 'en' ? 'No' : 'Không')}</Badge></TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button variant="ghost" size="icon" onClick={() => handleEdit(item)} data-testid={`button-edit-status-${item.code}`}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="text-destructive" onClick={() => setDeleteTarget({ key: item.code, tab: 'shrimp-status' })} data-testid={`button-delete-status-${item.code}`}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>

            <TabsContent value="pcr-disease" className="mt-0">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-medium">{language === 'en' ? 'PCR Diseases' : 'Bệnh PCR'} ({pcrDiseasesData.length})</h3>
                <Button size="sm" onClick={handleAdd} data-testid="button-add-pcr-disease">
                  <Plus className="h-4 w-4 mr-2" />
                  {language === 'en' ? 'Add Disease' : 'Thêm bệnh'}
                </Button>
              </div>
              <div className="border rounded-lg">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{language === 'en' ? 'Disease Code' : 'Mã bệnh'}</TableHead>
                      <TableHead>{language === 'en' ? 'Name (EN)' : 'Tên (EN)'}</TableHead>
                      <TableHead>{language === 'en' ? 'Name (VI)' : 'Tên (VI)'}</TableHead>
                      <TableHead>{language === 'en' ? 'Active' : 'Hoạt động'}</TableHead>
                      <TableHead className="w-24">{language === 'en' ? 'Actions' : 'Thao tác'}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pcrDiseasesData.map((item) => (
                      <TableRow key={item.diseaseCode} data-testid={`row-pcr-disease-${item.diseaseCode}`}>
                        <TableCell><Badge variant="outline">{item.diseaseCode}</Badge></TableCell>
                        <TableCell>{item.displayNameEn}</TableCell>
                        <TableCell>{item.displayNameVi}</TableCell>
                        <TableCell><Badge variant={item.active ? 'default' : 'secondary'}>{item.active ? (language === 'en' ? 'Yes' : 'Có') : (language === 'en' ? 'No' : 'Không')}</Badge></TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button variant="ghost" size="icon" onClick={() => handleEdit(item)} data-testid={`button-edit-pcr-${item.diseaseCode}`}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="text-destructive" onClick={() => setDeleteTarget({ key: item.diseaseCode, tab: 'pcr-disease' })} data-testid={`button-delete-pcr-${item.diseaseCode}`}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>

            <TabsContent value="feed-additive" className="mt-0">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-medium">{language === 'en' ? 'Feed Additives' : 'Phụ gia thức ăn'} ({feedAdditivesData.length})</h3>
                <Button size="sm" onClick={handleAdd} data-testid="button-add-feed-additive">
                  <Plus className="h-4 w-4 mr-2" />
                  {language === 'en' ? 'Add Additive' : 'Thêm phụ gia'}
                </Button>
              </div>
              <div className="border rounded-lg">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Key</TableHead>
                      <TableHead>{language === 'en' ? 'Name (EN)' : 'Tên (EN)'}</TableHead>
                      <TableHead>{language === 'en' ? 'Name (VI)' : 'Tên (VI)'}</TableHead>
                      <TableHead>{language === 'en' ? 'Category' : 'Danh mục'}</TableHead>
                      <TableHead>{language === 'en' ? 'Description' : 'Mô tả'}</TableHead>
                      <TableHead className="w-24">{language === 'en' ? 'Actions' : 'Thao tác'}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {feedAdditivesData.map((item) => (
                      <TableRow key={item.key} data-testid={`row-feed-additive-${item.key}`}>
                        <TableCell><Badge variant="outline">{item.key}</Badge></TableCell>
                        <TableCell>{item.nameEn}</TableCell>
                        <TableCell>{item.nameVi}</TableCell>
                        <TableCell><Badge>{item.category}</Badge></TableCell>
                        <TableCell className="text-muted-foreground">{item.description}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button variant="ghost" size="icon" onClick={() => handleEdit(item)} data-testid={`button-edit-additive-${item.key}`}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="text-destructive" onClick={() => setDeleteTarget({ key: item.key, tab: 'feed-additive' })} data-testid={`button-delete-additive-${item.key}`}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>

            <TabsContent value="harvest-summary" className="mt-0">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-medium flex items-center gap-2">
                  <Settings className="h-4 w-4" />
                  {language === 'en' ? 'Harvest Summary Settings' : 'Cài đặt tóm tắt thu hoạch'}
                </h3>
              </div>
              
              {isLoadingSettings ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : harvestSettings ? (
                <div className="space-y-6">
                  <div className="border rounded-lg p-4 space-y-4">
                    <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
                      {language === 'en' ? 'Media Settings' : 'Cài đặt phương tiện'}
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label>{language === 'en' ? 'Maximum Photos' : 'Số ảnh tối đa'}</Label>
                        <Select 
                          value={String(harvestSettings.maxPhotos)} 
                          onValueChange={(v) => handleSettingChange('maxPhotos', parseInt(v))}
                        >
                          <SelectTrigger data-testid="select-max-photos">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                              <SelectItem key={n} value={String(n)}>{n}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>{language === 'en' ? 'Maximum Videos' : 'Số video tối đa'}</Label>
                        <Select 
                          value={String(harvestSettings.maxVideos)} 
                          onValueChange={(v) => handleSettingChange('maxVideos', parseInt(v))}
                        >
                          <SelectTrigger data-testid="select-max-videos">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {[0, 1, 2, 3, 4, 5].map((n) => (
                              <SelectItem key={n} value={String(n)}>{n}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>{language === 'en' ? 'Media Quality' : 'Chất lượng phương tiện'}</Label>
                        <Select 
                          value={harvestSettings.mediaQuality} 
                          onValueChange={(v) => handleSettingChange('mediaQuality', v)}
                        >
                          <SelectTrigger data-testid="select-media-quality">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="low">{language === 'en' ? 'Low (save storage)' : 'Thấp (tiết kiệm lưu trữ)'}</SelectItem>
                            <SelectItem value="medium">{language === 'en' ? 'Medium' : 'Trung bình'}</SelectItem>
                            <SelectItem value="high">{language === 'en' ? 'High' : 'Cao'}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>

                  <div className="border rounded-lg p-4 space-y-4">
                    <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
                      {language === 'en' ? 'Display Fields' : 'Các trường hiển thị'}
                    </h4>
                    <p className="text-sm text-muted-foreground">
                      {language === 'en' 
                        ? 'Choose which fields to display on the public harvest summary page.' 
                        : 'Chọn các trường hiển thị trên trang tóm tắt thu hoạch công khai.'}
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {([
                        ['showTotalFeed', 'Total Feed', 'Tổng thức ăn'],
                        ['showTotalMortality', 'Total Mortality', 'Tổng tử vong'],
                        ['showBiomass', 'Biomass', 'Sinh khối'],
                        ['showWaterQuality', 'Water Quality', 'Chất lượng nước'],
                        ['showShrimpType', 'Shrimp Type', 'Loại tôm'],
                        ['showHarvestMethod', 'Harvest Method', 'Phương pháp thu hoạch'],
                        ['showDateRange', 'Date Range', 'Khoảng thời gian'],
                        ['showNotes', 'Notes', 'Ghi chú'],
                      ] as const).map(([field, labelEn, labelVi]) => (
                        <div key={field} className="flex items-center justify-between p-3 border rounded-lg">
                          <Label htmlFor={`show-${field}`} className="cursor-pointer">
                            {language === 'en' ? labelEn : labelVi}
                          </Label>
                          <Switch
                            id={`show-${field}`}
                            checked={(harvestSettings as any)[field]}
                            onCheckedChange={(v) => handleSettingChange(field, v)}
                            data-testid={`switch-${field}`}
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {updateSettingsMutation.isPending && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {language === 'en' ? 'Saving...' : 'Đang lưu...'}
                    </div>
                  )}
                </div>
              ) : null}
            </TabsContent>
          </CardContent>
        </Tabs>
      </Card>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingKey
                ? (language === 'en' ? 'Edit Item' : 'Sửa mục')
                : (language === 'en' ? 'Add New Item' : 'Thêm mục mới')}
            </DialogTitle>
            <DialogDescription>
              {language === 'en' ? 'Fill in the details below' : 'Điền thông tin bên dưới'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Key *</Label>
              <Input
                placeholder="unique_key"
                value={form.key}
                onChange={(e) => setForm(f => ({ ...f, key: e.target.value }))}
                disabled={!!editingKey}
                data-testid="input-catalog-key"
              />
            </div>
            <div className="space-y-2">
              <Label>{language === 'en' ? 'Name (English)' : 'Tên (Tiếng Anh)'} *</Label>
              <Input
                placeholder="Name in English"
                value={form.nameEn}
                onChange={(e) => setForm(f => ({ ...f, nameEn: e.target.value }))}
                data-testid="input-catalog-name-en"
              />
            </div>
            <div className="space-y-2">
              <Label>{language === 'en' ? 'Name (Vietnamese)' : 'Tên (Tiếng Việt)'} *</Label>
              <Input
                placeholder="Tên tiếng Việt"
                value={form.nameVi}
                onChange={(e) => setForm(f => ({ ...f, nameVi: e.target.value }))}
                data-testid="input-catalog-name-vi"
              />
            </div>

            {activeTab === 'feed' && (
              <div className="space-y-2">
                <Label>Protein %</Label>
                <Input
                  type="number"
                  placeholder="0"
                  value={form.protein}
                  onChange={(e) => setForm(f => ({ ...f, protein: e.target.value }))}
                  data-testid="input-catalog-protein"
                />
              </div>
            )}

            {(activeTab === 'treatment' || activeTab === 'supplement' || activeTab === 'feed-additive') && (
              <div className="space-y-2">
                <Label>{language === 'en' ? 'Category' : 'Danh mục'}</Label>
                <Input
                  placeholder={language === 'en' ? 'e.g. Antibiotic, Mineral' : 'VD: Kháng sinh, Khoáng'}
                  value={form.category}
                  onChange={(e) => setForm(f => ({ ...f, category: e.target.value }))}
                  data-testid="input-catalog-category"
                />
              </div>
            )}

            {activeTab === 'diagnosis' && (
              <div className="space-y-2">
                <Label>{language === 'en' ? 'Symptoms' : 'Triệu chứng'}</Label>
                <Input
                  placeholder={language === 'en' ? 'Common symptoms' : 'Triệu chứng thường gặp'}
                  value={form.symptoms}
                  onChange={(e) => setForm(f => ({ ...f, symptoms: e.target.value }))}
                  data-testid="input-catalog-symptoms"
                />
              </div>
            )}

            <div className="space-y-2">
              <Label>{language === 'en' ? 'Description' : 'Mô tả'}</Label>
              <Textarea
                placeholder={language === 'en' ? 'Enter description...' : 'Nhập mô tả...'}
                value={form.description}
                onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))}
                data-testid="input-catalog-description"
              />
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setIsModalOpen(false)} data-testid="button-catalog-cancel">
                {language === 'en' ? 'Cancel' : 'Hủy'}
              </Button>
              <Button className="gradient-bg border-0" onClick={handleSave} disabled={isSaving} data-testid="button-catalog-save">
                {isSaving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                {language === 'en' ? 'Save' : 'Lưu'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {language === 'en' ? 'Confirm Delete' : 'Xác nhận xóa'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {language === 'en'
                ? `Are you sure you want to delete "${deleteTarget?.key}"? This action cannot be undone.`
                : `Bạn có chắc muốn xóa "${deleteTarget?.key}"? Hành động này không thể hoàn tác.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-delete-cancel">
              {language === 'en' ? 'Cancel' : 'Hủy'}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteTarget && deleteMutation.mutate({ tab: deleteTarget.tab, key: deleteTarget.key })}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-delete-confirm"
            >
              {deleteMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {language === 'en' ? 'Delete' : 'Xóa'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
