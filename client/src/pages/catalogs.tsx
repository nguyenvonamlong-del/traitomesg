import { useState } from 'react';
import { BookOpen, Plus, Edit, Trash2, Settings, Loader2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useLanguage } from '@/contexts/language-context';
import { useAppData } from '@/contexts/app-data-context';
import { useAuth } from '@/contexts/auth-context';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import type { HarvestSummarySettings } from '@shared/schema';

export default function CatalogsPage() {
  const { language } = useLanguage();
  const { shrimpTypes, feedTypes, treatmentTypes, supplementTypes, diagnosisTypes } = useAppData();
  const { hasPermission } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('shrimp');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<unknown>(null);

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
    setEditItem(null);
    setIsModalOpen(true);
  };

  const handleEdit = (item: unknown) => {
    setEditItem(item);
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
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
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <CardHeader className="border-b pb-0">
            <TabsList className="grid grid-cols-6 w-full max-w-3xl">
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
              <TabsTrigger value="harvest-summary" data-testid="tab-harvest-summary">
                {language === 'en' ? 'Harvest Summary' : 'Tóm tắt thu hoạch'}
              </TabsTrigger>
            </TabsList>
          </CardHeader>

          <CardContent className="pt-6">
            {/* Shrimp Types */}
            <TabsContent value="shrimp" className="mt-0">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-medium">{language === 'en' ? 'Shrimp Types' : 'Loại tôm'} ({shrimpTypes.length})</h3>
                <Button size="sm" onClick={handleAdd} data-testid="button-add-shrimp">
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
                      <TableHead>{language === 'en' ? 'Description' : 'Mô tả'}</TableHead>
                      <TableHead className="w-24">{language === 'en' ? 'Actions' : 'Thao tác'}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {shrimpTypes.map((type) => (
                      <TableRow key={type.key}>
                        <TableCell><Badge variant="outline">{type.key}</Badge></TableCell>
                        <TableCell>{type.nameEn}</TableCell>
                        <TableCell>{type.nameVi}</TableCell>
                        <TableCell className="text-muted-foreground">{type.description}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button variant="ghost" size="icon" onClick={() => handleEdit(type)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="text-destructive">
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

            {/* Feed Types */}
            <TabsContent value="feed" className="mt-0">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-medium">{language === 'en' ? 'Feed Types' : 'Loại thức ăn'} ({feedTypes.length})</h3>
                <Button size="sm" onClick={handleAdd}>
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
                      <TableHead>{language === 'en' ? 'Protein %' : 'Protein %'}</TableHead>
                      <TableHead>{language === 'en' ? 'Description' : 'Mô tả'}</TableHead>
                      <TableHead className="w-24">{language === 'en' ? 'Actions' : 'Thao tác'}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {feedTypes.map((type) => (
                      <TableRow key={type.key}>
                        <TableCell><Badge variant="outline">{type.key}</Badge></TableCell>
                        <TableCell>{type.nameEn}</TableCell>
                        <TableCell>{type.nameVi}</TableCell>
                        <TableCell>{type.protein}%</TableCell>
                        <TableCell className="text-muted-foreground">{type.description}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button variant="ghost" size="icon" onClick={() => handleEdit(type)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="text-destructive">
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

            {/* Treatment Types */}
            <TabsContent value="treatment" className="mt-0">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-medium">{language === 'en' ? 'Treatment Types' : 'Loại điều trị'} ({treatmentTypes.length})</h3>
                <Button size="sm" onClick={handleAdd}>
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
                      <TableHead>{language === 'en' ? 'Category' : 'Danh mục'}</TableHead>
                      <TableHead>{language === 'en' ? 'Description' : 'Mô tả'}</TableHead>
                      <TableHead className="w-24">{language === 'en' ? 'Actions' : 'Thao tác'}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {treatmentTypes.map((type) => (
                      <TableRow key={type.key}>
                        <TableCell><Badge variant="outline">{type.key}</Badge></TableCell>
                        <TableCell>{type.nameEn}</TableCell>
                        <TableCell>{type.nameVi}</TableCell>
                        <TableCell><Badge>{type.category}</Badge></TableCell>
                        <TableCell className="text-muted-foreground">{type.description}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button variant="ghost" size="icon" onClick={() => handleEdit(type)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="text-destructive">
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

            {/* Supplement Types */}
            <TabsContent value="supplement" className="mt-0">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-medium">{language === 'en' ? 'Supplement Types' : 'Loại bổ sung'} ({supplementTypes.length})</h3>
                <Button size="sm" onClick={handleAdd}>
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
                      <TableHead>{language === 'en' ? 'Category' : 'Danh mục'}</TableHead>
                      <TableHead>{language === 'en' ? 'Description' : 'Mô tả'}</TableHead>
                      <TableHead className="w-24">{language === 'en' ? 'Actions' : 'Thao tác'}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {supplementTypes.map((type) => (
                      <TableRow key={type.key}>
                        <TableCell><Badge variant="outline">{type.key}</Badge></TableCell>
                        <TableCell>{type.nameEn}</TableCell>
                        <TableCell>{type.nameVi}</TableCell>
                        <TableCell><Badge variant="secondary">{type.category}</Badge></TableCell>
                        <TableCell className="text-muted-foreground">{type.description}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button variant="ghost" size="icon" onClick={() => handleEdit(type)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="text-destructive">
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

            {/* Diagnosis Types */}
            <TabsContent value="diagnosis" className="mt-0">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-medium">{language === 'en' ? 'Diagnosis Types' : 'Loại chẩn đoán'} ({diagnosisTypes.length})</h3>
                <Button size="sm" onClick={handleAdd}>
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
                      <TableHead>{language === 'en' ? 'Symptoms' : 'Triệu chứng'}</TableHead>
                      <TableHead>{language === 'en' ? 'Description' : 'Mô tả'}</TableHead>
                      <TableHead className="w-24">{language === 'en' ? 'Actions' : 'Thao tác'}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {diagnosisTypes.map((type) => (
                      <TableRow key={type.key}>
                        <TableCell><Badge variant="outline">{type.key}</Badge></TableCell>
                        <TableCell>{type.nameEn}</TableCell>
                        <TableCell>{type.nameVi}</TableCell>
                        <TableCell className="text-muted-foreground text-sm">{type.symptoms}</TableCell>
                        <TableCell className="text-muted-foreground">{type.description}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button variant="ghost" size="icon" onClick={() => handleEdit(type)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="text-destructive">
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

            {/* Harvest Summary Settings */}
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
                  {/* Media Settings */}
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

                  {/* Display Fields Settings */}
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
                      <div className="flex items-center justify-between p-3 border rounded-lg">
                        <Label htmlFor="show-total-feed" className="cursor-pointer">
                          {language === 'en' ? 'Total Feed' : 'Tổng thức ăn'}
                        </Label>
                        <Switch
                          id="show-total-feed"
                          checked={harvestSettings.showTotalFeed}
                          onCheckedChange={(v) => handleSettingChange('showTotalFeed', v)}
                          data-testid="switch-show-total-feed"
                        />
                      </div>
                      <div className="flex items-center justify-between p-3 border rounded-lg">
                        <Label htmlFor="show-total-mortality" className="cursor-pointer">
                          {language === 'en' ? 'Total Mortality' : 'Tổng tử vong'}
                        </Label>
                        <Switch
                          id="show-total-mortality"
                          checked={harvestSettings.showTotalMortality}
                          onCheckedChange={(v) => handleSettingChange('showTotalMortality', v)}
                          data-testid="switch-show-total-mortality"
                        />
                      </div>
                      <div className="flex items-center justify-between p-3 border rounded-lg">
                        <Label htmlFor="show-biomass" className="cursor-pointer">
                          {language === 'en' ? 'Biomass' : 'Sinh khối'}
                        </Label>
                        <Switch
                          id="show-biomass"
                          checked={harvestSettings.showBiomass}
                          onCheckedChange={(v) => handleSettingChange('showBiomass', v)}
                          data-testid="switch-show-biomass"
                        />
                      </div>
                      <div className="flex items-center justify-between p-3 border rounded-lg">
                        <Label htmlFor="show-water-quality" className="cursor-pointer">
                          {language === 'en' ? 'Water Quality' : 'Chất lượng nước'}
                        </Label>
                        <Switch
                          id="show-water-quality"
                          checked={harvestSettings.showWaterQuality}
                          onCheckedChange={(v) => handleSettingChange('showWaterQuality', v)}
                          data-testid="switch-show-water-quality"
                        />
                      </div>
                      <div className="flex items-center justify-between p-3 border rounded-lg">
                        <Label htmlFor="show-shrimp-type" className="cursor-pointer">
                          {language === 'en' ? 'Shrimp Type' : 'Loại tôm'}
                        </Label>
                        <Switch
                          id="show-shrimp-type"
                          checked={harvestSettings.showShrimpType}
                          onCheckedChange={(v) => handleSettingChange('showShrimpType', v)}
                          data-testid="switch-show-shrimp-type"
                        />
                      </div>
                      <div className="flex items-center justify-between p-3 border rounded-lg">
                        <Label htmlFor="show-harvest-method" className="cursor-pointer">
                          {language === 'en' ? 'Harvest Method' : 'Phương pháp thu hoạch'}
                        </Label>
                        <Switch
                          id="show-harvest-method"
                          checked={harvestSettings.showHarvestMethod}
                          onCheckedChange={(v) => handleSettingChange('showHarvestMethod', v)}
                          data-testid="switch-show-harvest-method"
                        />
                      </div>
                      <div className="flex items-center justify-between p-3 border rounded-lg">
                        <Label htmlFor="show-date-range" className="cursor-pointer">
                          {language === 'en' ? 'Date Range' : 'Khoảng thời gian'}
                        </Label>
                        <Switch
                          id="show-date-range"
                          checked={harvestSettings.showDateRange}
                          onCheckedChange={(v) => handleSettingChange('showDateRange', v)}
                          data-testid="switch-show-date-range"
                        />
                      </div>
                      <div className="flex items-center justify-between p-3 border rounded-lg">
                        <Label htmlFor="show-notes" className="cursor-pointer">
                          {language === 'en' ? 'Notes' : 'Ghi chú'}
                        </Label>
                        <Switch
                          id="show-notes"
                          checked={harvestSettings.showNotes}
                          onCheckedChange={(v) => handleSettingChange('showNotes', v)}
                          data-testid="switch-show-notes"
                        />
                      </div>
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

      {/* Add/Edit Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editItem
                ? (language === 'en' ? 'Edit Item' : 'Sửa mục')
                : (language === 'en' ? 'Add New Item' : 'Thêm mục mới')}
            </DialogTitle>
            <DialogDescription>
              {language === 'en' ? 'Fill in the details below' : 'Điền thông tin bên dưới'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Key</Label>
              <Input placeholder="unique_key" />
            </div>
            <div className="space-y-2">
              <Label>{language === 'en' ? 'Name (English)' : 'Tên (Tiếng Anh)'}</Label>
              <Input placeholder="Name in English" />
            </div>
            <div className="space-y-2">
              <Label>{language === 'en' ? 'Name (Vietnamese)' : 'Tên (Tiếng Việt)'}</Label>
              <Input placeholder="Tên tiếng Việt" />
            </div>
            <div className="space-y-2">
              <Label>{language === 'en' ? 'Description' : 'Mô tả'}</Label>
              <Textarea placeholder={language === 'en' ? 'Enter description...' : 'Nhập mô tả...'} />
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setIsModalOpen(false)}>
                {language === 'en' ? 'Cancel' : 'Hủy'}
              </Button>
              <Button className="gradient-bg border-0" onClick={() => setIsModalOpen(false)}>
                {language === 'en' ? 'Save' : 'Lưu'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
