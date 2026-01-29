import { useState } from 'react';
import { BookOpen, Plus, Edit, Trash2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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

export default function CatalogsPage() {
  const { language } = useLanguage();
  const { shrimpTypes, feedTypes, treatmentTypes, supplementTypes, diagnosisTypes } = useAppData();
  const { hasPermission } = useAuth();
  const [activeTab, setActiveTab] = useState('shrimp');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<unknown>(null);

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
            <TabsList className="grid grid-cols-5 w-full max-w-2xl">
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
