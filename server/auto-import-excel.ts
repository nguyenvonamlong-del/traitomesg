import { db } from "./db";
import { pondsTable } from "@shared/schema";
import { parseAllFiles } from "./services/shrimpImportService";
import { applyImport } from "../scripts/import_shrimp_apply";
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
  } catch (error) {
    console.error("Auto-import error:", error);
  }
}
