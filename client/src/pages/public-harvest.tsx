import { useQuery } from "@tanstack/react-query";
import { useRoute } from "wouter";
import { QRCodeSVG } from "qrcode.react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { 
  Calendar, 
  Scale, 
  Droplets, 
  Thermometer, 
  FlaskConical,
  Image as ImageIcon,
  Video,
  Utensils,
  AlertTriangle
} from "lucide-react";
import { ShrimpIcon } from '@/components/custom-icons';
import { format } from "date-fns";

interface HarvestMedia {
  url: string;
  type: string;
  date: string;
}

interface HarvestSettings {
  showTotalFeed: boolean;
  showTotalMortality: boolean;
  showBiomass: boolean;
  showWaterQuality: boolean;
  showShrimpType: boolean;
  showHarvestMethod: boolean;
  showDateRange: boolean;
  showNotes: boolean;
  mediaQuality: 'low' | 'medium' | 'high';
}

interface PondInfo {
  geneticLine?: string;
  hatchery?: string;
  postLarvaStage?: string;
  postLarvaAge?: number;
  farmSource?: string;
  harvestCategory?: string;
  pondMediaUrls?: Array<{ url: string; type: string; label?: string }>;
}

interface PublicHarvestData {
  harvest: {
    id: string;
    pondId: string;
    pondName: string;
    harvestType: 'PARTIAL' | 'COMPLETE';
    methodType: string;
    amountKg: number;
    mortalityKg: number;
    notes?: string;
    harvestedBy: string;
    harvestedAt: string;
    startDate?: string;
    endDate?: string;
    dateRangeType?: string;
    totalFeedKg?: number;
    totalMortalityKg?: number;
    biomassKg?: number;
    shrimpTypeKey?: string;
    shrimpSizeG?: number;
    shrimpTypeName: string;
    dissolvedOxygen?: number;
    temperature?: number;
    pH?: number;
    publicId?: string;
  };
  pondInfo?: PondInfo;
  media: {
    photos: HarvestMedia[];
    videos: HarvestMedia[];
    photoCount: number;
    videoCount: number;
  };
  settings: HarvestSettings;
}

function formatDate(dateStr: string | undefined) {
  if (!dateStr) return 'N/A';
  try {
    return format(new Date(dateStr), 'MMM dd, yyyy');
  } catch {
    return dateStr;
  }
}

function StatCard({ icon: Icon, label, value, unit }: { icon: any; label: string; value: string | number | undefined; unit?: string }) {
  return (
    <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
      <div className="p-2 bg-primary/10 rounded-full">
        <Icon className="h-5 w-5 text-primary" />
      </div>
      <div>
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="font-semibold">
          {value !== undefined && value !== null ? value : 'N/A'}
          {unit && value !== undefined && value !== null && <span className="text-sm text-muted-foreground ml-1">{unit}</span>}
        </p>
      </div>
    </div>
  );
}

function MediaGallery({ title, items, icon: Icon }: { title: string; items: HarvestMedia[]; icon: any }) {
  if (items.length === 0) return null;
  
  return (
    <div className="space-y-3">
      <h3 className="flex items-center gap-2 text-lg font-medium">
        <Icon className="h-5 w-5" />
        {title} ({items.length})
      </h3>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {items.map((item, index) => (
          <div key={index} className="relative aspect-video rounded-lg overflow-hidden bg-muted">
            {item.type === 'image' ? (
              <img 
                src={item.url} 
                alt={`Growth progression ${index + 1}`}
                className="w-full h-full object-cover"
              />
            ) : (
              <video 
                src={item.url}
                controls
                className="w-full h-full object-cover"
              />
            )}
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-2">
              <p className="text-white text-xs">{formatDate(item.date)}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function PublicHarvestPage() {
  const [, params] = useRoute("/harvest/:publicId");
  const publicId = params?.publicId;
  
  const { data, isLoading, error } = useQuery<PublicHarvestData>({
    queryKey: ['/api/public/harvest', publicId],
    queryFn: async () => {
      const res = await fetch(`/api/public/harvest/${publicId}`);
      if (!res.ok) throw new Error('Harvest not found');
      return res.json();
    },
    enabled: !!publicId,
  });
  
  const publicUrl = typeof window !== 'undefined' 
    ? `${window.location.origin}/harvest/${publicId}` 
    : '';
  
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-4 md:p-8">
        <div className="max-w-4xl mx-auto space-y-6">
          <Skeleton className="h-12 w-3/4" />
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      </div>
    );
  }
  
  if (error || !data) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <AlertTriangle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Harvest Summary Not Found</h2>
            <p className="text-muted-foreground">
              This harvest summary link may be invalid or has expired.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }
  
  const { harvest, pondInfo, media, settings } = data;
  
  return (
    <div className="min-h-screen bg-gradient-to-b from-primary/5 to-background p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <Card>
          <CardHeader className="text-center pb-4">
            <div className="flex items-center justify-center gap-2 mb-2">
              <ShrimpIcon className="h-8 w-8 text-primary" />
            </div>
            <CardTitle className="text-2xl md:text-3xl">
              Harvest Summary
            </CardTitle>
            <p className="text-muted-foreground">
              {harvest.pondName}{settings.showShrimpType && ` - ${harvest.shrimpTypeName}`}
            </p>
            <div className="flex justify-center gap-2 mt-3">
              <Badge variant={harvest.harvestType === 'COMPLETE' ? 'default' : 'secondary'}>
                {harvest.harvestType} Harvest
              </Badge>
              {settings.showHarvestMethod && (
                <Badge variant="outline">{harvest.methodType}</Badge>
              )}
            </div>
          </CardHeader>
          
          <Separator />
          
          <CardContent className="pt-6 space-y-6">
            <div className="flex flex-col md:flex-row gap-6 items-start">
              <div className="flex-1 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {settings.showDateRange && (
                    <>
                      <StatCard 
                        icon={Calendar} 
                        label="Start Date" 
                        value={formatDate(harvest.startDate)} 
                      />
                      <StatCard 
                        icon={Calendar} 
                        label="Harvest Date" 
                        value={formatDate(harvest.endDate || harvest.harvestedAt)} 
                      />
                    </>
                  )}
                  <StatCard 
                    icon={Scale} 
                    label="Harvested Amount" 
                    value={harvest.amountKg} 
                    unit="kg" 
                  />
                  {harvest.shrimpSizeG && (
                    <StatCard 
                      icon={Scale} 
                      label="Shrimp Size" 
                      value={harvest.shrimpSizeG.toFixed(1)} 
                      unit="g" 
                    />
                  )}
                  {settings.showTotalFeed && (
                    <StatCard 
                      icon={Utensils} 
                      label="Total Feed" 
                      value={harvest.totalFeedKg?.toFixed(1)} 
                      unit="kg" 
                    />
                  )}
                  {settings.showTotalMortality && (
                    <StatCard 
                      icon={AlertTriangle} 
                      label="Total Mortality" 
                      value={harvest.totalMortalityKg?.toFixed(1)} 
                      unit="kg" 
                    />
                  )}
                  {settings.showBiomass && (
                    <StatCard 
                      icon={Scale} 
                      label="Biomass" 
                      value={harvest.biomassKg?.toFixed(1)} 
                      unit="kg" 
                    />
                  )}
                </div>
                
                {settings.showWaterQuality && (
                  <div className="space-y-2">
                    <h3 className="font-medium">Water Quality at Harvest</h3>
                    <div className="grid grid-cols-3 gap-3">
                      <StatCard 
                        icon={Droplets} 
                        label="DO" 
                        value={harvest.dissolvedOxygen?.toFixed(1)} 
                        unit="mg/L" 
                      />
                      <StatCard 
                        icon={Thermometer} 
                        label="Temp" 
                        value={harvest.temperature?.toFixed(1)} 
                        unit="°C" 
                      />
                      <StatCard 
                        icon={FlaskConical} 
                        label="pH" 
                        value={harvest.pH?.toFixed(1)} 
                      />
                    </div>
                  </div>
                )}
                
                {settings.showNotes && harvest.notes && (
                  <div className="p-4 bg-muted/50 rounded-lg">
                    <h3 className="font-medium mb-2">Notes</h3>
                    <p className="text-muted-foreground">{harvest.notes}</p>
                  </div>
                )}
              </div>
              
              <div className="flex flex-col items-center p-4 bg-white rounded-lg shadow-sm">
                <QRCodeSVG 
                  value={publicUrl} 
                  size={150}
                  level="M"
                  includeMargin
                />
                <p className="text-xs text-muted-foreground mt-2 text-center max-w-[150px] break-all">
                  Scan to view this summary
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        {pondInfo && (pondInfo.geneticLine || pondInfo.hatchery || pondInfo.postLarvaStage || pondInfo.farmSource || pondInfo.harvestCategory) && (
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Pond Source Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {pondInfo.geneticLine && (
                  <div data-testid="public-genetic-line">
                    <p className="text-sm text-muted-foreground">Genetic Line</p>
                    <p className="font-medium">{pondInfo.geneticLine}</p>
                  </div>
                )}
                {pondInfo.hatchery && (
                  <div data-testid="public-hatchery">
                    <p className="text-sm text-muted-foreground">Hatchery</p>
                    <p className="font-medium">{pondInfo.hatchery}</p>
                  </div>
                )}
                {pondInfo.postLarvaStage && (
                  <div data-testid="public-post-larva-stage">
                    <p className="text-sm text-muted-foreground">Post Larva Stage</p>
                    <p className="font-medium">{pondInfo.postLarvaStage}{pondInfo.postLarvaAge ? ` (${pondInfo.postLarvaAge} days)` : ''}</p>
                  </div>
                )}
                {pondInfo.farmSource && (
                  <div data-testid="public-farm-source">
                    <p className="text-sm text-muted-foreground">Farm Source</p>
                    <p className="font-medium">{pondInfo.farmSource}</p>
                  </div>
                )}
                {pondInfo.harvestCategory && (
                  <div data-testid="public-harvest-category">
                    <p className="text-sm text-muted-foreground">Harvest Category</p>
                    <p className="font-medium">{pondInfo.harvestCategory}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {(media.photos.length > 0 || media.videos.length > 0) && (
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Growth Progression</CardTitle>
              <p className="text-sm text-muted-foreground">
                Media captured from {formatDate(harvest.startDate)} to {formatDate(harvest.endDate || harvest.harvestedAt)}
              </p>
            </CardHeader>
            <CardContent className="space-y-6">
              <MediaGallery 
                title="Photos" 
                items={media.photos} 
                icon={ImageIcon} 
              />
              <MediaGallery 
                title="Videos" 
                items={media.videos} 
                icon={Video} 
              />
            </CardContent>
          </Card>
        )}
        
        <div className="text-center text-sm text-muted-foreground py-4">
          <p>Harvested by {harvest.harvestedBy}</p>
          <p>{formatDate(harvest.harvestedAt)}</p>
        </div>
      </div>
    </div>
  );
}
