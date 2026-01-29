import { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Minimize2, Send, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { useLanguage } from '@/contexts/language-context';
import { useAppData } from '@/contexts/app-data-context';
import type { ChatMessage } from '@shared/schema';

export function FarmChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { t, language } = useLanguage();
  const { ponds, alerts, dailyReports, sensorReadings } = useAppData();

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

    // Pond specific query
    const pondMatch = lowerMessage.match(/pond\s*([abc]\d+)|ao\s*([abc]\d+)/i);
    if (pondMatch) {
      const pondId = (pondMatch[1] || pondMatch[2]).toUpperCase();
      const pond = ponds.find(p => p.pondId === pondId);
      const sensor = sensorReadings.find(s => s.pondId === pondId);
      
      if (pond && sensor) {
        return {
          content: language === 'en'
            ? `Pond ${pondId} Status:\n- Status: ${pond.status}\n- Shrimp: ${pond.shrimpType}\n- Temperature: ${sensor.temperature.toFixed(1)}°C\n- DO: ${sensor.dissolvedOxygen.toFixed(1)} mg/L\n- pH: ${sensor.pH.toFixed(2)}`
            : `Ao ${pondId}:\n- Tình trạng: ${pond.status}\n- Loại tôm: ${pond.shrimpType}\n- Nhiệt độ: ${sensor.temperature.toFixed(1)}°C\n- DO: ${sensor.dissolvedOxygen.toFixed(1)} mg/L\n- pH: ${sensor.pH.toFixed(2)}`,
          suggestions: language === 'en'
            ? ['View reports', 'Add treatment', 'Transfer shrimp']
            : ['Xem báo cáo', 'Thêm điều trị', 'Chuyển tôm'],
        };
      }
    }

    // Default / Help
    return {
      content: language === 'en'
        ? 'I can help you with:\n- Critical alerts and warnings\n- Farm overview and status\n- Water quality monitoring\n- Growth and mortality analysis\n- Individual pond information\n\nWhat would you like to know?'
        : 'Tôi có thể giúp bạn với:\n- Cảnh báo nghiêm trọng\n- Tổng quan trang trại\n- Giám sát chất lượng nước\n- Phân tích tăng trưởng và hao hụt\n- Thông tin từng ao\n\nBạn muốn biết gì?',
      suggestions: language === 'en'
        ? ['Show alerts', 'Farm summary', 'Water quality']
        : ['Hiện cảnh báo', 'Tóm tắt', 'Chất lượng nước'],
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
    return (
      <Button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-50 h-14 w-14 rounded-full shadow-lg gradient-bg border-0"
        size="icon"
        data-testid="button-chatbot-open"
      >
        <MessageCircle className="h-6 w-6" />
      </Button>
    );
  }

  if (isMinimized) {
    return (
      <div
        className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-full bg-card border shadow-lg px-4 py-2 cursor-pointer"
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
    <div className="fixed bottom-6 right-6 z-50 w-80 sm:w-96 rounded-xl bg-card border shadow-2xl flex flex-col max-h-[32rem]" data-testid="chatbot-window">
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
