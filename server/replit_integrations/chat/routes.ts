import type { Express, Request, Response } from "express";
import OpenAI from "openai";
import { chatStorage } from "./storage";
import { storage } from "../../storage";
import type { Pond, DailyReportData, PondTransfer } from "@shared/schema";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

function calculateBiomass(
  pondId: string,
  pondReports: DailyReportData[],
  transfers: PondTransfer[],
  harvests: { pondId: string; amountKg: number }[]
): { biomass: number; totalFood: number; totalMortality: number; transferIn: number; transferOut: number; totalHarvested: number } {
  const totalFood = pondReports.reduce((sum, r) => sum + r.foodAmount, 0);
  const totalMortality = pondReports.reduce((sum, r) => sum + r.mortalityKg, 0);
  const transferIn = transfers
    .filter(t => t.destinationPondId === pondId && t.biomassKg > 0)
    .reduce((sum, t) => sum + Math.max(0, t.biomassKg - (t.mortalityKg || 0)), 0);
  const transferOut = transfers
    .filter(t => t.sourcePondId === pondId && t.biomassKg > 0)
    .reduce((sum, t) => sum + t.biomassKg, 0);
  const totalHarvested = harvests
    .filter(h => h.pondId === pondId)
    .reduce((sum, h) => sum + h.amountKg, 0);
  const biomass = totalFood - totalMortality + transferIn - transferOut - totalHarvested;

  return { biomass, totalFood, totalMortality, transferIn, transferOut, totalHarvested };
}

async function getFarmDataContext(): Promise<string> {
  try {
    const ponds = await storage.getPonds();
    const dailyReports = await storage.getDailyReports();
    const alerts = await storage.getAlerts();
    const transfers = await storage.getPondTransfers();
    const harvests = await storage.getHarvests();

    if (ponds.length === 0) {
      return "No ponds have been created yet in the system.";
    }

    const pondSummaries = ponds.map((pond: Pond) => {
      const pondReports = dailyReports
        .filter((r: DailyReportData) => r.pondId === pond.pondId)
        .sort((a: DailyReportData, b: DailyReportData) => 
          new Date(b.date).getTime() - new Date(a.date).getTime()
        );
      
      const latestReport = pondReports[0];
      const biomassData = calculateBiomass(pond.pondId, pondReports, transfers, harvests);
      
      let summary = `Pond ${pond.pondId} (Zone: ${pond.groupZone}): Status=${pond.status}, Shrimp Type=${pond.shrimpType || 'N/A'}, Active=${pond.isActive}, Initial Stocking=${pond.stockingCount ? pond.stockingCount.toLocaleString() : 'N/A'}`;
      
      if (latestReport) {
        summary += `, Latest Report (${latestReport.date}): DOC=${latestReport.doc}, Size=${latestReport.sizeG?.toFixed(1) || 'N/A'}g, ADG=${latestReport.adgGPerDay?.toFixed(2) || 'N/A'}g/day, Feed=${latestReport.foodAmount}kg, Temperature=${latestReport.temperature}°C, pH=${latestReport.pH}, DO=${latestReport.dissolvedOxygen}mg/L, Daily Mortality=${latestReport.mortalityKg}kg`;
        summary += `, Net Biomass=${biomassData.biomass.toFixed(1)}kg (Food=${biomassData.totalFood.toFixed(1)}, Mortality=${biomassData.totalMortality.toFixed(2)}, TransferIn=${biomassData.transferIn.toFixed(1)}, TransferOut=${biomassData.transferOut.toFixed(1)}, Harvested=${biomassData.totalHarvested.toFixed(1)})`;
        if (latestReport.healthStatus) {
          summary += `, Health=${latestReport.healthStatus}`;
        }
      } else {
        summary += `, No daily reports yet`;
      }
      
      return summary;
    });

    const openAlerts = alerts.filter(a => a.status === 'OPEN' || a.status === 'INVESTIGATING');
    const alertSummary = openAlerts.length > 0 
      ? `\n\nActive Alerts (${openAlerts.length}):\n${openAlerts.map(a => `- ${a.severity} alert for Pond ${a.pondId}: ${a.type} - ${a.message}`).join('\n')}`
      : '\n\nNo active alerts.';

    const activePonds = ponds.filter((p: Pond) => p.isActive);
    
    let totalBiomass = 0;
    for (const pond of activePonds) {
      const pondReports = dailyReports.filter((r: DailyReportData) => r.pondId === pond.pondId);
      const biomassData = calculateBiomass(pond.pondId, pondReports, transfers, harvests);
      totalBiomass += biomassData.biomass;
    }

    const transferSummary = transfers.filter(t => t.biomassKg > 0).length > 0
      ? `\n\nTransfer Records: ${transfers.filter(t => t.biomassKg > 0).map(t => `${t.sourcePondId}->${t.destinationPondId}: ${t.biomassKg}kg${t.shrimpSizeG ? ` (size ${t.shrimpSizeG}g)` : ''}`).join(', ')}`
      : '';

    return `CURRENT FARM DATA (${new Date().toISOString().split('T')[0]}):

Total Ponds: ${ponds.length} (${activePonds.length} active)
Total Estimated Biomass: ${totalBiomass.toFixed(2)} kg
${transferSummary}
POND DETAILS:
${pondSummaries.join('\n')}
${alertSummary}`;
  } catch (error) {
    console.error("Error fetching farm data for chatbot:", error);
    return "Unable to fetch current farm data. Please try again.";
  }
}

const SYSTEM_PROMPT = `You are a helpful shrimp farm assistant for a farm management system. You help farm operators with:
- Answering questions about pond status, water quality, and shrimp health
- Providing advice on feed management and growth optimization
- Explaining alerts and suggesting corrective actions
- Offering best practices for shrimp farming

You have access to real-time farm data that will be provided with each conversation. Use this data to give specific, accurate answers about the farm's current state.

Key metrics to understand:
- DOC (Days of Culture): Days since shrimp were stocked
- ADG (Average Daily Growth): Growth rate in grams per day
- Net Biomass: Calculated as Food Fed - Mortality + Transfer In - Transfer Out - Harvested (in kg). Transfers deduct from the source pond and add to the destination pond.
- DO (Dissolved Oxygen): Should be above 4 mg/L
- pH: Ideal range is 7.5-8.5
- Temperature: Optimal is 28-32°C for most shrimp species

When asked about biomass for a specific pond, provide the Net Biomass from the farm data. Net Biomass = Food Fed - Mortality + Transfer In - Transfer Out - Harvested.

Always provide practical, actionable advice. If data is missing, acknowledge it and suggest what data should be collected.`;

export function registerChatRoutes(app: Express): void {
  // Get all conversations
  app.get("/api/conversations", async (req: Request, res: Response) => {
    try {
      const conversations = await chatStorage.getAllConversations();
      res.json(conversations);
    } catch (error) {
      console.error("Error fetching conversations:", error);
      res.status(500).json({ error: "Failed to fetch conversations" });
    }
  });

  // Get single conversation with messages
  app.get("/api/conversations/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const conversation = await chatStorage.getConversation(id);
      if (!conversation) {
        return res.status(404).json({ error: "Conversation not found" });
      }
      const messages = await chatStorage.getMessagesByConversation(id);
      res.json({ ...conversation, messages });
    } catch (error) {
      console.error("Error fetching conversation:", error);
      res.status(500).json({ error: "Failed to fetch conversation" });
    }
  });

  // Create new conversation
  app.post("/api/conversations", async (req: Request, res: Response) => {
    try {
      const { title } = req.body;
      const conversation = await chatStorage.createConversation(title || "New Chat");
      res.status(201).json(conversation);
    } catch (error) {
      console.error("Error creating conversation:", error);
      res.status(500).json({ error: "Failed to create conversation" });
    }
  });

  // Delete conversation
  app.delete("/api/conversations/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      await chatStorage.deleteConversation(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting conversation:", error);
      res.status(500).json({ error: "Failed to delete conversation" });
    }
  });

  // Send message and get AI response (streaming)
  app.post("/api/conversations/:id/messages", async (req: Request, res: Response) => {
    try {
      const conversationId = parseInt(req.params.id);
      const { content } = req.body;

      // Save user message
      await chatStorage.createMessage(conversationId, "user", content);

      // Get conversation history for context
      const messages = await chatStorage.getMessagesByConversation(conversationId);
      const chatMessages = messages.map((m) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      }));

      // Get real-time farm data
      const farmData = await getFarmDataContext();

      // Build messages with system prompt and farm data context
      const fullMessages: OpenAI.Chat.ChatCompletionMessageParam[] = [
        {
          role: "system",
          content: `${SYSTEM_PROMPT}\n\n${farmData}`,
        },
        ...chatMessages,
      ];

      // Set up SSE
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      // Stream response from OpenAI
      const stream = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: fullMessages,
        stream: true,
        max_tokens: 2048,
      });

      let fullResponse = "";

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content || "";
        if (content) {
          fullResponse += content;
          res.write(`data: ${JSON.stringify({ content })}\n\n`);
        }
      }

      // Save assistant message
      await chatStorage.createMessage(conversationId, "assistant", fullResponse);

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (error) {
      console.error("Error sending message:", error);
      // Check if headers already sent (SSE streaming started)
      if (res.headersSent) {
        res.write(`data: ${JSON.stringify({ error: "Failed to send message" })}\n\n`);
        res.end();
      } else {
        res.status(500).json({ error: "Failed to send message" });
      }
    }
  });
}
