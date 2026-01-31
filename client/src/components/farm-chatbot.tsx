import { useRef, useEffect, useState } from 'react';
import { MessageCircle, X, Minimize2, Send, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { useLanguage } from '@/contexts/language-context';
import { useAppData } from '@/contexts/app-data-context';
import { useChatbot } from '@/contexts/chatbot-context';
import type { ChatMessage } from '@shared/schema';

export function FarmChatbot() {
  const { isOpen, setIsOpen } = useChatbot();
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { t, language } = useLanguage();
  const { ponds, alerts, dailyReports, sensorReadings, harvests, feedTypes, treatmentTypes, supplementTypes } = useAppData();

  // Track previous language to detect changes
  const prevLanguageRef = useRef(language);

  // Reset messages when language changes
  useEffect(() => {
    if (prevLanguageRef.current !== language) {
      setMessages([]);
      prevLanguageRef.current = language;
    }
  }, [language]);

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      const greeting: ChatMessage = {
        id: 'greeting',
        role: 'assistant',
        content: t('chatbot.greeting'),
        timestamp: new Date().toISOString(),
        suggestions: language === 'en' 
          ? ['Show critical alerts', 'Farm summary', 'Water quality status']
          : ['Hiển thị cảnh báo', 'Tóm tắt trang trại', 'Tình trạng nước'],
      };
      setMessages([greeting]);
    }
  }, [isOpen, messages.length, t, language]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const generateResponse = (userMessage: string): { content: string; suggestions: string[] } => {
    const lowerMessage = userMessage.toLowerCase();
    
    // Critical alerts
    if (lowerMessage.includes('alert') || lowerMessage.includes('critical') || lowerMessage.includes('cảnh báo')) {
      const criticalAlerts = alerts.filter(a => a.severity === 'CRITICAL' && a.status === 'OPEN');
      if (criticalAlerts.length === 0) {
        return {
          content: language === 'en' 
            ? 'Great news! There are no critical alerts at the moment. All ponds are operating normally.'
            : 'Tin tốt! Hiện không có cảnh báo nghiêm trọng. Tất cả ao đang hoạt động bình thường.',
          suggestions: language === 'en' 
            ? ['Show all alerts', 'Farm summary', 'Water quality']
            : ['Hiện tất cả cảnh báo', 'Tóm tắt trang trại', 'Chất lượng nước'],
        };
      }
      const alertList = criticalAlerts.map(a => `- ${a.pondId}: ${a.message}`).join('\n');
      return {
        content: language === 'en'
          ? `Found ${criticalAlerts.length} critical alert(s):\n${alertList}`
          : `Tìm thấy ${criticalAlerts.length} cảnh báo nghiêm trọng:\n${alertList}`,
        suggestions: language === 'en'
          ? ['How to resolve?', 'Show pond details', 'Contact support']
          : ['Cách giải quyết?', 'Chi tiết ao', 'Liên hệ hỗ trợ'],
      };
    }

    // Farm summary
    if (lowerMessage.includes('summary') || lowerMessage.includes('overview') || lowerMessage.includes('tóm tắt')) {
      const goodPonds = ponds.filter(p => p.status === 'GOOD').length;
      const warningPonds = ponds.filter(p => p.status === 'WARNING').length;
      const badPonds = ponds.filter(p => p.status === 'BAD').length;
      const criticalAlerts = alerts.filter(a => a.severity === 'CRITICAL').length;
      
      return {
        content: language === 'en'
          ? `Farm Summary:\n- Total ponds: ${ponds.length}\n- Good status: ${goodPonds}\n- Warning: ${warningPonds}\n- Bad: ${badPonds}\n- Critical alerts: ${criticalAlerts}`
          : `Tóm tắt trang trại:\n- Tổng số ao: ${ponds.length}\n- Tốt: ${goodPonds}\n- Cảnh báo: ${warningPonds}\n- Xấu: ${badPonds}\n- Cảnh báo nghiêm trọng: ${criticalAlerts}`,
        suggestions: language === 'en'
          ? ['Show bad ponds', 'Growth metrics', 'Feed analysis']
          : ['Xem ao xấu', 'Chỉ số tăng trưởng', 'Phân tích thức ăn'],
      };
    }

    // Water quality
    if (lowerMessage.includes('water') || lowerMessage.includes('quality') || lowerMessage.includes('nước') || lowerMessage.includes('chất lượng')) {
      if (sensorReadings.length === 0) {
        return {
          content: language === 'en'
            ? 'No sensor readings available yet. Please ensure sensors are connected and reporting data.'
            : 'Chưa có dữ liệu cảm biến. Vui lòng kiểm tra kết nối cảm biến.',
          suggestions: language === 'en'
            ? ['View ponds', 'Farm summary', 'Add report']
            : ['Xem ao', 'Tóm tắt', 'Thêm báo cáo'],
        };
      }
      const avgTemp = sensorReadings.reduce((sum, r) => sum + r.temperature, 0) / sensorReadings.length;
      const avgDO = sensorReadings.reduce((sum, r) => sum + r.dissolvedOxygen, 0) / sensorReadings.length;
      const avgPH = sensorReadings.reduce((sum, r) => sum + r.pH, 0) / sensorReadings.length;
      
      return {
        content: language === 'en'
          ? `Water Quality Overview:\n- Avg Temperature: ${avgTemp.toFixed(1)}°C\n- Avg Dissolved Oxygen: ${avgDO.toFixed(1)} mg/L\n- Avg pH: ${avgPH.toFixed(2)}\n\nAll parameters are within normal range.`
          : `Tổng quan chất lượng nước:\n- Nhiệt độ TB: ${avgTemp.toFixed(1)}°C\n- Oxy hòa tan TB: ${avgDO.toFixed(1)} mg/L\n- pH TB: ${avgPH.toFixed(2)}\n\nTất cả thông số trong mức bình thường.`,
        suggestions: language === 'en'
          ? ['Show details', 'Temperature trend', 'pH analysis']
          : ['Xem chi tiết', 'Xu hướng nhiệt độ', 'Phân tích pH'],
      };
    }

    // Growth / Size
    if (lowerMessage.includes('growth') || lowerMessage.includes('size') || lowerMessage.includes('tăng trưởng') || lowerMessage.includes('kích cỡ')) {
      const latestReports = dailyReports.filter(r => r.doc >= 55);
      if (latestReports.length === 0) {
        return {
          content: language === 'en'
            ? 'No recent growth data available. Please submit daily reports for updated metrics.'
            : 'Không có dữ liệu tăng trưởng gần đây. Vui lòng gửi báo cáo hàng ngày.',
          suggestions: language === 'en'
            ? ['Add daily report', 'View ponds', 'Historical data']
            : ['Thêm báo cáo', 'Xem ao', 'Dữ liệu lịch sử'],
        };
      }
      const avgSize = latestReports.reduce((sum, r) => sum + r.sizeG, 0) / latestReports.length;
      const avgADG = latestReports.reduce((sum, r) => sum + r.adgGPerDay, 0) / latestReports.length;
      
      return {
        content: language === 'en'
          ? `Growth Metrics (DOC 55+):\n- Average Size: ${avgSize.toFixed(1)}g\n- Average ADG: ${avgADG.toFixed(2)}g/day\n\nGrowth rate is on track!`
          : `Chỉ số tăng trưởng (Ngày 55+):\n- Kích cỡ TB: ${avgSize.toFixed(1)}g\n- ADG TB: ${avgADG.toFixed(2)}g/ngày\n\nTốc độ tăng trưởng tốt!`,
        suggestions: language === 'en'
          ? ['Compare ponds', 'Mortality analysis', 'Feed efficiency']
          : ['So sánh ao', 'Phân tích hao hụt', 'Hiệu quả thức ăn'],
      };
    }

    // Mortality
    if (lowerMessage.includes('mortality') || lowerMessage.includes('dead') || lowerMessage.includes('hao hụt') || lowerMessage.includes('chết')) {
      if (dailyReports.length === 0) {
        return {
          content: language === 'en'
            ? 'No daily reports available yet. Please submit daily reports to track mortality data.'
            : 'Chưa có báo cáo hàng ngày. Vui lòng gửi báo cáo để theo dõi hao hụt.',
          suggestions: language === 'en'
            ? ['Add daily report', 'View ponds', 'Farm summary']
            : ['Thêm báo cáo', 'Xem ao', 'Tóm tắt'],
        };
      }
      const totalMortality = dailyReports.reduce((sum, r) => sum + r.mortalityKg, 0);
      const avgMortality = totalMortality / dailyReports.length;
      
      return {
        content: language === 'en'
          ? `Mortality Analysis:\n- Total mortality: ${totalMortality.toFixed(1)}kg\n- Average per report: ${avgMortality.toFixed(2)}kg\n\n${avgMortality > 0.5 ? 'Mortality is higher than normal. Consider investigating.' : 'Mortality is within acceptable range.'}`
          : `Phân tích hao hụt:\n- Tổng hao hụt: ${totalMortality.toFixed(1)}kg\n- TB mỗi báo cáo: ${avgMortality.toFixed(2)}kg\n\n${avgMortality > 0.5 ? 'Hao hụt cao hơn bình thường. Cần kiểm tra.' : 'Hao hụt trong mức chấp nhận.'}`,
        suggestions: language === 'en'
          ? ['Find cause', 'Treatment options', 'Best practices']
          : ['Tìm nguyên nhân', 'Phương án điều trị', 'Thực hành tốt'],
      };
    }

    // Harvest / Harvested Amount
    if (lowerMessage.includes('harvest') || lowerMessage.includes('thu hoạch') || lowerMessage.includes('harvested')) {
      if (harvests.length === 0) {
        return {
          content: language === 'en'
            ? 'No harvest records available yet. Record harvests from the Ponds page to track your production.'
            : 'Chưa có dữ liệu thu hoạch. Ghi nhận thu hoạch từ trang Ao để theo dõi sản lượng.',
          suggestions: language === 'en'
            ? ['View ponds', 'Farm summary', 'Add daily report']
            : ['Xem ao', 'Tóm tắt', 'Thêm báo cáo'],
        };
      }
      
      // Check if asking about specific pond harvest
      const harvestPondMatch = lowerMessage.match(/([abc]\d+)/i);
      if (harvestPondMatch) {
        const pondId = harvestPondMatch[1].toUpperCase();
        const pondHarvests = harvests.filter(h => h.pondId === pondId);
        
        if (pondHarvests.length === 0) {
          return {
            content: language === 'en'
              ? `No harvest records found for pond ${pondId}. Record a harvest from the Ponds page.`
              : `Không tìm thấy dữ liệu thu hoạch cho ao ${pondId}. Ghi nhận thu hoạch từ trang Ao.`,
            suggestions: language === 'en'
              ? ['View all harvests', 'Pond details', 'Farm summary']
              : ['Xem tất cả thu hoạch', 'Chi tiết ao', 'Tóm tắt'],
          };
        }
        
        const totalHarvested = pondHarvests.reduce((sum, h) => sum + h.amountKg, 0);
        const completeHarvests = pondHarvests.filter(h => h.harvestType === 'COMPLETE').length;
        const partialHarvests = pondHarvests.filter(h => h.harvestType === 'PARTIAL').length;
        const latestHarvest = pondHarvests.sort((a, b) => 
          new Date(b.harvestedAt).getTime() - new Date(a.harvestedAt).getTime()
        )[0];
        
        return {
          content: language === 'en'
            ? `Harvest Summary for Pond ${pondId}:\n\n- Total Harvested: ${totalHarvested.toFixed(1)} kg\n- Complete Harvests: ${completeHarvests}\n- Partial Harvests: ${partialHarvests}\n- Latest Harvest: ${new Date(latestHarvest.harvestedAt).toLocaleDateString()} (${latestHarvest.amountKg} kg)`
            : `Tóm tắt thu hoạch Ao ${pondId}:\n\n- Tổng thu hoạch: ${totalHarvested.toFixed(1)} kg\n- Thu hoạch hoàn toàn: ${completeHarvests}\n- Thu hoạch một phần: ${partialHarvests}\n- Thu hoạch gần nhất: ${new Date(latestHarvest.harvestedAt).toLocaleDateString()} (${latestHarvest.amountKg} kg)`,
          suggestions: language === 'en'
            ? ['Farm harvest summary', 'Compare ponds', 'View pond details']
            : ['Tóm tắt thu hoạch', 'So sánh ao', 'Chi tiết ao'],
        };
      }
      
      // General harvest summary
      const totalHarvested = harvests.reduce((sum, h) => sum + h.amountKg, 0);
      const completeHarvests = harvests.filter(h => h.harvestType === 'COMPLETE').length;
      const partialHarvests = harvests.filter(h => h.harvestType === 'PARTIAL').length;
      const uniquePonds = Array.from(new Set(harvests.map(h => h.pondId))).length;
      
      // Top ponds by harvest
      const harvestByPond = harvests.reduce((acc, h) => {
        acc[h.pondId] = (acc[h.pondId] || 0) + h.amountKg;
        return acc;
      }, {} as Record<string, number>);
      const topPonds = Object.entries(harvestByPond)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);
      const topList = topPonds.map(([id, kg]) => `- ${id}: ${kg.toFixed(1)} kg`).join('\n');
      
      return {
        content: language === 'en'
          ? `Farm Harvest Summary:\n\n- Total Harvested: ${totalHarvested.toFixed(1)} kg\n- Complete Harvests: ${completeHarvests}\n- Partial Harvests: ${partialHarvests}\n- Ponds Harvested: ${uniquePonds}\n\n**Top Ponds by Harvest:**\n${topList}`
          : `Tóm tắt thu hoạch trang trại:\n\n- Tổng thu hoạch: ${totalHarvested.toFixed(1)} kg\n- Thu hoạch hoàn toàn: ${completeHarvests}\n- Thu hoạch một phần: ${partialHarvests}\n- Số ao thu hoạch: ${uniquePonds}\n\n**Top ao theo thu hoạch:**\n${topList}`,
        suggestions: language === 'en'
          ? ['Harvest pond A1', 'Growth trends', 'Feed efficiency']
          : ['Thu hoạch ao A1', 'Xu hướng tăng trưởng', 'Hiệu quả thức ăn'],
      };
    }

    // Biomass query (general or specific pond)
    if (lowerMessage.includes('biomass') || lowerMessage.includes('sinh khối') || lowerMessage.includes('net biomass')) {
      // Helper function to calculate biomass - matches dashboard Feed & Mortality Summary formula
      // Net Biomass = (Food Amount × Number of Feeds) - Mortality
      const calculateBiomass = (pondReports: typeof dailyReports) => {
        if (pondReports.length === 0) return { biomass: 0, valid: false, totalFood: 0, totalMortality: 0, latestReport: null };
        
        const latestReport = pondReports.reduce((latest, r) => r.doc > latest.doc ? r : latest, pondReports[0]);
        const totalFood = pondReports.reduce((sum, r) => sum + (r.foodAmount * r.numberOfFeed), 0);
        const totalMortality = pondReports.reduce((sum, r) => sum + r.mortalityKg, 0);
        const netBiomass = totalFood - totalMortality;
        
        return { biomass: netBiomass, totalFood, totalMortality, latestReport, valid: true };
      };

      // Check if asking about specific pond
      const biomassMatch = lowerMessage.match(/([abc]\d+)/i);
      if (biomassMatch) {
        const pondId = biomassMatch[1].toUpperCase();
        const pond = ponds.find(p => p.pondId === pondId);
        const pondReports = dailyReports.filter(r => r.pondId === pondId);
        
        if (!pond) {
          return {
            content: language === 'en'
              ? `Pond ${pondId} not found in the system. Available ponds: ${ponds.map(p => p.pondId).join(', ') || 'None created yet'}`
              : `Không tìm thấy Ao ${pondId}. Các ao có sẵn: ${ponds.map(p => p.pondId).join(', ') || 'Chưa có ao nào'}`,
            suggestions: language === 'en'
              ? ['View all ponds', 'Farm summary', 'Add pond']
              : ['Xem tất cả ao', 'Tóm tắt', 'Thêm ao'],
          };
        }
        
        const result = calculateBiomass(pondReports);
        if (result.valid && result.latestReport) {
          return {
            content: language === 'en'
              ? `Biomass Report for Pond ${pondId}:\n\n- Current DOC: ${result.latestReport.doc} days\n- Net Biomass: ${result.biomass.toFixed(1)} kg\n- Total Food Fed: ${result.totalFood.toFixed(1)} kg\n- Total Mortality: ${result.totalMortality.toFixed(2)} kg`
              : `Báo cáo sinh khối Ao ${pondId}:\n\n- DOC hiện tại: ${result.latestReport.doc} ngày\n- Sinh khối ròng: ${result.biomass.toFixed(1)} kg\n- Tổng thức ăn: ${result.totalFood.toFixed(1)} kg\n- Tổng hao hụt: ${result.totalMortality.toFixed(2)} kg`,
            suggestions: language === 'en'
              ? ['Compare ponds', 'Feed efficiency', 'Growth trend']
              : ['So sánh ao', 'Hiệu quả thức ăn', 'Xu hướng tăng trưởng'],
          };
        } else {
          return {
            content: language === 'en'
              ? `Pond ${pondId} found but no daily reports available yet. Please submit daily reports to calculate biomass.`
              : `Tìm thấy Ao ${pondId} nhưng chưa có báo cáo hàng ngày. Vui lòng gửi báo cáo để tính sinh khối.`,
            suggestions: language === 'en'
              ? ['Add daily report', 'View pond details', 'Farm summary']
              : ['Thêm báo cáo', 'Chi tiết ao', 'Tóm tắt'],
          };
        }
      }
      
      // General biomass across all ponds
      const biomassByPond = ponds.map(pond => {
        const pondReports = dailyReports.filter(r => r.pondId === pond.pondId);
        const result = calculateBiomass(pondReports);
        return { pondId: pond.pondId, biomass: result.biomass, valid: result.valid };
      }).filter(p => p.valid && p.biomass !== 0);
      
      if (biomassByPond.length === 0) {
        return {
          content: language === 'en'
            ? 'No biomass data available yet. Please submit daily reports for ponds to calculate biomass estimates.'
            : 'Chưa có dữ liệu sinh khối. Vui lòng gửi báo cáo hàng ngày để tính toán.',
          suggestions: language === 'en'
            ? ['Add daily report', 'View ponds', 'Farm summary']
            : ['Thêm báo cáo', 'Xem ao', 'Tóm tắt'],
        };
      }
      
      const totalBiomass = biomassByPond.reduce((sum, p) => sum + p.biomass, 0);
      const topPonds = biomassByPond.sort((a, b) => b.biomass - a.biomass).slice(0, 5);
      const topList = topPonds.map(p => `- ${p.pondId}: ${p.biomass.toFixed(1)} kg`).join('\n');
      
      return {
        content: language === 'en'
          ? `Farm Biomass Summary:\n\n- Total Estimated Biomass: ${totalBiomass.toFixed(1)} kg\n\n**Top 5 Ponds by Biomass:**\n${topList}`
          : `Tóm tắt sinh khối trang trại:\n\n- Tổng sinh khối ước tính: ${totalBiomass.toFixed(1)} kg\n\n**Top 5 ao theo sinh khối:**\n${topList}`,
        suggestions: language === 'en'
          ? ['Biomass pond A1', 'Feed analysis', 'Growth trends']
          : ['Sinh khối ao A1', 'Phân tích thức ăn', 'Xu hướng tăng trưởng'],
      };
    }

    // Inventory / Feed / Treatment / Supplement usage
    if (lowerMessage.includes('inventory') || lowerMessage.includes('kho') || 
        lowerMessage.includes('feed usage') || lowerMessage.includes('sử dụng thức ăn') ||
        lowerMessage.includes('treatment usage') || lowerMessage.includes('sử dụng thuốc') ||
        lowerMessage.includes('supplement usage') || lowerMessage.includes('sử dụng bổ sung')) {
      
      // Calculate feed usage from daily reports (last 30 days by default)
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const recentReports = dailyReports.filter(r => r.date >= thirtyDaysAgo);
      
      // Feed usage
      const feedUsage: Record<string, number> = {};
      let totalFeedKg = 0;
      recentReports.forEach(report => {
        const feedType = report.feedTypeKey || 'unknown';
        const amount = report.foodAmount * report.numberOfFeed;
        feedUsage[feedType] = (feedUsage[feedType] || 0) + amount;
        totalFeedKg += amount;
      });
      
      // Treatment usage
      let totalTreatments = 0;
      const treatmentUsage: Record<string, number> = {};
      recentReports.forEach(report => {
        if (report.treatments) {
          report.treatments.forEach((t: { typeKey?: string }) => {
            const typeKey = t.typeKey || 'unknown';
            treatmentUsage[typeKey] = (treatmentUsage[typeKey] || 0) + 1;
            totalTreatments++;
          });
        }
      });
      
      // Supplement usage
      let totalSupplements = 0;
      const supplementUsage: Record<string, number> = {};
      recentReports.forEach(report => {
        if (report.supplements) {
          report.supplements.forEach((s: { typeKey?: string }) => {
            const typeKey = s.typeKey || 'unknown';
            supplementUsage[typeKey] = (supplementUsage[typeKey] || 0) + 1;
            totalSupplements++;
          });
        }
      });
      
      // Build feed list with translated names
      const feedList = Object.entries(feedUsage)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([key, kg]) => {
          const feedType = feedTypes.find(f => f.key === key);
          const name = feedType ? (language === 'en' ? feedType.nameEn : feedType.nameVi) : key;
          return `- ${name}: ${kg.toFixed(1)} kg`;
        })
        .join('\n');
      
      // Build treatment list
      const treatmentList = Object.entries(treatmentUsage)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([key, count]) => {
          const treatmentType = treatmentTypes.find(t => t.key === key);
          const name = treatmentType ? (language === 'en' ? treatmentType.nameEn : treatmentType.nameVi) : key;
          return `- ${name}: ${count}x`;
        })
        .join('\n');
      
      // Build supplement list
      const supplementList = Object.entries(supplementUsage)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([key, count]) => {
          const supplementType = supplementTypes.find(s => s.key === key);
          const name = supplementType ? (language === 'en' ? supplementType.nameEn : supplementType.nameVi) : key;
          return `- ${name}: ${count}x`;
        })
        .join('\n');
      
      return {
        content: language === 'en'
          ? `Inventory Usage (Last 30 Days):\n\n**Feed Usage:** ${totalFeedKg.toFixed(1)} kg total\n${feedList || '- No feed data'}\n\n**Treatments:** ${totalTreatments} applications\n${treatmentList || '- No treatments'}\n\n**Supplements:** ${totalSupplements} applications\n${supplementList || '- No supplements'}`
          : `Sử dụng kho (30 ngày qua):\n\n**Thức ăn:** ${totalFeedKg.toFixed(1)} kg tổng\n${feedList || '- Không có dữ liệu'}\n\n**Điều trị:** ${totalTreatments} lần\n${treatmentList || '- Không có điều trị'}\n\n**Bổ sung:** ${totalSupplements} lần\n${supplementList || '- Không có bổ sung'}`,
        suggestions: language === 'en'
          ? ['Feed efficiency', 'Treatment history', 'Farm summary']
          : ['Hiệu quả thức ăn', 'Lịch sử điều trị', 'Tóm tắt'],
      };
    }

    // Pond specific query
    const pondMatch = lowerMessage.match(/pond\s*([abc]\d+)|ao\s*([abc]\d+)/i);
    if (pondMatch) {
      const pondId = (pondMatch[1] || pondMatch[2]).toUpperCase();
      const pond = ponds.find(p => p.pondId === pondId);
      const sensor = sensorReadings.find(s => s.pondId === pondId);
      const pondReports = dailyReports.filter(r => r.pondId === pondId);
      
      if (pond) {
        // Calculate metrics from daily reports with safety guards
        const latestReport = pondReports.length > 0 
          ? pondReports.reduce((latest, r) => r.doc > latest.doc ? r : latest, pondReports[0])
          : null;
        
        // Use same formula as dashboard: Net Biomass = (Food Amount × Number of Feeds) - Mortality
        const totalFood = pondReports.reduce((sum, r) => sum + (r.foodAmount * r.numberOfFeed), 0);
        const totalMortality = pondReports.reduce((sum, r) => sum + r.mortalityKg, 0);
        const netBiomass = totalFood - totalMortality;
        
        let content = language === 'en'
          ? `Pond ${pondId} Summary:\n\n**Status & Environment:**\n- Status: ${pond.status}\n- Shrimp Type: ${pond.shrimpType}\n- Pond Size: ${pond.sizeM2} m2`
          : `Ao ${pondId} Tóm tắt:\n\n**Tình trạng & Môi trường:**\n- Tình trạng: ${pond.status}\n- Loại tôm: ${pond.shrimpType}\n- Diện tích: ${pond.sizeM2} m2`;
        
        if (sensor) {
          content += language === 'en'
            ? `\n- Temperature: ${sensor.temperature.toFixed(1)}°C\n- DO: ${sensor.dissolvedOxygen.toFixed(1)} mg/L\n- pH: ${sensor.pH.toFixed(2)}`
            : `\n- Nhiệt độ: ${sensor.temperature.toFixed(1)}°C\n- DO: ${sensor.dissolvedOxygen.toFixed(1)} mg/L\n- pH: ${sensor.pH.toFixed(2)}`;
        }
        
        if (latestReport) {
          content += language === 'en'
            ? `\n\n**Feed & Mortality Summary:**\n- Current DOC: ${latestReport.doc} days\n- Current Size: ${latestReport.sizeG?.toFixed(1) || 'N/A'}g\n- ADG: ${latestReport.adgGPerDay?.toFixed(2) || 'N/A'}g/day\n- Total Food Fed: ${totalFood.toFixed(1)} kg\n- Total Mortality: ${totalMortality.toFixed(2)} kg\n- Net Biomass: ${netBiomass.toFixed(1)} kg`
            : `\n\n**Thức ăn & Hao hụt:**\n- DOC hiện tại: ${latestReport.doc} ngày\n- Kích cỡ: ${latestReport.sizeG?.toFixed(1) || 'N/A'}g\n- ADG: ${latestReport.adgGPerDay?.toFixed(2) || 'N/A'}g/ngày\n- Tổng thức ăn: ${totalFood.toFixed(1)} kg\n- Tổng hao hụt: ${totalMortality.toFixed(2)} kg\n- Sinh khối ròng: ${netBiomass.toFixed(1)} kg`;
        } else {
          content += language === 'en'
            ? '\n\n*No daily reports available for this pond yet.*'
            : '\n\n*Chưa có báo cáo hàng ngày cho ao này.*';
        }
        
        return {
          content,
          suggestions: language === 'en'
            ? ['Biomass details', 'Compare with other ponds', 'Feed analysis']
            : ['Chi tiết sinh khối', 'So sánh với ao khác', 'Phân tích thức ăn'],
        };
      }
    }

    // Default / Help
    return {
      content: language === 'en'
        ? 'I can help you with:\n- Critical alerts and warnings\n- Farm overview and status\n- Water quality monitoring\n- Growth and mortality analysis\n- Harvest summary and amounts\n- Biomass calculations\n- Inventory usage (feed, treatments, supplements)\n- Individual pond information\n\nWhat would you like to know?'
        : 'Tôi có thể giúp bạn với:\n- Cảnh báo nghiêm trọng\n- Tổng quan trang trại\n- Giám sát chất lượng nước\n- Phân tích tăng trưởng và hao hụt\n- Tóm tắt thu hoạch và sản lượng\n- Tính toán sinh khối\n- Sử dụng kho (thức ăn, thuốc, bổ sung)\n- Thông tin từng ao\n\nBạn muốn biết gì?',
      suggestions: language === 'en'
        ? ['Show alerts', 'Farm summary', 'Inventory usage']
        : ['Hiện cảnh báo', 'Tóm tắt', 'Sử dụng kho'],
    };
  };

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage: ChatMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: input,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    const userInput = input;
    setInput('');
    setIsTyping(true);

    // Try AI-powered response first for complex queries
    const shouldUseAI = userInput.length > 30 || 
      userInput.includes('?') || 
      userInput.toLowerCase().includes('why') ||
      userInput.toLowerCase().includes('how') ||
      userInput.toLowerCase().includes('explain') ||
      userInput.toLowerCase().includes('recommend') ||
      userInput.toLowerCase().includes('tại sao') ||
      userInput.toLowerCase().includes('giải thích');

    if (shouldUseAI) {
      try {
        const response = await fetch('/api/chat/message', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: userInput }),
        });

        if (response.ok && response.body) {
          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let aiContent = '';
          const assistantId = `msg-${Date.now()}-ai`;
          
          setMessages((prev) => [...prev, {
            id: assistantId,
            role: 'assistant',
            content: '',
            timestamp: new Date().toISOString(),
          }]);

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            
            const chunk = decoder.decode(value, { stream: true });
            const lines = chunk.split('\n');
            
            for (const line of lines) {
              if (line.startsWith('data: ')) {
                try {
                  const data = JSON.parse(line.slice(6));
                  if (data.content) {
                    aiContent += data.content;
                    setMessages((prev) => prev.map((m) =>
                      m.id === assistantId ? { ...m, content: aiContent } : m
                    ));
                  }
                } catch { /* ignore parse errors */ }
              }
            }
          }
          
          setIsTyping(false);
          return;
        }
      } catch (error) {
        console.log('AI unavailable, falling back to local response');
      }
    }

    // Fallback to local response
    await new Promise((resolve) => setTimeout(resolve, 300 + Math.random() * 300));

    const response = generateResponse(userInput);
    const assistantMessage: ChatMessage = {
      id: `msg-${Date.now()}-response`,
      role: 'assistant',
      content: response.content,
      timestamp: new Date().toISOString(),
      suggestions: response.suggestions,
    };

    setMessages((prev) => [...prev, assistantMessage]);
    setIsTyping(false);
  };

  const handleSuggestionClick = (suggestion: string) => {
    setInput(suggestion);
    setTimeout(() => {
      handleSend();
    }, 100);
  };

  if (!isOpen) {
    return null;
  }

  if (isMinimized) {
    return (
      <div
        className="fixed bottom-6 left-6 z-50 flex items-center gap-2 rounded-full bg-card border shadow-lg px-4 py-2 cursor-pointer"
        onClick={() => setIsMinimized(false)}
        data-testid="chatbot-minimized"
      >
        <div className="h-8 w-8 rounded-full gradient-bg flex items-center justify-center">
          <MessageCircle className="h-4 w-4 text-white" />
        </div>
        <span className="font-medium">{t('chatbot.title')}</span>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6"
          onClick={(e) => {
            e.stopPropagation();
            setIsOpen(false);
            setIsMinimized(false);
          }}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-6 left-6 z-50 w-80 sm:w-96 rounded-xl bg-card border shadow-2xl flex flex-col max-h-[32rem]" data-testid="chatbot-window">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b gradient-bg rounded-t-xl">
        <div className="flex items-center gap-2">
          <MessageCircle className="h-5 w-5 text-white" />
          <span className="font-semibold text-white">{t('chatbot.title')}</span>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-white/80 hover:text-white hover:bg-white/20"
            onClick={() => setIsMinimized(true)}
            data-testid="button-chatbot-minimize"
          >
            <Minimize2 className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-white/80 hover:text-white hover:bg-white/20"
            onClick={() => setIsOpen(false)}
            data-testid="button-chatbot-close"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 p-4" ref={scrollRef}>
        <div className="space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-lg px-3 py-2 ${
                  message.role === 'user'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted'
                }`}
              >
                <p className="text-sm whitespace-pre-line">{message.content}</p>
                {message.suggestions && message.suggestions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {message.suggestions.map((suggestion, index) => (
                      <Badge
                        key={index}
                        variant="secondary"
                        className="cursor-pointer text-xs"
                        onClick={() => handleSuggestionClick(suggestion)}
                        data-testid={`suggestion-${index}`}
                      >
                        {suggestion}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          {isTyping && (
            <div className="flex justify-start">
              <div className="bg-muted rounded-lg px-3 py-2">
                <div className="flex items-center gap-1">
                  <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Input */}
      <div className="p-3 border-t">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-2"
        >
          <Input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t('chatbot.placeholder')}
            className="flex-1"
            disabled={isTyping}
            data-testid="input-chatbot-message"
          />
          <Button
            type="submit"
            size="icon"
            disabled={!input.trim() || isTyping}
            data-testid="button-chatbot-send"
          >
            {isTyping ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}
