import type { Express, Request, Response } from "express";
import OpenAI from "openai";
import { chatStorage } from "./storage";
import { storage } from "../../storage";
import type { Pond, DailyReportData } from "@shared/schema";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

function calculateBiomass(pondReports: DailyReportData[]): { biomass: number; fcr: number; totalFeed: number; totalMortality: number } {
  if (pondReports.length === 0) {
    return { biomass: 0, fcr: 0, totalFeed: 0, totalMortality: 0 };
  }

  const sortedReports = [...pondReports].sort((a, b) => 
    new Date(b.date).getTime() - new Date(a.date).getTime()
  );
  const latestReport = sortedReports[0];

  if (!latestReport.sizeG || latestReport.sizeG <= 0) {
    return { biomass: 0, fcr: 0, totalFeed: 0, totalMortality: 0 };
  }

  const totalFeed = pondReports.reduce((sum, r) => sum + r.foodAmount, 0);
  const totalMortality = pondReports.reduce((sum, r) => sum + r.mortalityKg, 0);
  
  // Estimate initial population based on typical stocking density
  const estimatedInitialPopulation = 100000; // Adjust as needed
  const mortalityCount = totalMortality * 1000 / Math.max(latestReport.sizeG, 1);
  const estimatedSurvival = Math.max(0, estimatedInitialPopulation - mortalityCount);
  const netBiomass = Math.max(0, estimatedSurvival * latestReport.sizeG / 1000);
  const fcr = netBiomass > 0 ? totalFeed / netBiomass : 0;

  return { biomass: netBiomass, fcr, totalFeed, totalMortality };
}

async function getFarmDataContext(): Promise<string> {
  try {
    const ponds = await storage.getPonds();
    const dailyReports = await storage.getDailyReports();
    const alerts = await storage.getAlerts();

    if (ponds.length === 0) {
      return "No ponds have been created yet in the system.";
    }

    // Build pond summary with latest daily report data
    const pondSummaries = ponds.map((pond: Pond) => {
      const pondReports = dailyReports
        .filter((r: DailyReportData) => r.pondId === pond.pondId)
        .sort((a: DailyReportData, b: DailyReportData) => 
          new Date(b.date).getTime() - new Date(a.date).getTime()
        );
      
      const latestReport = pondReports[0];
      const biomassData = calculateBiomass(pondReports);
      
      let summary = `Pond ${pond.pondId} (Zone: ${pond.groupZone}): Status=${pond.status}, Shrimp Type=${pond.shrimpType || 'N/A'}, Active=${pond.isActive}`;
      
      if (latestReport) {
        summary += `, Latest Report (${latestReport.date}): DOC=${latestReport.doc}, Size=${latestReport.sizeG.toFixed(1)}g, ADG=${latestReport.adgGPerDay.toFixed(2)}g/day, Feed=${latestReport.foodAmount}kg, Temperature=${latestReport.temperature}°C, pH=${latestReport.pH}, DO=${latestReport.dissolvedOxygen}mg/L, Daily Mortality=${latestReport.mortalityKg}kg`;
        summary += `, Calculated Biomass=${biomassData.biomass.toFixed(1)}kg, Total Feed=${biomassData.totalFeed.toFixed(1)}kg, Total Mortality=${biomassData.totalMortality.toFixed(2)}kg, FCR=${biomassData.fcr.toFixed(2)}`;
        if (latestReport.healthStatus) {
          summary += `, Health=${latestReport.healthStatus}`;
        }
      } else {
        summary += `, No daily reports yet`;
      }
      
      return summary;
    });

    // Get open alerts
    const openAlerts = alerts.filter(a => a.status === 'OPEN' || a.status === 'INVESTIGATING');
    const alertSummary = openAlerts.length > 0 
      ? `\n\nActive Alerts (${openAlerts.length}):\n${openAlerts.map(a => `- ${a.severity} alert for Pond ${a.pondId}: ${a.type} - ${a.message}`).join('\n')}`
      : '\n\nNo active alerts.';

    // Calculate farm totals
    const activePonds = ponds.filter((p: Pond) => p.isActive);
    
    // Calculate total biomass across all active ponds
    let totalBiomass = 0;
    for (const pond of activePonds) {
      const pondReports = dailyReports.filter((r: DailyReportData) => r.pondId === pond.pondId);
      const biomassData = calculateBiomass(pondReports);
      totalBiomass += biomassData.biomass;
    }

    return `CURRENT FARM DATA (${new Date().toISOString().split('T')[0]}):

Total Ponds: ${ponds.length} (${activePonds.length} active)
Total Estimated Biomass: ${totalBiomass.toFixed(2)} kg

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
- Biomass: Total estimated weight of shrimp in kg (calculated from shrimp size, survival rate, and mortality)
- DO (Dissolved Oxygen): Should be above 4 mg/L
- pH: Ideal range is 7.5-8.5
- Temperature: Optimal is 28-32°C for most shrimp species
- FCR (Feed Conversion Ratio): Total feed used / biomass produced - lower is better

When asked about biomass for a specific pond, provide the calculated biomass from the farm data. The biomass is estimated based on shrimp size (sizeG), estimated survival rate, and accumulated mortality.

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
