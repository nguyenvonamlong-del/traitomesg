import { useRoute, Link } from 'wouter';
import { ArrowLeft, Waves, Thermometer, Droplets, Activity, TrendingUp, Calendar, Image, Video, ExternalLink } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useLanguage } from '@/contexts/language-context';
import { useAppData } from '@/contexts/app-data-context';
import type { PondStatus } from '@shared/schema';

export default function PondDetailsPage() {
  const [match, params] = useRoute('/app/ponds/:pondId');
  const { t, language } = useLanguage();
  const { ponds, getLatestSensorReading, getPondReports, diagnoses, pondTransfers } = useAppData();

  if (!match || !params?.pondId) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">{t('common.noData')}</p>
        <Button asChild className="mt-4">
          <Link href="/app/ponds">{language === 'en' ? 'Back to Ponds' : 'Quay lại Ao'}</Link>
        </Button>
      </div>
    );
  }

  const pondId = params.pondId;
  const pond = ponds.find((p) => p.pondId === pondId);
  const sensor = getLatestSensorReading(pondId);
  const reports = getPondReports(pondId);
  const pondDiagnoses = diagnoses.filter((d) => d.pondId === pondId);
  const transfers = pondTransfers.filter(
    (t) => t.sourcePondId === pondId || t.destinationPondId === pondId
  );

  if (!pond) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">{language === 'en' ? 'Pond not found' : 'Không tìm thấy ao'}</p>
        <Button asChild className="mt-4">
          <Link href="/app/ponds">{language === 'en' ? 'Back to Ponds' : 'Quay lại Ao'}</Link>
        </Button>
      </div>
    );
  }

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

  // Prepare chart data
  const chartData = reports.map((r) => ({
    doc: r.doc,
    size: r.sizeG,
    adg: r.adgGPerDay * 10, // Scale for visibility
    mortality: r.mortalityKg * 10,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/app/ponds">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold" data-testid="text-pond-id">{pond.pondId}</h1>
            <Badge className={getStatusColor(pond.status)}>{getStatusLabel(pond.status)}</Badge>
          </div>
          <p className="text-muted-foreground">
            {t('ponds.zone')} {pond.groupZone} • {pond.shrimpType}
          </p>
        </div>
        <Button asChild className="gradient-bg border-0">
          <Link href="/app/daily-report">
            {language === 'en' ? 'Add Report' : 'Thêm báo cáo'}
          </Link>
        </Button>
      </div>

      {/* Pond Info & Sensor Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
              <Waves className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">{t('ponds.size')}</p>
              <p className="text-xl font-bold">{pond.sizeM2} m²</p>
            </div>
          </CardContent>
        </Card>

        {sensor && (
          <>
            <Card>
              <CardContent className="p-4 flex items-center gap-4">
                <div className="h-12 w-12 rounded-lg bg-orange-500/10 flex items-center justify-center">
                  <Thermometer className="h-6 w-6 text-orange-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{t('metrics.temperature')}</p>
                  <p className="text-xl font-bold">{sensor.temperature.toFixed(1)}°C</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4 flex items-center gap-4">
                <div className="h-12 w-12 rounded-lg bg-blue-500/10 flex items-center justify-center">
                  <Droplets className="h-6 w-6 text-blue-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{t('metrics.dissolvedOxygen')}</p>
                  <p className="text-xl font-bold">{sensor.dissolvedOxygen.toFixed(1)} mg/L</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4 flex items-center gap-4">
                <div className="h-12 w-12 rounded-lg bg-green-500/10 flex items-center justify-center">
                  <Activity className="h-6 w-6 text-green-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{t('metrics.pH')}</p>
                  <p className="text-xl font-bold">{sensor.pH.toFixed(2)}</p>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {/* Growth Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            {language === 'en' ? 'Growth Trend' : 'Xu hướng tăng trưởng'}
          </CardTitle>
          <CardDescription>
            {language === 'en' ? 'Size and ADG over time' : 'Kích cỡ và ADG theo thời gian'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {chartData.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">{t('common.noData')}</div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="doc" label={{ value: 'DOC', position: 'insideBottom', offset: -5 }} />
                  <YAxis />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                    }}
                  />
                  <Line type="monotone" dataKey="size" name="Size (g)" stroke="hsl(200, 85%, 45%)" strokeWidth={2} />
                  <Line type="monotone" dataKey="adg" name="ADG x10" stroke="hsl(175, 70%, 40%)" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Reports & Diagnoses */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Recent Reports */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              {language === 'en' ? 'Recent Reports' : 'Báo cáo gần đây'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-64">
              {reports.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">{t('common.noData')}</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>DOC</TableHead>
                      <TableHead>Size</TableHead>
                      <TableHead>ADG</TableHead>
                      <TableHead>Feed</TableHead>
                      <TableHead>Mortality</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {reports.slice(-10).reverse().map((report) => (
                      <TableRow key={report.id}>
                        <TableCell className="font-medium">{report.doc}</TableCell>
                        <TableCell>{report.sizeG.toFixed(2)}g</TableCell>
                        <TableCell>{report.adgGPerDay.toFixed(3)}</TableCell>
                        <TableCell>{report.foodAmount.toFixed(1)}kg</TableCell>
                        <TableCell className={report.mortalityKg > 0.5 ? 'text-destructive' : ''}>
                          {report.mortalityKg.toFixed(2)}kg
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Diagnoses */}
        <Card>
          <CardHeader>
            <CardTitle>
              {language === 'en' ? 'Diagnoses History' : 'Lịch sử chẩn đoán'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-64">
              {pondDiagnoses.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  {language === 'en' ? 'No diagnoses recorded' : 'Không có chẩn đoán'}
                </div>
              ) : (
                <div className="space-y-3">
                  {pondDiagnoses.map((diag) => (
                    <div
                      key={diag.id}
                      className="p-3 rounded-lg border bg-card"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium">{diag.typeName}</span>
                        <Badge
                          variant={
                            diag.severity === 'HIGH' ? 'destructive' :
                            diag.severity === 'MEDIUM' ? 'secondary' : 'outline'
                          }
                        >
                          {diag.severity}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {language === 'en' ? diag.description : diag.descriptionVi}
                      </p>
                      <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                        <span>DOC {diag.doc}</span>
                        <span>{new Date(diag.diagnosedAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* Transfer History */}
      {transfers.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>{language === 'en' ? 'Transfer History' : 'Lịch sử chuyển'}</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{language === 'en' ? 'From' : 'Từ'}</TableHead>
                  <TableHead>{language === 'en' ? 'To' : 'Đến'}</TableHead>
                  <TableHead>{language === 'en' ? 'Biomass' : 'Sinh khối'}</TableHead>
                  <TableHead>{language === 'en' ? 'Mortality' : 'Hao hụt'}</TableHead>
                  <TableHead>{language === 'en' ? 'Date' : 'Ngày'}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transfers.map((transfer) => (
                  <TableRow key={transfer.id}>
                    <TableCell className="font-medium">{transfer.sourcePondId}</TableCell>
                    <TableCell>{transfer.destinationPondId}</TableCell>
                    <TableCell>{transfer.biomassKg.toFixed(1)} kg</TableCell>
                    <TableCell className={transfer.mortalityKg > 0 ? 'text-destructive' : ''}>
                      {transfer.mortalityKg.toFixed(2)} kg
                    </TableCell>
                    <TableCell>{new Date(transfer.transferredAt).toLocaleDateString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Photos & Videos */}
      {(() => {
        const allAttachments = reports.flatMap((report) =>
          (report.attachments || []).map((attachment) => ({
            ...attachment,
            reportDate: report.date,
            submittedBy: report.submittedBy,
            submittedAt: report.submittedAt,
            doc: report.doc,
          }))
        ).sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());

        if (allAttachments.length === 0) {
          return (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2" data-testid="title-media-section">
                  <Image className="h-5 w-5" />
                  {language === 'en' ? 'Photos & Videos' : 'Hình ảnh & Video'}
                </CardTitle>
                <CardDescription data-testid="text-media-description">
                  {language === 'en' 
                    ? 'All media uploaded for this pond from daily reports'
                    : 'Tất cả hình ảnh và video đã tải lên từ báo cáo hàng ngày'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground text-center py-8" data-testid="text-media-empty">
                  {language === 'en' 
                    ? 'No photos or videos have been uploaded for this pond yet.'
                    : 'Chưa có hình ảnh hoặc video nào được tải lên cho ao này.'}
                </p>
              </CardContent>
            </Card>
          );
        }

        return (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2" data-testid="title-media-section">
                <Image className="h-5 w-5" />
                {language === 'en' ? 'Photos & Videos' : 'Hình ảnh & Video'}
                <Badge variant="secondary" className="ml-2" data-testid="badge-media-count">{allAttachments.length}</Badge>
              </CardTitle>
              <CardDescription data-testid="text-media-description">
                {language === 'en' 
                  ? 'All media uploaded for this pond from daily reports'
                  : 'Tất cả hình ảnh và video đã tải lên từ báo cáo hàng ngày'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {allAttachments.map((attachment, index) => (
                  <div 
                    key={`${attachment.url}-${index}`}
                    className="border rounded-md overflow-hidden bg-muted/30"
                    data-testid={`attachment-item-${index}`}
                  >
                    <div className="aspect-video relative bg-muted flex items-center justify-center">
                      {attachment.type === 'image' ? (
                        <img 
                          src={attachment.url} 
                          alt={attachment.name}
                          className="w-full h-full object-cover"
                          data-testid={`img-attachment-thumbnail-${index}`}
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                            e.currentTarget.nextElementSibling?.classList.remove('hidden');
                          }}
                        />
                      ) : (
                        <video 
                          src={attachment.url}
                          className="w-full h-full object-cover"
                          controls={false}
                          muted
                          data-testid={`video-attachment-thumbnail-${index}`}
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                            e.currentTarget.nextElementSibling?.classList.remove('hidden');
                          }}
                        />
                      )}
                      <div className="hidden absolute inset-0 flex items-center justify-center bg-muted">
                        {attachment.type === 'image' ? (
                          <Image className="h-12 w-12 text-muted-foreground" />
                        ) : (
                          <Video className="h-12 w-12 text-muted-foreground" />
                        )}
                      </div>
                      <div className="absolute top-2 left-2">
                        <Badge variant="secondary" className="text-xs" data-testid={`badge-attachment-type-${index}`}>
                          {attachment.type === 'image' ? (
                            <><Image className="h-3 w-3 mr-1" /> {language === 'en' ? 'Photo' : 'Ảnh'}</>
                          ) : (
                            <><Video className="h-3 w-3 mr-1" /> Video</>
                          )}
                        </Badge>
                      </div>
                      <a 
                        href={attachment.url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="absolute top-2 right-2"
                        data-testid={`link-attachment-external-${index}`}
                      >
                        <Button variant="secondary" size="icon" data-testid={`button-attachment-external-${index}`}>
                          <ExternalLink className="h-4 w-4" />
                        </Button>
                      </a>
                    </div>
                    <div className="p-3 space-y-1">
                      <p className="font-medium text-sm truncate" title={attachment.name} data-testid={`text-attachment-name-${index}`}>
                        {attachment.name}
                      </p>
                      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span data-testid={`text-attachment-doc-${index}`}>DOC {attachment.doc}</span>
                        <span data-testid={`text-attachment-date-${index}`}>{new Date(attachment.submittedAt).toLocaleDateString()}</span>
                      </div>
                      <p className="text-xs text-muted-foreground" data-testid={`text-attachment-owner-${index}`}>
                        {language === 'en' ? 'By' : 'Bởi'}: {attachment.submittedBy}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        );
      })()}
    </div>
  );
}
