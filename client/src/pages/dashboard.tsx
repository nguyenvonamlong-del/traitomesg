import { useMemo } from 'react';
import {
  Waves,
  AlertTriangle,
  FileText,
  TrendingUp,
  Activity,
  Clock,
  ArrowRight,
  User,
} from 'lucide-react';
import { TrendingAnalysisChart } from '@/components/trending-analysis-chart';
import { RawDataTable } from '@/components/raw-data-table';
import { FeedMortalitySummary } from '@/components/feed-mortality-summary';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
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
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { useLanguage } from '@/contexts/language-context';
import { useAppData } from '@/contexts/app-data-context';
import { LazyChart } from '@/components/lazy-chart';

const COLORS = {
  good: 'hsl(160, 84%, 39%)',
  warning: 'hsl(45, 93%, 47%)',
  bad: 'hsl(0, 72%, 51%)',
};

export default function DashboardPage() {
  const { t, language } = useLanguage();
  const { ponds, alerts, dailyReports, diagnoses, diagnosisTypes, treatmentTypes, supplementTypes, harvests } = useAppData();

  // Calculate metrics
  const totalPonds = ponds.length;
  const activePonds = ponds.filter((p) => p.status !== 'BAD').length;
  const criticalAlerts = alerts.filter((a) => a.severity === 'CRITICAL' && a.status === 'OPEN').length;
  const reportsToday = dailyReports.filter(
    (r) => r.date === new Date().toISOString().split('T')[0]
  ).length;

  // Pie chart data
  const statusData = [
    { name: t('status.good'), value: ponds.filter((p) => p.status === 'GOOD').length, color: COLORS.good },
    { name: t('status.warning'), value: ponds.filter((p) => p.status === 'WARNING').length, color: COLORS.warning },
    { name: t('status.bad'), value: ponds.filter((p) => p.status === 'BAD').length, color: COLORS.bad },
  ];

  // Recent Activities data
  const today = new Date().toISOString().split('T')[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  
  // Get recent reports with status info
  const recentReports = useMemo(() => {
    // Build a lookup map for yesterday's reports by pondId for O(1) access
    const yesterdayReportsMap = new Map<string, string | null>();
    dailyReports.forEach(r => {
      if (r.date === yesterday) {
        yesterdayReportsMap.set(r.pondId, r.healthStatus || null);
      }
    });

    return [...dailyReports]
      .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
      .slice(0, 10)
      .map(report => ({
        ...report,
        yesterdayStatus: yesterdayReportsMap.get(report.pondId) || null,
      }));
  }, [dailyReports, yesterday]);

  // Count ponds without reports today
  const activePondIds = ponds.filter(p => p.isActive).map(p => p.pondId);
  const pondsWithReportsToday = new Set(
    dailyReports.filter(r => r.date === today).map(r => r.pondId)
  );
  const pondsWithoutReportsToday = activePondIds.filter(id => !pondsWithReportsToday.has(id));


  // Get unique ponds with reports
  const pondsWithReports = useMemo(() => {
    const pondIds = new Set(dailyReports.map((r) => r.pondId));
    return Array.from(pondIds).sort();
  }, [dailyReports]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-dashboard-title">{t('dashboard.title')}</h1>
        <p className="text-muted-foreground">
          {language === 'en' ? 'Overview of your shrimp farm operations' : 'Tổng quan hoạt động trang trại tôm'}
        </p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
              <Waves className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">{t('dashboard.totalPonds')}</p>
              <p className="text-2xl font-bold" data-testid="text-total-ponds">{totalPonds}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="h-12 w-12 rounded-lg bg-green-500/10 flex items-center justify-center">
              <Activity className="h-6 w-6 text-green-500" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">{t('dashboard.activePonds')}</p>
              <p className="text-2xl font-bold" data-testid="text-active-ponds">{activePonds}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="h-12 w-12 rounded-lg bg-destructive/10 flex items-center justify-center">
              <AlertTriangle className="h-6 w-6 text-destructive" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">{t('dashboard.criticalAlerts')}</p>
              <p className="text-2xl font-bold" data-testid="text-critical-alerts">{criticalAlerts}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="h-12 w-12 rounded-lg bg-accent/10 flex items-center justify-center">
              <FileText className="h-6 w-6 text-accent" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">{t('dashboard.reportsToday')}</p>
              <p className="text-2xl font-bold" data-testid="text-reports-today">{reportsToday}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activities */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-primary" />
              <CardTitle className="text-lg" data-testid="title-recent-activities">
                {language === 'en' ? 'Recent Activities' : 'Hoạt động gần đây'}
              </CardTitle>
            </div>
            {pondsWithoutReportsToday.length > 0 && (
              <Badge variant="destructive" data-testid="badge-missing-reports">
                {pondsWithoutReportsToday.length} {language === 'en' ? 'ponds without reports today' : 'ao chưa có báo cáo hôm nay'}
              </Badge>
            )}
          </div>
          <CardDescription>
            {language === 'en' 
              ? 'Recent daily report submissions with health status changes'
              : 'Các báo cáo hàng ngày gần đây với thay đổi trạng thái sức khỏe'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {recentReports.length === 0 ? (
            <div className="text-center text-muted-foreground py-8">
              {language === 'en' ? 'No reports submitted yet.' : 'Chưa có báo cáo nào được gửi.'}
            </div>
          ) : (
            <div className="h-64 overflow-auto">
              <Table className="min-w-[600px]">
                <TableHeader>
                  <TableRow>
                    <TableHead className="whitespace-nowrap">{language === 'en' ? 'Timestamp' : 'Thời gian'}</TableHead>
                    <TableHead className="whitespace-nowrap">{language === 'en' ? 'Owner' : 'Người gửi'}</TableHead>
                    <TableHead className="whitespace-nowrap">{language === 'en' ? 'Pond' : 'Ao'}</TableHead>
                    <TableHead className="whitespace-nowrap">{language === 'en' ? 'DOC' : 'DOC'}</TableHead>
                    <TableHead className="whitespace-nowrap">{language === 'en' ? 'Status Change' : 'Thay đổi TT'}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentReports.map((report) => {
                    const getStatusBadge = (status: string | null) => {
                      if (!status) return null;
                      const variant = status === 'GOOD' ? 'default' : status === 'OBSERVING' ? 'secondary' : 'destructive';
                      const label = status === 'GOOD' 
                        ? (language === 'en' ? 'Good' : 'Tốt')
                        : status === 'OBSERVING' 
                          ? (language === 'en' ? 'Observing' : 'Theo dõi')
                          : (language === 'en' ? 'Bad' : 'Kém');
                      return <Badge variant={variant} className="text-xs">{label}</Badge>;
                    };
                    
                    return (
                      <TableRow key={report.id} data-testid={`row-activity-${report.id}`}>
                        <TableCell className="text-xs">
                          {new Date(report.submittedAt).toLocaleString()}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <User className="h-3 w-3 text-muted-foreground" />
                            <span className="text-sm" data-testid={`text-activity-owner-${report.id}`}>{report.submittedBy}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" data-testid={`badge-activity-pond-${report.id}`}>{report.pondId}</Badge>
                        </TableCell>
                        <TableCell className="text-sm">{report.doc}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            {report.yesterdayStatus ? (
                              <>
                                {getStatusBadge(report.yesterdayStatus)}
                                <ArrowRight className="h-3 w-3 text-muted-foreground" />
                                {getStatusBadge(report.healthStatus)}
                              </>
                            ) : (
                              getStatusBadge(report.healthStatus)
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
          {pondsWithoutReportsToday.length > 0 && (
            <div className="mt-4 p-3 rounded-lg bg-muted/50 border">
              <p className="text-sm font-medium mb-2" data-testid="text-missing-reports-title">
                {language === 'en' 
                  ? `${pondsWithoutReportsToday.length} ponds without daily reports today:`
                  : `${pondsWithoutReportsToday.length} ao chưa có báo cáo hôm nay:`}
              </p>
              <div className="flex flex-wrap gap-1">
                {pondsWithoutReportsToday.slice(0, 20).map(pondId => (
                  <Badge key={pondId} variant="outline" className="text-xs" data-testid={`badge-missing-pond-${pondId}`}>
                    {pondId}
                  </Badge>
                ))}
                {pondsWithoutReportsToday.length > 20 && (
                  <Badge variant="secondary" className="text-xs">
                    +{pondsWithoutReportsToday.length - 20} {language === 'en' ? 'more' : 'nữa'}
                  </Badge>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pond Status & Recent Alerts */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Pond Status Pie Chart */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">{t('dashboard.pondStatus')}</CardTitle>
          </CardHeader>
          <CardContent>
            <LazyChart height="h-64" className="flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </LazyChart>
            <div className="flex justify-center gap-6 mt-2">
              {statusData.map((item) => (
                <div key={item.name} className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-sm">{item.name}: {item.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Recent Alerts */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">{t('dashboard.recentAlerts')}</CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-72">
              {alerts.length === 0 ? (
                <div className="text-center text-muted-foreground py-8">
                  {t('common.noData')}
                </div>
              ) : (
                <div className="space-y-3">
                  {alerts.slice(0, 5).map((alert) => (
                    <div
                      key={alert.id}
                      className={`p-3 rounded-lg border ${
                        alert.severity === 'CRITICAL'
                          ? 'bg-destructive/5 border-destructive/30'
                          : 'bg-yellow-500/5 border-yellow-500/30'
                      }`}
                      data-testid={`alert-${alert.id}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <AlertTriangle
                            className={`h-4 w-4 ${
                              alert.severity === 'CRITICAL' ? 'text-destructive' : 'text-yellow-500'
                            }`}
                          />
                          <Badge
                            variant={alert.severity === 'CRITICAL' ? 'destructive' : 'secondary'}
                            className="text-xs"
                          >
                            {alert.severity}
                          </Badge>
                        </div>
                        <Badge variant="outline" className="text-xs">
                          {alert.pondId}
                        </Badge>
                      </div>
                      <p className="text-sm mt-2">{alert.message}</p>
                      <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
                        <div className="flex items-center gap-2">
                          <span>{alert.status}</span>
                          {alert.assignedTo && (
                            <span className="text-muted-foreground">
                              {language === 'en' ? 'Assigned:' : 'Giao:'} {alert.assignedTo}
                            </span>
                          )}
                        </div>
                        <span>{new Date(alert.createdAt).toLocaleString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* Trending Analysis - Shared Component */}
      <TrendingAnalysisChart
        defaultSelectedPonds={['A1', 'A2', 'A3']}
      />

      {/* Raw Data Table - Shared Component */}
      <RawDataTable />

      {/* Feed, Mortality, Biomass Summary - Shared Component */}
      <FeedMortalitySummary />
    </div>
  );
}
