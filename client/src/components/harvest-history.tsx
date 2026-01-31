import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { format, subDays, isWithinInterval, parseISO } from 'date-fns';
import { History, Calendar, Scale, ExternalLink, Search, ChevronDown, ChevronUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { Skeleton } from '@/components/ui/skeleton';
import { useLanguage } from '@/contexts/language-context';
import type { Harvest } from '@shared/schema';

interface HarvestHistoryProps {
  pondId?: string;
  title?: string;
  showPondColumn?: boolean;
  defaultOpen?: boolean;
}

type DateFilter = 'ALL' | 'LAST_7_DAYS' | 'LAST_30_DAYS' | 'LAST_90_DAYS' | 'CUSTOM';

export function HarvestHistory({ 
  pondId, 
  title,
  showPondColumn = true,
  defaultOpen = true
}: HarvestHistoryProps) {
  const { language } = useLanguage();
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [dateFilter, setDateFilter] = useState<DateFilter>('ALL');
  const [search, setSearch] = useState('');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');

  const { data: allHarvests = [], isLoading } = useQuery<Harvest[]>({
    queryKey: ['/api/harvests'],
  });

  const filteredHarvests = useMemo(() => {
    let harvests = pondId 
      ? allHarvests.filter(h => h.pondId === pondId)
      : allHarvests;

    if (search.trim()) {
      const searchLower = search.toLowerCase();
      harvests = harvests.filter(h => 
        h.pondId.toLowerCase().includes(searchLower) ||
        h.methodType.toLowerCase().includes(searchLower) ||
        h.harvestType.toLowerCase().includes(searchLower) ||
        h.notes?.toLowerCase().includes(searchLower)
      );
    }

    const now = new Date();
    switch (dateFilter) {
      case 'LAST_7_DAYS':
        harvests = harvests.filter(h => {
          const harvestedDate = parseISO(h.harvestedAt);
          return isWithinInterval(harvestedDate, { start: subDays(now, 7), end: now });
        });
        break;
      case 'LAST_30_DAYS':
        harvests = harvests.filter(h => {
          const harvestedDate = parseISO(h.harvestedAt);
          return isWithinInterval(harvestedDate, { start: subDays(now, 30), end: now });
        });
        break;
      case 'LAST_90_DAYS':
        harvests = harvests.filter(h => {
          const harvestedDate = parseISO(h.harvestedAt);
          return isWithinInterval(harvestedDate, { start: subDays(now, 90), end: now });
        });
        break;
      case 'CUSTOM':
        if (customStartDate && customEndDate) {
          harvests = harvests.filter(h => {
            const harvestedDate = parseISO(h.harvestedAt);
            return isWithinInterval(harvestedDate, { 
              start: parseISO(customStartDate), 
              end: parseISO(customEndDate) 
            });
          });
        }
        break;
    }

    return harvests.sort((a, b) => 
      new Date(b.harvestedAt).getTime() - new Date(a.harvestedAt).getTime()
    );
  }, [allHarvests, pondId, search, dateFilter, customStartDate, customEndDate]);

  const formatDate = (dateStr: string) => {
    try {
      return format(parseISO(dateStr), 'MMM dd, yyyy');
    } catch {
      return dateStr;
    }
  };

  const publicUrl = (publicId: string) => {
    return typeof window !== 'undefined' 
      ? `${window.location.origin}/harvest/${publicId}` 
      : '';
  };

  const defaultTitle = language === 'en' ? 'Harvest History' : 'Lịch sử thu hoạch';

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <Card>
        <CardHeader className="pb-3">
          <CollapsibleTrigger asChild>
            <div className="flex items-center justify-between cursor-pointer hover-elevate p-2 -m-2 rounded-lg">
              <CardTitle className="text-lg flex items-center gap-2">
                <History className="h-5 w-5" />
                {title || defaultTitle}
                <Badge variant="secondary" className="ml-2">
                  {filteredHarvests.length}
                </Badge>
              </CardTitle>
              {isOpen ? (
                <ChevronUp className="h-5 w-5 text-muted-foreground" />
              ) : (
                <ChevronDown className="h-5 w-5 text-muted-foreground" />
              )}
            </div>
          </CollapsibleTrigger>
        </CardHeader>

        <CollapsibleContent>
          <CardContent className="pt-0 space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder={language === 'en' ? 'Search harvests...' : 'Tìm kiếm thu hoạch...'}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10"
                  data-testid="input-harvest-search"
                />
              </div>
              <Select value={dateFilter} onValueChange={(v) => setDateFilter(v as DateFilter)}>
                <SelectTrigger className="w-full sm:w-48" data-testid="select-date-filter">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">{language === 'en' ? 'All Time' : 'Tất cả'}</SelectItem>
                  <SelectItem value="LAST_7_DAYS">{language === 'en' ? 'Last 7 Days' : '7 ngày qua'}</SelectItem>
                  <SelectItem value="LAST_30_DAYS">{language === 'en' ? 'Last 30 Days' : '30 ngày qua'}</SelectItem>
                  <SelectItem value="LAST_90_DAYS">{language === 'en' ? 'Last 90 Days' : '90 ngày qua'}</SelectItem>
                  <SelectItem value="CUSTOM">{language === 'en' ? 'Custom Range' : 'Tùy chỉnh'}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {dateFilter === 'CUSTOM' && (
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1 space-y-1">
                  <label className="text-sm text-muted-foreground">
                    {language === 'en' ? 'Start Date' : 'Ngày bắt đầu'}
                  </label>
                  <Input
                    type="date"
                    value={customStartDate}
                    onChange={(e) => setCustomStartDate(e.target.value)}
                    data-testid="input-custom-start-date"
                  />
                </div>
                <div className="flex-1 space-y-1">
                  <label className="text-sm text-muted-foreground">
                    {language === 'en' ? 'End Date' : 'Ngày kết thúc'}
                  </label>
                  <Input
                    type="date"
                    value={customEndDate}
                    onChange={(e) => setCustomEndDate(e.target.value)}
                    data-testid="input-custom-end-date"
                  />
                </div>
              </div>
            )}

            {isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : filteredHarvests.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <History className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p>{language === 'en' ? 'No harvests found' : 'Không tìm thấy thu hoạch nào'}</p>
              </div>
            ) : (
              <div className="border rounded-lg overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      {showPondColumn && (
                        <TableHead>{language === 'en' ? 'Pond' : 'Ao'}</TableHead>
                      )}
                      <TableHead>{language === 'en' ? 'Date' : 'Ngày'}</TableHead>
                      <TableHead>{language === 'en' ? 'Type' : 'Loại'}</TableHead>
                      <TableHead>{language === 'en' ? 'Method' : 'Phương pháp'}</TableHead>
                      <TableHead className="text-right">{language === 'en' ? 'Amount' : 'Số lượng'}</TableHead>
                      <TableHead className="text-right">{language === 'en' ? 'Total Feed' : 'Tổng thức ăn'}</TableHead>
                      <TableHead>{language === 'en' ? 'Actions' : 'Thao tác'}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredHarvests.map((harvest) => (
                      <TableRow key={harvest.id} data-testid={`row-harvest-${harvest.id}`}>
                        {showPondColumn && (
                          <TableCell>
                            <Badge variant="outline">{harvest.pondId}</Badge>
                          </TableCell>
                        )}
                        <TableCell className="whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                            {formatDate(harvest.harvestedAt)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={harvest.harvestType === 'COMPLETE' ? 'default' : 'secondary'}>
                            {harvest.harvestType}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {harvest.methodType}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          <div className="flex items-center justify-end gap-1">
                            <Scale className="h-4 w-4 text-muted-foreground" />
                            {harvest.amountKg.toFixed(1)} kg
                          </div>
                        </TableCell>
                        <TableCell className="text-right text-muted-foreground">
                          {harvest.totalFeedKg ? `${harvest.totalFeedKg.toFixed(1)} kg` : '-'}
                        </TableCell>
                        <TableCell>
                          {harvest.publicId && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => window.open(publicUrl(harvest.publicId!), '_blank')}
                              data-testid={`button-view-harvest-${harvest.id}`}
                            >
                              <ExternalLink className="h-4 w-4 mr-1" />
                              {language === 'en' ? 'View' : 'Xem'}
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  );
}
