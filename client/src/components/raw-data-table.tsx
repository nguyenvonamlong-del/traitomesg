import { useState, useMemo } from 'react';
import { Calendar, Copy, Check, Pill, Sparkles } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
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
import { ShrimpIcon } from '@/components/custom-icons';
import { useLanguage } from '@/contexts/language-context';
import { useAppData } from '@/contexts/app-data-context';

interface RawDataTableProps {
  pondId?: string;
  idPrefix?: string;
  title?: string;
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

export function RawDataTable({ pondId, idPrefix = 'raw', title }: RawDataTableProps) {
  const { language, text } = useLanguage();
  const { dailyReports: allDailyReports, harvests: allHarvests } = useAppData();
  const [copied, setCopied] = useState(false);
  const [datePreset, setDatePreset] = useState<'all' | 'last7' | 'last30' | 'last90' | 'custom'>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null);

  // Filter to specific pond if pondId is provided
  const dailyReports = useMemo(() => {
    if (pondId) {
      return allDailyReports.filter(r => r.pondId === pondId);
    }
    return allDailyReports;
  }, [allDailyReports, pondId]);

  const harvests = useMemo(() => {
    if (pondId) {
      return allHarvests.filter(h => h.pondId === pondId);
    }
    return allHarvests;
  }, [allHarvests, pondId]);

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
      return inDateRange;
    });
  }, [dailyReports, dateRange]);

  const handleSort = (key: string) => {
    setSortConfig((prev) => {
      if (prev?.key === key) {
        return { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' };
      }
      return { key, direction: 'asc' };
    });
  };

  const sortedReports = useMemo(() => {
    if (!sortConfig) return filteredReports;
    return [...filteredReports].sort((a, b) => {
      const aVal = a[sortConfig.key as keyof typeof a];
      const bVal = b[sortConfig.key as keyof typeof b];
      if (aVal === bVal) return 0;
      if (aVal === null || aVal === undefined) return 1;
      if (bVal === null || bVal === undefined) return -1;
      const comparison = aVal < bVal ? -1 : 1;
      return sortConfig.direction === 'asc' ? comparison : -comparison;
    });
  }, [filteredReports, sortConfig]);

  const copyTableData = () => {
    const headers = ['Pond', 'Date', 'DOC', 'Size', 'ADG', 'Feed', 'Feeds', 'Mortality', 'Harvested', 'DO', 'Temp', 'pH', 'NO2', 'NH3', 'Salinity', 'Alkalinity', 'Treatments', 'Supplements'];
    const rows = sortedReports.map((r) => {
      const harvestKey = `${r.pondId}_${r.date}`;
      const harvestedAmount = harvestsByPondDate.get(harvestKey) || 0;
      return [
        r.pondId,
        r.date,
        r.doc,
        r.sizeG.toFixed(2),
        r.adgGPerDay.toFixed(3),
        r.foodAmount.toFixed(1),
        r.numberOfFeed,
        r.mortalityKg.toFixed(2),
        harvestedAmount.toFixed(1),
        r.dissolvedOxygen.toFixed(1),
        r.temperature.toFixed(1),
        r.pH.toFixed(2),
        (r as any).no2MgL != null ? Number((r as any).no2MgL).toFixed(3) : '',
        (r as any).nh3MgL != null ? Number((r as any).nh3MgL).toFixed(3) : '',
        (r as any).salinity != null ? Number((r as any).salinity).toFixed(1) : '',
        (r as any).alkalinityMgL != null ? Number((r as any).alkalinityMgL).toFixed(0) : '',
        r.treatments?.map((t: any) => `${t.typeName || t.typeKey || ''}${t.dosage ? ` ${t.dosage}${t.unit ? t.unit : ''}` : ''}`).join(', ') || '',
        r.supplements?.map((s: any) => `${s.typeName || s.typeKey || ''}${s.dosage ? ` ${s.dosage}${s.unit ? s.unit : ''}` : ''}`).join(', ') || '',
      ].join('\t');
    });
    const data = [headers.join('\t'), ...rows].join('\n');
    navigator.clipboard.writeText(data);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <CardTitle className="text-lg">
              {title || (text('Raw Data', 'Dữ liệu thô'))}
            </CardTitle>
            <Button variant="outline" size="sm" onClick={copyTableData} data-testid={`button-copy-${idPrefix}-data`}>
              {copied ? <Check className="h-4 w-4 mr-1" /> : <Copy className="h-4 w-4 mr-1" />}
              {copied ? (text('Copied!', 'Đã sao chép!')) : (text('Copy', 'Sao chép'))}
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">{text('Date Range:', 'Khoảng thời gian:')}</span>
            </div>
            <div className="flex flex-wrap gap-1">
              {(['all', 'last7', 'last30', 'last90', 'custom'] as const).map((preset) => (
                <Button
                  key={preset}
                  size="sm"
                  variant={datePreset === preset ? 'default' : 'outline'}
                  onClick={() => setDatePreset(preset)}
                  data-testid={`button-${idPrefix}-${preset}`}
                >
                  {preset === 'all' ? (text('All', 'Tất cả')) :
                   preset === 'last7' ? (text('Last 7 days', '7 ngày')) :
                   preset === 'last30' ? (text('Last 30 days', '30 ngày')) :
                   preset === 'last90' ? (text('Last 90 days', '90 ngày')) :
                   (text('Custom', 'Tùy chỉnh'))}
                </Button>
              ))}
            </div>
            {datePreset === 'custom' && (
              <div className="flex items-center gap-2">
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="h-8 w-32"
                  data-testid={`input-${idPrefix}-start-date`}
                />
                <span className="text-muted-foreground">-</span>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="h-8 w-32"
                  data-testid={`input-${idPrefix}-end-date`}
                />
              </div>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="border rounded-lg overflow-hidden">
          <ScrollArea className="h-80">
            <Table>
              <TableHeader>
                <TableRow>
                  {['pondId', 'date', 'doc', 'sizeG', 'adgGPerDay', 'foodAmount', 'numberOfFeed', 'mortalityKg', 'harvestedKg', 'dissolvedOxygen', 'temperature', 'pH', 'no2MgL', 'nh3MgL', 'salinity', 'alkalinityMgL', 'treatments', 'supplements'].map((key) => (
                    <TableHead
                      key={key}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => handleSort(key)}
                    >
                      <div className="flex items-center gap-1">
                        {key === 'pondId' ? 'Pond' :
                         key === 'date' ? (text('Date', 'Ngày')) :
                         key === 'doc' ? 'DOC' :
                         key === 'sizeG' ? 'Size' :
                         key === 'adgGPerDay' ? 'ADG' :
                         key === 'foodAmount' ? 'Feed' :
                         key === 'numberOfFeed' ? 'Feeds' :
                         key === 'mortalityKg' ? 'Mortality' :
                         key === 'harvestedKg' ? (text('Harvested', 'Thu hoạch')) :
                         key === 'dissolvedOxygen' ? 'DO' :
                         key === 'temperature' ? 'Temp' :
                         key === 'pH' ? 'pH' :
                         key === 'no2MgL' ? 'NO₂' :
                         key === 'nh3MgL' ? 'NH₃' :
                         key === 'salinity' ? (text('Sal.', 'Mặn')) :
                         key === 'alkalinityMgL' ? 'Alk.' :
                         key === 'treatments' ? (text('Treat.', 'Đ.Trị')) :
                         (text('Suppl.', 'B.Sung'))}
                        {sortConfig?.key === key && (
                          <span className="text-xs">{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
                        )}
                      </div>
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedReports.slice(0, 100).map((report) => {
                  const harvestKey = `${report.pondId}_${report.date}`;
                  const harvestedAmount = harvestsByPondDate.get(harvestKey) || 0;
                  return (
                    <TableRow key={report.id}>
                      <TableCell className="font-medium">{report.pondId}</TableCell>
                      <TableCell className="text-muted-foreground">{report.date}</TableCell>
                      <TableCell>{report.doc}</TableCell>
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
                      <TableCell className="text-xs">{(report as any).no2MgL != null && (report as any).no2MgL > 0 ? Number((report as any).no2MgL).toFixed(3) : '-'}</TableCell>
                      <TableCell className="text-xs">{(report as any).nh3MgL != null && (report as any).nh3MgL > 0 ? Number((report as any).nh3MgL).toFixed(3) : '-'}</TableCell>
                      <TableCell className="text-xs">{(report as any).salinity != null && (report as any).salinity > 0 ? Number((report as any).salinity).toFixed(1) : '-'}</TableCell>
                      <TableCell className="text-xs">{(report as any).alkalinityMgL != null && (report as any).alkalinityMgL > 0 ? Number((report as any).alkalinityMgL).toFixed(0) : '-'}</TableCell>
                      <TableCell>
                        {report.treatments?.length ? (
                          <div className="flex flex-col gap-0.5">
                            {report.treatments.map((t: { typeKey?: string; typeName?: string; dosage?: number; unit?: string }, i: number) => (
                              <span key={i} className="text-xs whitespace-nowrap">
                                {t.typeName || t.typeKey || '?'}
                                {t.dosage ? ` ${t.dosage}${t.unit ? ` ${t.unit}` : ''}` : ''}
                              </span>
                            ))}
                          </div>
                        ) : '-'}
                      </TableCell>
                      <TableCell>
                        {report.supplements?.length ? (
                          <div className="flex flex-col gap-0.5">
                            {report.supplements.map((s: { typeKey?: string; typeName?: string; dosage?: number; unit?: string }, i: number) => (
                              <span key={i} className="text-xs whitespace-nowrap">
                                {s.typeName || s.typeKey || '?'}
                                {s.dosage ? ` ${s.dosage}${s.unit ? ` ${s.unit}` : ''}` : ''}
                              </span>
                            ))}
                          </div>
                        ) : '-'}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </ScrollArea>
        </div>
      </CardContent>
    </Card>
  );
}
