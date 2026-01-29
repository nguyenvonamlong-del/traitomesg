import { useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, Plus, Trash2, FileText, Check } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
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
import { dailyReportSchema, type DailyReportInput } from '@shared/schema';
import { z } from 'zod';

const extendedReportSchema = dailyReportSchema.extend({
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
});

type ExtendedReportInput = z.infer<typeof extendedReportSchema>;

export default function DailyReportPage() {
  const { t, language } = useLanguage();
  const { ponds, treatmentTypes, supplementTypes } = useAppData();
  const { user, canAccessPond } = useAuth();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const accessiblePonds = ponds.filter((p) => canAccessPond(p.pondId));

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
      dissolvedOxygen: 6,
      temperature: 28,
      pH: 8,
      mortalityKg: 0,
      salinity: undefined,
      turbidity: undefined,
      observations: '',
      treatments: [],
      supplements: [],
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

  const onSubmit = async (data: ExtendedReportInput) => {
    setIsLoading(true);
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 1000));

    console.log('Report submitted:', data);
    setIsLoading(false);
    setIsSuccess(true);

    toast({
      title: language === 'en' ? 'Report Submitted' : 'Báo cáo đã gửi',
      description: language === 'en'
        ? `Daily report for ${data.pondId} has been saved.`
        : `Báo cáo hàng ngày cho ${data.pondId} đã được lưu.`,
    });

    setTimeout(() => {
      form.reset();
      setIsSuccess(false);
    }, 2000);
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
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('report.date')}</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} data-testid="input-date" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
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
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                          data-testid="input-doc"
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
                      <FormLabel>{t('metrics.size')}</FormLabel>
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
              <CardContent className="grid sm:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="foodAmount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('metrics.feed')}</FormLabel>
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

                <FormField
                  control={form.control}
                  name="mortalityKg"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('metrics.mortality')}</FormLabel>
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
              </CardContent>
            </Card>

            {/* Treatments */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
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
                      <div key={field.id} className="grid sm:grid-cols-4 gap-4 p-4 border rounded-lg">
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
                                  min="0"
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
                                  <SelectItem value="ml">ml</SelectItem>
                                  <SelectItem value="g">g</SelectItem>
                                  <SelectItem value="kg">kg</SelectItem>
                                  <SelectItem value="L">L</SelectItem>
                                </SelectContent>
                              </Select>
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
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>{t('report.supplements')}</CardTitle>
                  <CardDescription>
                    {language === 'en' ? 'Add any supplements given' : 'Thêm các chất bổ sung đã cho'}
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => appendSupplement({ typeKey: '', dosage: 0, unit: 'kg', notes: '' })}
                  data-testid="button-add-supplement"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  {t('report.addSupplement')}
                </Button>
              </CardHeader>
              <CardContent>
                {supplementFields.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    {language === 'en' ? 'No supplements added' : 'Chưa có bổ sung'}
                  </p>
                ) : (
                  <div className="space-y-4">
                    {supplementFields.map((field, index) => (
                      <div key={field.id} className="grid sm:grid-cols-4 gap-4 p-4 border rounded-lg">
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
                                  min="0"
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
                                  <SelectItem value="g">g</SelectItem>
                                  <SelectItem value="kg">kg</SelectItem>
                                  <SelectItem value="ml">ml</SelectItem>
                                  <SelectItem value="L">L</SelectItem>
                                </SelectContent>
                              </Select>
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

            {/* Observations */}
            <Card>
              <CardHeader>
                <CardTitle>{language === 'en' ? 'Observations' : 'Quan sát'}</CardTitle>
              </CardHeader>
              <CardContent>
                <FormField
                  control={form.control}
                  name="observations"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Textarea
                          {...field}
                          placeholder={language === 'en' ? 'Add any observations or notes...' : 'Thêm quan sát hoặc ghi chú...'}
                          rows={4}
                          data-testid="input-observations"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Submit */}
            <div className="flex justify-end gap-4">
              <Button type="button" variant="outline" onClick={() => form.reset()}>
                {t('common.cancel')}
              </Button>
              <Button
                type="submit"
                className="gradient-bg border-0"
                disabled={isLoading}
                data-testid="button-submit-report"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {t('common.loading')}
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
