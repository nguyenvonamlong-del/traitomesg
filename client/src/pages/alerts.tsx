import { useState } from 'react';
import { Bell, Plus, Edit, Trash2, AlertTriangle, Check, X, Settings } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
import type { AlertStatus, AlertSeverity } from '@shared/schema';

export default function AlertsPage() {
  const { language } = useLanguage();
  const { alerts, alertRules } = useAppData();
  const { hasPermission } = useAuth();
  const [isRuleModalOpen, setIsRuleModalOpen] = useState(false);
  const [editRule, setEditRule] = useState<unknown>(null);

  if (!hasPermission('edit_alerts')) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">
          {language === 'en' ? 'You do not have permission to access this page.' : 'Bạn không có quyền truy cập trang này.'}
        </p>
      </div>
    );
  }

  const getStatusColor = (status: AlertStatus) => {
    switch (status) {
      case 'OPEN':
        return 'bg-red-500/10 text-red-600 border-red-500/30';
      case 'INVESTIGATING':
        return 'bg-yellow-500/10 text-yellow-600 border-yellow-500/30';
      case 'IN_PROGRESS':
        return 'bg-blue-500/10 text-blue-600 border-blue-500/30';
      case 'RESOLVED':
        return 'bg-green-500/10 text-green-600 border-green-500/30';
    }
  };

  const getSeverityColor = (severity: AlertSeverity) => {
    return severity === 'CRITICAL'
      ? 'bg-red-500 text-white'
      : 'bg-yellow-500 text-white';
  };

  const handleAddRule = () => {
    setEditRule(null);
    setIsRuleModalOpen(true);
  };

  const handleEditRule = (rule: unknown) => {
    setEditRule(rule);
    setIsRuleModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2" data-testid="text-alerts-title">
          <Bell className="h-6 w-6" />
          {language === 'en' ? 'Alerts' : 'Cảnh báo'}
        </h1>
        <p className="text-muted-foreground">
          {language === 'en' ? 'Manage alert rules and view active alerts' : 'Quản lý quy tắc cảnh báo và xem cảnh báo đang hoạt động'}
        </p>
      </div>

      {/* Alert Rules */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              {language === 'en' ? 'Alert Rules' : 'Quy tắc cảnh báo'}
            </CardTitle>
            <CardDescription>
              {language === 'en' ? 'Configure validation rules for daily report inputs' : 'Cấu hình quy tắc kiểm tra cho báo cáo hàng ngày'}
            </CardDescription>
          </div>
          <Button onClick={handleAddRule} data-testid="button-add-rule">
            <Plus className="h-4 w-4 mr-2" />
            {language === 'en' ? 'Add Rule' : 'Thêm quy tắc'}
          </Button>
        </CardHeader>
        <CardContent>
          <div className="border rounded-lg">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{language === 'en' ? 'Field' : 'Trường'}</TableHead>
                  <TableHead>{language === 'en' ? 'Rule Type' : 'Loại'}</TableHead>
                  <TableHead>{language === 'en' ? 'Threshold' : 'Ngưỡng'}</TableHead>
                  <TableHead>{language === 'en' ? 'Severity' : 'Mức độ'}</TableHead>
                  <TableHead>{language === 'en' ? 'Action Policy' : 'Chính sách'}</TableHead>
                  <TableHead>{language === 'en' ? 'Status' : 'Trạng thái'}</TableHead>
                  <TableHead className="w-24">{language === 'en' ? 'Actions' : 'Thao tác'}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {alertRules.map((rule) => (
                  <TableRow key={rule.id}>
                    <TableCell className="font-medium capitalize">{rule.field}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{rule.ruleType}</Badge>
                    </TableCell>
                    <TableCell>
                      {rule.ruleType === 'MIN' && `Min: ${rule.minValue}`}
                      {rule.ruleType === 'MAX' && `Max: ${rule.maxValue}`}
                      {rule.ruleType === 'RANGE' && `${rule.minValue} - ${rule.maxValue}`}
                    </TableCell>
                    <TableCell>
                      <Badge className={getSeverityColor(rule.severity)}>
                        {rule.severity}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{rule.actionPolicy}</TableCell>
                    <TableCell>
                      <Switch checked={rule.isActive} />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon" onClick={() => handleEditRule(rule)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="text-destructive">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Active Alerts */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" />
            {language === 'en' ? 'Active Alerts' : 'Cảnh báo đang hoạt động'}
            <Badge variant="secondary">{alerts.filter((a) => a.status !== 'RESOLVED').length}</Badge>
          </CardTitle>
          <CardDescription>
            {language === 'en' ? 'View and manage active alerts' : 'Xem và quản lý cảnh báo đang hoạt động'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[400px]">
            {alerts.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                {language === 'en' ? 'No alerts' : 'Không có cảnh báo'}
              </div>
            ) : (
              <div className="space-y-4">
                {alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className={`p-4 rounded-lg border ${
                      alert.severity === 'CRITICAL'
                        ? 'bg-destructive/5 border-destructive/30'
                        : 'bg-yellow-500/5 border-yellow-500/30'
                    }`}
                    data-testid={`alert-card-${alert.id}`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <AlertTriangle
                          className={`h-5 w-5 mt-0.5 ${
                            alert.severity === 'CRITICAL' ? 'text-destructive' : 'text-yellow-500'
                          }`}
                        />
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <Badge className={getSeverityColor(alert.severity)}>
                              {alert.severity}
                            </Badge>
                            <Badge variant="outline">{alert.pondId}</Badge>
                            <Badge className={getStatusColor(alert.status)}>
                              {alert.status}
                            </Badge>
                          </div>
                          <p className="font-medium">{alert.type}</p>
                          <p className="text-sm text-muted-foreground mt-1">{alert.message}</p>
                          <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                            {alert.assignedTo && (
                              <span>{language === 'en' ? 'Assigned to:' : 'Giao cho:'} {alert.assignedTo}</span>
                            )}
                            <span>{new Date(alert.createdAt).toLocaleString()}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {alert.status !== 'RESOLVED' && (
                          <>
                            <Button variant="outline" size="sm">
                              {language === 'en' ? 'Assign' : 'Giao'}
                            </Button>
                            <Button size="sm" className="gradient-bg border-0">
                              <Check className="h-4 w-4 mr-1" />
                              {language === 'en' ? 'Resolve' : 'Giải quyết'}
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Add/Edit Rule Modal */}
      <Dialog open={isRuleModalOpen} onOpenChange={setIsRuleModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editRule
                ? (language === 'en' ? 'Edit Alert Rule' : 'Sửa quy tắc cảnh báo')
                : (language === 'en' ? 'Add Alert Rule' : 'Thêm quy tắc cảnh báo')}
            </DialogTitle>
            <DialogDescription>
              {language === 'en' ? 'Configure the alert rule parameters' : 'Cấu hình thông số quy tắc cảnh báo'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>{language === 'en' ? 'Field' : 'Trường'}</Label>
              <Select defaultValue="temperature">
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="temperature">{language === 'en' ? 'Temperature' : 'Nhiệt độ'}</SelectItem>
                  <SelectItem value="dissolvedOxygen">{language === 'en' ? 'Dissolved Oxygen' : 'Oxy hòa tan'}</SelectItem>
                  <SelectItem value="pH">pH</SelectItem>
                  <SelectItem value="mortality">{language === 'en' ? 'Mortality' : 'Hao hụt'}</SelectItem>
                  <SelectItem value="foodAmount">{language === 'en' ? 'Food Amount' : 'Lượng thức ăn'}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{language === 'en' ? 'Rule Type' : 'Loại quy tắc'}</Label>
              <Select defaultValue="RANGE">
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MIN">MIN</SelectItem>
                  <SelectItem value="MAX">MAX</SelectItem>
                  <SelectItem value="RANGE">RANGE</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{language === 'en' ? 'Min Value' : 'Giá trị tối thiểu'}</Label>
                <Input type="number" placeholder="0" />
              </div>
              <div className="space-y-2">
                <Label>{language === 'en' ? 'Max Value' : 'Giá trị tối đa'}</Label>
                <Input type="number" placeholder="100" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>{language === 'en' ? 'Severity' : 'Mức độ'}</Label>
              <Select defaultValue="WARNING">
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="WARNING">WARNING</SelectItem>
                  <SelectItem value="CRITICAL">CRITICAL</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{language === 'en' ? 'Action Policy' : 'Chính sách hành động'}</Label>
              <Input placeholder={language === 'en' ? 'Alert manager' : 'Thông báo quản lý'} />
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setIsRuleModalOpen(false)}>
                {language === 'en' ? 'Cancel' : 'Hủy'}
              </Button>
              <Button className="gradient-bg border-0" onClick={() => setIsRuleModalOpen(false)}>
                {language === 'en' ? 'Save' : 'Lưu'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
