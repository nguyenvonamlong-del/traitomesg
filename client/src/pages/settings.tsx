import { useState } from 'react';
import { Settings, User, Lock, Bell, Globe, Palette, Shield, Loader2, Check } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/auth-context';
import { useLanguage } from '@/contexts/language-context';
import { useTheme } from '@/contexts/theme-context';

export default function SettingsPage() {
  const { user } = useAuth();
  const { language, setLanguage } = useLanguage();
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [notifications, setNotifications] = useState({
    email: true,
    alerts: true,
    reports: false,
    system: true,
  });

  const handleSaveProfile = async () => {
    setIsLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setIsLoading(false);
    toast({
      title: language === 'en' ? 'Settings Saved' : 'Đã lưu cài đặt',
      description: language === 'en' ? 'Your preferences have been updated.' : 'Tùy chọn của bạn đã được cập nhật.',
    });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2" data-testid="text-settings-title">
          <Settings className="h-6 w-6" />
          {language === 'en' ? 'Settings' : 'Cài đặt'}
        </h1>
        <p className="text-muted-foreground">
          {language === 'en' ? 'Manage your account and preferences' : 'Quản lý tài khoản và tùy chọn của bạn'}
        </p>
      </div>

      {/* Profile Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            {language === 'en' ? 'Profile Information' : 'Thông tin hồ sơ'}
          </CardTitle>
          <CardDescription>
            {language === 'en' ? 'Your account details and role' : 'Chi tiết tài khoản và vai trò của bạn'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-start gap-6">
            <Avatar className="h-20 w-20">
              <AvatarFallback className="text-2xl bg-primary text-primary-foreground">
                {user?.displayName?.charAt(0) || 'U'}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>{language === 'en' ? 'Display Name' : 'Tên hiển thị'}</Label>
                  <Input defaultValue={user?.displayName} data-testid="input-display-name" />
                </div>
                <div className="space-y-2">
                  <Label>{language === 'en' ? 'Username' : 'Tên đăng nhập'}</Label>
                  <Input defaultValue={user?.username} disabled className="bg-muted" />
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant="secondary" className="capitalize">{user?.role.toLowerCase()}</Badge>
                {user?.mfaEnabled && (
                  <Badge variant="outline" className="text-green-600">
                    <Shield className="h-3 w-3 mr-1" />
                    {language === 'en' ? 'MFA Enabled' : 'MFA đã bật'}
                  </Badge>
                )}
              </div>
              {user?.assignedPonds && user.assignedPonds.length > 0 && (
                <div>
                  <p className="text-sm text-muted-foreground mb-2">
                    {language === 'en' ? 'Assigned Ponds:' : 'Ao được giao:'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {user.assignedPonds.map((pondId) => (
                      <Badge key={pondId} variant="outline">{pondId}</Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Password Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lock className="h-5 w-5" />
            {language === 'en' ? 'Change Password' : 'Đổi mật khẩu'}
          </CardTitle>
          <CardDescription>
            {language === 'en' ? 'Update your password' : 'Cập nhật mật khẩu của bạn'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4 max-w-md">
            <div className="space-y-2">
              <Label>{language === 'en' ? 'Current Password' : 'Mật khẩu hiện tại'}</Label>
              <Input type="password" placeholder="••••••••" data-testid="input-current-password" />
            </div>
            <div className="space-y-2">
              <Label>{language === 'en' ? 'New Password' : 'Mật khẩu mới'}</Label>
              <Input type="password" placeholder="••••••••" data-testid="input-new-password" />
            </div>
            <div className="space-y-2">
              <Label>{language === 'en' ? 'Confirm New Password' : 'Xác nhận mật khẩu mới'}</Label>
              <Input type="password" placeholder="••••••••" data-testid="input-confirm-password" />
            </div>
            <Button variant="outline">
              {language === 'en' ? 'Update Password' : 'Cập nhật mật khẩu'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Preferences Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette className="h-5 w-5" />
            {language === 'en' ? 'Preferences' : 'Tùy chọn'}
          </CardTitle>
          <CardDescription>
            {language === 'en' ? 'Customize your experience' : 'Tùy chỉnh trải nghiệm của bạn'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Globe className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="font-medium">{language === 'en' ? 'Language' : 'Ngôn ngữ'}</p>
                <p className="text-sm text-muted-foreground">
                  {language === 'en' ? 'Select your preferred language' : 'Chọn ngôn ngữ ưa thích'}
                </p>
              </div>
            </div>
            <Select value={language} onValueChange={(v) => setLanguage(v as 'en' | 'vi')}>
              <SelectTrigger className="w-40" data-testid="select-language">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="vi">Tiếng Việt</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Palette className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="font-medium">{language === 'en' ? 'Theme' : 'Giao diện'}</p>
                <p className="text-sm text-muted-foreground">
                  {language === 'en' ? 'Choose light or dark mode' : 'Chọn chế độ sáng hoặc tối'}
                </p>
              </div>
            </div>
            <Select value={theme} onValueChange={(v) => setTheme(v as 'light' | 'dark')}>
              <SelectTrigger className="w-40" data-testid="select-theme">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="light">{language === 'en' ? 'Light' : 'Sáng'}</SelectItem>
                <SelectItem value="dark">{language === 'en' ? 'Dark' : 'Tối'}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Notifications Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            {language === 'en' ? 'Notifications' : 'Thông báo'}
          </CardTitle>
          <CardDescription>
            {language === 'en' ? 'Manage your notification preferences' : 'Quản lý tùy chọn thông báo'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">{language === 'en' ? 'Email Notifications' : 'Thông báo email'}</p>
              <p className="text-sm text-muted-foreground">
                {language === 'en' ? 'Receive notifications via email' : 'Nhận thông báo qua email'}
              </p>
            </div>
            <Switch
              checked={notifications.email}
              onCheckedChange={(checked) => setNotifications((prev) => ({ ...prev, email: checked }))}
              data-testid="switch-email-notifications"
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">{language === 'en' ? 'Alert Notifications' : 'Thông báo cảnh báo'}</p>
              <p className="text-sm text-muted-foreground">
                {language === 'en' ? 'Get notified about pond alerts' : 'Nhận thông báo về cảnh báo ao'}
              </p>
            </div>
            <Switch
              checked={notifications.alerts}
              onCheckedChange={(checked) => setNotifications((prev) => ({ ...prev, alerts: checked }))}
              data-testid="switch-alert-notifications"
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">{language === 'en' ? 'Daily Report Reminders' : 'Nhắc nhở báo cáo hàng ngày'}</p>
              <p className="text-sm text-muted-foreground">
                {language === 'en' ? 'Remind to submit daily reports' : 'Nhắc nộp báo cáo hàng ngày'}
              </p>
            </div>
            <Switch
              checked={notifications.reports}
              onCheckedChange={(checked) => setNotifications((prev) => ({ ...prev, reports: checked }))}
              data-testid="switch-report-reminders"
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">{language === 'en' ? 'System Updates' : 'Cập nhật hệ thống'}</p>
              <p className="text-sm text-muted-foreground">
                {language === 'en' ? 'Receive system maintenance notifications' : 'Nhận thông báo bảo trì hệ thống'}
              </p>
            </div>
            <Switch
              checked={notifications.system}
              onCheckedChange={(checked) => setNotifications((prev) => ({ ...prev, system: checked }))}
              data-testid="switch-system-updates"
            />
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button
          onClick={handleSaveProfile}
          className="gradient-bg border-0"
          disabled={isLoading}
          data-testid="button-save-settings"
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              {language === 'en' ? 'Saving...' : 'Đang lưu...'}
            </>
          ) : (
            <>
              <Check className="mr-2 h-4 w-4" />
              {language === 'en' ? 'Save Changes' : 'Lưu thay đổi'}
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
