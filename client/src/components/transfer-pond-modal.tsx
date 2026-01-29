import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Waves, Check, Loader2, AlertTriangle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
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
import { useLanguage } from '@/contexts/language-context';
import { useAppData } from '@/contexts/app-data-context';
import { useAuth } from '@/contexts/auth-context';
import { pondTransferSchema, type PondTransferInput, type PondStatus } from '@shared/schema';

interface TransferPondModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function TransferPondModal({ isOpen, onClose }: TransferPondModalProps) {
  const { t, language } = useLanguage();
  const { ponds, addPondTransfer, getLatestSensorReading } = useAppData();
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const form = useForm<PondTransferInput>({
    resolver: zodResolver(pondTransferSchema),
    defaultValues: {
      sourcePondId: '',
      destinationPondId: '',
      biomassKg: 0,
      mortalityKg: 0,
      notes: '',
    },
  });

  const sourcePondId = form.watch('sourcePondId');
  const destinationPondId = form.watch('destinationPondId');
  const biomassKg = form.watch('biomassKg');
  const mortalityKg = form.watch('mortalityKg');

  const sourcePond = ponds.find((p) => p.pondId === sourcePondId);
  const destinationPond = ponds.find((p) => p.pondId === destinationPondId);
  const sourceSensor = sourcePondId ? getLatestSensorReading(sourcePondId) : undefined;
  const destinationSensor = destinationPondId ? getLatestSensorReading(destinationPondId) : undefined;

  const netTransfer = biomassKg - mortalityKg;
  const mortalityRate = biomassKg > 0 ? (mortalityKg / biomassKg) * 100 : 0;

  const getStatusColor = (status: PondStatus) => {
    switch (status) {
      case 'GOOD':
        return 'bg-green-500/10 text-green-600 border-green-500/30';
      case 'WARNING':
        return 'bg-yellow-500/10 text-yellow-600 border-yellow-500/30';
      case 'BAD':
        return 'bg-red-500/10 text-red-600 border-red-500/30';
    }
  };

  const onSubmit = async (data: PondTransferInput) => {
    if (!user) return;

    setIsLoading(true);
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 1000));

    addPondTransfer(data, user.id);
    setIsLoading(false);
    setIsSuccess(true);

    // Auto close after success
    setTimeout(() => {
      handleClose();
    }, 2000);
  };

  const handleClose = () => {
    form.reset();
    setIsSuccess(false);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t('transfer.title')}</DialogTitle>
          <DialogDescription>
            {language === 'en'
              ? 'Transfer shrimp biomass between ponds'
              : 'Chuyển sinh khối tôm giữa các ao'}
          </DialogDescription>
        </DialogHeader>

        {isSuccess ? (
          <div className="py-12 text-center">
            <div className="mx-auto h-16 w-16 rounded-full bg-green-500/10 flex items-center justify-center mb-4">
              <Check className="h-8 w-8 text-green-500" />
            </div>
            <h3 className="text-lg font-semibold mb-2">{t('transfer.success')}</h3>
            <p className="text-muted-foreground">
              {language === 'en'
                ? `Transferred ${netTransfer.toFixed(1)} kg from ${sourcePondId} to ${destinationPondId}`
                : `Đã chuyển ${netTransfer.toFixed(1)} kg từ ${sourcePondId} sang ${destinationPondId}`}
            </p>
          </div>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Pond Selection */}
              <div className="grid sm:grid-cols-2 gap-4">
                {/* Source Pond */}
                <FormField
                  control={form.control}
                  name="sourcePondId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('transfer.source')}</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-source-pond">
                            <SelectValue placeholder={language === 'en' ? 'Select source' : 'Chọn ao nguồn'} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {ponds
                            .filter((p) => p.pondId !== destinationPondId)
                            .map((pond) => (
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

                {/* Destination Pond */}
                <FormField
                  control={form.control}
                  name="destinationPondId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('transfer.destination')}</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-destination-pond">
                            <SelectValue placeholder={language === 'en' ? 'Select destination' : 'Chọn ao đích'} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {ponds
                            .filter((p) => p.pondId !== sourcePondId)
                            .map((pond) => (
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
              </div>

              {/* Pond Info Cards */}
              {(sourcePond || destinationPond) && (
                <div className="grid sm:grid-cols-2 gap-4">
                  {sourcePond && (
                    <Card>
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <Waves className="h-4 w-4 text-primary" />
                            <span className="font-medium">{sourcePond.pondId}</span>
                          </div>
                          <Badge className={getStatusColor(sourcePond.status)}>
                            {sourcePond.status}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">{sourcePond.shrimpType}</p>
                        {sourceSensor && (
                          <div className="mt-2 text-xs text-muted-foreground">
                            {sourceSensor.temperature.toFixed(1)}°C • DO {sourceSensor.dissolvedOxygen.toFixed(1)} • pH {sourceSensor.pH.toFixed(1)}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  )}

                  {destinationPond && (
                    <Card>
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <Waves className="h-4 w-4 text-accent" />
                            <span className="font-medium">{destinationPond.pondId}</span>
                          </div>
                          <Badge className={getStatusColor(destinationPond.status)}>
                            {destinationPond.status}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">{destinationPond.shrimpType}</p>
                        {destinationSensor && (
                          <div className="mt-2 text-xs text-muted-foreground">
                            {destinationSensor.temperature.toFixed(1)}°C • DO {destinationSensor.dissolvedOxygen.toFixed(1)} • pH {destinationSensor.pH.toFixed(1)}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}

              {/* Transfer Arrow Visual */}
              {sourcePond && destinationPond && (
                <div className="flex items-center justify-center gap-4 py-2">
                  <span className="font-medium text-primary">{sourcePond.pondId}</span>
                  <ArrowRight className="h-6 w-6 text-muted-foreground" />
                  <span className="font-medium text-accent">{destinationPond.pondId}</span>
                </div>
              )}

              {/* Biomass & Mortality */}
              <div className="grid sm:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="biomassKg"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('transfer.biomass')}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.1"
                          min="0"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          data-testid="input-biomass"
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
                      <FormLabel>{t('transfer.mortality')}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.1"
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
              </div>

              {/* Calculation Summary */}
              {biomassKg > 0 && (
                <Card className="bg-muted/50">
                  <CardContent className="p-4">
                    <h4 className="font-medium mb-3">
                      {language === 'en' ? 'Transfer Summary' : 'Tóm tắt chuyển'}
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">{language === 'en' ? 'Total Biomass' : 'Tổng sinh khối'}</p>
                        <p className="font-medium">{biomassKg.toFixed(1)} kg</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">{language === 'en' ? 'Mortality' : 'Hao hụt'}</p>
                        <p className={`font-medium ${mortalityKg > 0 ? 'text-destructive' : ''}`}>
                          {mortalityKg.toFixed(1)} kg
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">{language === 'en' ? 'Net Transfer' : 'Chuyển ròng'}</p>
                        <p className="font-medium text-green-600">{netTransfer.toFixed(1)} kg</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">{language === 'en' ? 'Mortality Rate' : 'Tỷ lệ hao hụt'}</p>
                        <p className={`font-medium ${mortalityRate > 5 ? 'text-destructive' : ''}`}>
                          {mortalityRate.toFixed(1)}%
                        </p>
                      </div>
                    </div>
                    {mortalityRate > 5 && (
                      <div className="mt-3 flex items-center gap-2 text-sm text-destructive">
                        <AlertTriangle className="h-4 w-4" />
                        {language === 'en' ? 'High mortality rate detected' : 'Tỷ lệ hao hụt cao'}
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Notes */}
              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('transfer.notes')}</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        placeholder={language === 'en' ? 'Add any notes about this transfer...' : 'Thêm ghi chú về lần chuyển này...'}
                        className="resize-none"
                        rows={3}
                        data-testid="input-notes"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Actions */}
              <div className="flex justify-end gap-3">
                <Button type="button" variant="outline" onClick={handleClose}>
                  {t('common.cancel')}
                </Button>
                <Button
                  type="submit"
                  className="gradient-bg border-0"
                  disabled={isLoading}
                  data-testid="button-confirm-transfer"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {t('common.loading')}
                    </>
                  ) : (
                    t('transfer.confirm')
                  )}
                </Button>
              </div>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}
