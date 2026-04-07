import { createContext, useContext, useState, useCallback, ReactNode, useEffect } from 'react';
import type { TranslationKey } from '@shared/schema';

type Language = 'en' | 'vi' | 'ko';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: TranslationKey) => string;
  text: (en: string, vi: string, ko?: string) => string;
  toggleLanguage: () => void;
}

const translations: Record<Language, Record<TranslationKey, string>> = {
  en: {
    'app.title': 'Shrimp Farm Operations',
    'nav.dashboard': 'Dashboard',
    'nav.ponds': 'Ponds',
    'nav.dailyReport': 'Daily Report',
    'nav.bulkReport': 'Bulk Report',
    'nav.inventory': 'Inventory',
    'nav.catalogs': 'Catalogs',
    'nav.alerts': 'Alerts',
    'nav.auditLogs': 'Audit Logs',
    'nav.settings': 'Settings',
    'nav.orientation': 'Help Guide',
    'nav.logout': 'Logout',
    'auth.login': 'Login',
    'auth.username': 'Username',
    'auth.password': 'Password',
    'auth.rememberMe': 'Remember me',
    'auth.loginButton': 'Sign In',
    'auth.invalidCredentials': 'Invalid username or password',
    'dashboard.title': 'Dashboard',
    'dashboard.totalPonds': 'Total Ponds',
    'dashboard.activePonds': 'Active Ponds',
    'dashboard.criticalAlerts': 'Critical Alerts',
    'dashboard.reportsToday': 'Reports Today',
    'dashboard.pondStatus': 'Pond Status',
    'dashboard.recentAlerts': 'Recent Alerts',
    'dashboard.trendingAnalysis': 'Trending Analysis',
    'dashboard.selectPonds': 'Select Ponds',
    'dashboard.selectMetrics': 'Select Metrics',
    'ponds.title': 'Ponds',
    'ponds.transfer': 'Transfer Pond',
    'ponds.search': 'Search ponds...',
    'ponds.filterStatus': 'Filter by status',
    'ponds.viewDetails': 'View Details',
    'ponds.zone': 'Zone',
    'ponds.size': 'Size',
    'ponds.depth': 'Depth',
    'status.good': 'Good',
    'status.warning': 'Warning',
    'status.bad': 'Bad',
    'metrics.temperature': 'Temperature',
    'metrics.dissolvedOxygen': 'Dissolved Oxygen',
    'metrics.pH': 'pH',
    'metrics.size': 'Size (g)',
    'metrics.adg': 'ADG (g/day)',
    'metrics.feed': 'Feed (kg)',
    'metrics.mortality': 'Mortality (kg)',
    'metrics.doc': 'DOC',
    'report.title': 'Daily Report',
    'report.pond': 'Pond',
    'report.date': 'Date',
    'report.submit': 'Submit Report',
    'report.treatments': 'Treatments',
    'report.supplements': 'Supplements',
    'report.addTreatment': 'Add Treatment',
    'report.addSupplement': 'Add Supplement',
    'transfer.title': 'Transfer Pond',
    'transfer.source': 'Source Pond',
    'transfer.destination': 'Destination Pond',
    'transfer.biomass': 'Biomass (kg)',
    'transfer.mortality': 'Mortality (kg)',
    'transfer.notes': 'Notes',
    'transfer.confirm': 'Confirm Transfer',
    'transfer.success': 'Transfer completed successfully!',
    'common.save': 'Save',
    'common.cancel': 'Cancel',
    'common.delete': 'Delete',
    'common.edit': 'Edit',
    'common.add': 'Add',
    'common.search': 'Search',
    'common.filter': 'Filter',
    'common.all': 'All',
    'common.loading': 'Loading...',
    'common.noData': 'No data available',
    'chatbot.title': 'Farm Assistant',
    'chatbot.placeholder': 'Ask about your farm...',
    'chatbot.greeting': 'Hello! I\'m your farm assistant. How can I help you today?',
  },
  vi: {
    'app.title': 'Quản Lý Trang Trại Tôm',
    'nav.dashboard': 'Bảng Điều Khiển',
    'nav.ponds': 'Ao Nuôi',
    'nav.dailyReport': 'Báo Cáo Hàng Ngày',
    'nav.bulkReport': 'Báo Cáo Hàng Loạt',
    'nav.inventory': 'Kho Hàng',
    'nav.catalogs': 'Danh Mục',
    'nav.alerts': 'Cảnh Báo',
    'nav.auditLogs': 'Nhật Ký Kiểm Tra',
    'nav.settings': 'Cài Đặt',
    'nav.orientation': 'Hướng Dẫn',
    'nav.logout': 'Đăng Xuất',
    'auth.login': 'Đăng Nhập',
    'auth.username': 'Tên đăng nhập',
    'auth.password': 'Mật khẩu',
    'auth.rememberMe': 'Ghi nhớ đăng nhập',
    'auth.loginButton': 'Đăng Nhập',
    'auth.invalidCredentials': 'Tên đăng nhập hoặc mật khẩu không đúng',
    'dashboard.title': 'Bảng Điều Khiển',
    'dashboard.totalPonds': 'Tổng Số Ao',
    'dashboard.activePonds': 'Ao Đang Hoạt Động',
    'dashboard.criticalAlerts': 'Cảnh Báo Nghiêm Trọng',
    'dashboard.reportsToday': 'Báo Cáo Hôm Nay',
    'dashboard.pondStatus': 'Tình Trạng Ao',
    'dashboard.recentAlerts': 'Cảnh Báo Gần Đây',
    'dashboard.trendingAnalysis': 'Phân Tích Xu Hướng',
    'dashboard.selectPonds': 'Chọn Ao',
    'dashboard.selectMetrics': 'Chọn Chỉ Số',
    'ponds.title': 'Ao Nuôi',
    'ponds.transfer': 'Chuyển Ao',
    'ponds.search': 'Tìm kiếm ao...',
    'ponds.filterStatus': 'Lọc theo tình trạng',
    'ponds.viewDetails': 'Xem Chi Tiết',
    'ponds.zone': 'Khu Vực',
    'ponds.size': 'Diện Tích',
    'ponds.depth': 'Độ Sâu',
    'status.good': 'Tốt',
    'status.warning': 'Cảnh Báo',
    'status.bad': 'Xấu',
    'metrics.temperature': 'Nhiệt Độ',
    'metrics.dissolvedOxygen': 'Oxy Hòa Tan',
    'metrics.pH': 'pH',
    'metrics.size': 'Kích cỡ (g)',
    'metrics.adg': 'ADG (g/ngày)',
    'metrics.feed': 'Thức ăn (kg)',
    'metrics.mortality': 'Hao hụt (kg)',
    'metrics.doc': 'Ngày nuôi',
    'report.title': 'Báo Cáo Hàng Ngày',
    'report.pond': 'Ao',
    'report.date': 'Ngày',
    'report.submit': 'Gửi Báo Cáo',
    'report.treatments': 'Điều Trị',
    'report.supplements': 'Bổ Sung',
    'report.addTreatment': 'Thêm Điều Trị',
    'report.addSupplement': 'Thêm Bổ Sung',
    'transfer.title': 'Chuyển Ao',
    'transfer.source': 'Ao Nguồn',
    'transfer.destination': 'Ao Đích',
    'transfer.biomass': 'Sinh khối (kg)',
    'transfer.mortality': 'Hao hụt (kg)',
    'transfer.notes': 'Ghi chú',
    'transfer.confirm': 'Xác Nhận Chuyển',
    'transfer.success': 'Chuyển ao thành công!',
    'common.save': 'Lưu',
    'common.cancel': 'Hủy',
    'common.delete': 'Xóa',
    'common.edit': 'Sửa',
    'common.add': 'Thêm',
    'common.search': 'Tìm kiếm',
    'common.filter': 'Lọc',
    'common.all': 'Tất cả',
    'common.loading': 'Đang tải...',
    'common.noData': 'Không có dữ liệu',
    'chatbot.title': 'Trợ Lý Trang Trại',
    'chatbot.placeholder': 'Hỏi về trang trại của bạn...',
    'chatbot.greeting': 'Xin chào! Tôi là trợ lý trang trại của bạn. Tôi có thể giúp gì cho bạn?',
  },
  ko: {
    'app.title': '새우 양식장 운영',
    'nav.dashboard': '대시보드',
    'nav.ponds': '양식장',
    'nav.dailyReport': '일일 보고서',
    'nav.bulkReport': '일괄 보고서',
    'nav.inventory': '재고',
    'nav.catalogs': '카탈로그',
    'nav.alerts': '알림',
    'nav.auditLogs': '감사 로그',
    'nav.settings': '설정',
    'nav.orientation': '도움말',
    'nav.logout': '로그아웃',
    'auth.login': '로그인',
    'auth.username': '사용자 이름',
    'auth.password': '비밀번호',
    'auth.rememberMe': '로그인 유지',
    'auth.loginButton': '로그인',
    'auth.invalidCredentials': '사용자 이름 또는 비밀번호가 잘못되었습니다',
    'dashboard.title': '대시보드',
    'dashboard.totalPonds': '전체 양식장',
    'dashboard.activePonds': '운영 중',
    'dashboard.criticalAlerts': '긴급 알림',
    'dashboard.reportsToday': '오늘 보고서',
    'dashboard.pondStatus': '양식장 상태',
    'dashboard.recentAlerts': '최근 알림',
    'dashboard.trendingAnalysis': '추세 분석',
    'dashboard.selectPonds': '양식장 선택',
    'dashboard.selectMetrics': '지표 선택',
    'ponds.title': '양식장',
    'ponds.transfer': '이동',
    'ponds.search': '양식장 검색...',
    'ponds.filterStatus': '상태별 필터',
    'ponds.viewDetails': '상세 보기',
    'ponds.zone': '구역',
    'ponds.size': '면적',
    'ponds.depth': '수심',
    'status.good': '양호',
    'status.warning': '주의',
    'status.bad': '위험',
    'metrics.temperature': '수온',
    'metrics.dissolvedOxygen': '용존산소',
    'metrics.pH': 'pH',
    'metrics.size': '크기 (g)',
    'metrics.adg': 'ADG (g/일)',
    'metrics.feed': '사료 (kg)',
    'metrics.mortality': '폐사 (kg)',
    'metrics.doc': '사육일수',
    'report.title': '일일 보고서',
    'report.pond': '양식장',
    'report.date': '날짜',
    'report.submit': '보고서 제출',
    'report.treatments': '처리',
    'report.supplements': '보충제',
    'report.addTreatment': '처리 추가',
    'report.addSupplement': '보충제 추가',
    'transfer.title': '이동',
    'transfer.source': '원래 양식장',
    'transfer.destination': '대상 양식장',
    'transfer.biomass': '생체량 (kg)',
    'transfer.mortality': '폐사 (kg)',
    'transfer.notes': '메모',
    'transfer.confirm': '이동 확인',
    'transfer.success': '이동이 완료되었습니다!',
    'common.save': '저장',
    'common.cancel': '취소',
    'common.delete': '삭제',
    'common.edit': '수정',
    'common.add': '추가',
    'common.search': '검색',
    'common.filter': '필터',
    'common.all': '전체',
    'common.loading': '로딩 중...',
    'common.noData': '데이터 없음',
    'chatbot.title': '양식장 도우미',
    'chatbot.placeholder': '양식장에 대해 질문하세요...',
    'chatbot.greeting': '안녕하세요! 양식장 도우미입니다. 무엇을 도와드릴까요?',
  },
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    const stored = localStorage.getItem('language');
    return (stored as Language) || 'en';
  });

  useEffect(() => {
    localStorage.setItem('language', language);
  }, [language]);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => {
      if (prev === 'en') return 'vi';
      if (prev === 'vi') return 'ko';
      return 'en';
    });
  }, []);

  const t = useCallback(
    (key: TranslationKey): string => {
      return translations[language][key] || key;
    },
    [language]
  );

  const text = useCallback(
    (en: string, vi: string, ko?: string): string => {
      if (language === 'vi') return vi;
      if (language === 'ko') return ko || en;
      return en;
    },
    [language]
  );

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, text, toggleLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
