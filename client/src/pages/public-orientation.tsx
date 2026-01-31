import { useState } from 'react';
import { 
  LayoutDashboard, 
  Waves, 
  FileText, 
  FileStack, 
  Package, 
  BookOpen, 
  Bell, 
  ClipboardList, 
  Settings, 
  MessageCircle,
  Users,
  Globe,
  Moon,
  ChevronRight,
  CheckCircle2,
  Zap,
  ShieldCheck,
  BarChart3,
  Clipboard,
  History,
  ExternalLink
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Link } from 'wouter';

type Language = 'en' | 'vi';

interface FeatureSection {
  icon: React.ReactNode;
  titleEn: string;
  titleVi: string;
  descEn: string;
  descVi: string;
  features: { en: string; vi: string }[];
}

const featureSections: FeatureSection[] = [
  {
    icon: <LayoutDashboard className="h-6 w-6" />,
    titleEn: 'Dashboard',
    titleVi: 'Bảng Điều Khiển',
    descEn: 'Your central hub for monitoring the entire farm at a glance.',
    descVi: 'Trung tâm theo dõi toàn bộ trang trại của bạn.',
    features: [
      { en: 'View total ponds, active ponds, and critical alerts at a glance', vi: 'Xem tổng số ao, ao đang hoạt động và cảnh báo nghiêm trọng' },
      { en: 'Interactive pond status grid showing all 36 ponds across zones A, B, C', vi: 'Lưới tình trạng ao tương tác hiển thị tất cả 36 ao trong khu A, B, C' },
      { en: 'Recent activities showing latest daily report submissions', vi: 'Hoạt động gần đây hiển thị các báo cáo hàng ngày mới nhất' },
      { en: 'Advanced trending analysis with charts for comparing metrics across ponds', vi: 'Phân tích xu hướng nâng cao với biểu đồ so sánh chỉ số giữa các ao' },
      { en: 'Diagnosis markers overlaid on trend charts to track health events', vi: 'Đánh dấu chẩn đoán trên biểu đồ xu hướng để theo dõi sự kiện sức khỏe' },
    ],
  },
  {
    icon: <Waves className="h-6 w-6" />,
    titleEn: 'Ponds Management',
    titleVi: 'Quản Lý Ao',
    descEn: 'Complete pond lifecycle management from stocking to harvest.',
    descVi: 'Quản lý toàn bộ vòng đời ao từ thả giống đến thu hoạch.',
    features: [
      { en: 'View all ponds with status indicators (Good/Warning/Bad)', vi: 'Xem tất cả ao với chỉ báo tình trạng (Tốt/Cảnh báo/Xấu)' },
      { en: 'Click any pond to see detailed information, sensor data, and reports', vi: 'Nhấp vào ao bất kỳ để xem thông tin chi tiết, dữ liệu cảm biến và báo cáo' },
      { en: 'Create new ponds and edit existing pond information (Admin/Manager)', vi: 'Tạo ao mới và chỉnh sửa thông tin ao hiện có (Quản trị/Quản lý)' },
      { en: 'Transfer shrimp between ponds with full documentation', vi: 'Chuyển tôm giữa các ao với đầy đủ tài liệu' },
      { en: 'Record harvests with QR codes for public sharing', vi: 'Ghi nhận thu hoạch với mã QR để chia sẻ công khai' },
      { en: 'Activate/deactivate ponds as needed', vi: 'Kích hoạt/vô hiệu hóa ao khi cần' },
    ],
  },
  {
    icon: <FileText className="h-6 w-6" />,
    titleEn: 'Daily Report',
    titleVi: 'Báo Cáo Hàng Ngày',
    descEn: 'Submit comprehensive daily reports for each pond.',
    descVi: 'Gửi báo cáo hàng ngày toàn diện cho từng ao.',
    features: [
      { en: 'Record shrimp size, ADG (Average Daily Growth), and DOC (Days of Culture)', vi: 'Ghi nhận kích thước tôm, ADG (Tăng trưởng hàng ngày) và DOC (Ngày nuôi)' },
      { en: 'Log feed amounts, number of feedings, and feed type', vi: 'Ghi nhận lượng thức ăn, số lần cho ăn và loại thức ăn' },
      { en: 'Track water quality: temperature, dissolved oxygen, pH', vi: 'Theo dõi chất lượng nước: nhiệt độ, oxy hòa tan, pH' },
      { en: 'Record health status (Good/Observing/Bad) and mortality', vi: 'Ghi nhận tình trạng sức khỏe (Tốt/Theo dõi/Xấu) và hao hụt' },
      { en: 'Add diagnoses with disease type, severity, and notes', vi: 'Thêm chẩn đoán với loại bệnh, mức độ nghiêm trọng và ghi chú' },
      { en: 'Record treatments and supplements applied', vi: 'Ghi nhận thuốc điều trị và bổ sung đã sử dụng' },
      { en: 'Upload photos and videos for documentation', vi: 'Tải lên ảnh và video để lưu trữ' },
    ],
  },
  {
    icon: <FileStack className="h-6 w-6" />,
    titleEn: 'Bulk Report',
    titleVi: 'Báo Cáo Hàng Loạt',
    descEn: 'Submit reports for multiple ponds at once to save time.',
    descVi: 'Gửi báo cáo cho nhiều ao cùng lúc để tiết kiệm thời gian.',
    features: [
      { en: 'Select multiple ponds and enter common data once', vi: 'Chọn nhiều ao và nhập dữ liệu chung một lần' },
      { en: 'Great for ponds with similar conditions on the same day', vi: 'Tuyệt vời cho các ao có điều kiện tương tự trong cùng ngày' },
      { en: 'All reports are saved individually for each pond', vi: 'Tất cả báo cáo được lưu riêng cho từng ao' },
    ],
  },
  {
    icon: <Package className="h-6 w-6" />,
    titleEn: 'Inventory',
    titleVi: 'Kho Hàng',
    descEn: 'Track feed, treatment, and supplement usage across your farm.',
    descVi: 'Theo dõi sử dụng thức ăn, thuốc điều trị và bổ sung trên trang trại.',
    features: [
      { en: 'View total feed used (kg) across all ponds', vi: 'Xem tổng thức ăn đã dùng (kg) trên tất cả ao' },
      { en: 'Track treatment applications and types used', vi: 'Theo dõi số lần điều trị và loại đã sử dụng' },
      { en: 'Monitor supplement applications', vi: 'Giám sát các lần bổ sung' },
      { en: 'Filter by date range: Last 7/30/90 days or custom range', vi: 'Lọc theo khoảng thời gian: 7/30/90 ngày qua hoặc tùy chỉnh' },
      { en: 'Filter by specific ponds', vi: 'Lọc theo ao cụ thể' },
    ],
  },
  {
    icon: <BookOpen className="h-6 w-6" />,
    titleEn: 'Catalogs',
    titleVi: 'Danh Mục',
    descEn: 'Manage the reference data used throughout the application.',
    descVi: 'Quản lý dữ liệu tham chiếu sử dụng trong ứng dụng.',
    features: [
      { en: 'Feed Types: Manage different feed products with protein content', vi: 'Loại thức ăn: Quản lý các sản phẩm thức ăn với hàm lượng protein' },
      { en: 'Treatment Types: Define medications and chemical treatments', vi: 'Loại điều trị: Định nghĩa thuốc và xử lý hóa chất' },
      { en: 'Supplement Types: Manage vitamins, minerals, and additives', vi: 'Loại bổ sung: Quản lý vitamin, khoáng chất và phụ gia' },
      { en: 'Disease Types: Catalog diseases with severity classifications', vi: 'Loại bệnh: Danh mục bệnh với phân loại mức độ nghiêm trọng' },
      { en: 'Shrimp Types: Define different shrimp varieties', vi: 'Loại tôm: Định nghĩa các giống tôm khác nhau' },
    ],
  },
  {
    icon: <Bell className="h-6 w-6" />,
    titleEn: 'Alerts',
    titleVi: 'Cảnh Báo',
    descEn: 'Set up automated alerts and manage notifications.',
    descVi: 'Thiết lập cảnh báo tự động và quản lý thông báo.',
    features: [
      { en: 'Create alert rules based on sensor thresholds (temperature, DO, pH)', vi: 'Tạo quy tắc cảnh báo dựa trên ngưỡng cảm biến (nhiệt độ, DO, pH)' },
      { en: 'View all active and resolved alerts', vi: 'Xem tất cả cảnh báo đang hoạt động và đã giải quyết' },
      { en: 'Acknowledge and resolve alerts with notes', vi: 'Xác nhận và giải quyết cảnh báo với ghi chú' },
      { en: 'Filter alerts by severity (Critical/Warning/Info)', vi: 'Lọc cảnh báo theo mức độ (Nghiêm trọng/Cảnh báo/Thông tin)' },
    ],
  },
  {
    icon: <MessageCircle className="h-6 w-6" />,
    titleEn: 'Farm Assistant (AI Chatbot)',
    titleVi: 'Trợ Lý Trang Trại (Chatbot AI)',
    descEn: 'Get instant answers about your farm using AI.',
    descVi: 'Nhận câu trả lời tức thì về trang trại của bạn bằng AI.',
    features: [
      { en: 'Ask about critical alerts and warnings', vi: 'Hỏi về cảnh báo nghiêm trọng' },
      { en: 'Get farm overview and status summaries', vi: 'Nhận tổng quan và tóm tắt tình trạng trang trại' },
      { en: 'Query water quality across ponds', vi: 'Truy vấn chất lượng nước các ao' },
      { en: 'Get growth and mortality analysis', vi: 'Nhận phân tích tăng trưởng và hao hụt' },
      { en: 'View harvest summaries and inventory usage', vi: 'Xem tóm tắt thu hoạch và sử dụng kho' },
      { en: 'Ask about specific ponds (e.g., "pond A1" or "ao B5")', vi: 'Hỏi về ao cụ thể (ví dụ: "pond A1" hoặc "ao B5")' },
    ],
  },
];

const roleDescriptions = [
  {
    role: 'ADMIN',
    badgeVariant: 'default' as const,
    en: 'Full access to all features including user management, catalogs, alerts, and audit logs.',
    vi: 'Truy cập đầy đủ tất cả tính năng bao gồm quản lý người dùng, danh mục, cảnh báo và nhật ký kiểm tra.',
  },
  {
    role: 'MANAGER',
    badgeVariant: 'secondary' as const,
    en: 'Access to pond management, reports, catalogs, alerts, and viewing audit logs. Cannot manage users.',
    vi: 'Truy cập quản lý ao, báo cáo, danh mục, cảnh báo và xem nhật ký kiểm tra. Không thể quản lý người dùng.',
  },
  {
    role: 'EMPLOYEE',
    badgeVariant: 'outline' as const,
    en: 'Access to assigned ponds only. Can submit daily reports and view pond status.',
    vi: 'Chỉ truy cập các ao được phân công. Có thể gửi báo cáo hàng ngày và xem tình trạng ao.',
  },
];

export default function PublicOrientationPage() {
  const [language, setLanguage] = useState<Language>('en');

  const toggleLanguage = () => {
    setLanguage(prev => prev === 'en' ? 'vi' : 'en');
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Waves className="h-8 w-8 text-primary" />
            <h1 className="text-xl font-bold">
              {language === 'en' ? 'Shrimp Farm Operations' : 'Quản Lý Trang Trại Tôm'}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={toggleLanguage} data-testid="button-toggle-language">
              <Globe className="h-4 w-4 mr-2" />
              {language === 'en' ? 'VI' : 'EN'}
            </Button>
            <Link href="/auth/login">
              <Button size="sm" data-testid="button-login">
                <ExternalLink className="h-4 w-4 mr-2" />
                {language === 'en' ? 'Login' : 'Đăng Nhập'}
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2" data-testid="text-public-orientation-title">
            {language === 'en' ? 'Welcome to Shrimp Farm Operations' : 'Chào Mừng Đến Quản Lý Trang Trại Tôm'}
          </h1>
          <p className="text-lg text-muted-foreground">
            {language === 'en' 
              ? 'A comprehensive management system for shrimp farming operations with 36+ ponds'
              : 'Hệ thống quản lý toàn diện cho hoạt động nuôi tôm với hơn 36 ao'}
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5" />
              {language === 'en' ? 'Key Features' : 'Tính Năng Chính'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 md:grid-cols-2">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5" />
                <span>{language === 'en' ? 'Real-time pond monitoring across 3 zones' : 'Giám sát ao thời gian thực trên 3 khu vực'}</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5" />
                <span>{language === 'en' ? 'Daily reporting with health tracking' : 'Báo cáo hàng ngày với theo dõi sức khỏe'}</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5" />
                <span>{language === 'en' ? 'Bilingual support (English/Vietnamese)' : 'Hỗ trợ song ngữ (Tiếng Anh/Tiếng Việt)'}</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5" />
                <span>{language === 'en' ? 'AI-powered farm assistant chatbot' : 'Trợ lý trang trại chatbot AI'}</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5" />
                <span>{language === 'en' ? 'Harvest tracking with QR code sharing' : 'Theo dõi thu hoạch với chia sẻ mã QR'}</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5" />
                <span>{language === 'en' ? 'Role-based access control' : 'Kiểm soát truy cập theo vai trò'}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5" />
              {language === 'en' ? 'User Roles' : 'Vai Trò Người Dùng'}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {roleDescriptions.map((role) => (
              <div key={role.role} className="flex items-start gap-3">
                <Badge variant={role.badgeVariant} className="mt-0.5">{role.role}</Badge>
                <p className="text-sm text-muted-foreground">
                  {language === 'en' ? role.en : role.vi}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              {language === 'en' ? 'Feature Guide' : 'Hướng Dẫn Tính Năng'}
            </CardTitle>
            <CardDescription>
              {language === 'en' 
                ? 'Click on each section to learn more about the features.'
                : 'Nhấp vào từng phần để tìm hiểu thêm về các tính năng.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Accordion type="single" collapsible className="w-full">
              {featureSections.map((section, index) => (
                <AccordionItem key={index} value={`item-${index}`}>
                  <AccordionTrigger className="hover:no-underline" data-testid={`public-accordion-trigger-${index}`}>
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-md bg-primary/10 text-primary">
                        {section.icon}
                      </div>
                      <div className="text-left">
                        <div className="font-medium">
                          {language === 'en' ? section.titleEn : section.titleVi}
                        </div>
                        <div className="text-sm text-muted-foreground font-normal">
                          {language === 'en' ? section.descEn : section.descVi}
                        </div>
                      </div>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <ul className="space-y-2 pl-14">
                      {section.features.map((feature, fIndex) => (
                        <li key={fIndex} className="flex items-start gap-2">
                          <CheckCircle2 className="h-4 w-4 mt-0.5 text-green-500 shrink-0" />
                          <span className="text-sm">
                            {language === 'en' ? feature.en : feature.vi}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="h-5 w-5" />
              {language === 'en' ? 'Quick Tips' : 'Mẹo Nhanh'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              <li className="flex items-start gap-2">
                <Globe className="h-5 w-5 mt-0.5 text-primary" />
                <span>
                  {language === 'en' 
                    ? 'Switch between English and Vietnamese using the language toggle.'
                    : 'Chuyển đổi giữa tiếng Anh và tiếng Việt bằng nút ngôn ngữ.'}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Moon className="h-5 w-5 mt-0.5 text-primary" />
                <span>
                  {language === 'en' 
                    ? 'Toggle dark/light mode using the theme button in the header.'
                    : 'Chuyển đổi chế độ tối/sáng bằng nút chủ đề trên tiêu đề.'}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <MessageCircle className="h-5 w-5 mt-0.5 text-primary" />
                <span>
                  {language === 'en' 
                    ? 'Click the chat bubble in the bottom-right to open the Farm Assistant.'
                    : 'Nhấp vào bong bóng chat ở góc dưới bên phải để mở Trợ Lý Trang Trại.'}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <History className="h-5 w-5 mt-0.5 text-primary" />
                <span>
                  {language === 'en' 
                    ? 'Harvest records include QR codes for easy public sharing with buyers.'
                    : 'Bản ghi thu hoạch bao gồm mã QR để chia sẻ công khai dễ dàng với người mua.'}
                </span>
              </li>
            </ul>
          </CardContent>
        </Card>

        <div className="text-center py-6">
          <Link href="/auth/login">
            <Button size="lg" data-testid="button-get-started">
              {language === 'en' ? 'Get Started - Login' : 'Bắt Đầu - Đăng Nhập'}
              <ExternalLink className="h-4 w-4 ml-2" />
            </Button>
          </Link>
        </div>

        <div className="text-center text-sm text-muted-foreground pb-6">
          {language === 'en' 
            ? 'Need help? Contact your administrator for access.'
            : 'Cần trợ giúp? Liên hệ quản trị viên để được cấp quyền truy cập.'}
        </div>
      </main>
    </div>
  );
}
