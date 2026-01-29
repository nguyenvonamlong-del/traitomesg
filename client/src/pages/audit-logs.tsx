import { useState } from 'react';
import { ClipboardList, Download, Search, Filter, Calendar } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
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
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useLanguage } from '@/contexts/language-context';
import { useAuth } from '@/contexts/auth-context';
import type { AuditLog } from '@shared/schema';

// Mock audit logs since context doesn't have data
const mockAuditLogs: AuditLog[] = [
  {
    id: '1',
    timestamp: new Date(Date.now() - 3600000).toISOString(),
    userId: '1',
    username: 'admin',
    action: 'CREATE',
    entityType: 'DailyReport',
    entityId: 'report-A1-55',
    changes: { sizeG: { old: null, new: 18.5 }, adgGPerDay: { old: null, new: 0.31 } },
  },
  {
    id: '2',
    timestamp: new Date(Date.now() - 7200000).toISOString(),
    userId: '2',
    username: 'manager',
    action: 'UPDATE',
    entityType: 'Pond',
    entityId: 'B1',
    changes: { status: { old: 'WARNING', new: 'GOOD' } },
  },
  {
    id: '3',
    timestamp: new Date(Date.now() - 10800000).toISOString(),
    userId: '1',
    username: 'admin',
    action: 'CREATE',
    entityType: 'PondTransfer',
    entityId: 'transfer-123',
    changes: { sourcePondId: { old: null, new: 'A1' }, destinationPondId: { old: null, new: 'A2' }, biomassKg: { old: null, new: 150 } },
  },
  {
    id: '4',
    timestamp: new Date(Date.now() - 86400000).toISOString(),
    userId: '3',
    username: 'employee',
    action: 'CREATE',
    entityType: 'DailyReport',
    entityId: 'report-B2-42',
    changes: { temperature: { old: null, new: 28.5 }, pH: { old: null, new: 7.8 } },
  },
  {
    id: '5',
    timestamp: new Date(Date.now() - 172800000).toISOString(),
    userId: '2',
    username: 'manager',
    action: 'UPDATE',
    entityType: 'AlertRule',
    entityId: 'rule-1',
    changes: { maxValue: { old: 30, new: 32 }, isActive: { old: false, new: true } },
  },
];

export default function AuditLogsPage() {
  const { language } = useLanguage();
  const { hasPermission } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState<string>('ALL');
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);

  if (!hasPermission('view_audit')) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">
          {language === 'en' ? 'You do not have permission to access this page.' : 'Bạn không có quyền truy cập trang này.'}
        </p>
      </div>
    );
  }

  const filteredLogs = mockAuditLogs.filter((log) => {
    const matchesSearch =
      log.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.entityType.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.entityId.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesAction = actionFilter === 'ALL' || log.action === actionFilter;
    return matchesSearch && matchesAction;
  });

  const getActionColor = (action: string) => {
    switch (action) {
      case 'CREATE':
        return 'bg-green-500/10 text-green-600 border-green-500/30';
      case 'UPDATE':
        return 'bg-blue-500/10 text-blue-600 border-blue-500/30';
      case 'DELETE':
        return 'bg-red-500/10 text-red-600 border-red-500/30';
      default:
        return 'bg-gray-500/10 text-gray-600 border-gray-500/30';
    }
  };

  const handleExport = () => {
    const headers = ['Timestamp', 'User', 'Action', 'Entity Type', 'Entity ID', 'Changes'];
    const rows = filteredLogs.map((log) => [
      new Date(log.timestamp).toISOString(),
      log.username,
      log.action,
      log.entityType,
      log.entityId,
      JSON.stringify(log.changes),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-logs-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2" data-testid="text-audit-logs-title">
          <ClipboardList className="h-6 w-6" />
          {language === 'en' ? 'Audit Logs' : 'Nhật ký kiểm tra'}
        </h1>
        <p className="text-muted-foreground">
          {language === 'en' ? 'View all system activity and changes' : 'Xem tất cả hoạt động và thay đổi hệ thống'}
        </p>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={language === 'en' ? 'Search by user, entity...' : 'Tìm theo người dùng, thực thể...'}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
                data-testid="input-search-logs"
              />
            </div>
            <Select value={actionFilter} onValueChange={setActionFilter}>
              <SelectTrigger className="w-full sm:w-40" data-testid="select-action-filter">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">{language === 'en' ? 'All Actions' : 'Tất cả'}</SelectItem>
                <SelectItem value="CREATE">CREATE</SelectItem>
                <SelectItem value="UPDATE">UPDATE</SelectItem>
                <SelectItem value="DELETE">DELETE</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={handleExport} data-testid="button-export-csv">
              <Download className="h-4 w-4 mr-2" />
              {language === 'en' ? 'Export CSV' : 'Xuất CSV'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Logs Table */}
      <Card>
        <CardHeader>
          <CardTitle>
            {language === 'en' ? 'Activity Log' : 'Nhật ký hoạt động'}
            <Badge variant="secondary" className="ml-2">{filteredLogs.length}</Badge>
          </CardTitle>
          <CardDescription>
            {language === 'en' ? 'Immutable record of all system changes' : 'Bản ghi bất biến của tất cả thay đổi hệ thống'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="border rounded-lg">
            <ScrollArea className="h-[500px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{language === 'en' ? 'Timestamp' : 'Thời gian'}</TableHead>
                    <TableHead>{language === 'en' ? 'User' : 'Người dùng'}</TableHead>
                    <TableHead>{language === 'en' ? 'Action' : 'Hành động'}</TableHead>
                    <TableHead>{language === 'en' ? 'Entity Type' : 'Loại thực thể'}</TableHead>
                    <TableHead>{language === 'en' ? 'Entity ID' : 'ID thực thể'}</TableHead>
                    <TableHead>{language === 'en' ? 'Changes' : 'Thay đổi'}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLogs.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        {language === 'en' ? 'No logs found' : 'Không tìm thấy nhật ký'}
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredLogs.map((log) => (
                      <TableRow key={log.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setSelectedLog(log)}>
                        <TableCell className="text-sm">
                          <div className="flex items-center gap-1 text-muted-foreground">
                            <Calendar className="h-3 w-3" />
                            {new Date(log.timestamp).toLocaleString()}
                          </div>
                        </TableCell>
                        <TableCell className="font-medium">{log.username}</TableCell>
                        <TableCell>
                          <Badge className={getActionColor(log.action)}>{log.action}</Badge>
                        </TableCell>
                        <TableCell>{log.entityType}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{log.entityId}</Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">
                          {Object.keys(log.changes).join(', ')}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </ScrollArea>
          </div>
        </CardContent>
      </Card>

      {/* Change Details Modal */}
      <Dialog open={!!selectedLog} onOpenChange={() => setSelectedLog(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {language === 'en' ? 'Change Details' : 'Chi tiết thay đổi'}
            </DialogTitle>
            <DialogDescription>
              {selectedLog && (
                <span>
                  {selectedLog.action} {selectedLog.entityType} by {selectedLog.username}
                </span>
              )}
            </DialogDescription>
          </DialogHeader>
          {selectedLog && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">{language === 'en' ? 'Timestamp' : 'Thời gian'}</p>
                  <p className="font-medium">{new Date(selectedLog.timestamp).toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">{language === 'en' ? 'User' : 'Người dùng'}</p>
                  <p className="font-medium">{selectedLog.username}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">{language === 'en' ? 'Entity Type' : 'Loại'}</p>
                  <p className="font-medium">{selectedLog.entityType}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">{language === 'en' ? 'Entity ID' : 'ID'}</p>
                  <p className="font-medium">{selectedLog.entityId}</p>
                </div>
              </div>

              <div>
                <p className="text-muted-foreground mb-2">{language === 'en' ? 'Changes (JSON Diff)' : 'Thay đổi (JSON Diff)'}</p>
                <div className="bg-muted rounded-lg p-4 overflow-auto max-h-64">
                  <pre className="text-xs font-mono">
                    {JSON.stringify(selectedLog.changes, null, 2)}
                  </pre>
                </div>
              </div>

              <div>
                <p className="text-muted-foreground mb-2">{language === 'en' ? 'Field Changes' : 'Thay đổi trường'}</p>
                <div className="space-y-2">
                  {Object.entries(selectedLog.changes).map(([field, change]) => (
                    <div key={field} className="flex items-center gap-4 p-3 border rounded-lg bg-card">
                      <span className="font-medium min-w-[100px]">{field}</span>
                      <div className="flex items-center gap-2 text-sm">
                        <Badge variant="outline" className="bg-red-500/10 text-red-600">
                          {(change as any).old === null ? 'null' : String((change as any).old)}
                        </Badge>
                        <span className="text-muted-foreground">→</span>
                        <Badge variant="outline" className="bg-green-500/10 text-green-600">
                          {(change as any).new === null ? 'null' : String((change as any).new)}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
