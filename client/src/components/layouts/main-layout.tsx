import { useLocation, Link } from 'wouter';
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
  HelpCircle,
  LogOut,
  Menu,
  X,
  Sun,
  Moon,
  Globe,
  MessageCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar';
import { useAuth } from '@/contexts/auth-context';
import { useLanguage } from '@/contexts/language-context';
import { useTheme } from '@/contexts/theme-context';
import { useChatbot } from '@/contexts/chatbot-context';
import { FarmChatbot } from '@/components/farm-chatbot';

interface MainLayoutProps {
  children: React.ReactNode;
}

function SidebarNav() {
  const [location] = useLocation();
  const { t } = useLanguage();
  const { hasPermission, logout } = useAuth();
  const { state } = useSidebar();
  const isCollapsed = state === 'collapsed';

  const navItems = [
    { path: '/app', label: t('nav.dashboard'), icon: LayoutDashboard, permission: null },
    { path: '/app/ponds', label: t('nav.ponds'), icon: Waves, permission: null },
    { path: '/app/daily-report', label: t('nav.dailyReport'), icon: FileText, permission: null },
    { path: '/app/bulk-report', label: t('nav.bulkReport'), icon: FileStack, permission: 'bulk_operations' as const },
    { path: '/app/inventory', label: t('nav.inventory'), icon: Package, permission: null },
    { path: '/app/catalogs', label: t('nav.catalogs'), icon: BookOpen, permission: 'edit_catalogs' as const },
    { path: '/app/alerts', label: t('nav.alerts'), icon: Bell, permission: 'edit_alerts' as const },
    { path: '/app/audit-logs', label: t('nav.auditLogs'), icon: ClipboardList, permission: 'view_audit' as const },
    { path: '/app/settings', label: t('nav.settings'), icon: Settings, permission: null },
    { path: '/app/orientation', label: t('nav.orientation'), icon: HelpCircle, permission: null },
  ];

  const filteredNavItems = navItems.filter(
    (item) => item.permission === null || hasPermission(item.permission)
  );

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border p-4">
        <Link href="/app" className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg gradient-bg">
            <Waves className="h-5 w-5 text-white" />
          </div>
          {!isCollapsed && (
            <span className="text-lg font-semibold text-sidebar-foreground">
              {t('app.title')}
            </span>
          )}
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {filteredNavItems.map((item) => {
                const isActive = location === item.path || 
                  (item.path !== '/app' && location.startsWith(item.path));
                return (
                  <SidebarMenuItem key={item.path}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive}
                      tooltip={item.label}
                    >
                      <Link href={item.path} data-testid={`nav-${item.path.split('/').pop()}`}>
                        <item.icon className="h-5 w-5" />
                        <span>{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <div className="mt-auto border-t border-sidebar-border p-4">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={logout}
              tooltip={t('nav.logout')}
              data-testid="button-logout"
            >
              <LogOut className="h-5 w-5" />
              <span>{t('nav.logout')}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </div>
    </Sidebar>
  );
}

function Header() {
  const { user } = useAuth();
  const { language, setLanguage } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const { toggleChatbot } = useChatbot();

  return (
    <header className="flex h-14 items-center justify-between gap-4 border-b bg-card px-4">
      <SidebarTrigger data-testid="button-sidebar-toggle" />

      <div className="flex items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              data-testid="button-language-toggle"
            >
              <Globe className="h-5 w-5" />
              <span className="sr-only">Select language</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              onClick={() => setLanguage('en')}
              className={language === 'en' ? 'bg-accent' : ''}
              data-testid="menu-item-english"
            >
              <span className="mr-2 font-bold text-xs">EN</span>
              English
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => setLanguage('vi')}
              className={language === 'vi' ? 'bg-accent' : ''}
              data-testid="menu-item-vietnamese"
            >
              <span className="mr-2 font-bold text-xs">VI</span>
              Tiếng Việt
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => setLanguage('ko')}
              className={language === 'ko' ? 'bg-accent' : ''}
              data-testid="menu-item-korean"
            >
              <span className="mr-2 font-bold text-xs">KO</span>
              한국어
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Button
          variant="ghost"
          size="icon"
          onClick={toggleChatbot}
          data-testid="button-chatbot-toggle"
        >
          <MessageCircle className="h-5 w-5" />
          <span className="sr-only">Toggle chatbot</span>
        </Button>

        <Button
          variant="ghost"
          size="icon"
          onClick={toggleTheme}
          data-testid="button-theme-toggle"
        >
          {theme === 'light' ? (
            <Moon className="h-5 w-5" />
          ) : (
            <Sun className="h-5 w-5" />
          )}
          <span className="sr-only">Toggle theme</span>
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="flex items-center gap-2" data-testid="button-user-menu">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-primary text-primary-foreground text-sm">
                  {user?.displayName?.charAt(0) || 'U'}
                </AvatarFallback>
              </Avatar>
              <div className="hidden text-left md:block">
                <p className="text-sm font-medium">{user?.displayName}</p>
                <p className="text-xs text-muted-foreground capitalize">{user?.role.toLowerCase()}</p>
              </div>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem className="flex flex-col items-start">
              <span className="font-medium">{user?.displayName}</span>
              <span className="text-xs text-muted-foreground capitalize">{user?.role.toLowerCase()}</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/app/settings" className="flex items-center gap-2 cursor-pointer">
                <Settings className="h-4 w-4" />
                Settings
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

function MobileNav() {
  const [isOpen, setIsOpen] = useState(false);
  const [location] = useLocation();
  const { t, language, setLanguage } = useLanguage();
  const { hasPermission, logout, user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { toggleChatbot } = useChatbot();

  const navItems = [
    { path: '/app', label: t('nav.dashboard'), icon: LayoutDashboard, permission: null },
    { path: '/app/ponds', label: t('nav.ponds'), icon: Waves, permission: null },
    { path: '/app/daily-report', label: t('nav.dailyReport'), icon: FileText, permission: null },
    { path: '/app/bulk-report', label: t('nav.bulkReport'), icon: FileStack, permission: 'bulk_operations' as const },
    { path: '/app/inventory', label: t('nav.inventory'), icon: Package, permission: null },
    { path: '/app/catalogs', label: t('nav.catalogs'), icon: BookOpen, permission: 'edit_catalogs' as const },
    { path: '/app/alerts', label: t('nav.alerts'), icon: Bell, permission: 'edit_alerts' as const },
    { path: '/app/audit-logs', label: t('nav.auditLogs'), icon: ClipboardList, permission: 'view_audit' as const },
    { path: '/app/settings', label: t('nav.settings'), icon: Settings, permission: null },
    { path: '/app/orientation', label: t('nav.orientation'), icon: HelpCircle, permission: null },
  ];

  const filteredNavItems = navItems.filter(
    (item) => item.permission === null || hasPermission(item.permission)
  );

  return (
    <div className="md:hidden">
      <header className="flex h-14 items-center justify-between border-b bg-card px-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsOpen(!isOpen)}
          data-testid="button-mobile-menu"
        >
          {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>

        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg gradient-bg">
            <Waves className="h-4 w-4 text-white" />
          </div>
          <span className="font-semibold">{t('app.title')}</span>
        </div>

        <div className="flex items-center gap-1">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <Globe className="h-5 w-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() => setLanguage('en')}
                className={language === 'en' ? 'bg-accent' : ''}
              >
                <span className="mr-2 font-bold text-xs">EN</span>
                English
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setLanguage('vi')}
                className={language === 'vi' ? 'bg-accent' : ''}
              >
                <span className="mr-2 font-bold text-xs">VI</span>
                Tiếng Việt
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setLanguage('ko')}
                className={language === 'ko' ? 'bg-accent' : ''}
              >
                <span className="mr-2 font-bold text-xs">KO</span>
                한국어
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant="ghost" size="icon" onClick={toggleTheme}>
            {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
          </Button>
          <Button variant="ghost" size="icon" onClick={toggleChatbot} data-testid="button-mobile-chatbot">
            <MessageCircle className="h-5 w-5" />
          </Button>
        </div>
      </header>

      {isOpen && (
        <div className="fixed inset-0 top-14 z-50 bg-background">
          <nav className="flex flex-col p-4">
            {filteredNavItems.map((item) => {
              const isActive = location === item.path;
              return (
                <Link
                  key={item.path}
                  href={item.path}
                  onClick={() => setIsOpen(false)}
                  className={`flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'text-foreground hover:bg-muted'
                  }`}
                >
                  <item.icon className="h-5 w-5" />
                  {item.label}
                </Link>
              );
            })}
            <div className="mt-4 border-t pt-4">
              <div className="flex items-center gap-3 px-4 py-2">
                <Avatar className="h-10 w-10">
                  <AvatarFallback className="bg-primary text-primary-foreground">
                    {user?.displayName?.charAt(0) || 'U'}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium">{user?.displayName}</p>
                  <p className="text-sm text-muted-foreground capitalize">{user?.role.toLowerCase()}</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsOpen(false);
                  logout();
                }}
                className="mt-2 flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-destructive hover:bg-destructive/10"
              >
                <LogOut className="h-5 w-5" />
                {t('nav.logout')}
              </button>
            </div>
          </nav>
        </div>
      )}
    </div>
  );
}

export function MainLayout({ children }: MainLayoutProps) {
  const sidebarStyle = {
    '--sidebar-width': '16rem',
    '--sidebar-width-icon': '3.5rem',
  };

  return (
    <>
      <div className="h-screen overflow-hidden">
        {/* Desktop Layout */}
        <div className="hidden md:flex h-full">
          <SidebarProvider style={sidebarStyle as React.CSSProperties}>
            <div className="flex h-full w-full">
              <SidebarNav />
              <div className="flex flex-1 flex-col overflow-hidden">
                <Header />
                <main className="flex-1 overflow-auto bg-background p-6">
                  {children}
                </main>
              </div>
            </div>
          </SidebarProvider>
        </div>

        {/* Mobile Layout */}
        <div className="md:hidden flex flex-col h-full overflow-hidden">
          <MobileNav />
          <main className="flex-1 overflow-auto bg-background p-4 pb-20">{children}</main>
        </div>
      </div>

      {/* Chatbot - outside overflow container for proper fixed positioning */}
      <FarmChatbot />
    </>
  );
}
