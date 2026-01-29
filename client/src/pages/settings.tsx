import { useState } from 'react';
import { Settings, User, Lock, Bell, Globe, Palette, Shield, Loader2, Check, Users, Plus, Pencil, Trash2, KeyRound } from 'lucide-react';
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/auth-context';
import { useLanguage } from '@/contexts/language-context';
import { useTheme } from '@/contexts/theme-context';
import { useQuery, useMutation } from '@tanstack/react-query';
import { apiRequest, queryClient } from '@/lib/queryClient';
import type { User as UserType } from '@shared/schema';

type SanitizedUser = Omit<UserType, 'password'>;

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

  // User management state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isResetPasswordModalOpen, setIsResetPasswordModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<SanitizedUser | null>(null);
  const [newUserData, setNewUserData] = useState({
    username: '',
    password: '',
    displayName: '',
    role: 'EMPLOYEE' as 'ADMIN' | 'MANAGER' | 'EMPLOYEE',
  });
  const [editUserData, setEditUserData] = useState({
    displayName: '',
    role: 'EMPLOYEE' as 'ADMIN' | 'MANAGER' | 'EMPLOYEE',
  });
  const [newPassword, setNewPassword] = useState('');

  // Fetch users
  const { data: users = [] } = useQuery<SanitizedUser[]>({
    queryKey: ['/api/users'],
    enabled: user?.role === 'ADMIN',
  });

  // Create user mutation
  const createUserMutation = useMutation({
    mutationFn: (data: typeof newUserData) => 
      apiRequest('POST', '/api/users', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
      setIsCreateModalOpen(false);
      setNewUserData({ username: '', password: '', displayName: '', role: 'EMPLOYEE' });
      toast({
        title: language === 'en' ? 'User Created' : 'Đã tạo người dùng',
        description: language === 'en' ? 'New user has been created successfully.' : 'Người dùng mới đã được tạo thành công.',
      });
    },
    onError: (error: any) => {
      toast({
        title: language === 'en' ? 'Error' : 'Lỗi',
        description: error.message || (language === 'en' ? 'Failed to create user.' : 'Không thể tạo người dùng.'),
        variant: 'destructive',
      });
    },
  });

  // Update user mutation
  const updateUserMutation = useMutation({
    mutationFn: ({ username, data }: { username: string; data: typeof editUserData }) =>
      apiRequest('PATCH', `/api/users/${username}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
      setIsEditModalOpen(false);
      setSelectedUser(null);
      toast({
        title: language === 'en' ? 'User Updated' : 'Đã cập nhật người dùng',
        description: language === 'en' ? 'User has been updated successfully.' : 'Người dùng đã được cập nhật thành công.',
      });
    },
    onError: (error: any) => {
      toast({
        title: language === 'en' ? 'Error' : 'Lỗi',
        description: error.message || (language === 'en' ? 'Failed to update user.' : 'Không thể cập nhật người dùng.'),
        variant: 'destructive',
      });
    },
  });

  // Delete user mutation
  const deleteUserMutation = useMutation({
    mutationFn: (username: string) =>
      apiRequest('DELETE', `/api/users/${username}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
      setIsDeleteDialogOpen(false);
      setSelectedUser(null);
      toast({
        title: language === 'en' ? 'User Deleted' : 'Đã xóa người dùng',
        description: language === 'en' ? 'User has been deleted successfully.' : 'Người dùng đã được xóa thành công.',
      });
    },
    onError: (error: any) => {
      toast({
        title: language === 'en' ? 'Error' : 'Lỗi',
        description: error.message || (language === 'en' ? 'Failed to delete user.' : 'Không thể xóa người dùng.'),
        variant: 'destructive',
      });
    },
  });

  // Reset password mutation
  const resetPasswordMutation = useMutation({
    mutationFn: ({ username, newPassword }: { username: string; newPassword: string }) =>
      apiRequest('PATCH', `/api/users/${username}/reset-password`, { newPassword }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
      setIsResetPasswordModalOpen(false);
      setSelectedUser(null);
      setNewPassword('');
      toast({
        title: language === 'en' ? 'Password Reset' : 'Đã đặt lại mật khẩu',
        description: language === 'en' ? 'Password has been reset successfully.' : 'Mật khẩu đã được đặt lại thành công.',
      });
    },
    onError: (error: any) => {
      toast({
        title: language === 'en' ? 'Error' : 'Lỗi',
        description: error.message || (language === 'en' ? 'Failed to reset password.' : 'Không thể đặt lại mật khẩu.'),
        variant: 'destructive',
      });
    },
  });

  const handleEditUser = (u: SanitizedUser) => {
    setSelectedUser(u);
    setEditUserData({
      displayName: u.displayName,
      role: u.role,
    });
    setIsEditModalOpen(true);
  };

  const handleDeleteUser = (u: SanitizedUser) => {
    setSelectedUser(u);
    setIsDeleteDialogOpen(true);
  };

  const handleResetPassword = (u: SanitizedUser) => {
    setSelectedUser(u);
    setNewPassword('');
    setIsResetPasswordModalOpen(true);
  };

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

      {/* User Management Section (Admin Only) */}
      {user?.role === 'ADMIN' && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  {language === 'en' ? 'User Management' : 'Quản lý người dùng'}
                </CardTitle>
                <CardDescription>
                  {language === 'en' ? 'Create, edit, and manage user accounts' : 'Tạo, chỉnh sửa và quản lý tài khoản người dùng'}
                </CardDescription>
              </div>
              <Button onClick={() => setIsCreateModalOpen(true)} data-testid="button-create-user">
                <Plus className="h-4 w-4 mr-2" />
                {language === 'en' ? 'Create User' : 'Tạo người dùng'}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{language === 'en' ? 'Username' : 'Tên đăng nhập'}</TableHead>
                  <TableHead>{language === 'en' ? 'Display Name' : 'Tên hiển thị'}</TableHead>
                  <TableHead>{language === 'en' ? 'Role' : 'Vai trò'}</TableHead>
                  <TableHead>{language === 'en' ? 'MFA' : 'MFA'}</TableHead>
                  <TableHead className="text-right">{language === 'en' ? 'Actions' : 'Hành động'}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((u) => (
                  <TableRow key={u.id} data-testid={`row-user-${u.username}`}>
                    <TableCell className="font-medium">{u.username}</TableCell>
                    <TableCell>{u.displayName}</TableCell>
                    <TableCell>
                      <Badge variant={u.role === 'ADMIN' ? 'default' : u.role === 'MANAGER' ? 'secondary' : 'outline'}>
                        {u.role}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {u.mfaEnabled ? (
                        <Badge variant="outline" className="text-green-600">
                          <Shield className="h-3 w-3 mr-1" />
                          {language === 'en' ? 'Enabled' : 'Bật'}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground text-sm">{language === 'en' ? 'Disabled' : 'Tắt'}</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => handleEditUser(u)}
                          data-testid={`button-edit-user-${u.username}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => handleResetPassword(u)}
                          data-testid={`button-reset-password-${u.username}`}
                        >
                          <KeyRound className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => handleDeleteUser(u)}
                          disabled={u.username === user?.username}
                          data-testid={`button-delete-user-${u.username}`}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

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

      {/* Create User Modal */}
      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{language === 'en' ? 'Create New User' : 'Tạo người dùng mới'}</DialogTitle>
            <DialogDescription>
              {language === 'en' ? 'Add a new user to the system.' : 'Thêm người dùng mới vào hệ thống.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>{language === 'en' ? 'Username' : 'Tên đăng nhập'}</Label>
              <Input
                value={newUserData.username}
                onChange={(e) => setNewUserData(prev => ({ ...prev, username: e.target.value }))}
                placeholder={language === 'en' ? 'Enter username' : 'Nhập tên đăng nhập'}
                data-testid="input-create-username"
              />
            </div>
            <div className="space-y-2">
              <Label>{language === 'en' ? 'Display Name' : 'Tên hiển thị'}</Label>
              <Input
                value={newUserData.displayName}
                onChange={(e) => setNewUserData(prev => ({ ...prev, displayName: e.target.value }))}
                placeholder={language === 'en' ? 'Enter display name' : 'Nhập tên hiển thị'}
                data-testid="input-create-displayname"
              />
            </div>
            <div className="space-y-2">
              <Label>{language === 'en' ? 'Password' : 'Mật khẩu'}</Label>
              <Input
                type="password"
                value={newUserData.password}
                onChange={(e) => setNewUserData(prev => ({ ...prev, password: e.target.value }))}
                placeholder="••••••••"
                data-testid="input-create-password"
              />
            </div>
            <div className="space-y-2">
              <Label>{language === 'en' ? 'Role' : 'Vai trò'}</Label>
              <Select
                value={newUserData.role}
                onValueChange={(val) => setNewUserData(prev => ({ ...prev, role: val as any }))}
              >
                <SelectTrigger data-testid="select-create-role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ADMIN">Admin</SelectItem>
                  <SelectItem value="MANAGER">Manager</SelectItem>
                  <SelectItem value="EMPLOYEE">Employee</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateModalOpen(false)}>
              {language === 'en' ? 'Cancel' : 'Hủy'}
            </Button>
            <Button
              onClick={() => createUserMutation.mutate(newUserData)}
              disabled={createUserMutation.isPending || !newUserData.username || !newUserData.password || !newUserData.displayName}
              data-testid="button-save-create-user"
            >
              {createUserMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : null}
              {language === 'en' ? 'Create' : 'Tạo'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit User Modal */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{language === 'en' ? 'Edit User' : 'Chỉnh sửa người dùng'}</DialogTitle>
            <DialogDescription>
              {language === 'en' ? `Editing user: ${selectedUser?.username}` : `Đang chỉnh sửa: ${selectedUser?.username}`}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>{language === 'en' ? 'Display Name' : 'Tên hiển thị'}</Label>
              <Input
                value={editUserData.displayName}
                onChange={(e) => setEditUserData(prev => ({ ...prev, displayName: e.target.value }))}
                data-testid="input-edit-displayname"
              />
            </div>
            <div className="space-y-2">
              <Label>{language === 'en' ? 'Role' : 'Vai trò'}</Label>
              <Select
                value={editUserData.role}
                onValueChange={(val) => setEditUserData(prev => ({ ...prev, role: val as any }))}
              >
                <SelectTrigger data-testid="select-edit-role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ADMIN">Admin</SelectItem>
                  <SelectItem value="MANAGER">Manager</SelectItem>
                  <SelectItem value="EMPLOYEE">Employee</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditModalOpen(false)}>
              {language === 'en' ? 'Cancel' : 'Hủy'}
            </Button>
            <Button
              onClick={() => selectedUser && updateUserMutation.mutate({ username: selectedUser.username, data: editUserData })}
              disabled={updateUserMutation.isPending || !editUserData.displayName}
              data-testid="button-save-edit-user"
            >
              {updateUserMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : null}
              {language === 'en' ? 'Save' : 'Lưu'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reset Password Modal */}
      <Dialog open={isResetPasswordModalOpen} onOpenChange={setIsResetPasswordModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{language === 'en' ? 'Reset Password' : 'Đặt lại mật khẩu'}</DialogTitle>
            <DialogDescription>
              {language === 'en' ? `Reset password for: ${selectedUser?.displayName}` : `Đặt lại mật khẩu cho: ${selectedUser?.displayName}`}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>{language === 'en' ? 'New Password' : 'Mật khẩu mới'}</Label>
              <Input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
                data-testid="input-reset-password"
              />
              <p className="text-sm text-muted-foreground">
                {language === 'en' ? 'Password must be at least 6 characters.' : 'Mật khẩu phải có ít nhất 6 ký tự.'}
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsResetPasswordModalOpen(false)}>
              {language === 'en' ? 'Cancel' : 'Hủy'}
            </Button>
            <Button
              onClick={() => selectedUser && resetPasswordMutation.mutate({ username: selectedUser.username, newPassword })}
              disabled={resetPasswordMutation.isPending || newPassword.length < 6}
              data-testid="button-confirm-reset-password"
            >
              {resetPasswordMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : null}
              {language === 'en' ? 'Reset Password' : 'Đặt lại mật khẩu'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete User Confirmation */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{language === 'en' ? 'Delete User' : 'Xóa người dùng'}</AlertDialogTitle>
            <AlertDialogDescription>
              {language === 'en' 
                ? `Are you sure you want to delete "${selectedUser?.displayName}"? This action cannot be undone.`
                : `Bạn có chắc muốn xóa "${selectedUser?.displayName}"? Hành động này không thể hoàn tác.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{language === 'en' ? 'Cancel' : 'Hủy'}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => selectedUser && deleteUserMutation.mutate(selectedUser.username)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-delete-user"
            >
              {deleteUserMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : null}
              {language === 'en' ? 'Delete' : 'Xóa'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
