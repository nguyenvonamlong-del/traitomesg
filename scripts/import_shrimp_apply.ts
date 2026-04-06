import { randomUUID } from 'crypto';
import {
  buildTreatments,
  buildSupplements,
  type PondInfo,
  type ParsedRow,
  type ImportLogEntry,
  type ImportResult,
} from '../server/services/shrimpImportService';
import { parseTransferNote } from '../server/services/shrimpNormalizationService';
import { db } from '../server/db';
import {
  pondsTable,
  dailyReportsTable,
  dailyReportFeedTypesTable,
  pondTransfersTable,
  importLogsTable,
} from '../shared/schema';
import { eq, and } from 'drizzle-orm';

export async function applyImport(ponds: PondInfo[]): Promise<ImportResult> {
  const logs: ImportLogEntry[] = [];
  const conflicts: ImportLogEntry[] = [];
  let pondsCreated = 0;
  let reportsCreated = 0;
  let reportsUpdated = 0;
  let reportsSkipped = 0;
  let feedTypeLinks = 0;
  let transfersCreated = 0;

  for (const pondInfo of ponds) {
    const existing = await db.select().from(pondsTable).where(eq(pondsTable.pondId, pondInfo.pondId));
    if (existing.length === 0) {
      await db.insert(pondsTable).values({
        pondId: pondInfo.pondId,
        groupZone: pondInfo.zone,
        currentShrimpTypeKey: pondInfo.shrimpBreed || 'vannamei',
        shrimpType: pondInfo.shrimpBreed || 'vannamei',
        status: 'ACTIVE',
        sizeM2: pondInfo.zone === 'F' ? 50 : pondInfo.zone === 'D' ? 500 : 1000,
        depthM: pondInfo.zone === 'F' ? 1.0 : 1.5,
        isActive: true,
        stockingCount: pondInfo.stockingQty > 0 ? pondInfo.stockingQty : null,
        isOriginalStock: !(pondInfo.sourcePonds && pondInfo.sourcePonds.length > 0),
      });
      pondsCreated++;
      console.log(`  Created pond ${pondInfo.pondId} (zone ${pondInfo.zone})`);
    }

    if (pondInfo.sourcePonds && pondInfo.sourcePonds.length > 0) {
      for (const src of pondInfo.sourcePonds) {
        try {
          await db.insert(pondTransfersTable).values({
            id: `transfer-${randomUUID()}`,
            sourcePondId: src,
            destinationPondId: pondInfo.pondId,
            biomassKg: 0,
            mortalityKg: 0,
            notes: `Excel import: Transfer from ${src} to ${pondInfo.pondId} on ${pondInfo.stockingDate}. Qty: ${pondInfo.stockingQty}`,
            transferredBy: 'excel-import',
            transferredAt: new Date(pondInfo.stockingDate),
          });
          transfersCreated++;
        } catch (err: any) {
          console.log(`  Transfer record ${src}->${pondInfo.pondId} error: ${err.message}`);
        }
      }
    }

    const existingReports = await db.select().from(dailyReportsTable)
      .where(eq(dailyReportsTable.pondId, pondInfo.pondId));
    const existingByDate = new Map(existingReports.map(r => [r.date, r]));

    for (const row of pondInfo.rows) {
      const existingReport = existingByDate.get(row.date);

      if (existingReport) {
        const updateFields: any = {};
        const conflictDetails: string[] = [];

        updateFields.doc = row.docCorrected;
        if (row.docCorrected !== existingReport.doc) {
          conflictDetails.push(`doc: ${existingReport.doc}->${row.docCorrected}`);
        }

        updateFields.foodAmount = row.feedKg;
        if (row.feedKg !== existingReport.foodAmount) {
          conflictDetails.push(`feed: ${existingReport.foodAmount}->${row.feedKg}`);
        }

        if (row.feedTypeCodes.length > 0) {
          updateFields.feedTypeKey = row.feedTypeCodes[0];
        }
        if (row.sizeG !== null) updateFields.sizeG = row.sizeG;
        if (row.healthStatusRaw) {
          updateFields.healthStatus = row.healthStatusCode;
        }
        if (row.harvestYieldKg !== null) updateFields.harvestedAmountKg = row.harvestYieldKg;
        if (row.no2 !== null) updateFields.no2MgL = row.no2;
        if (row.nh3 !== null) updateFields.nh3MgL = row.nh3;
        if (row.ph !== null) updateFields.pH = row.ph;
        if (row.salinity !== null) updateFields.salinity = row.salinity;
        if (row.calcium !== null) updateFields.calciumMgL = row.calcium;
        if (row.magnesium !== null) updateFields.magnesiumMgL = row.magnesium;
        if (row.potassium !== null) updateFields.potassiumMgL = row.potassium;
        if (row.alkalinity !== null) updateFields.alkalinityMgL = row.alkalinity;
        if (row.waterChangePercent !== null) updateFields.waterChangePercent = row.waterChangePercent;
        if (row.notes) updateFields.observations = row.notes;

        const newTreatments = buildTreatments(row);
        if (newTreatments.length > 0) {
          const existingTreatments = Array.isArray(existingReport.treatments) ? existingReport.treatments : [];
          const existingKeys = new Set((existingTreatments as any[]).map(t => t.typeKey));
          const toAdd = newTreatments.filter(t => !existingKeys.has(t.typeKey));
          if (toAdd.length > 0) {
            updateFields.treatments = [...(existingTreatments as any[]), ...toAdd];
          }
        }

        const newSupplements = buildSupplements(row);
        if (newSupplements.length > 0) {
          const existingSupplements = Array.isArray(existingReport.supplements) ? existingReport.supplements : [];
          const existingKeys = new Set((existingSupplements as any[]).map(s => s.typeKey));
          const toAdd = newSupplements.filter(s => !existingKeys.has(s.typeKey));
          if (toAdd.length > 0) {
            updateFields.supplements = [...(existingSupplements as any[]), ...toAdd];
          }
        }

        await db.update(dailyReportsTable).set(updateFields)
          .where(eq(dailyReportsTable.id, existingReport.id));
        reportsUpdated++;

        if (conflictDetails.length > 0) {
          conflicts.push({
            fileName: row.fileName, sheetName: row.sheetName,
            pondId: row.pondId, rowNumber: row.rowNumber,
            status: 'conflict',
            reason: `Updated with conflicts: ${conflictDetails.join('; ')}`,
            dailyReportId: existingReport.id,
          });
        }

        logs.push({
          fileName: row.fileName, sheetName: row.sheetName,
          pondId: row.pondId, rowNumber: row.rowNumber,
          status: conflictDetails.length > 0 ? 'conflict' : 'updated',
          reason: conflictDetails.length > 0 ? `Conflicts: ${conflictDetails.join('; ')}` : 'Updated from Excel',
          dailyReportId: existingReport.id,
        });

        if (row.feedTypeCodes.length > 0) {
          await db.delete(dailyReportFeedTypesTable)
            .where(eq(dailyReportFeedTypesTable.dailyReportId, existingReport.id));
          for (const code of row.feedTypeCodes) {
            await db.insert(dailyReportFeedTypesTable).values({
              id: `drft-${randomUUID()}`,
              dailyReportId: existingReport.id,
              feedTypeCode: code,
            });
            feedTypeLinks++;
          }
        }
        continue;
      }

      const reportId = `report-${randomUUID()}`;
      const treatments = buildTreatments(row);
      const supplements = buildSupplements(row);

      await db.insert(dailyReportsTable).values({
        id: reportId,
        pondId: row.pondId,
        date: row.date,
        doc: row.docCorrected,
        sizeG: row.sizeG || 0,
        adgGPerDay: 0,
        foodAmount: row.feedKg,
        numberOfFeed: 4,
        feedTypeKey: row.feedTypeCodes[0] || '',
        healthStatus: row.healthStatusCode,
        mortalityKg: 0,
        harvestedAmountKg: row.harvestYieldKg || 0,
        dissolvedOxygen: 0,
        temperature: 0,
        pH: row.ph || 0,
        salinity: row.salinity,
        turbidity: null,
        no2MgL: row.no2,
        nh3MgL: row.nh3,
        calciumMgL: row.calcium,
        magnesiumMgL: row.magnesium,
        potassiumMgL: row.potassium,
        alkalinityMgL: row.alkalinity,
        waterChangePercent: row.waterChangePercent,
        observations: row.notes || null,
        treatments,
        supplements,
        diagnoses: [],
        attachments: [],
        submittedBy: 'excel-import',
        submittedAt: new Date(),
      });

      if (row.feedTypeCodes.length > 0) {
        for (const code of row.feedTypeCodes) {
          await db.insert(dailyReportFeedTypesTable).values({
            id: `drft-${randomUUID()}`,
            dailyReportId: reportId,
            feedTypeCode: code,
          });
          feedTypeLinks++;
        }
      }

      reportsCreated++;
      logs.push({
        fileName: row.fileName, sheetName: row.sheetName,
        pondId: row.pondId, rowNumber: row.rowNumber,
        status: 'imported',
        reason: 'New daily report created',
        dailyReportId: reportId,
      });
    }
  }

  for (const log of logs) {
    try {
      await db.insert(importLogsTable).values({
        fileName: log.fileName,
        sheetName: log.sheetName,
        pondId: log.pondId,
        rowNumber: log.rowNumber,
        status: log.status,
        reason: log.reason || null,
        dailyReportId: log.dailyReportId || null,
      });
    } catch (err: any) {
      console.error(`  Log insert error: ${err.message}`);
    }
  }

  return {
    totalPondsCreated: pondsCreated,
    totalReportsCreated: reportsCreated,
    totalReportsUpdated: reportsUpdated,
    totalReportsSkipped: reportsSkipped,
    totalFeedTypeLinks: feedTypeLinks,
    totalTransfersCreated: transfersCreated,
    logs,
    conflicts,
  };
}

export async function enrichTransfersFromNotes(ponds: PondInfo[]): Promise<number> {
  let enriched = 0;
  
  for (const pondInfo of ponds) {
    for (const row of pondInfo.rows) {
      if (!row.notes) continue;
      const parsed = parseTransferNote(row.notes);
      if (!parsed) continue;
      
      const existing = await db.select().from(pondTransfersTable).where(
        and(
          eq(pondTransfersTable.sourcePondId, pondInfo.pondId),
          eq(pondTransfersTable.destinationPondId, parsed.destinationPondId),
        )
      );
      
      if (existing.length > 0) {
        for (const transfer of existing) {
          await db.update(pondTransfersTable)
            .set({
              biomassKg: parsed.biomassKg || transfer.biomassKg,
              shrimpSizeG: parsed.shrimpSizeG,
              shrimpCount: parsed.shrimpCount,
              notes: `${row.notes} | DOC ${row.docCorrected}`,
            })
            .where(eq(pondTransfersTable.id, transfer.id));
          enriched++;
          console.log(`  Enriched transfer ${pondInfo.pondId}->${parsed.destinationPondId}: ${parsed.biomassKg}kg, size ${parsed.shrimpSizeG}g`);
        }
      } else {
        try {
          await db.insert(pondTransfersTable).values({
            id: `transfer-${randomUUID()}`,
            sourcePondId: pondInfo.pondId,
            destinationPondId: parsed.destinationPondId,
            biomassKg: parsed.biomassKg,
            mortalityKg: 0,
            shrimpSizeG: parsed.shrimpSizeG,
            shrimpCount: parsed.shrimpCount,
            notes: `${row.notes} | DOC ${row.docCorrected}`,
            transferredBy: 'excel-import',
            transferredAt: new Date(row.date),
          });
          enriched++;
          console.log(`  Created transfer from notes: ${pondInfo.pondId}->${parsed.destinationPondId}: ${parsed.biomassKg}kg, size ${parsed.shrimpSizeG}g`);
        } catch (err: any) {
          console.log(`  Transfer from notes error: ${err.message}`);
        }
      }
    }
  }
  
  return enriched;
}

export async function enrichPondStockingCounts(ponds: PondInfo[]): Promise<number> {
  let enriched = 0;
  const existingPonds = await db.select().from(pondsTable);
  const pondsNeedingUpdate = existingPonds.filter(p =>
    p.stockingCount === null || p.stockingCount === undefined || p.isOriginalStock === null
  );

  if (pondsNeedingUpdate.length === 0) return 0;

  for (const pond of pondsNeedingUpdate) {
    const pondInfo = ponds.find(p => p.pondId === pond.pondId);
    if (pondInfo) {
      const updates: Record<string, any> = {};
      if ((pond.stockingCount === null || pond.stockingCount === undefined) && pondInfo.stockingQty > 0) {
        updates.stockingCount = pondInfo.stockingQty;
      }
      if (pond.isOriginalStock === null) {
        updates.isOriginalStock = !(pondInfo.sourcePonds && pondInfo.sourcePonds.length > 0);
      }
      if (Object.keys(updates).length > 0) {
        await db.update(pondsTable)
          .set(updates)
          .where(eq(pondsTable.pondId, pond.pondId));
        enriched++;
        const isOrig = updates.isOriginalStock !== undefined ? updates.isOriginalStock : pond.isOriginalStock;
        console.log(`  Enriched ${pond.pondId}: count=${updates.stockingCount ?? pond.stockingCount}, original=${isOrig}`);
      }
    }
  }

  return enriched;
}
