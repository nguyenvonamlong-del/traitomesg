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
  TrendingUp,
  Users,
  Globe,
  Moon,
  Sun,
  ChevronRight,
  CheckCircle2,
  Zap,
  ShieldCheck,
  BarChart3,
  Clipboard,
  History
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { useLanguage } from '@/contexts/language-context';
import { useAuth } from '@/contexts/auth-context';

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
    icon: <ClipboardList className="h-6 w-6" />,
    titleEn: 'Audit Logs',
    titleVi: 'Nhật Ký Kiểm Tra',
    descEn: 'Track all changes and actions in the system.',
    descVi: 'Theo dõi tất cả thay đổi và hành động trong hệ thống.',
    features: [
      { en: 'View complete history of user actions', vi: 'Xem lịch sử đầy đủ các hành động của người dùng' },
      { en: 'Track user logins, report submissions, and changes', vi: 'Theo dõi đăng nhập, gửi báo cáo và thay đổi của người dùng' },
      { en: 'Filter by user, action type, or date range', vi: 'Lọc theo người dùng, loại hành động hoặc khoảng thời gian' },
      { en: 'Useful for compliance and troubleshooting', vi: 'Hữu ích cho tuân thủ và khắc phục sự cố' },
    ],
  },
  {
    icon: <Settings className="h-6 w-6" />,
    titleEn: 'Settings',
    titleVi: 'Cài Đặt',
    descEn: 'Configure your account and system preferences.',
    descVi: 'Cấu hình tài khoản và tùy chọn hệ thống.',
    features: [
      { en: 'Change your password', vi: 'Đổi mật khẩu' },
      { en: 'User Management: Create, edit, delete users (Admin only)', vi: 'Quản lý người dùng: Tạo, sửa, xóa người dùng (Chỉ Quản trị)' },
      { en: 'Reset passwords for other users (Admin only)', vi: 'Đặt lại mật khẩu cho người dùng khác (Chỉ Quản trị)' },
    ],
  },
  {
    icon: <MessageCircle className="h-6 w-6" />,
    titleEn: 'Farm Assistant (Chatbot)',
    titleVi: 'Trợ Lý Trang Trại (Chatbot)',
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

const roleDescriptions = {
  ADMIN: {
    en: 'Full access to all features including user management, catalogs, alerts, and audit logs.',
    vi: 'Truy cập đầy đủ tất cả tính năng bao gồm quản lý người dùng, danh mục, cảnh báo và nhật ký kiểm tra.',
  },
  MANAGER: {
    en: 'Access to pond management, reports, catalogs, alerts, and viewing audit logs. Cannot manage users.',
    vi: 'Truy cập quản lý ao, báo cáo, danh mục, cảnh báo và xem nhật ký kiểm tra. Không thể quản lý người dùng.',
  },
  EMPLOYEE: {
    en: 'Access to assigned ponds only. Can submit daily reports and view pond status.',
    vi: 'Chỉ truy cập các ao được phân công. Có thể gửi báo cáo hàng ngày và xem tình trạng ao.',
  },
};

export default function OrientationPage() {
  const { language } = useLanguage();
  const { user } = useAuth();

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold" data-testid="text-orientation-title">
          {language === 'en' ? 'Welcome to Shrimp Farm Operations' : 'Chào Mừng Đến Quản Lý Trang Trại Tôm'}
        </h1>
        <p className="text-lg text-muted-foreground mt-2">
          {language === 'en' 
            ? 'This guide will help you understand all the features available in the application.'
            : 'Hướng dẫn này sẽ giúp bạn hiểu tất cả các tính năng có sẵn trong ứng dụng.'}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5" />
            {language === 'en' ? 'Your Role & Permissions' : 'Vai Trò & Quyền Hạn Của Bạn'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-3 mb-3">
            <Badge variant="default" className="text-sm">
              {user?.role || 'Guest'}
            </Badge>
            <span className="text-muted-foreground">
              {language === 'en' ? `Logged in as ${user?.displayName || user?.username}` : `Đăng nhập với tư cách ${user?.displayName || user?.username}`}
            </span>
          </div>
          <p className="text-sm">
            {user?.role && roleDescriptions[user.role as keyof typeof roleDescriptions]?.[language === 'en' ? 'en' : 'vi']}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            {language === 'en' ? 'Quick Tips' : 'Mẹo Nhanh'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-3">
            <li className="flex items-start gap-2">
              <Globe className="h-5 w-5 mt-0.5 text-primary" />
              <span>
                {language === 'en' 
                  ? 'Switch between English and Vietnamese using the language toggle in the header.'
                  : 'Chuyển đổi giữa tiếng Anh và tiếng Việt bằng nút ngôn ngữ trên tiêu đề.'}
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
                <AccordionTrigger className="hover:no-underline" data-testid={`accordion-trigger-${index}`}>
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
            <Clipboard className="h-5 w-5" />
            {language === 'en' ? 'Getting Started Checklist' : 'Danh Sách Bắt Đầu'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-3">
            <li className="flex items-start gap-2">
              <ChevronRight className="h-5 w-5 mt-0.5 text-primary" />
              <span>
                {language === 'en' 
                  ? '1. Check the Dashboard to see an overview of all ponds'
                  : '1. Kiểm tra Bảng Điều Khiển để xem tổng quan tất cả ao'}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <ChevronRight className="h-5 w-5 mt-0.5 text-primary" />
              <span>
                {language === 'en' 
                  ? '2. Visit the Ponds page to see detailed information for each pond'
                  : '2. Truy cập trang Ao Nuôi để xem thông tin chi tiết từng ao'}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <ChevronRight className="h-5 w-5 mt-0.5 text-primary" />
              <span>
                {language === 'en' 
                  ? '3. Submit your first Daily Report for a pond'
                  : '3. Gửi Báo Cáo Hàng Ngày đầu tiên cho một ao'}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <ChevronRight className="h-5 w-5 mt-0.5 text-primary" />
              <span>
                {language === 'en' 
                  ? '4. Try the Farm Assistant chatbot to ask questions about your farm'
                  : '4. Thử Trợ Lý Trang Trại (chatbot) để hỏi về trang trại của bạn'}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <ChevronRight className="h-5 w-5 mt-0.5 text-primary" />
              <span>
                {language === 'en' 
                  ? '5. Explore the Inventory page to track feed and treatment usage'
                  : '5. Khám phá trang Kho Hàng để theo dõi sử dụng thức ăn và thuốc'}
              </span>
            </li>
          </ul>
        </CardContent>
      </Card>

      <div className="text-center text-sm text-muted-foreground pb-6">
        {language === 'en' 
          ? 'Need help? Use the Farm Assistant chatbot or contact your administrator.'
          : 'Cần trợ giúp? Sử dụng Trợ Lý Trang Trại hoặc liên hệ quản trị viên.'}
      </div>
    </div>
  );
}
