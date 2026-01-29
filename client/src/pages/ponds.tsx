import { useState, useMemo } from 'react';
import { Link } from 'wouter';
import { Search, Waves, Thermometer, Droplets, Activity, ArrowRightLeft, Eye } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
import { TransferPondModal } from '@/components/transfer-pond-modal';
import type { PondStatus } from '@shared/schema';

export default function PondsPage() {
  const { t, language } = useLanguage();
  const { ponds, getLatestSensorReading } = useAppData();
  const { canAccessPond, hasPermission } = useAuth();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<PondStatus | 'ALL'>('ALL');
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);

  const filteredPonds = useMemo(() => {
    return ponds.filter((pond) => {
      const matchesSearch = pond.pondId.toLowerCase().includes(search.toLowerCase()) ||
        pond.shrimpType.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === 'ALL' || pond.status === statusFilter;
      const hasAccess = canAccessPond(pond.pondId);
      return matchesSearch && matchesStatus && hasAccess;
    });
  }, [ponds, search, statusFilter, canAccessPond]);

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
        {hasPermission('bulk_operations') && (
          <Button
            className="gradient-bg border-0"
            onClick={() => setIsTransferModalOpen(true)}
            data-testid="button-transfer-pond"
          >
            <ArrowRightLeft className="h-4 w-4 mr-2" />
            {t('ponds.transfer')}
          </Button>
        )}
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
          onValueChange={(value) => setStatusFilter(value as PondStatus | 'ALL')}
        >
          <SelectTrigger className="w-full sm:w-48" data-testid="select-status-filter">
            <SelectValue placeholder={t('ponds.filterStatus')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">{t('common.all')}</SelectItem>
            <SelectItem value="GOOD">{t('status.good')}</SelectItem>
            <SelectItem value="WARNING">{t('status.warning')}</SelectItem>
            <SelectItem value="BAD">{t('status.bad')}</SelectItem>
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
                  className="cursor-pointer transition-all hover:shadow-lg hover:-translate-y-0.5"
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
                      <Badge className={getStatusColor(pond.status)}>
                        {getStatusLabel(pond.status)}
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

                    {sensor && (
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

                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full mt-3"
                      data-testid={`button-view-${pond.pondId}`}
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      {t('ponds.viewDetails')}
                    </Button>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}

      {/* Transfer Modal */}
      <TransferPondModal
        isOpen={isTransferModalOpen}
        onClose={() => setIsTransferModalOpen(false)}
      />
    </div>
  );
}
