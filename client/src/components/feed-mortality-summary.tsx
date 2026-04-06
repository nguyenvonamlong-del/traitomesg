import { useState, useMemo } from 'react';
import { Calendar } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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

interface FeedMortalitySummaryProps {
  pondId?: string;
  idPrefix?: string;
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

export function FeedMortalitySummary({ pondId, idPrefix = 'summary' }: FeedMortalitySummaryProps) {
  const { language } = useLanguage();
  const { dailyReports: allDailyReports, harvests: allHarvests, pondTransfers: allTransfers } = useAppData();
  const [datePreset, setDatePreset] = useState<'last7' | 'last30' | 'last90' | 'custom'>('last30');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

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

  const filteredHarvests = useMemo(() => {
    return harvests.filter((h) => {
      const harvestDate = h.harvestedAt.split('T')[0];
      const inDateRange =
        (!dateRange.start || harvestDate >= dateRange.start) &&
        (!dateRange.end || harvestDate <= dateRange.end);
      return inDateRange;
    });
  }, [harvests, dateRange]);

  const transfers = useMemo(() => {
    let filtered = allTransfers;
    if (pondId) {
      filtered = allTransfers.filter(t => t.sourcePondId === pondId || t.destinationPondId === pondId);
    }
    return filtered.filter(t => {
      const transferDate = t.transferredAt.split('T')[0];
      return (!dateRange.start || transferDate >= dateRange.start) &&
             (!dateRange.end || transferDate <= dateRange.end);
    });
  }, [allTransfers, pondId, dateRange]);

  const summary = useMemo(() => {
    const pondMap = new Map<string, { totalFood: number; totalMortality: number; totalBiomass: number; totalHarvested: number; transferIn: number; transferOut: number }>();

    const getOrCreate = (id: string) => {
      if (!pondMap.has(id)) {
        pondMap.set(id, { totalFood: 0, totalMortality: 0, totalBiomass: 0, totalHarvested: 0, transferIn: 0, transferOut: 0 });
      }
      return pondMap.get(id)!;
    };

    filteredReports.forEach((r) => {
      const existing = getOrCreate(r.pondId);
      existing.totalFood += r.foodAmount;
      existing.totalMortality += r.mortalityKg;
    });

    filteredHarvests.forEach((h) => {
      const existing = getOrCreate(h.pondId);
      existing.totalHarvested += h.amountKg;
    });

    transfers.forEach((t) => {
      if (t.biomassKg > 0) {
        const src = getOrCreate(t.sourcePondId);
        src.transferOut += t.biomassKg;
        const netReceived = Math.max(0, t.biomassKg - (t.mortalityKg || 0));
        const dst = getOrCreate(t.destinationPondId);
        dst.transferIn += netReceived;
      }
    });

    for (const [, data] of pondMap) {
      data.totalBiomass = data.totalFood - data.totalMortality + data.transferIn - data.transferOut - data.totalHarvested;
    }

    return Array.from(pondMap.entries())
      .map(([pondId, data]) => ({ pondId, ...data }))
      .sort((a, b) => a.pondId.localeCompare(b.pondId));
  }, [filteredReports, filteredHarvests, transfers]);

  const grandTotals = useMemo(() => {
    return summary.reduce(
      (acc, row) => ({
        totalFood: acc.totalFood + row.totalFood,
        totalMortality: acc.totalMortality + row.totalMortality,
        totalBiomass: acc.totalBiomass + row.totalBiomass,
        totalHarvested: acc.totalHarvested + row.totalHarvested,
        transferIn: acc.transferIn + row.transferIn,
        transferOut: acc.transferOut + row.transferOut,
      }),
      { totalFood: 0, totalMortality: 0, totalBiomass: 0, totalHarvested: 0, transferIn: 0, transferOut: 0 }
    );
  }, [summary]);

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-4">
          <div>
            <CardTitle className="text-lg">
              {language === 'en' ? 'Feed, Mortality, Biomass, & Harvested Summary' : 'Tóm tắt Thức ăn, Hao hụt, Sinh khối & Thu hoạch'}
            </CardTitle>
            <CardDescription>
              {language === 'en' ? 'Net Biomass = Food Fed - Mortality + Transfer In - Transfer Out - Harvested' : 'Sinh khối ròng = Thức ăn - Hao hụt + Chuyển vào - Chuyển ra - Thu hoạch'}
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">{language === 'en' ? 'Date Range:' : 'Khoảng thời gian:'}</span>
            </div>
            <div className="flex flex-wrap gap-1">
              {(['last7', 'last30', 'last90', 'custom'] as const).map((preset) => (
                <Button
                  key={preset}
                  size="sm"
                  variant={datePreset === preset ? 'default' : 'outline'}
                  onClick={() => setDatePreset(preset)}
                  data-testid={`button-${idPrefix}-${preset}`}
                >
                  {preset === 'last7' ? (language === 'en' ? 'Last 7 days' : '7 ngày') :
                   preset === 'last30' ? (language === 'en' ? 'Last 30 days' : '30 ngày') :
                   preset === 'last90' ? (language === 'en' ? 'Last 90 days' : '90 ngày') :
                   (language === 'en' ? 'Custom' : 'Tùy chỉnh')}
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
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Pond ID</TableHead>
                <TableHead className="text-right">{language === 'en' ? 'Food Fed' : 'Thức ăn'}</TableHead>
                <TableHead className="text-right">{language === 'en' ? 'Mortality' : 'Hao hụt'}</TableHead>
                <TableHead className="text-right text-green-600 dark:text-green-400">{language === 'en' ? 'Transfer In' : 'Chuyển vào'}</TableHead>
                <TableHead className="text-right text-orange-600 dark:text-orange-400">{language === 'en' ? 'Transfer Out' : 'Chuyển ra'}</TableHead>
                <TableHead className="text-right">{language === 'en' ? 'Harvested' : 'Thu hoạch'}</TableHead>
                <TableHead className="text-right">{language === 'en' ? 'Net Biomass' : 'Sinh khối ròng'}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {summary.map((row) => (
                <TableRow key={row.pondId}>
                  <TableCell className="font-medium">{row.pondId}</TableCell>
                  <TableCell className="text-right">{row.totalFood.toFixed(1)}</TableCell>
                  <TableCell className={`text-right ${row.totalMortality > 10 ? 'text-destructive font-medium' : ''}`}>
                    {row.totalMortality.toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right text-green-600 dark:text-green-400">
                    {row.transferIn > 0 ? `+${row.transferIn.toFixed(1)}` : '-'}
                  </TableCell>
                  <TableCell className="text-right text-orange-600 dark:text-orange-400">
                    {row.transferOut > 0 ? `-${row.transferOut.toFixed(1)}` : '-'}
                  </TableCell>
                  <TableCell className="text-right">
                    {row.totalHarvested > 0 ? (
                      <Badge variant="secondary" className="text-xs">
                        <ShrimpIcon className="h-3 w-3 mr-1" />
                        {row.totalHarvested.toFixed(1)}
                      </Badge>
                    ) : '-'}
                  </TableCell>
                  <TableCell className="text-right font-medium">{row.totalBiomass.toFixed(1)} kg</TableCell>
                </TableRow>
              ))}
              <TableRow className="bg-muted/50 font-medium">
                <TableCell>{language === 'en' ? 'Grand Total' : 'Tổng cộng'}</TableCell>
                <TableCell className="text-right">{grandTotals.totalFood.toFixed(1)}</TableCell>
                <TableCell className={`text-right ${grandTotals.totalMortality > 30 ? 'text-destructive' : ''}`}>
                  {grandTotals.totalMortality.toFixed(2)}
                </TableCell>
                <TableCell className="text-right text-green-600 dark:text-green-400">
                  {grandTotals.transferIn > 0 ? `+${grandTotals.transferIn.toFixed(1)}` : '-'}
                </TableCell>
                <TableCell className="text-right text-orange-600 dark:text-orange-400">
                  {grandTotals.transferOut > 0 ? `-${grandTotals.transferOut.toFixed(1)}` : '-'}
                </TableCell>
                <TableCell className="text-right">
                  {grandTotals.totalHarvested > 0 ? (
                    <Badge variant="secondary" className="text-xs">
                      <ShrimpIcon className="h-3 w-3 mr-1" />
                      {grandTotals.totalHarvested.toFixed(1)}
                    </Badge>
                  ) : '-'}
                </TableCell>
                <TableCell className="text-right">{grandTotals.totalBiomass.toFixed(1)} kg</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
