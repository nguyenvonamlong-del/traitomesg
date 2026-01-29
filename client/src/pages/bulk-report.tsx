import { useState } from 'react';
import { Loader2, FileStack, Check } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/contexts/language-context';
import { useAppData } from '@/contexts/app-data-context';
import { useAuth } from '@/contexts/auth-context';

interface BulkReportRow {
  pondId: string;
  doc: number;
  sizeG: number;
  adgGPerDay: number;
  foodAmount: number;
  numberOfFeed: number;
  dissolvedOxygen: number;
  temperature: number;
  pH: number;
  mortalityKg: number;
}

export default function BulkReportPage() {
  const { language } = useLanguage();
  const { ponds } = useAppData();
  const { canAccessPond, hasPermission } = useAuth();
  const { toast } = useToast();
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const accessiblePonds = ponds.filter((p) => canAccessPond(p.pondId));

  const [reportData, setReportData] = useState<BulkReportRow[]>(
    accessiblePonds.map((pond) => ({
      pondId: pond.pondId,
      doc: 30,
      sizeG: 0,
      adgGPerDay: 0,
      foodAmount: 0,
      numberOfFeed: 4,
      dissolvedOxygen: 6,
      temperature: 28,
      pH: 8,
      mortalityKg: 0,
    }))
  );

  const updateRow = (pondId: string, field: keyof BulkReportRow, value: number) => {
    setReportData((prev) =>
      prev.map((row) =>
        row.pondId === pondId ? { ...row, [field]: value } : row
      )
    );
  };

  const handleSubmit = async () => {
    setIsLoading(true);
    // Generate idempotency key
    const idempotencyKey = `bulk-${date}-${Date.now()}`;
    console.log('Submitting bulk report with idempotency key:', idempotencyKey);
    
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 1500));

    console.log('Bulk report data:', reportData);
    setIsLoading(false);
    setIsSuccess(true);

    toast({
      title: language === 'en' ? 'Bulk Report Submitted' : 'Báo cáo hàng loạt đã gửi',
      description: language === 'en'
        ? `${reportData.length} pond reports have been saved.`
        : `${reportData.length} báo cáo ao đã được lưu.`,
    });

    setTimeout(() => {
      setIsSuccess(false);
    }, 3000);
  };

  if (!hasPermission('bulk_operations')) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">
          {language === 'en' ? 'You do not have permission to access this page.' : 'Bạn không có quyền truy cập trang này.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2" data-testid="text-bulk-report-title">
          <FileStack className="h-6 w-6" />
          {language === 'en' ? 'Bulk Report' : 'Báo cáo hàng loạt'}
        </h1>
        <p className="text-muted-foreground">
          {language === 'en' ? 'Submit daily reports for multiple ponds at once' : 'Gửi báo cáo hàng ngày cho nhiều ao cùng lúc'}
        </p>
      </div>

      {/* Date Selection */}
      <Card>
        <CardHeader>
          <CardTitle>{language === 'en' ? 'Report Date' : 'Ngày báo cáo'}</CardTitle>
          <CardDescription>
            {language === 'en' ? 'Select the date for all reports' : 'Chọn ngày cho tất cả báo cáo'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="max-w-xs"
            data-testid="input-bulk-date"
          />
        </CardContent>
      </Card>

      {/* Bulk Data Entry */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div>
            <CardTitle>{language === 'en' ? 'Pond Data' : 'Dữ liệu ao'}</CardTitle>
            <CardDescription>
              {language === 'en' ? `Enter data for ${accessiblePonds.length} ponds` : `Nhập dữ liệu cho ${accessiblePonds.length} ao`}
            </CardDescription>
          </div>
          {isSuccess && (
            <div className="flex items-center gap-2 text-green-600">
              <Check className="h-5 w-5" />
              <span>{language === 'en' ? 'Saved!' : 'Đã lưu!'}</span>
            </div>
          )}
        </CardHeader>
        <CardContent>
          <div className="border rounded-lg overflow-hidden">
            <ScrollArea className="h-[500px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="sticky left-0 bg-card z-10 min-w-[80px]">Pond</TableHead>
                    <TableHead className="min-w-[80px]">DOC</TableHead>
                    <TableHead className="min-w-[100px]">Size (g)</TableHead>
                    <TableHead className="min-w-[100px]">ADG</TableHead>
                    <TableHead className="min-w-[100px]">Feed (kg)</TableHead>
                    <TableHead className="min-w-[80px]">Feeds</TableHead>
                    <TableHead className="min-w-[100px]">DO (mg/L)</TableHead>
                    <TableHead className="min-w-[100px]">Temp (°C)</TableHead>
                    <TableHead className="min-w-[80px]">pH</TableHead>
                    <TableHead className="min-w-[100px]">Mortality</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reportData.map((row) => (
                    <TableRow key={row.pondId}>
                      <TableCell className="sticky left-0 bg-card font-medium">{row.pondId}</TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          min="1"
                          value={row.doc}
                          onChange={(e) => updateRow(row.pondId, 'doc', parseInt(e.target.value) || 1)}
                          className="w-20"
                          data-testid={`input-doc-${row.pondId}`}
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          value={row.sizeG}
                          onChange={(e) => updateRow(row.pondId, 'sizeG', parseFloat(e.target.value) || 0)}
                          className="w-24"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          step="0.001"
                          min="0"
                          value={row.adgGPerDay}
                          onChange={(e) => updateRow(row.pondId, 'adgGPerDay', parseFloat(e.target.value) || 0)}
                          className="w-24"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          step="0.1"
                          min="0"
                          value={row.foodAmount}
                          onChange={(e) => updateRow(row.pondId, 'foodAmount', parseFloat(e.target.value) || 0)}
                          className="w-24"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          min="1"
                          value={row.numberOfFeed}
                          onChange={(e) => updateRow(row.pondId, 'numberOfFeed', parseInt(e.target.value) || 1)}
                          className="w-20"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          step="0.1"
                          min="0"
                          value={row.dissolvedOxygen}
                          onChange={(e) => updateRow(row.pondId, 'dissolvedOxygen', parseFloat(e.target.value) || 0)}
                          className="w-24"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          step="0.1"
                          min="20"
                          max="40"
                          value={row.temperature}
                          onChange={(e) => updateRow(row.pondId, 'temperature', parseFloat(e.target.value) || 0)}
                          className="w-24"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          max="14"
                          value={row.pH}
                          onChange={(e) => updateRow(row.pondId, 'pH', parseFloat(e.target.value) || 0)}
                          className="w-20"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          value={row.mortalityKg}
                          onChange={(e) => updateRow(row.pondId, 'mortalityKg', parseFloat(e.target.value) || 0)}
                          className="w-24"
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          </div>
        </CardContent>
      </Card>

      {/* Submit */}
      <div className="flex justify-end">
        <Button
          onClick={handleSubmit}
          className="gradient-bg border-0"
          disabled={isLoading}
          data-testid="button-submit-bulk"
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              {language === 'en' ? 'Submitting...' : 'Đang gửi...'}
            </>
          ) : (
            <>
              <FileStack className="mr-2 h-4 w-4" />
              {language === 'en' ? 'Submit All Reports' : 'Gửi tất cả báo cáo'}
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
