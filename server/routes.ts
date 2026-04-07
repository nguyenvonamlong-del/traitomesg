import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { cache, CACHE_KEYS, CACHE_TTL } from "./cache";
import { loginSchema, dailyReportSchema, pondTransferSchema, harvestSchema, alertRuleSchema, pondCreateSchema, pondUpdateSchema, userCreateSchema, userUpdateSchema, passwordResetSchema, pcrResultInputSchema } from "@shared/schema";
import { z } from "zod";

// Bulk report schema
const bulkReportSchema = z.object({
  date: z.string().min(1, "Date is required"),
  reports: z.array(z.object({
    pondId: z.string(),
    doc: z.number(),
    sizeG: z.number(),
    adgGPerDay: z.number(),
    foodAmount: z.number(),
    numberOfFeed: z.number(),
    dissolvedOxygen: z.number(),
    temperature: z.number(),
    pH: z.number(),
    mortalityKg: z.number(),
  })),
  submittedBy: z.string().optional(),
  idempotencyKey: z.string().optional(),
});


// Alert status update schema
const alertStatusUpdateSchema = z.object({
  status: z.enum(['OPEN', 'INVESTIGATING', 'IN_PROGRESS', 'RESOLVED']),
  resolvedAt: z.string().optional(),
  assignedTo: z.string().optional(),
});

// Alert rule update schema
const alertRuleUpdateSchema = z.object({
  field: z.string().optional(),
  ruleType: z.enum(['MIN', 'MAX', 'RANGE']).optional(),
  minValue: z.number().optional(),
  maxValue: z.number().optional(),
  severity: z.enum(['CRITICAL', 'WARNING']).optional(),
  isActive: z.boolean().optional(),
  actionPolicy: z.string().optional(),
});

// Session cache for performance (backed by database)
const sessionCache = new Map<string, { userId: string; username: string; role: string; expiresAt: Date }>();

// Endpoints that don't require authentication (paths after /api prefix)
const publicEndpoints = ['/auth/login', '/auth/logout', '/public/harvest/'];

// Helper to get session (check cache first, then database)
async function getSessionWithRole(sessionId: string): Promise<{ userId: string; username: string; role: string } | null> {
  // Check cache first
  const cached = sessionCache.get(sessionId);
  if (cached) {
    if (new Date() > cached.expiresAt) {
      sessionCache.delete(sessionId);
      return null;
    }
    return { userId: cached.userId, username: cached.username, role: cached.role };
  }
  
  // Check database
  const session = await storage.getSession(sessionId);
  if (!session) return null;
  
  // Get user to get role
  const user = await storage.getUserByUsername(session.username);
  if (!user) return null;
  
  // Cache the session
  sessionCache.set(sessionId, {
    userId: session.userId,
    username: session.username,
    role: user.role,
    expiresAt: session.expiresAt,
  });
  
  return { userId: session.userId, username: session.username, role: user.role };
}

// Auth middleware for protected routes
const authMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  // Skip auth for public endpoints (exact match or prefix match)
  if (publicEndpoints.some(ep => req.path === ep || req.path.startsWith(ep))) {
    return next();
  }
  
  const sessionId = req.headers['x-session-id'] as string;
  
  // For GET requests, allow unauthenticated access (read-only operations)
  if (req.method === 'GET') {
    if (sessionId) {
      const session = await getSessionWithRole(sessionId);
      (req as any).user = session || null;
    } else {
      (req as any).user = null;
    }
    return next();
  }
  
  // For write operations (POST, PATCH, DELETE), require authentication
  if (!sessionId) {
    return res.status(401).json({ error: "Authentication required" });
  }
  
  const session = await getSessionWithRole(sessionId);
  if (!session) {
    return res.status(401).json({ error: "Invalid session" });
  }
  
  (req as any).user = session;
  next();
};

// Role check helper
const requireRole = (roles: string[]) => (req: Request, res: Response, next: NextFunction) => {
  const user = (req as any).user;
  if (!user) {
    return res.status(401).json({ error: "Authentication required" });
  }
  if (!roles.includes(user.role)) {
    return res.status(403).json({ error: "Insufficient permissions" });
  }
  next();
};

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Apply auth middleware to all /api routes
  app.use('/api', authMiddleware);
  
  // Register object storage routes for file uploads
  const { registerObjectStorageRoutes } = await import('./replit_integrations/object_storage');
  registerObjectStorageRoutes(app);
  
  // Auth routes
  app.post("/api/auth/login", async (req, res) => {
    const result = loginSchema.safeParse(req.body);
    
    if (!result.success) {
      return res.status(400).json({ error: "Invalid request", details: result.error.flatten() });
    }
    
    const { username, password } = result.data;
    const user = await storage.getUserByUsername(username);
    
    if (!user || user.password !== password) {
      return res.status(401).json({ error: "Invalid credentials" });
    }
    
    // Create session with 7-day expiry
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const sessionId = await storage.createSession(user.id, user.username, expiresAt);
    
    // Cache the session
    sessionCache.set(sessionId, {
      userId: user.id,
      username: user.username,
      role: user.role,
      expiresAt,
    });
    
    // Don't send password in response
    const { password: _, ...userWithoutPassword } = user;
    return res.json({ user: userWithoutPassword, sessionId });
  });
  
  app.post("/api/auth/logout", async (req, res) => {
    const sessionId = req.headers['x-session-id'] as string;
    if (sessionId) {
      await storage.deleteSession(sessionId);
      sessionCache.delete(sessionId);
    }
    return res.json({ success: true });
  });
  
  // User routes (list users without passwords) - Admin and Manager can list users
  app.get("/api/users", async (req, res) => {
    const currentUser = (req as any).user;
    // Only authenticated Admin/Manager can list all users
    if (!currentUser || (currentUser.role !== 'ADMIN' && currentUser.role !== 'MANAGER')) {
      return res.status(403).json({ error: "Unauthorized: Only Admin or Manager can list users" });
    }
    const users = await storage.getUsers();
    const sanitizedUsers = users.map(({ password, ...user }) => user);
    return res.json(sanitizedUsers);
  });

  // Create user (Admin only)
  app.post("/api/users", requireRole(['ADMIN']), async (req, res) => {
    const result = userCreateSchema.safeParse(req.body);
    
    if (!result.success) {
      return res.status(400).json({ error: "Invalid request", details: result.error.flatten() });
    }
    
    // Check if username already exists
    const existingUser = await storage.getUserByUsername(result.data.username);
    if (existingUser) {
      return res.status(409).json({ error: "Username already exists" });
    }
    
    const newUser = await storage.createUser(result.data);
    
    // Log the action
    const currentUser = (req as any).user;
    await storage.createAuditLog({
      timestamp: new Date().toISOString(),
      userId: currentUser.userId,
      username: currentUser.username,
      action: 'CREATE_USER',
      entityType: 'USER',
      entityId: newUser.id,
      changes: { username: { old: null, new: result.data.username } },
    });
    
    const { password: _, ...userWithoutPassword } = newUser;
    return res.status(201).json(userWithoutPassword);
  });

  // Update user (Admin only)
  app.patch("/api/users/:username", requireRole(['ADMIN']), async (req, res) => {
    const result = userUpdateSchema.safeParse(req.body);
    
    if (!result.success) {
      return res.status(400).json({ error: "Invalid request", details: result.error.flatten() });
    }
    
    const targetUser = await storage.getUserByUsername(req.params.username);
    if (!targetUser) {
      return res.status(404).json({ error: "User not found" });
    }
    
    const updated = await storage.updateUser(req.params.username, result.data);
    if (!updated) {
      return res.status(404).json({ error: "User not found" });
    }
    
    // Log the action
    const currentUser = (req as any).user;
    const changes: Record<string, { old: unknown; new: unknown }> = {};
    if (result.data.displayName !== undefined && result.data.displayName !== targetUser.displayName) {
      changes.displayName = { old: targetUser.displayName, new: result.data.displayName };
    }
    if (result.data.role !== undefined && result.data.role !== targetUser.role) {
      changes.role = { old: targetUser.role, new: result.data.role };
    }
    if (result.data.assignedPonds !== undefined) {
      changes.assignedPonds = { old: targetUser.assignedPonds, new: result.data.assignedPonds };
    }
    if (result.data.mfaEnabled !== undefined && result.data.mfaEnabled !== targetUser.mfaEnabled) {
      changes.mfaEnabled = { old: targetUser.mfaEnabled, new: result.data.mfaEnabled };
    }
    
    await storage.createAuditLog({
      timestamp: new Date().toISOString(),
      userId: currentUser.userId,
      username: currentUser.username,
      action: 'UPDATE_USER',
      entityType: 'USER',
      entityId: updated.id,
      changes,
    });
    
    const { password: _, ...userWithoutPassword } = updated;
    return res.json(userWithoutPassword);
  });

  // Delete user (Admin only)
  app.delete("/api/users/:username", requireRole(['ADMIN']), async (req, res) => {
    const targetUser = await storage.getUserByUsername(req.params.username);
    if (!targetUser) {
      return res.status(404).json({ error: "User not found" });
    }
    
    // Prevent deleting self
    const currentUser = (req as any).user;
    if (targetUser.username === currentUser.username) {
      return res.status(400).json({ error: "Cannot delete your own account" });
    }
    
    const deleted = await storage.deleteUser(req.params.username);
    if (!deleted) {
      return res.status(404).json({ error: "User not found" });
    }
    
    // Log the action
    await storage.createAuditLog({
      timestamp: new Date().toISOString(),
      userId: currentUser.userId,
      username: currentUser.username,
      action: 'DELETE_USER',
      entityType: 'USER',
      entityId: targetUser.id,
      changes: { username: { old: targetUser.username, new: null } },
    });
    
    return res.json({ success: true });
  });

  // Reset user password (Admin only)
  app.patch("/api/users/:username/reset-password", requireRole(['ADMIN']), async (req, res) => {
    const result = passwordResetSchema.safeParse(req.body);
    
    if (!result.success) {
      return res.status(400).json({ error: "Invalid request", details: result.error.flatten() });
    }
    
    const targetUser = await storage.getUserByUsername(req.params.username);
    if (!targetUser) {
      return res.status(404).json({ error: "User not found" });
    }
    
    const updated = await storage.resetUserPassword(req.params.username, result.data.newPassword);
    if (!updated) {
      return res.status(404).json({ error: "User not found" });
    }
    
    // Log the action (don't log actual passwords)
    const currentUser = (req as any).user;
    await storage.createAuditLog({
      timestamp: new Date().toISOString(),
      userId: currentUser.userId,
      username: currentUser.username,
      action: 'RESET_PASSWORD',
      entityType: 'USER',
      entityId: targetUser.id,
      changes: { password: { old: '[redacted]', new: '[redacted]' } },
    });
    
    return res.json({ success: true });
  });
  
  // Pond routes (with caching)
  app.get("/api/ponds", async (req, res) => {
    let ponds = cache.get(CACHE_KEYS.PONDS);
    if (!ponds) {
      ponds = await storage.getPonds();
      cache.set(CACHE_KEYS.PONDS, ponds, CACHE_TTL.PONDS);
    }
    return res.json(ponds);
  });
  
  app.get("/api/ponds/:pondId", async (req, res) => {
    const pond = await storage.getPond(req.params.pondId);
    if (!pond) {
      return res.status(404).json({ error: "Pond not found" });
    }
    return res.json(pond);
  });
  
  app.post("/api/ponds", async (req, res) => {
    // Role check: Only Admin and Manager can create ponds
    const user = (req as any).user;
    if (!user || (user.role !== 'ADMIN' && user.role !== 'MANAGER')) {
      return res.status(403).json({ error: "Unauthorized: Only Admin or Manager can create ponds" });
    }
    
    const result = pondCreateSchema.safeParse(req.body);
    
    if (!result.success) {
      return res.status(400).json({ error: "Invalid request", details: result.error.flatten() });
    }
    
    // Check if pond already exists
    const existingPond = await storage.getPond(result.data.pondId);
    if (existingPond) {
      return res.status(409).json({ error: "Pond already exists" });
    }
    
    const pond = await storage.createPond(result.data);
    cache.invalidate(CACHE_KEYS.PONDS);
    return res.status(201).json(pond);
  });
  
  app.patch("/api/ponds/:pondId", async (req, res) => {
    // Role check: Only Admin and Manager can update ponds
    const user = (req as any).user;
    if (!user || (user.role !== 'ADMIN' && user.role !== 'MANAGER')) {
      return res.status(403).json({ error: "Unauthorized: Only Admin or Manager can update ponds" });
    }
    
    const result = pondUpdateSchema.safeParse(req.body);
    
    if (!result.success) {
      return res.status(400).json({ error: "Invalid request", details: result.error.flatten() });
    }
    
    // If changing pondId, check new ID doesn't exist
    if (result.data.pondId && result.data.pondId !== req.params.pondId) {
      const existingPond = await storage.getPond(result.data.pondId);
      if (existingPond) {
        return res.status(409).json({ error: "Pond ID already exists" });
      }
    }
    
    const updated = await storage.updatePond(req.params.pondId, result.data);
    if (!updated) {
      return res.status(404).json({ error: "Pond not found" });
    }
    cache.invalidate(CACHE_KEYS.PONDS);
    return res.json(updated);
  });
  
  // Sensor routes
  app.get("/api/sensors", async (req, res) => {
    const readings = await storage.getSensorReadings();
    return res.json(readings);
  });
  
  app.get("/api/sensors/:pondId", async (req, res) => {
    const reading = await storage.getSensorReading(req.params.pondId);
    if (!reading) {
      return res.status(404).json({ error: "Sensor reading not found" });
    }
    return res.json(reading);
  });
  
  // Daily Report routes
  app.get("/api/reports", async (req, res) => {
    const pondId = req.query.pondId as string | undefined;
    
    if (pondId) {
      const reports = await storage.getDailyReportsByPond(pondId);
      return res.json(reports);
    }
    
    const reports = await storage.getDailyReports();
    return res.json(reports);
  });
  
  app.post("/api/reports", async (req, res) => {
    const result = dailyReportSchema.safeParse(req.body);
    
    if (!result.success) {
      return res.status(400).json({ error: "Invalid request", details: result.error.flatten() });
    }
    
    const reportData = result.data;
    const user = (req as any).user;
    
    const report = await storage.createDailyReport({
      ...reportData,
      healthStatus: reportData.healthStatus || 'GOOD',
      salinity: reportData.salinity,
      turbidity: reportData.turbidity,
      no2MgL: reportData.no2MgL,
      nh3MgL: reportData.nh3MgL,
      calciumMgL: reportData.calciumMgL,
      magnesiumMgL: reportData.magnesiumMgL,
      potassiumMgL: reportData.potassiumMgL,
      alkalinityMgL: reportData.alkalinityMgL,
      waterChangePercent: reportData.waterChangePercent,
      harvestedAmountKg: reportData.harvestedAmountKg,
      observations: reportData.observations,
      treatments: (reportData.treatments || []).map((t, i) => ({
        id: `treat-${Date.now()}-${i}`,
        typeKey: t.typeKey,
        typeName: t.typeKey,
        dosage: t.dosage,
        unit: t.unit,
        notes: t.notes,
      })),
      supplements: (reportData.supplements || []).map((s, i) => ({
        id: `supp-${Date.now()}-${i}`,
        typeKey: s.typeKey,
        typeName: s.typeKey,
        dosage: s.dosage,
        unit: s.unit,
        notes: s.notes,
      })),
      diagnoses: (reportData.diagnoses || []).map((d) => ({
        typeKey: d.typeKey,
        typeName: d.typeKey,
        severity: d.severity,
        notes: d.notes,
      })),
      attachments: reportData.attachments || [],
      submittedBy: user?.username || 'system',
      submittedAt: new Date().toISOString(),
    });

    if (reportData.feedTypeCodes && reportData.feedTypeCodes.length > 0) {
      const feedTypes = await storage.createDailyReportFeedTypes(report.id, reportData.feedTypeCodes);
      report.feedTypes = feedTypes;
    }

    if (reportData.pcrResults && reportData.pcrResults.length > 0) {
      const pcrResults = [];
      for (const pcr of reportData.pcrResults) {
        const pcrResult = await storage.createPcrResult({
          dailyReportId: report.id,
          pondId: reportData.pondId,
          sampleDate: reportData.date,
          diseaseCode: pcr.diseaseCode,
          result: pcr.result,
          labName: pcr.labName,
          notes: pcr.notes,
        });
        pcrResults.push(pcrResult);
      }
      report.pcrResults = pcrResults;
    }
    
    await storage.createAuditLog({
      timestamp: new Date().toISOString(),
      userId: user?.userId || 'system',
      username: user?.username || 'system',
      action: 'CREATE',
      entityType: 'DailyReport',
      entityId: report.id,
      changes: { report: { old: null, new: report } },
    });
    
    return res.status(201).json(report);
  });
  
  app.post("/api/reports/bulk", async (req, res) => {
    const result = bulkReportSchema.safeParse(req.body);
    
    if (!result.success) {
      return res.status(400).json({ error: "Invalid request", details: result.error.flatten() });
    }
    
    const { date, reports, submittedBy, idempotencyKey } = result.data;
    const user = (req as any).user;
    const createdReports = [];
    
    for (const reportData of reports) {
      const report = await storage.createDailyReport({
        ...reportData,
        date,
        treatments: [],
        supplements: [],
        diagnoses: [],
        healthStatus: 'GOOD' as const,
        submittedBy: user?.username || submittedBy || 'system',
        submittedAt: new Date().toISOString(),
      });
      createdReports.push(report);
    }
    
    // Create audit log for bulk operation
    await storage.createAuditLog({
      timestamp: new Date().toISOString(),
      userId: user?.userId || 'system',
      username: user?.username || submittedBy || 'system',
      action: 'CREATE',
      entityType: 'BulkReport',
      entityId: idempotencyKey || `bulk-${Date.now()}`,
      changes: { count: { old: null, new: createdReports.length } },
    });
    
    return res.status(201).json(createdReports);
  });
  
  // Pond Transfer routes
  app.get("/api/transfers", async (req, res) => {
    const transfers = await storage.getPondTransfers();
    return res.json(transfers);
  });
  
  app.post("/api/transfers", async (req, res) => {
    const result = pondTransferSchema.safeParse(req.body);
    
    if (!result.success) {
      return res.status(400).json({ error: "Invalid request", details: result.error.flatten() });
    }
    
    const { sourcePondId, destinationPondId, biomassKg, mortalityKg, notes } = result.data;
    
    if (sourcePondId === destinationPondId) {
      return res.status(400).json({ error: "Source and destination must be different" });
    }
    
    const user = (req as any).user;
    
    const transfer = await storage.createPondTransfer({
      sourcePondId,
      destinationPondId,
      biomassKg,
      mortalityKg: mortalityKg || 0,
      notes: notes || '',
      transferredBy: user?.username || 'system',
      transferredAt: new Date().toISOString(),
    });
    
    // Create audit log
    await storage.createAuditLog({
      timestamp: new Date().toISOString(),
      userId: user?.userId || 'system',
      username: user?.username || 'system',
      action: 'CREATE',
      entityType: 'PondTransfer',
      entityId: transfer.id,
      changes: {
        sourcePondId: { old: null, new: sourcePondId },
        destinationPondId: { old: null, new: destinationPondId },
        biomassKg: { old: null, new: biomassKg },
      },
    });
    
    return res.status(201).json(transfer);
  });
  
  // Harvest routes
  app.get("/api/harvests", async (req, res) => {
    const harvests = await storage.getHarvests();
    return res.json(harvests);
  });

  app.get("/api/harvests/:pondId", async (req, res) => {
    const harvests = await storage.getHarvestsByPond(req.params.pondId);
    return res.json(harvests);
  });
  
  app.post("/api/harvests", async (req, res) => {
    const result = harvestSchema.safeParse(req.body);
    
    if (!result.success) {
      return res.status(400).json({ error: "Invalid request", details: result.error.flatten() });
    }
    
    const { pondId, harvestType, methodType, amountKg, mortalityKg, shrimpSizeG, notes, dateRangeType } = result.data;
    const user = (req as any).user;
    
    // Calculate date range based on dateRangeType
    const endDate = new Date().toISOString().split('T')[0];
    let startDate: string;
    
    if (dateRangeType === 'PAST_30_DAYS') {
      const d = new Date();
      d.setDate(d.getDate() - 30);
      startDate = d.toISOString().split('T')[0];
    } else if (dateRangeType === 'PAST_90_DAYS') {
      const d = new Date();
      d.setDate(d.getDate() - 90);
      startDate = d.toISOString().split('T')[0];
    } else {
      // SINCE_LAST_HARVEST - find last harvest for this pond
      const harvests = await storage.getHarvestsByPond(pondId);
      if (harvests.length > 0) {
        const lastHarvest = harvests.sort((a, b) => 
          new Date(b.harvestedAt).getTime() - new Date(a.harvestedAt).getTime()
        )[0];
        startDate = new Date(lastHarvest.harvestedAt).toISOString().split('T')[0];
      } else {
        // No previous harvest, default to 90 days ago
        const d = new Date();
        d.setDate(d.getDate() - 90);
        startDate = d.toISOString().split('T')[0];
      }
    }
    
    // Get reports for the date range to calculate aggregated data
    const reports = await storage.getDailyReportsByPond(pondId);
    const reportsInRange = reports.filter(r => r.date >= startDate && r.date <= endDate);
    
    // Calculate aggregated data
    let totalFeedKg = 0;
    let totalMortalityKg = 0;
    const mediaUrls: Array<{ url: string; type: string; date: string }> = [];
    
    reportsInRange.forEach(report => {
      totalFeedKg += report.foodAmount || 0;
      totalMortalityKg += report.mortalityKg || 0;
      
      // Collect media from attachments
      if (report.attachments && Array.isArray(report.attachments)) {
        report.attachments.forEach((attachment: any) => {
          if (attachment.url) {
            mediaUrls.push({
              url: attachment.url,
              type: attachment.type || 'image',
              date: report.date,
            });
          }
        });
      }
    });
    
    // Get water quality from latest report
    const latestReport = reportsInRange.sort((a, b) => b.date.localeCompare(a.date))[0];
    
    // Get pond info for shrimp type
    const pond = await storage.getPond(pondId);
    
    // Generate public ID for sharing
    const publicId = `${pondId}-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 8)}`;
    
    const harvest = await storage.createHarvest({
      pondId,
      harvestType,
      methodType,
      amountKg,
      mortalityKg: mortalityKg || 0,
      notes: notes || undefined,
      harvestedBy: user?.username || 'system',
      harvestedAt: new Date().toISOString(),
      startDate,
      endDate,
      dateRangeType,
      totalFeedKg,
      totalMortalityKg,
      biomassKg: amountKg, // Use harvested amount as biomass
      shrimpTypeKey: pond?.currentShrimpTypeKey || undefined,
      shrimpSizeG: shrimpSizeG || undefined,
      dissolvedOxygen: latestReport?.dissolvedOxygen || undefined,
      temperature: latestReport?.temperature || undefined,
      pH: latestReport?.pH || undefined,
      mediaUrls,
      publicId,
    });
    
    // Create audit log
    await storage.createAuditLog({
      timestamp: new Date().toISOString(),
      userId: user?.userId || 'system',
      username: user?.username || 'system',
      action: 'CREATE',
      entityType: 'Harvest',
      entityId: harvest.id,
      changes: {
        pondId: { old: null, new: pondId },
        harvestType: { old: null, new: harvestType },
        amountKg: { old: null, new: amountKg },
      },
    });
    
    return res.status(201).json(harvest);
  });
  
  // Alert routes
  app.get("/api/alerts", async (req, res) => {
    const alerts = await storage.getAlerts();
    return res.json(alerts);
  });
  
  app.patch("/api/alerts/:alertId", async (req, res) => {
    const result = alertStatusUpdateSchema.safeParse(req.body);
    
    if (!result.success) {
      return res.status(400).json({ error: "Invalid request", details: result.error.flatten() });
    }
    
    const { status, resolvedAt } = result.data;
    const updated = await storage.updateAlertStatus(req.params.alertId, status, resolvedAt);
    if (!updated) {
      return res.status(404).json({ error: "Alert not found" });
    }
    return res.json(updated);
  });
  
  app.post("/api/data-verification/run", async (req, res) => {
    try {
      const { runDataVerification } = await import('./services/dataVerificationService');
      const result = await runDataVerification(storage);
      return res.json(result);
    } catch (error: any) {
      console.error('Data verification error:', error);
      return res.status(500).json({ error: 'Data verification failed', message: error.message });
    }
  });

  // Alert Rule routes
  app.get("/api/alert-rules", async (req, res) => {
    const rules = await storage.getAlertRules();
    return res.json(rules);
  });
  
  app.post("/api/alert-rules", async (req, res) => {
    const result = alertRuleSchema.safeParse(req.body);
    
    if (!result.success) {
      return res.status(400).json({ error: "Invalid request", details: result.error.flatten() });
    }
    
    const rule = await storage.createAlertRule({
      ...result.data,
      isActive: true,
    });
    
    return res.status(201).json(rule);
  });
  
  app.patch("/api/alert-rules/:ruleId", async (req, res) => {
    const result = alertRuleUpdateSchema.safeParse(req.body);
    
    if (!result.success) {
      return res.status(400).json({ error: "Invalid request", details: result.error.flatten() });
    }
    
    const updated = await storage.updateAlertRule(req.params.ruleId, result.data);
    if (!updated) {
      return res.status(404).json({ error: "Alert rule not found" });
    }
    return res.json(updated);
  });
  
  app.delete("/api/alert-rules/:ruleId", async (req, res) => {
    const deleted = await storage.deleteAlertRule(req.params.ruleId);
    if (!deleted) {
      return res.status(404).json({ error: "Alert rule not found" });
    }
    return res.json({ success: true });
  });
  
  // Diagnosis routes
  app.get("/api/diagnoses", async (req, res) => {
    const pondId = req.query.pondId as string | undefined;
    
    if (pondId) {
      const diagnoses = await storage.getDiagnosesByPond(pondId);
      return res.json(diagnoses);
    }
    
    const diagnoses = await storage.getDiagnoses();
    return res.json(diagnoses);
  });
  
  // Catalog routes (with caching)
  app.get("/api/catalogs/shrimp-types", async (req, res) => {
    let types = cache.get(CACHE_KEYS.SHRIMP_TYPES);
    if (!types) {
      types = await storage.getShrimpTypes();
      cache.set(CACHE_KEYS.SHRIMP_TYPES, types, CACHE_TTL.CATALOGS);
    }
    return res.json(types);
  });
  
  app.get("/api/catalogs/feed-types", async (req, res) => {
    let types = cache.get(CACHE_KEYS.FEED_TYPES);
    if (!types) {
      types = await storage.getFeedTypes();
      cache.set(CACHE_KEYS.FEED_TYPES, types, CACHE_TTL.CATALOGS);
    }
    return res.json(types);
  });
  
  app.get("/api/catalogs/treatment-types", async (req, res) => {
    let types = cache.get(CACHE_KEYS.TREATMENT_TYPES);
    if (!types) {
      types = await storage.getTreatmentTypes();
      cache.set(CACHE_KEYS.TREATMENT_TYPES, types, CACHE_TTL.CATALOGS);
    }
    return res.json(types);
  });
  
  app.get("/api/catalogs/supplement-types", async (req, res) => {
    let types = cache.get(CACHE_KEYS.SUPPLEMENT_TYPES);
    if (!types) {
      types = await storage.getSupplementTypes();
      cache.set(CACHE_KEYS.SUPPLEMENT_TYPES, types, CACHE_TTL.CATALOGS);
    }
    return res.json(types);
  });
  
  app.get("/api/catalogs/diagnosis-types", async (req, res) => {
    let types = cache.get(CACHE_KEYS.DIAGNOSIS_TYPES);
    if (!types) {
      types = await storage.getDiagnosisTypes();
      cache.set(CACHE_KEYS.DIAGNOSIS_TYPES, types, CACHE_TTL.CATALOGS);
    }
    return res.json(types);
  });

  app.post("/api/catalogs/shrimp-types", requireRole(['ADMIN', 'MANAGER']), async (req, res) => {
    try {
      const { key, nameEn, nameVi, description } = req.body;
      if (!key || !nameEn || !nameVi) return res.status(400).json({ error: "Missing required fields" });
      const existing = await storage.getShrimpTypes();
      if (existing.find(t => t.key === key)) return res.status(409).json({ error: "Key already exists" });
      const created = await storage.createShrimpType({ key, nameEn, nameVi, description: description || '' });
      cache.invalidate(CACHE_KEYS.SHRIMP_TYPES);
      return res.status(201).json(created);
    } catch (err: any) { return res.status(500).json({ error: "Internal server error" }); }
  });
  app.patch("/api/catalogs/shrimp-types/:key", requireRole(['ADMIN', 'MANAGER']), async (req, res) => {
    try {
      const { nameEn, nameVi, description } = req.body;
      const updates: Record<string, string> = {};
      if (typeof nameEn === 'string') updates.nameEn = nameEn;
      if (typeof nameVi === 'string') updates.nameVi = nameVi;
      if (typeof description === 'string') updates.description = description;
      const updated = await storage.updateShrimpType(req.params.key, updates);
      if (!updated) return res.status(404).json({ error: "Not found" });
      cache.invalidate(CACHE_KEYS.SHRIMP_TYPES);
      return res.json(updated);
    } catch (err: any) { return res.status(500).json({ error: "Internal server error" }); }
  });
  app.delete("/api/catalogs/shrimp-types/:key", requireRole(['ADMIN', 'MANAGER']), async (req, res) => {
    try {
      const deleted = await storage.deleteShrimpType(req.params.key);
      if (!deleted) return res.status(404).json({ error: "Not found" });
      cache.invalidate(CACHE_KEYS.SHRIMP_TYPES);
      return res.json({ success: true });
    } catch (err: any) { return res.status(500).json({ error: "Internal server error" }); }
  });

  app.post("/api/catalogs/feed-types", requireRole(['ADMIN', 'MANAGER']), async (req, res) => {
    try {
      const { key, nameEn, nameVi, protein, description } = req.body;
      if (!key || !nameEn || !nameVi) return res.status(400).json({ error: "Missing required fields" });
      const existing = await storage.getFeedTypes();
      if (existing.find(t => t.key === key)) return res.status(409).json({ error: "Key already exists" });
      const created = await storage.createFeedType({ key, nameEn, nameVi, protein: protein || 0, description: description || '' });
      cache.invalidate(CACHE_KEYS.FEED_TYPES);
      return res.status(201).json(created);
    } catch (err: any) { return res.status(500).json({ error: "Internal server error" }); }
  });
  app.patch("/api/catalogs/feed-types/:key", requireRole(['ADMIN', 'MANAGER']), async (req, res) => {
    try {
      const { nameEn, nameVi, protein, description } = req.body;
      const updates: Record<string, unknown> = {};
      if (typeof nameEn === 'string') updates.nameEn = nameEn;
      if (typeof nameVi === 'string') updates.nameVi = nameVi;
      if (typeof description === 'string') updates.description = description;
      if (protein !== undefined) updates.protein = parseInt(protein) || 0;
      const updated = await storage.updateFeedType(req.params.key, updates);
      if (!updated) return res.status(404).json({ error: "Not found" });
      cache.invalidate(CACHE_KEYS.FEED_TYPES);
      return res.json(updated);
    } catch (err: any) { return res.status(500).json({ error: "Internal server error" }); }
  });
  app.delete("/api/catalogs/feed-types/:key", requireRole(['ADMIN', 'MANAGER']), async (req, res) => {
    try {
      const deleted = await storage.deleteFeedType(req.params.key);
      if (!deleted) return res.status(404).json({ error: "Not found" });
      cache.invalidate(CACHE_KEYS.FEED_TYPES);
      return res.json({ success: true });
    } catch (err: any) { return res.status(500).json({ error: "Internal server error" }); }
  });

  app.post("/api/catalogs/treatment-types", requireRole(['ADMIN', 'MANAGER']), async (req, res) => {
    try {
      const { key, nameEn, nameVi, category, description } = req.body;
      if (!key || !nameEn || !nameVi) return res.status(400).json({ error: "Missing required fields" });
      const existing = await storage.getTreatmentTypes();
      if (existing.find(t => t.key === key)) return res.status(409).json({ error: "Key already exists" });
      const created = await storage.createTreatmentType({ key, nameEn, nameVi, category: category || '', description: description || '' });
      cache.invalidate(CACHE_KEYS.TREATMENT_TYPES);
      return res.status(201).json(created);
    } catch (err: any) { return res.status(500).json({ error: "Internal server error" }); }
  });
  app.patch("/api/catalogs/treatment-types/:key", requireRole(['ADMIN', 'MANAGER']), async (req, res) => {
    try {
      const { nameEn, nameVi, category, description } = req.body;
      const updates: Record<string, string> = {};
      if (typeof nameEn === 'string') updates.nameEn = nameEn;
      if (typeof nameVi === 'string') updates.nameVi = nameVi;
      if (typeof category === 'string') updates.category = category;
      if (typeof description === 'string') updates.description = description;
      const updated = await storage.updateTreatmentType(req.params.key, updates);
      if (!updated) return res.status(404).json({ error: "Not found" });
      cache.invalidate(CACHE_KEYS.TREATMENT_TYPES);
      return res.json(updated);
    } catch (err: any) { return res.status(500).json({ error: "Internal server error" }); }
  });
  app.delete("/api/catalogs/treatment-types/:key", requireRole(['ADMIN', 'MANAGER']), async (req, res) => {
    try {
      const deleted = await storage.deleteTreatmentType(req.params.key);
      if (!deleted) return res.status(404).json({ error: "Not found" });
      cache.invalidate(CACHE_KEYS.TREATMENT_TYPES);
      return res.json({ success: true });
    } catch (err: any) { return res.status(500).json({ error: "Internal server error" }); }
  });

  app.post("/api/catalogs/supplement-types", requireRole(['ADMIN', 'MANAGER']), async (req, res) => {
    try {
      const { key, nameEn, nameVi, category, description } = req.body;
      if (!key || !nameEn || !nameVi) return res.status(400).json({ error: "Missing required fields" });
      const existing = await storage.getSupplementTypes();
      if (existing.find(t => t.key === key)) return res.status(409).json({ error: "Key already exists" });
      const created = await storage.createSupplementType({ key, nameEn, nameVi, category: category || '', description: description || '' });
      cache.invalidate(CACHE_KEYS.SUPPLEMENT_TYPES);
      return res.status(201).json(created);
    } catch (err: any) { return res.status(500).json({ error: "Internal server error" }); }
  });
  app.patch("/api/catalogs/supplement-types/:key", requireRole(['ADMIN', 'MANAGER']), async (req, res) => {
    try {
      const { nameEn, nameVi, category, description } = req.body;
      const updates: Record<string, string> = {};
      if (typeof nameEn === 'string') updates.nameEn = nameEn;
      if (typeof nameVi === 'string') updates.nameVi = nameVi;
      if (typeof category === 'string') updates.category = category;
      if (typeof description === 'string') updates.description = description;
      const updated = await storage.updateSupplementType(req.params.key, updates);
      if (!updated) return res.status(404).json({ error: "Not found" });
      cache.invalidate(CACHE_KEYS.SUPPLEMENT_TYPES);
      return res.json(updated);
    } catch (err: any) { return res.status(500).json({ error: "Internal server error" }); }
  });
  app.delete("/api/catalogs/supplement-types/:key", requireRole(['ADMIN', 'MANAGER']), async (req, res) => {
    try {
      const deleted = await storage.deleteSupplementType(req.params.key);
      if (!deleted) return res.status(404).json({ error: "Not found" });
      cache.invalidate(CACHE_KEYS.SUPPLEMENT_TYPES);
      return res.json({ success: true });
    } catch (err: any) { return res.status(500).json({ error: "Internal server error" }); }
  });

  app.post("/api/catalogs/diagnosis-types", requireRole(['ADMIN', 'MANAGER']), async (req, res) => {
    try {
      const { key, nameEn, nameVi, symptoms, description } = req.body;
      if (!key || !nameEn || !nameVi) return res.status(400).json({ error: "Missing required fields" });
      const existing = await storage.getDiagnosisTypes();
      if (existing.find(t => t.key === key)) return res.status(409).json({ error: "Key already exists" });
      const created = await storage.createDiagnosisType({ key, nameEn, nameVi, symptoms: symptoms || '', description: description || '' });
      cache.invalidate(CACHE_KEYS.DIAGNOSIS_TYPES);
      return res.status(201).json(created);
    } catch (err: any) { return res.status(500).json({ error: "Internal server error" }); }
  });
  app.patch("/api/catalogs/diagnosis-types/:key", requireRole(['ADMIN', 'MANAGER']), async (req, res) => {
    try {
      const { nameEn, nameVi, symptoms, description } = req.body;
      const updates: Record<string, string> = {};
      if (typeof nameEn === 'string') updates.nameEn = nameEn;
      if (typeof nameVi === 'string') updates.nameVi = nameVi;
      if (typeof symptoms === 'string') updates.symptoms = symptoms;
      if (typeof description === 'string') updates.description = description;
      const updated = await storage.updateDiagnosisType(req.params.key, updates);
      if (!updated) return res.status(404).json({ error: "Not found" });
      cache.invalidate(CACHE_KEYS.DIAGNOSIS_TYPES);
      return res.json(updated);
    } catch (err: any) { return res.status(500).json({ error: "Internal server error" }); }
  });
  app.delete("/api/catalogs/diagnosis-types/:key", requireRole(['ADMIN', 'MANAGER']), async (req, res) => {
    try {
      const deleted = await storage.deleteDiagnosisType(req.params.key);
      if (!deleted) return res.status(404).json({ error: "Not found" });
      cache.invalidate(CACHE_KEYS.DIAGNOSIS_TYPES);
      return res.json({ success: true });
    } catch (err: any) { return res.status(500).json({ error: "Internal server error" }); }
  });

  app.get("/api/catalogs/harvest-summary-settings", async (req, res) => {
    let settings = cache.get(CACHE_KEYS.HARVEST_SETTINGS);
    if (!settings) {
      settings = await storage.getHarvestSummarySettings();
      cache.set(CACHE_KEYS.HARVEST_SETTINGS, settings, CACHE_TTL.SETTINGS);
    }
    return res.json(settings);
  });

  app.patch("/api/catalogs/harvest-summary-settings", requireRole(['ADMIN', 'MANAGER']), async (req, res) => {
    const settings = await storage.updateHarvestSummarySettings(req.body);
    cache.invalidate(CACHE_KEYS.HARVEST_SETTINGS);
    return res.json(settings);
  });
  
  // PCR Results routes
  app.get("/api/pcr-results/:pondId", async (req, res) => {
    const results = await storage.getPcrResultsByPond(req.params.pondId);
    return res.json(results);
  });

  app.get("/api/reports/:reportId/pcr-results", async (req, res) => {
    const results = await storage.getPcrResults(req.params.reportId);
    return res.json(results);
  });

  app.get("/api/reports/:reportId/feed-types", async (req, res) => {
    const feedTypes = await storage.getDailyReportFeedTypes(req.params.reportId);
    return res.json(feedTypes);
  });

  // Shrimp Statuses catalog routes
  app.get("/api/catalogs/shrimp-statuses", async (req, res) => {
    const statuses = await storage.getShrimpStatuses();
    return res.json(statuses);
  });

  app.post("/api/catalogs/shrimp-statuses", requireRole(['ADMIN', 'MANAGER']), async (req, res) => {
    const { code, displayNameEn, displayNameVi, active } = req.body;
    if (!code || !displayNameEn || !displayNameVi) {
      return res.status(400).json({ error: "code, displayNameEn, and displayNameVi are required" });
    }
    const status = await storage.createShrimpStatus({ code, displayNameEn, displayNameVi, active: active !== false });
    return res.status(201).json(status);
  });

  app.patch("/api/catalogs/shrimp-statuses/:code", requireRole(['ADMIN', 'MANAGER']), async (req, res) => {
    const allowedFields = ['displayNameEn', 'displayNameVi', 'active'];
    const updates: Record<string, unknown> = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    }
    const updated = await storage.updateShrimpStatus(req.params.code, updates);
    if (!updated) return res.status(404).json({ error: "Shrimp status not found" });
    return res.json(updated);
  });

  app.delete("/api/catalogs/shrimp-statuses/:code", requireRole(['ADMIN', 'MANAGER']), async (req, res) => {
    const deleted = await storage.deleteShrimpStatus(req.params.code);
    if (!deleted) return res.status(404).json({ error: "Shrimp status not found" });
    return res.json({ success: true });
  });

  // PCR Diseases catalog routes
  app.get("/api/catalogs/pcr-diseases", async (req, res) => {
    const diseases = await storage.getPcrDiseases();
    return res.json(diseases);
  });

  app.post("/api/catalogs/pcr-diseases", requireRole(['ADMIN', 'MANAGER']), async (req, res) => {
    const { diseaseCode, displayNameEn, displayNameVi, active } = req.body;
    if (!diseaseCode || !displayNameEn || !displayNameVi) {
      return res.status(400).json({ error: "diseaseCode, displayNameEn, and displayNameVi are required" });
    }
    const disease = await storage.createPcrDisease({ diseaseCode, displayNameEn, displayNameVi, active: active !== false });
    return res.status(201).json(disease);
  });

  app.patch("/api/catalogs/pcr-diseases/:diseaseCode", requireRole(['ADMIN', 'MANAGER']), async (req, res) => {
    const allowedFields = ['displayNameEn', 'displayNameVi', 'active'];
    const updates: Record<string, unknown> = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    }
    const updated = await storage.updatePcrDisease(req.params.diseaseCode, updates);
    if (!updated) return res.status(404).json({ error: "PCR disease not found" });
    return res.json(updated);
  });

  app.delete("/api/catalogs/pcr-diseases/:diseaseCode", requireRole(['ADMIN', 'MANAGER']), async (req, res) => {
    const deleted = await storage.deletePcrDisease(req.params.diseaseCode);
    if (!deleted) return res.status(404).json({ error: "PCR disease not found" });
    return res.json({ success: true });
  });

  // Feed Additives catalog routes
  app.get("/api/catalogs/feed-additives", async (req, res) => {
    const additives = await storage.getFeedAdditives();
    return res.json(additives);
  });

  app.post("/api/catalogs/feed-additives", requireRole(['ADMIN', 'MANAGER']), async (req, res) => {
    const { key, nameEn, nameVi, category, description } = req.body;
    if (!key || !nameEn || !nameVi || !category || !description) {
      return res.status(400).json({ error: "key, nameEn, nameVi, category, and description are required" });
    }
    const additive = await storage.createFeedAdditive({ key, nameEn, nameVi, category, description });
    return res.status(201).json(additive);
  });

  app.patch("/api/catalogs/feed-additives/:key", requireRole(['ADMIN', 'MANAGER']), async (req, res) => {
    const allowedFields = ['nameEn', 'nameVi', 'category', 'description'];
    const updates: Record<string, unknown> = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    }
    const updated = await storage.updateFeedAdditive(req.params.key, updates);
    if (!updated) return res.status(404).json({ error: "Feed additive not found" });
    return res.json(updated);
  });

  app.delete("/api/catalogs/feed-additives/:key", requireRole(['ADMIN', 'MANAGER']), async (req, res) => {
    const deleted = await storage.deleteFeedAdditive(req.params.key);
    if (!deleted) return res.status(404).json({ error: "Feed additive not found" });
    return res.json({ success: true });
  });

  // Audit Log routes
  app.get("/api/audit-logs", async (req, res) => {
    const logs = await storage.getAuditLogs();
    return res.json(logs);
  });

  // AI Chat routes
  app.post("/api/chat/conversations", async (req, res) => {
    const { title } = req.body;
    const conversation = {
      id: Date.now(),
      title: title || 'Farm Chat',
      createdAt: new Date().toISOString(),
    };
    return res.status(201).json(conversation);
  });

  app.post("/api/chat/message", async (req, res) => {
    const { message, language } = req.body;
    
    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    try {
      const OpenAI = (await import('openai')).default;
      const openai = new OpenAI({
        apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
        baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
      });

      // Get farm context
      const ponds = await storage.getPonds();
      const alerts = await storage.getAlerts();
      const dailyReports = await storage.getDailyReports();
      
      const langInstruction = language === 'vi' 
        ? 'Respond in Vietnamese (Tiếng Việt).' 
        : language === 'ko' 
          ? 'Respond in Korean (한국어).' 
          : 'Respond in English.';
      
      const farmContext = `
You are a helpful shrimp farm assistant. ${langInstruction}
Here's the current farm status:
- Total ponds: ${ponds.length}
- Good status ponds: ${ponds.filter(p => p.status === 'GOOD').length}
- Warning ponds: ${ponds.filter(p => p.status === 'WARNING').length}
- Bad status ponds: ${ponds.filter(p => p.status === 'BAD').length}
- Open alerts: ${alerts.filter(a => a.status === 'OPEN').length}
- Critical alerts: ${alerts.filter(a => a.severity === 'CRITICAL' && a.status === 'OPEN').length}
- Daily reports: ${dailyReports.length}

Recent alerts: ${alerts.slice(0, 5).map(a => `${a.pondId}: ${a.message} (${a.severity})`).join('; ')}

Respond helpfully about the farm status, water quality, growth metrics, or any other farm-related queries.`;

      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      const stream = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: farmContext },
          { role: 'user', content: message },
        ],
        stream: true,
        max_tokens: 1024,
      });

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content || '';
        if (content) {
          res.write(`data: ${JSON.stringify({ content })}\n\n`);
        }
      }

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (error) {
      console.error("Chat error:", error);
      if (!res.headersSent) {
        res.status(500).json({ error: "Failed to process message" });
      } else {
        res.write(`data: ${JSON.stringify({ error: "Failed to process message" })}\n\n`);
        res.end();
      }
    }
  });

  // Public harvest summary endpoint (no auth required)
  app.get("/api/public/harvest/:publicId", async (req, res) => {
    try {
      const { publicId } = req.params;
      const harvest = await storage.getHarvestByPublicId(publicId);
      
      if (!harvest) {
        return res.status(404).json({ error: "Harvest summary not found" });
      }
      
      // Get harvest summary settings
      const settings = await storage.getHarvestSummarySettings();
      
      // Get pond info for the harvest
      const pond = await storage.getPond(harvest.pondId);
      
      // Get shrimp type info if available
      let shrimpTypeName = harvest.shrimpTypeKey || 'Unknown';
      if (harvest.shrimpTypeKey) {
        const shrimpTypes = await storage.getShrimpTypes();
        const shrimpType = shrimpTypes.find(st => st.key === harvest.shrimpTypeKey);
        if (shrimpType) {
          shrimpTypeName = shrimpType.nameEn;
        }
      }
      
      // Filter media by type and limit counts based on settings
      const photos = (harvest.mediaUrls || [])
        .filter(m => m.type === 'image')
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, settings.maxPhotos);
      
      const videos = (harvest.mediaUrls || [])
        .filter(m => m.type === 'video')
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, settings.maxVideos);
      
      return res.json({
        harvest: {
          ...harvest,
          pondName: pond?.pondId || harvest.pondId,
          shrimpTypeName,
        },
        pondInfo: {
          geneticLine: pond?.geneticLine,
          hatchery: pond?.hatchery,
          postLarvaStage: pond?.postLarvaStage,
          postLarvaAge: pond?.postLarvaAge,
          farmSource: pond?.farmSource,
          harvestCategory: pond?.harvestCategory,
          pondMediaUrls: pond?.mediaUrls,
        },
        media: {
          photos,
          videos,
          photoCount: settings.maxPhotos,
          videoCount: settings.maxVideos,
        },
        settings: {
          showTotalFeed: settings.showTotalFeed,
          showTotalMortality: settings.showTotalMortality,
          showBiomass: settings.showBiomass,
          showWaterQuality: settings.showWaterQuality,
          showShrimpType: settings.showShrimpType,
          showHarvestMethod: settings.showHarvestMethod,
          showDateRange: settings.showDateRange,
          showNotes: settings.showNotes,
          mediaQuality: settings.mediaQuality,
        },
      });
    } catch (error) {
      console.error("Error fetching public harvest:", error);
      return res.status(500).json({ error: "Failed to fetch harvest summary" });
    }
  });

  app.post("/api/admin/import-excel", async (req: Request, res: Response) => {
    const user = (req as any).user;
    if (!user || user.role !== 'ADMIN') {
      return res.status(403).json({ error: "Admin access required" });
    }

    const { mode = 'dry-run' } = req.body;
    if (mode !== 'dry-run' && mode !== 'apply') {
      return res.status(400).json({ error: "Mode must be 'dry-run' or 'apply'" });
    }

    try {
      const fs = await import('fs');
      const path = await import('path');
      const { parseAllFiles } = await import('./services/shrimpImportService');

      const importDir = 'imports/shrimp';
      if (!fs.existsSync(importDir)) {
        return res.status(404).json({ error: "Import directory not found" });
      }

      const files = fs.readdirSync(importDir)
        .filter((f: string) => f.endsWith('.xlsx') && !f.startsWith('~') && !f.startsWith('farm_bl'))
        .map((f: string) => path.join(importDir, f));

      const seen = new Map<string, string>();
      const deduped: string[] = [];
      for (const f of files) {
        const base = path.basename(f).replace(/_\d{13}\.xlsx$/, '');
        if (seen.has(base)) {
          const existing = seen.get(base)!;
          if (f > existing) {
            deduped[deduped.indexOf(existing)] = f;
            seen.set(base, f);
          }
        } else {
          seen.set(base, f);
          deduped.push(f);
        }
      }

      const { ponds, summary } = parseAllFiles(deduped);

      const summaryData = {
        totalFiles: summary.totalFiles,
        totalSheets: summary.totalSheets,
        totalPonds: summary.totalPonds,
        totalRowsWithData: summary.totalRowsWithData,
        pondSummaries: summary.pondSummaries,
        unknownStatuses: Array.from(summary.unknownStatuses),
        unknownFeedTypes: Array.from(summary.unknownFeedTypes),
        allFeedTypes: Array.from(summary.allFeedTypes),
        warnings: summary.warnings,
        errors: summary.errors,
      };

      if (mode === 'dry-run') {
        return res.json({ mode: 'dry-run', summary: summaryData });
      }

      const { applyImport } = await import('../scripts/import_shrimp_apply');
      const result = await applyImport(ponds);

      return res.json({
        mode: 'apply',
        result: {
          pondsCreated: result.totalPondsCreated,
          reportsCreated: result.totalReportsCreated,
          reportsUpdated: result.totalReportsUpdated,
          reportsSkipped: result.totalReportsSkipped,
          conflicts: result.conflicts.length,
        },
        summary: summaryData,
      });
    } catch (error: any) {
      console.error("Import error:", error);
      return res.status(500).json({ error: error.message });
    }
  });

  return httpServer;
}
