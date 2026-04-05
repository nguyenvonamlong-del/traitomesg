import { useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, Plus, Trash2, FileText, Check, Heart, Stethoscope, Image, Video, X, FlaskConical, Droplets } from 'lucide-react';
import { ObjectUploader } from '@/components/ObjectUploader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/contexts/language-context';
import { useAppData } from '@/contexts/app-data-context';
import { useAuth } from '@/contexts/auth-context';
import { apiRequest, queryClient, getSessionId } from '@/lib/queryClient';
import { useQuery } from '@tanstack/react-query';
import { dailyReportSchema, type HealthStatus, type DiagnosisSeverity, type Attachment, type PcrDisease } from '@shared/schema';
import { z } from 'zod';

const extendedReportSchema = dailyReportSchema.extend({
  feedTypeKey: z.string().optional(),
  feedTypeCodes: z.array(z.string()).optional(),
  healthStatus: z.enum(['GOOD', 'OBSERVING', 'BAD']),
  harvestedAmountKg: z.number().optional().default(0),
  no2MgL: z.number().optional(),
  nh3MgL: z.number().optional(),
  calciumMgL: z.number().optional(),
  magnesiumMgL: z.number().optional(),
  potassiumMgL: z.number().optional(),
  alkalinityMgL: z.number().optional(),
  waterChangePercent: z.number().optional(),
  treatments: z.array(z.object({
    typeKey: z.string(),
    dosage: z.number(),
    unit: z.string(),
    notes: z.string().optional(),
  })).optional(),
  supplements: z.array(z.object({
    typeKey: z.string(),
    dosage: z.number(),
    unit: z.string(),
    notes: z.string().optional(),
  })).optional(),
  diagnoses: z.array(z.object({
    typeKey: z.string(),
    severity: z.enum(['LOW', 'MEDIUM', 'HIGH']),
    notes: z.string().optional(),
  })).optional(),
  pcrResults: z.array(z.object({
    diseaseCode: z.string(),
    result: z.enum(['POSITIVE', 'NEGATIVE', 'INCONCLUSIVE']),
    labName: z.string().optional(),
    notes: z.string().optional(),
  })).optional(),
});

type ExtendedReportInput = z.infer<typeof extendedReportSchema>;

export default function DailyReportPage() {
  const { t, language } = useLanguage();
  const { ponds, treatmentTypes, supplementTypes, diagnosisTypes, feedTypes } = useAppData();
  const { user, canAccessPond } = useAuth();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [attachments, setAttachments] = useState<Attachment[]>([]);

  const accessiblePonds = ponds.filter((p) => canAccessPond(p.pondId) && p.isActive !== false);

  const { data: pcrDiseases = [] } = useQuery<PcrDisease[]>({
    queryKey: ['/api/catalogs/pcr-diseases'],
  });

  const [selectedFeedCodes, setSelectedFeedCodes] = useState<string[]>([]);

  const form = useForm<ExtendedReportInput>({
    resolver: zodResolver(extendedReportSchema),
    defaultValues: {
      pondId: '',
      date: new Date().toISOString().split('T')[0],
      doc: 1,
      sizeG: 0,
      adgGPerDay: 0,
      foodAmount: 0,
      numberOfFeed: 4,
      feedTypeKey: '',
      feedTypeCodes: [],
      healthStatus: 'GOOD',
      mortalityKg: 0,
      harvestedAmountKg: 0,
      dissolvedOxygen: 6,
      temperature: 28,
      pH: 8,
      salinity: undefined,
      turbidity: undefined,
      no2MgL: undefined,
      nh3MgL: undefined,
      calciumMgL: undefined,
      magnesiumMgL: undefined,
      potassiumMgL: undefined,
      alkalinityMgL: undefined,
      waterChangePercent: undefined,
      observations: '',
      treatments: [
        { typeKey: 'lime', dosage: 0, unit: 'ppm', notes: '' },
        { typeKey: 'microbes', dosage: 0, unit: 'g', notes: '' },
        { typeKey: 'psb', dosage: 0, unit: 'L', notes: '' },
      ],
      supplements: [
        { typeKey: 'mineral', dosage: 0, unit: 'g/kg', notes: '' },
        { typeKey: 'fermented_garlic', dosage: 0, unit: 'g/kg', notes: '' },
        { typeKey: 'balangut', dosage: 0, unit: 'g/kg', notes: '' },
      ],
      diagnoses: [],
      pcrResults: [],
    },
  });

  const { fields: treatmentFields, append: appendTreatment, remove: removeTreatment } = useFieldArray({
    control: form.control,
    name: 'treatments',
  });

  const { fields: supplementFields, append: appendSupplement, remove: removeSupplement } = useFieldArray({
    control: form.control,
    name: 'supplements',
  });

  const { fields: diagnosisFields, append: appendDiagnosis, remove: removeDiagnosis } = useFieldArray({
    control: form.control,
    name: 'diagnoses',
  });

  const { fields: pcrFields, append: appendPcr, remove: removePcr } = useFieldArray({
    control: form.control,
    name: 'pcrResults',
  });

  const onSubmit = async (data: ExtendedReportInput) => {
    setIsLoading(true);
    try {
      const reportData = {
        ...data,
        feedTypeCodes: selectedFeedCodes,
        attachments: attachments.map(a => ({ name: a.name, url: a.url, type: a.type })),
      };
      await apiRequest('POST', '/api/reports', reportData);
      await queryClient.invalidateQueries({ queryKey: ['/api/reports'] });
      
      setIsSuccess(true);
      toast({
        title: language === 'en' ? 'Report Submitted' : 'Báo cáo đã gửi',
        description: language === 'en'
          ? `Daily report for ${data.pondId} has been saved.`
          : `Báo cáo hàng ngày cho ${data.pondId} đã được lưu.`,
      });

      setTimeout(() => {
        form.reset();
        setAttachments([]);
        setSelectedFeedCodes([]);
        setIsSuccess(false);
      }, 2000);
    } catch (error: any) {
      toast({
        title: language === 'en' ? 'Error' : 'Lỗi',
        description: error.message || (language === 'en' ? 'Failed to submit report' : 'Không thể gửi báo cáo'),
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getHealthStatusColor = (status: HealthStatus) => {
    switch (status) {
      case 'GOOD':
        return 'text-green-600';
      case 'OBSERVING':
        return 'text-yellow-600';
      case 'BAD':
        return 'text-red-600';
    }
  };

  const getSeverityColor = (severity: DiagnosisSeverity) => {
    switch (severity) {
      case 'LOW':
        return 'text-blue-600';
      case 'MEDIUM':
        return 'text-yellow-600';
      case 'HIGH':
        return 'text-red-600';
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-report-title">{t('report.title')}</h1>
        <p className="text-muted-foreground">
          {language === 'en' ? 'Submit daily pond metrics and observations' : 'Gửi số liệu và quan sát hàng ngày'}
        </p>
      </div>

      {isSuccess ? (
        <Card>
          <CardContent className="py-12 text-center">
            <div className="mx-auto h-16 w-16 rounded-full bg-green-500/10 flex items-center justify-center mb-4">
              <Check className="h-8 w-8 text-green-500" />
            </div>
            <h3 className="text-lg font-semibold mb-2">
              {language === 'en' ? 'Report Submitted Successfully!' : 'Báo cáo đã được gửi thành công!'}
            </h3>
            <p className="text-muted-foreground">
              {language === 'en' ? 'You can submit another report or return to dashboard.' : 'Bạn có thể gửi báo cáo khác hoặc quay lại bảng điều khiển.'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Basic Info */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  {language === 'en' ? 'Basic Information' : 'Thông tin cơ bản'}
                </CardTitle>
              </CardHeader>
              <CardContent className="grid sm:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="pondId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('report.pond')}</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-pond">
                            <SelectValue placeholder={language === 'en' ? 'Select pond' : 'Chọn ao'} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {accessiblePonds.map((pond) => (
                            <SelectItem key={pond.pondId} value={pond.pondId}>
                              {pond.pondId} - {pond.shrimpType}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="date"
                  render={({ field }) => {
                    const toDisplay = (isoVal: string) => {
                      if (language !== 'vi' || !isoVal) return isoVal;
                      const [y, m, d] = isoVal.split('-');
                      return `${d}/${m}/${y}`;
                    };
                    const toIso = (display: string) => {
                      if (language !== 'vi') return display;
                      const cleaned = display.replace(/[^0-9/]/g, '');
                      const parts = cleaned.split('/');
                      if (parts.length === 3 && parts[2].length === 4) {
                        return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
                      }
                      return field.value;
                    };
                    return (
                      <FormItem>
                        <FormLabel>{t('report.date')}</FormLabel>
                        <FormControl>
                          {language === 'vi' ? (
                            <Input
                              type="text"
                              placeholder="DD/MM/YYYY"
                              value={toDisplay(field.value)}
                              onChange={(e) => {
                                const raw = e.target.value.replace(/[^0-9]/g, '');
                                let formatted = '';
                                if (raw.length <= 2) formatted = raw;
                                else if (raw.length <= 4) formatted = `${raw.slice(0, 2)}/${raw.slice(2)}`;
                                else formatted = `${raw.slice(0, 2)}/${raw.slice(2, 4)}/${raw.slice(4, 8)}`;
                                const iso = toIso(formatted);
                                field.onChange(iso);
                              }}
                              data-testid="input-date"
                            />
                          ) : (
                            <Input type="date" {...field} data-testid="input-date" />
                          )}
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    );
                  }}
                />

                <FormField
                  control={form.control}
                  name="doc"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('metrics.doc')}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="1"
                          value={field.value ?? ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            field.onChange(val === '' ? '' : parseInt(val) || 0);
                          }}
                          onBlur={(e) => {
                            const val = parseInt(e.target.value);
                            if (!val || val < 1) field.onChange(1);
                          }}
                          data-testid="input-doc"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Health Status Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Heart className="h-5 w-5" />
                  {language === 'en' ? 'Health Status' : 'Tình trạng sức khỏe'}
                </CardTitle>
                <CardDescription>
                  {language === 'en' ? 'Overall health assessment of the shrimp' : 'Đánh giá tổng quan sức khỏe tôm'}
                </CardDescription>
              </CardHeader>
              <CardContent className="grid sm:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="healthStatus"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{language === 'en' ? 'Health Status' : 'Tình trạng sức khỏe'}</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-health-status">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="GOOD">
                            <span className="text-green-600">{language === 'en' ? 'Good' : 'Tốt'}</span>
                          </SelectItem>
                          <SelectItem value="OBSERVING">
                            <span className="text-yellow-600">{language === 'en' ? 'Observing' : 'Đang theo dõi'}</span>
                          </SelectItem>
                          <SelectItem value="BAD">
                            <span className="text-red-600">{language === 'en' ? 'Bad' : 'Xấu'}</span>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="mortalityKg"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{language === 'en' ? 'Mortality (kg)' : 'Tỷ lệ chết (kg)'}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          data-testid="input-mortality"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="harvestedAmountKg"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{language === 'en' ? 'Harvested Amount (kg)' : 'Sản lượng thu hoạch (kg)'}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          {...field}
                          value={field.value ?? 0}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          data-testid="input-harvested-amount"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Growth Metrics */}
            <Card>
              <CardHeader>
                <CardTitle>{language === 'en' ? 'Growth Metrics' : 'Chỉ số tăng trưởng'}</CardTitle>
              </CardHeader>
              <CardContent className="grid sm:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="sizeG"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{language === 'en' ? 'Size (g)' : 'Kích thước (g)'}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          data-testid="input-size"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="adgGPerDay"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('metrics.adg')}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.001"
                          min="0"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          data-testid="input-adg"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Feed Info */}
            <Card>
              <CardHeader>
                <CardTitle>{language === 'en' ? 'Feed Information' : 'Thông tin thức ăn'}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid sm:grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="feedTypeKey"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{language === 'en' ? 'Primary Feed Type' : 'Loại thức ăn chính'}</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-feed-type">
                              <SelectValue placeholder={language === 'en' ? 'Select feed type' : 'Chọn loại thức ăn'} />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {feedTypes.map((type) => (
                              <SelectItem key={type.key} value={type.key}>
                                {language === 'en' ? type.nameEn : type.nameVi} ({type.protein}% protein)
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="foodAmount"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{language === 'en' ? 'Feed Amount (kg)' : 'Lượng thức ăn (kg)'}</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.1"
                            min="0"
                            {...field}
                            onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                            data-testid="input-feed"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="numberOfFeed"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{language === 'en' ? 'Number of Feeds' : 'Số lần cho ăn'}</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min="1"
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                            data-testid="input-num-feeds"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div>
                  <FormLabel className="mb-2 block">{language === 'en' ? 'Feed Types Used' : 'Các loại thức ăn sử dụng'}</FormLabel>
                  <div className="flex flex-wrap gap-3">
                    {feedTypes.map((type) => (
                      <label key={type.key} className="flex items-center gap-2 cursor-pointer" data-testid={`checkbox-feed-${type.key}`}>
                        <Checkbox
                          checked={selectedFeedCodes.includes(type.key)}
                          onCheckedChange={(checked) => {
                            setSelectedFeedCodes(prev =>
                              checked ? [...prev, type.key] : prev.filter(c => c !== type.key)
                            );
                          }}
                        />
                        <span className="text-sm">{language === 'en' ? type.nameEn : type.nameVi}</span>
                      </label>
                    ))}
                  </div>
                  {selectedFeedCodes.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {selectedFeedCodes.map(code => {
                        const ft = feedTypes.find(f => f.key === code);
                        return <Badge key={code} variant="secondary">{ft ? (language === 'en' ? ft.nameEn : ft.nameVi) : code}</Badge>;
                      })}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Treatments */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <div>
                  <CardTitle>{t('report.treatments')}</CardTitle>
                  <CardDescription>
                    {language === 'en' ? 'Add any treatments applied' : 'Thêm các điều trị đã áp dụng'}
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => appendTreatment({ typeKey: '', dosage: 0, unit: 'ml', notes: '' })}
                  data-testid="button-add-treatment"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  {t('report.addTreatment')}
                </Button>
              </CardHeader>
              <CardContent>
                {treatmentFields.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    {language === 'en' ? 'No treatments added' : 'Chưa có điều trị'}
                  </p>
                ) : (
                  <div className="space-y-4">
                    {treatmentFields.map((field, index) => (
                      <div key={field.id} className="grid sm:grid-cols-5 gap-4 p-4 border rounded-lg">
                        <FormField
                          control={form.control}
                          name={`treatments.${index}.typeKey`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>{language === 'en' ? 'Type' : 'Loại'}</FormLabel>
                              <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {treatmentTypes.map((type) => (
                                    <SelectItem key={type.key} value={type.key}>
                                      {language === 'en' ? type.nameEn : type.nameVi}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`treatments.${index}.dosage`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>{language === 'en' ? 'Dosage' : 'Liều lượng'}</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  step="0.1"
                                  {...field}
                                  onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                                />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`treatments.${index}.unit`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>{language === 'en' ? 'Unit' : 'Đơn vị'}</FormLabel>
                              <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="ppm">ppm</SelectItem>
                                  <SelectItem value="ml">ml</SelectItem>
                                  <SelectItem value="g">g</SelectItem>
                                  <SelectItem value="kg">kg</SelectItem>
                                  <SelectItem value="L">L</SelectItem>
                                </SelectContent>
                              </Select>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`treatments.${index}.notes`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>{language === 'en' ? 'Notes' : 'Ghi chú'}</FormLabel>
                              <FormControl>
                                <Input {...field} />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                        <div className="flex items-end">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => removeTreatment(index)}
                            className="text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Supplements */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <div>
                  <CardTitle>{t('report.supplements')}</CardTitle>
                  <CardDescription>
                    {language === 'en' ? 'Add any supplements applied' : 'Thêm các chất bổ sung đã sử dụng'}
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => appendSupplement({ typeKey: '', dosage: 0, unit: 'ml', notes: '' })}
                  data-testid="button-add-supplement"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  {t('report.addSupplement')}
                </Button>
              </CardHeader>
              <CardContent>
                {supplementFields.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    {language === 'en' ? 'No supplements added' : 'Chưa có chất bổ sung'}
                  </p>
                ) : (
                  <div className="space-y-4">
                    {supplementFields.map((field, index) => (
                      <div key={field.id} className="grid sm:grid-cols-5 gap-4 p-4 border rounded-lg">
                        <FormField
                          control={form.control}
                          name={`supplements.${index}.typeKey`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>{language === 'en' ? 'Type' : 'Loại'}</FormLabel>
                              <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {supplementTypes.map((type) => (
                                    <SelectItem key={type.key} value={type.key}>
                                      {language === 'en' ? type.nameEn : type.nameVi}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`supplements.${index}.dosage`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>{language === 'en' ? 'Dosage' : 'Liều lượng'}</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  step="0.1"
                                  {...field}
                                  onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                                />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`supplements.${index}.unit`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>{language === 'en' ? 'Unit' : 'Đơn vị'}</FormLabel>
                              <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="g/kg">g/kg</SelectItem>
                                  <SelectItem value="ml">ml</SelectItem>
                                  <SelectItem value="g">g</SelectItem>
                                  <SelectItem value="kg">kg</SelectItem>
                                  <SelectItem value="L">L</SelectItem>
                                </SelectContent>
                              </Select>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`supplements.${index}.notes`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>{language === 'en' ? 'Notes' : 'Ghi chú'}</FormLabel>
                              <FormControl>
                                <Input {...field} />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                        <div className="flex items-end">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => removeSupplement(index)}
                            className="text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Attachments */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Image className="h-5 w-5" />
                  {language === 'en' ? 'Photos & Videos' : 'Ảnh & Video'}
                </CardTitle>
                <CardDescription>
                  {language === 'en' 
                    ? 'Upload photos or videos of the pond condition' 
                    : 'Tải lên ảnh hoặc video về tình trạng ao'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex gap-2">
                    <ObjectUploader
                      maxNumberOfFiles={5}
                      maxFileSize={52428800}
                      onGetUploadParameters={async (file) => {
                        const sessionId = getSessionId();
                        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
                        if (sessionId) {
                          headers['x-session-id'] = sessionId;
                        }
                        const response = await fetch('/api/uploads/request-url', {
                          method: 'POST',
                          headers,
                          body: JSON.stringify({
                            name: file.name,
                            size: file.size,
                            contentType: file.type,
                          }),
                        });
                        if (!response.ok) {
                          const errorData = await response.json().catch(() => ({}));
                          throw new Error(errorData.error || 'Failed to get upload URL');
                        }
                        const data = await response.json();
                        if (!data.uploadURL) {
                          throw new Error('Upload URL not returned from server');
                        }
                        return {
                          method: 'PUT' as const,
                          url: data.uploadURL,
                          headers: { 'Content-Type': file.type || 'application/octet-stream' },
                          objectPath: data.objectPath,
                        };
                      }}
                      onComplete={(result, filePathMap) => {
                        const successful = result.successful || [];
                        const newAttachments: Attachment[] = successful.map((file) => ({
                          name: file.name || 'Unknown',
                          url: filePathMap.get(file.id) || `/objects/uploads/${file.id}`,
                          type: file.type?.startsWith('video/') ? 'video' : 'image',
                        }));
                        setAttachments((prev) => [...prev, ...newAttachments]);
                        toast({
                          title: language === 'en' ? 'Upload Complete' : 'Tải lên hoàn tất',
                          description: language === 'en' 
                            ? `${successful.length} file(s) uploaded successfully`
                            : `${successful.length} tệp đã tải lên thành công`,
                        });
                      }}
                      buttonClassName="gap-2"
                    >
                      <Image className="h-4 w-4" />
                      {language === 'en' ? 'Upload Files' : 'Tải lên tệp'}
                    </ObjectUploader>
                  </div>

                  {attachments.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {attachments.map((attachment, index) => (
                        <div
                          key={index}
                          className="relative group rounded-lg border bg-muted/50 p-2"
                        >
                          <div className="aspect-square flex items-center justify-center">
                            {attachment.type === 'video' ? (
                              <Video className="h-12 w-12 text-muted-foreground" />
                            ) : (
                              <Image className="h-12 w-12 text-muted-foreground" />
                            )}
                          </div>
                          <p className="text-xs text-center truncate mt-1">{attachment.name}</p>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="absolute -top-2 -right-2 h-6 w-6 bg-destructive text-destructive-foreground opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={() => setAttachments((prev) => prev.filter((_, i) => i !== index))}
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Observations */}
            <Card>
              <CardHeader>
                <CardTitle>{language === 'en' ? 'Additional Observations' : 'Ghi chú thêm'}</CardTitle>
              </CardHeader>
              <CardContent>
                <FormField
                  control={form.control}
                  name="observations"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Textarea
                          placeholder={language === 'en' ? 'Any additional notes or observations...' : 'Ghi chú hoặc quan sát thêm...'}
                          className="min-h-24"
                          {...field}
                          data-testid="input-observations"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Water Quality */}
            <Card>
              <CardHeader>
                <CardTitle>{language === 'en' ? 'Water Quality' : 'Chất lượng nước'}</CardTitle>
              </CardHeader>
              <CardContent className="grid sm:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="dissolvedOxygen"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('metrics.dissolvedOxygen')} (mg/L)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.1"
                          min="0"
                          max="20"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          data-testid="input-do"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="temperature"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('metrics.temperature')} (°C)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.1"
                          min="20"
                          max="40"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          data-testid="input-temp"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="pH"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('metrics.pH')}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          max="14"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          data-testid="input-ph"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="salinity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{language === 'en' ? 'Salinity (ppt)' : 'Độ mặn (ppt)'}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.1"
                          min="0"
                          {...field}
                          value={field.value ?? ''}
                          onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : undefined)}
                          data-testid="input-salinity"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="turbidity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{language === 'en' ? 'Turbidity (NTU)' : 'Độ đục (NTU)'}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.1"
                          min="0"
                          {...field}
                          value={field.value ?? ''}
                          onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : undefined)}
                          data-testid="input-turbidity"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="no2MgL"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>NO₂ (mg/L)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          {...field}
                          value={field.value ?? ''}
                          onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : undefined)}
                          data-testid="input-no2"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="nh3MgL"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>NH₃ (mg/L)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          {...field}
                          value={field.value ?? ''}
                          onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : undefined)}
                          data-testid="input-nh3"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="calciumMgL"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{language === 'en' ? 'Calcium (mg/L)' : 'Canxi (mg/L)'}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.1"
                          min="0"
                          {...field}
                          value={field.value ?? ''}
                          onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : undefined)}
                          data-testid="input-calcium"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="magnesiumMgL"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{language === 'en' ? 'Magnesium (mg/L)' : 'Magiê (mg/L)'}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.1"
                          min="0"
                          {...field}
                          value={field.value ?? ''}
                          onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : undefined)}
                          data-testid="input-magnesium"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="potassiumMgL"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{language === 'en' ? 'Potassium (mg/L)' : 'Kali (mg/L)'}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.1"
                          min="0"
                          {...field}
                          value={field.value ?? ''}
                          onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : undefined)}
                          data-testid="input-potassium"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="alkalinityMgL"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{language === 'en' ? 'Alkalinity (mg/L)' : 'Độ kiềm (mg/L)'}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="1"
                          min="0"
                          {...field}
                          value={field.value ?? ''}
                          onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : undefined)}
                          data-testid="input-alkalinity"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="waterChangePercent"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{language === 'en' ? 'Water Change (%)' : 'Thay nước (%)'}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="1"
                          min="0"
                          max="100"
                          {...field}
                          value={field.value ?? ''}
                          onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : undefined)}
                          data-testid="input-water-change"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Diagnoses Section */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Stethoscope className="h-5 w-5" />
                    {language === 'en' ? 'Diagnoses' : 'Chẩn đoán'}
                  </CardTitle>
                  <CardDescription>
                    {language === 'en' ? 'Record any diseases or health issues' : 'Ghi nhận các bệnh hoặc vấn đề sức khỏe'}
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => appendDiagnosis({ typeKey: '', severity: 'LOW', notes: '' })}
                  data-testid="button-add-diagnosis"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  {language === 'en' ? 'Add Diagnosis' : 'Thêm chẩn đoán'}
                </Button>
              </CardHeader>
              <CardContent>
                {diagnosisFields.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    {language === 'en' ? 'No diagnoses recorded' : 'Chưa có chẩn đoán'}
                  </p>
                ) : (
                  <div className="space-y-4">
                    {diagnosisFields.map((field, index) => (
                      <div key={field.id} className="grid sm:grid-cols-4 gap-4 p-4 border rounded-lg">
                        <FormField
                          control={form.control}
                          name={`diagnoses.${index}.typeKey`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>{language === 'en' ? 'Disease' : 'Bệnh'}</FormLabel>
                              <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                  <SelectTrigger data-testid={`select-diagnosis-type-${index}`}>
                                    <SelectValue placeholder={language === 'en' ? 'Select disease' : 'Chọn bệnh'} />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {diagnosisTypes.map((type) => (
                                    <SelectItem key={type.key} value={type.key}>
                                      {language === 'en' ? type.nameEn : type.nameVi}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`diagnoses.${index}.severity`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>{language === 'en' ? 'Severity' : 'Mức độ'}</FormLabel>
                              <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                  <SelectTrigger data-testid={`select-diagnosis-severity-${index}`}>
                                    <SelectValue />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="LOW">
                                    <span className="text-blue-600">{language === 'en' ? 'Low' : 'Thấp'}</span>
                                  </SelectItem>
                                  <SelectItem value="MEDIUM">
                                    <span className="text-yellow-600">{language === 'en' ? 'Medium' : 'Trung bình'}</span>
                                  </SelectItem>
                                  <SelectItem value="HIGH">
                                    <span className="text-red-600">{language === 'en' ? 'High' : 'Cao'}</span>
                                  </SelectItem>
                                </SelectContent>
                              </Select>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`diagnoses.${index}.notes`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>{language === 'en' ? 'Notes' : 'Ghi chú'}</FormLabel>
                              <FormControl>
                                <Input {...field} placeholder={language === 'en' ? 'Additional notes' : 'Ghi chú thêm'} />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                        <div className="flex items-end">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => removeDiagnosis(index)}
                            className="text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* PCR Results */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <FlaskConical className="h-5 w-5" />
                    {language === 'en' ? 'PCR Test Results' : 'Kết quả xét nghiệm PCR'}
                  </CardTitle>
                  <CardDescription>
                    {language === 'en' ? 'Record PCR lab test results for disease screening' : 'Ghi nhận kết quả xét nghiệm PCR sàng lọc bệnh'}
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => appendPcr({ diseaseCode: '', result: 'NEGATIVE', labName: '', notes: '' })}
                  data-testid="button-add-pcr"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  {language === 'en' ? 'Add PCR' : 'Thêm PCR'}
                </Button>
              </CardHeader>
              <CardContent>
                {pcrFields.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    {language === 'en' ? 'No PCR tests recorded' : 'Chưa có xét nghiệm PCR'}
                  </p>
                ) : (
                  <div className="space-y-4">
                    {pcrFields.map((field, index) => (
                      <div key={field.id} className="grid sm:grid-cols-5 gap-4 p-4 border rounded-lg">
                        <FormField
                          control={form.control}
                          name={`pcrResults.${index}.diseaseCode`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>{language === 'en' ? 'Disease' : 'Bệnh'}</FormLabel>
                              <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                  <SelectTrigger data-testid={`select-pcr-disease-${index}`}>
                                    <SelectValue placeholder={language === 'en' ? 'Select disease' : 'Chọn bệnh'} />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {pcrDiseases.filter(d => d.active).map((disease) => (
                                    <SelectItem key={disease.diseaseCode} value={disease.diseaseCode}>
                                      {language === 'en' ? disease.displayNameEn : disease.displayNameVi}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`pcrResults.${index}.result`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>{language === 'en' ? 'Result' : 'Kết quả'}</FormLabel>
                              <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                  <SelectTrigger data-testid={`select-pcr-result-${index}`}>
                                    <SelectValue />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="NEGATIVE">
                                    <span className="text-green-600">{language === 'en' ? 'Negative' : 'Âm tính'}</span>
                                  </SelectItem>
                                  <SelectItem value="POSITIVE">
                                    <span className="text-red-600">{language === 'en' ? 'Positive' : 'Dương tính'}</span>
                                  </SelectItem>
                                  <SelectItem value="INCONCLUSIVE">
                                    <span className="text-yellow-600">{language === 'en' ? 'Inconclusive' : 'Chưa xác định'}</span>
                                  </SelectItem>
                                </SelectContent>
                              </Select>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`pcrResults.${index}.labName`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>{language === 'en' ? 'Lab Name' : 'Tên phòng lab'}</FormLabel>
                              <FormControl>
                                <Input {...field} placeholder={language === 'en' ? 'Lab name' : 'Tên phòng lab'} />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`pcrResults.${index}.notes`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>{language === 'en' ? 'Notes' : 'Ghi chú'}</FormLabel>
                              <FormControl>
                                <Input {...field} placeholder={language === 'en' ? 'CT value, notes...' : 'Giá trị CT, ghi chú...'} />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                        <div className="flex items-end">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => removePcr(index)}
                            className="text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Submit */}
            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={isLoading}
                className="gradient-bg border-0 min-w-32"
                data-testid="button-submit-report"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    {language === 'en' ? 'Submitting...' : 'Đang gửi...'}
                  </>
                ) : (
                  t('report.submit')
                )}
              </Button>
            </div>
          </form>
        </Form>
      )}
    </div>
  );
}
