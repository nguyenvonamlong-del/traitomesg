import { db } from "./db";
import { pondsTable, pondTransfersTable } from "@shared/schema";
import { parseAllFiles } from "./services/shrimpImportService";
import { applyImport, enrichTransfersFromNotes, enrichPondStockingCounts } from "../scripts/import_shrimp_apply";
import { eq } from "drizzle-orm";
import path from "path";
import fs from "fs";

export async function autoImportExcel() {
  if (!db) {
    console.log("No database connection, skipping auto-import");
    return;
  }

  try {
    const existingPonds = await db.select().from(pondsTable);
    const excelPondIds = ["F1", "F2", "F3", "F4", "D1", "D2", "D3", "D4", "D5", "B1", "B2", "B3", "B4", "B5", "B6", "A1", "A2", "A4"];
    const hasExcelPonds = excelPondIds.filter(id => existingPonds.some(p => p.pondId === id));

    if (hasExcelPonds.length >= 10) {
      console.log(`Excel data already imported (${hasExcelPonds.length} ponds found), skipping...`);
      
      const importsDir = path.resolve("imports/shrimp");
      const xlsxFiles = fs.existsSync(importsDir)
        ? fs.readdirSync(importsDir).filter(f => f.endsWith(".xlsx"))
        : [];
      let parsedPonds: any[] | null = null;

      const getParsedPonds = () => {
        if (!parsedPonds && xlsxFiles.length > 0) {
          const files = xlsxFiles.map(f => path.join(importsDir, f));
          parsedPonds = parseAllFiles(files).ponds;
        }
        return parsedPonds || [];
      };

      const transfers = await db.select().from(pondTransfersTable);
      const unenriched = transfers.filter(t => t.biomassKg === 0 && t.shrimpSizeG === null);
      if (unenriched.length > 0) {
        console.log(`Found ${unenriched.length} unenriched transfers, running enrichment...`);
        const enrichedCount = await enrichTransfersFromNotes(getParsedPonds());
        console.log(`Enriched ${enrichedCount} transfers from notes`);
      }

      const pondsNeedEnrichment = existingPonds.filter(p => 
        p.stockingCount === null || p.stockingCount === undefined
      );
      if (pondsNeedEnrichment.length > 0) {
        console.log(`Found ${pondsNeedEnrichment.length} ponds without stocking count, enriching...`);
        const enrichedCount = await enrichPondStockingCounts(getParsedPonds());
        console.log(`Enriched stocking count for ${enrichedCount} ponds`);
      }

      const transferDestinations = new Set(transfers.map(t => t.destinationPondId));
      const wrongOriginalFlag = existingPonds.filter(p => 
        p.isOriginalStock === true && transferDestinations.has(p.pondId)
      );
      if (wrongOriginalFlag.length > 0) {
        console.log(`Fixing isOriginalStock for ${wrongOriginalFlag.length} ponds that received transfers...`);
        for (const pond of wrongOriginalFlag) {
          await db.update(pondsTable)
            .set({ isOriginalStock: false })
            .where(eq(pondsTable.pondId, pond.pondId));
          console.log(`  ${pond.pondId}: isOriginalStock -> false (received transfer)`);
        }
      }

      return;
    }

    const importsDir = path.resolve("imports/shrimp");
    if (!fs.existsSync(importsDir)) {
      console.log("No imports/shrimp directory found, skipping auto-import");
      return;
    }

    const xlsxFiles = fs.readdirSync(importsDir).filter(f => f.endsWith(".xlsx"));
    if (xlsxFiles.length === 0) {
      console.log("No Excel files found in imports/shrimp, skipping auto-import");
      return;
    }

    console.log(`Found ${xlsxFiles.length} Excel files, running auto-import...`);

    const files = xlsxFiles.map(f => path.join(importsDir, f));
    const { ponds, summary } = parseAllFiles(files);

    if (summary.errors.length > 0) {
      console.error("Auto-import errors:", summary.errors);
      return;
    }

    const result = await applyImport(ponds);
    console.log(`Auto-import complete: ${result.pondsCreated} ponds, ${result.reportsCreated} reports, ${result.feedTypeLinks} feed links, ${result.transfersCreated} transfers`);
    
    const enrichedCount = await enrichTransfersFromNotes(ponds);
    console.log(`Enriched ${enrichedCount} transfers from Excel notes`);
  } catch (error) {
    console.error("Auto-import error:", error);
  }
}
