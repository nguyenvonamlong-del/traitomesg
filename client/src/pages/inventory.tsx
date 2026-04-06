import { useState, useMemo } from 'react';
import { Package, Utensils, Pill, Sparkles, Calendar, Filter } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useLanguage } from '@/contexts/language-context';
import { useAppData } from '@/contexts/app-data-context';

type DatePreset = 'last7' | 'last30' | 'last90' | 'custom';

function getDateRange(preset: DatePreset, startDate: string, endDate: string) {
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

export default function InventoryPage() {
  const { language } = useLanguage();
  const { dailyReports, feedTypes, treatmentTypes, supplementTypes, ponds } = useAppData();

  const [datePreset, setDatePreset] = useState<DatePreset>('last30');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedPonds, setSelectedPonds] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState('feed');

  const pondIds = useMemo(() => {
    return ponds.map(p => p.pondId).sort();
  }, [ponds]);

  const togglePond = (pondId: string) => {
    setSelectedPonds(prev =>
      prev.includes(pondId) ? prev.filter(p => p !== pondId) : [...prev, pondId]
    );
  };

  const selectAllPonds = () => {
    setSelectedPonds(pondIds);
  };

  const clearPonds = () => {
    setSelectedPonds([]);
  };

  const filteredReports = useMemo(() => {
    const { start, end } = getDateRange(datePreset, startDate, endDate);
    
    return dailyReports.filter(r => {
      const dateMatch = (!start || r.date >= start) && (!end || r.date <= end);
      const pondMatch = selectedPonds.length === 0 || selectedPonds.includes(r.pondId);
      return dateMatch && pondMatch;
    });
  }, [dailyReports, datePreset, startDate, endDate, selectedPonds]);

  const feedUsage = useMemo(() => {
    const usage: Record<string, { typeKey: string; name: string; totalKg: number; feedCount: number }> = {};
    
    filteredReports.forEach(report => {
      const feedTypeKey = report.feedTypeKey || 'unknown';
      const feedTypeName = feedTypes.find(f => f.key === feedTypeKey);
      const name = feedTypeName 
        ? (language === 'en' ? feedTypeName.nameEn : feedTypeName.nameVi)
        : feedTypeKey;
      
      if (!usage[feedTypeKey]) {
        usage[feedTypeKey] = { typeKey: feedTypeKey, name, totalKg: 0, feedCount: 0 };
      }
      usage[feedTypeKey].totalKg += report.foodAmount;
      usage[feedTypeKey].feedCount += report.numberOfFeed;
    });
    
    return Object.values(usage).sort((a, b) => b.totalKg - a.totalKg);
  }, [filteredReports, feedTypes, language]);

  const treatmentUsage = useMemo(() => {
    const usage: Record<string, { typeKey: string; name: string; totalAmount: number; applicationCount: number; unit: string }> = {};
    
    filteredReports.forEach(report => {
      if (report.treatments) {
        report.treatments.forEach((treatment: { typeKey?: string; typeName?: string; dosage?: number; unit?: string }) => {
          const typeKey = treatment.typeKey || 'unknown';
          const treatmentType = treatmentTypes.find(t => t.key === typeKey);
          const name = treatmentType 
            ? (language === 'en' ? treatmentType.nameEn : treatmentType.nameVi)
            : (treatment.typeName || typeKey);
          const unit = treatment.unit || '';
          
          if (!usage[typeKey]) {
            usage[typeKey] = { typeKey, name, totalAmount: 0, applicationCount: 0, unit };
          }
          usage[typeKey].totalAmount += treatment.dosage || 0;
          usage[typeKey].applicationCount += 1;
        });
      }
    });
    
    return Object.values(usage).sort((a, b) => b.totalAmount - a.totalAmount);
  }, [filteredReports, treatmentTypes, language]);

  const supplementUsage = useMemo(() => {
    const usage: Record<string, { typeKey: string; name: string; totalAmount: number; applicationCount: number; unit: string }> = {};
    
    filteredReports.forEach(report => {
      if (report.supplements) {
        report.supplements.forEach((supplement: { typeKey?: string; typeName?: string; dosage?: number; unit?: string }) => {
          const typeKey = supplement.typeKey || 'unknown';
          const supplementType = supplementTypes.find(s => s.key === typeKey);
          const name = supplementType 
            ? (language === 'en' ? supplementType.nameEn : supplementType.nameVi)
            : (supplement.typeName || typeKey);
          const unit = supplement.unit || '';
          
          if (!usage[typeKey]) {
            usage[typeKey] = { typeKey, name, totalAmount: 0, applicationCount: 0, unit };
          }
          usage[typeKey].totalAmount += supplement.dosage || 0;
          usage[typeKey].applicationCount += 1;
        });
      }
    });
    
    return Object.values(usage).sort((a, b) => b.totalAmount - a.totalAmount);
  }, [filteredReports, supplementTypes, language]);

  const totalFeedKg = feedUsage.reduce((sum, f) => sum + f.totalKg, 0);
  const totalTreatments = treatmentUsage.reduce((sum, t) => sum + t.applicationCount, 0);
  const totalSupplements = supplementUsage.reduce((sum, s) => sum + s.applicationCount, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-inventory-title">
          {language === 'en' ? 'Inventory' : 'Kho Hàng'}
        </h1>
        <p className="text-muted-foreground">
          {language === 'en' 
            ? 'Track feed, treatments, and supplements usage across your farm'
            : 'Theo dõi sử dụng thức ăn, thuốc điều trị và bổ sung trên trang trại'}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {language === 'en' ? 'Total Feed Used' : 'Tổng Thức Ăn Đã Dùng'}
            </CardTitle>
            <Utensils className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalFeedKg.toFixed(1)} kg</div>
            <p className="text-xs text-muted-foreground">
              {language === 'en' ? 'In selected period' : 'Trong khoảng thời gian đã chọn'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {language === 'en' ? 'Treatment Applications' : 'Số Lần Điều Trị'}
            </CardTitle>
            <Pill className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalTreatments}</div>
            <p className="text-xs text-muted-foreground">
              {language === 'en' ? `${treatmentUsage.length} types used` : `${treatmentUsage.length} loại đã dùng`}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {language === 'en' ? 'Supplement Applications' : 'Số Lần Bổ Sung'}
            </CardTitle>
            <Sparkles className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalSupplements}</div>
            <p className="text-xs text-muted-foreground">
              {language === 'en' ? `${supplementUsage.length} types used` : `${supplementUsage.length} loại đã dùng`}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            {language === 'en' ? 'Filters' : 'Bộ Lọc'}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              {language === 'en' ? 'Date Range:' : 'Khoảng Thời Gian:'}
            </span>
            <div className="flex flex-wrap gap-2">
              <Button
                variant={datePreset === 'last7' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setDatePreset('last7')}
                data-testid="button-date-last7"
              >
                {language === 'en' ? 'Last 7 Days' : '7 Ngày Qua'}
              </Button>
              <Button
                variant={datePreset === 'last30' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setDatePreset('last30')}
                data-testid="button-date-last30"
              >
                {language === 'en' ? 'Last 30 Days' : '30 Ngày Qua'}
              </Button>
              <Button
                variant={datePreset === 'last90' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setDatePreset('last90')}
                data-testid="button-date-last90"
              >
                {language === 'en' ? 'Last 90 Days' : '90 Ngày Qua'}
              </Button>
              <Button
                variant={datePreset === 'custom' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setDatePreset('custom')}
                data-testid="button-date-custom"
              >
                {language === 'en' ? 'Custom' : 'Tùy Chỉnh'}
              </Button>
            </div>
          </div>

          {datePreset === 'custom' && (
            <div className="flex flex-wrap items-center gap-2">
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-40"
                data-testid="input-start-date"
              />
              <span className="text-muted-foreground">→</span>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-40"
                data-testid="input-end-date"
              />
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">
                {language === 'en' ? 'Ponds:' : 'Ao:'}
                {selectedPonds.length > 0 && (
                  <Badge variant="secondary" className="ml-2">{selectedPonds.length}</Badge>
                )}
              </span>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={selectAllPonds} data-testid="button-select-all-ponds">
                  {language === 'en' ? 'Select All' : 'Chọn Tất Cả'}
                </Button>
                <Button variant="ghost" size="sm" onClick={clearPonds} data-testid="button-clear-ponds">
                  {language === 'en' ? 'Clear' : 'Xóa'}
                </Button>
              </div>
            </div>
            <ScrollArea className="h-24">
              <div className="flex flex-wrap gap-2">
                {pondIds.map((pondId) => (
                  <div
                    key={pondId}
                    className={`flex items-center gap-1 px-2 py-1 rounded-md border cursor-pointer transition-colors ${
                      selectedPonds.includes(pondId)
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-card hover:bg-accent'
                    }`}
                    onClick={() => togglePond(pondId)}
                    data-testid={`pond-filter-${pondId}`}
                  >
                    <Checkbox
                      checked={selectedPonds.includes(pondId)}
                      className="pointer-events-none"
                    />
                    <span className="text-sm">{pondId}</span>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            {language === 'en' ? 'Usage Details' : 'Chi Tiết Sử Dụng'}
          </CardTitle>
          <CardDescription>
            {language === 'en'
              ? `Showing data from ${filteredReports.length} reports`
              : `Hiển thị dữ liệu từ ${filteredReports.length} báo cáo`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="feed" className="flex items-center gap-2" data-testid="tab-feed">
                <Utensils className="h-4 w-4" />
                {language === 'en' ? 'Feed' : 'Thức Ăn'}
              </TabsTrigger>
              <TabsTrigger value="treatments" className="flex items-center gap-2" data-testid="tab-treatments">
                <Pill className="h-4 w-4" />
                {language === 'en' ? 'Treatments' : 'Điều Trị'}
              </TabsTrigger>
              <TabsTrigger value="supplements" className="flex items-center gap-2" data-testid="tab-supplements">
                <Sparkles className="h-4 w-4" />
                {language === 'en' ? 'Supplements' : 'Bổ Sung'}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="feed" className="mt-4">
              {feedUsage.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  {language === 'en' ? 'No feed usage data in selected period' : 'Không có dữ liệu thức ăn trong khoảng thời gian đã chọn'}
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{language === 'en' ? 'Feed Type' : 'Loại Thức Ăn'}</TableHead>
                      <TableHead className="text-right">{language === 'en' ? 'Total Used (kg)' : 'Tổng Đã Dùng (kg)'}</TableHead>
                      <TableHead className="text-right">{language === 'en' ? 'Feed Count' : 'Số Lần Cho Ăn'}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {feedUsage.map((item) => (
                      <TableRow key={item.typeKey} data-testid={`row-feed-${item.typeKey}`}>
                        <TableCell className="font-medium">{item.name}</TableCell>
                        <TableCell className="text-right">{item.totalKg.toFixed(1)}</TableCell>
                        <TableCell className="text-right">{item.feedCount}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow className="font-bold bg-muted/50">
                      <TableCell>{language === 'en' ? 'Total' : 'Tổng'}</TableCell>
                      <TableCell className="text-right">{totalFeedKg.toFixed(1)}</TableCell>
                      <TableCell className="text-right">{feedUsage.reduce((sum, f) => sum + f.feedCount, 0)}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              )}
            </TabsContent>

            <TabsContent value="treatments" className="mt-4">
              {treatmentUsage.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  {language === 'en' ? 'No treatment usage data in selected period' : 'Không có dữ liệu điều trị trong khoảng thời gian đã chọn'}
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{language === 'en' ? 'Treatment Type' : 'Loại Điều Trị'}</TableHead>
                      <TableHead className="text-right">{language === 'en' ? 'Total Amount' : 'Tổng Số Lượng'}</TableHead>
                      <TableHead>{language === 'en' ? 'Unit' : 'Đơn Vị'}</TableHead>
                      <TableHead className="text-right">{language === 'en' ? 'Applications' : 'Số Lần Áp Dụng'}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {treatmentUsage.map((item) => (
                      <TableRow key={item.typeKey} data-testid={`row-treatment-${item.typeKey}`}>
                        <TableCell className="font-medium">{item.name}</TableCell>
                        <TableCell className="text-right">{item.totalAmount.toFixed(2)}</TableCell>
                        <TableCell>{item.unit}</TableCell>
                        <TableCell className="text-right">{item.applicationCount}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow className="font-bold bg-muted/50">
                      <TableCell>{language === 'en' ? 'Total' : 'Tổng'}</TableCell>
                      <TableCell className="text-right">{treatmentUsage.reduce((sum, t) => sum + t.totalAmount, 0).toFixed(2)}</TableCell>
                      <TableCell className="text-right">{totalTreatments}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              )}
            </TabsContent>

            <TabsContent value="supplements" className="mt-4">
              {supplementUsage.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  {language === 'en' ? 'No supplement usage data in selected period' : 'Không có dữ liệu bổ sung trong khoảng thời gian đã chọn'}
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{language === 'en' ? 'Supplement Type' : 'Loại Bổ Sung'}</TableHead>
                      <TableHead className="text-right">{language === 'en' ? 'Total Amount' : 'Tổng Số Lượng'}</TableHead>
                      <TableHead>{language === 'en' ? 'Unit' : 'Đơn Vị'}</TableHead>
                      <TableHead className="text-right">{language === 'en' ? 'Applications' : 'Số Lần Áp Dụng'}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {supplementUsage.map((item) => (
                      <TableRow key={item.typeKey} data-testid={`row-supplement-${item.typeKey}`}>
                        <TableCell className="font-medium">{item.name}</TableCell>
                        <TableCell className="text-right">{item.totalAmount.toFixed(2)}</TableCell>
                        <TableCell>{item.unit}</TableCell>
                        <TableCell className="text-right">{item.applicationCount}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow className="font-bold bg-muted/50">
                      <TableCell>{language === 'en' ? 'Total' : 'Tổng'}</TableCell>
                      <TableCell className="text-right">{supplementUsage.reduce((sum, s) => sum + s.totalAmount, 0).toFixed(2)}</TableCell>
                      <TableCell className="text-right">{totalSupplements}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
