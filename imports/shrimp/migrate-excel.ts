import XLSX from 'xlsx';
import { db } from '../../server/db';
import {
  pondsTable,
  dailyReportsTable,
  dailyReportFeedTypesTable,
} from '../../shared/schema';
import { eq, and } from 'drizzle-orm';
import { randomUUID } from 'crypto';

const DRY_RUN = process.argv.includes('--dry-run');
const FILE_PATH = process.argv[2] || 'imports/shrimp/farm_bl_2026.xlsx';

const EXCEL_EPOCH = new Date(1899, 11, 30);
function excelSerialToISO(serial: number): string {
  const d = new Date(EXCEL_EPOCH.getTime() + serial * 86400000);
  return d.toISOString().split('T')[0];
}

const FEED_TYPE_MAP: Record<string, string> = {
  'plakes': 'NO_0',
  'flakes': 'NO_0',
  'số 0': 'NO_0',
  'so 0': 'NO_0',
  'no 0': 'NO_0',
  'no.0': 'NO_0',
  'số 1': 'NO_1',
  'no.1': 'NO_1',
  'no 1': 'NO_1',
  'số 2': 'NO_2',
  'no.2': 'NO_2',
  'no 2': 'NO_2',
  'no 0.3': 'NO_0',
  'starter': 'starter',
  'grower': 'grower',
  'finisher': 'finisher',
};

function normalizeFeedType(raw: string): string[] {
  if (!raw || raw.trim() === '') return [];
  const lower = raw.toLowerCase().trim();
  
  const directMatch = FEED_TYPE_MAP[lower];
  if (directMatch) return [directMatch];
  
  const codes: Set<string> = new Set();
  for (const [key, code] of Object.entries(FEED_TYPE_MAP)) {
    if (lower.includes(key)) {
      codes.add(code);
    }
  }
  if (codes.size > 0) return Array.from(codes);
  
  return [lower];
}

function parseNum(val: any): number | null {
  if (val === '' || val === null || val === undefined) return null;
  const n = Number(val);
  return isNaN(n) ? null : n;
}

interface ParsedRow {
  doc: number;
  date: string;
  feedKg: number;
  feedTypeRaw: string;
  feedTypeCodes: string[];
  shrimpStatus: string;
  no2: number | null;
  nh3: number | null;
  ph: number | null;
  salinity: number | null;
  calcium: number | null;
  magnesium: number | null;
  potassium: number | null;
  alkalinity: number | null;
  shrimpSize: number | null;
  pcrRaw: string;
  tiptopPond: number | null;
  treatKali: number | null;
  treatMg: number | null;
  treatCanxi: number | null;
  treatVoi: number | null;
  psb: number | null;
  notes: string;
}

interface MigrationSummary {
  pondId: string;
  stockingDate: string;
  stockingQty: number;
  totalRows: number;
  rowsWithFeed: number;
  rowsWithWaterQuality: number;
  rowsWithTreatments: number;
  dateRange: { from: string; to: string };
  feedTypes: Set<string>;
  totalFeedKg: number;
  errors: string[];
  warnings: string[];
  parsedRows: ParsedRow[];
}

function parseExcel(filePath: string): MigrationSummary {
  const workbook = XLSX.readFile(filePath);
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const data: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

  const pondMatch = sheetName.match(/Ao\s+([A-Z]\d+)/i);
  const pondId = pondMatch ? pondMatch[1].toUpperCase() : 'UNKNOWN';

  const titleRow = String(data[0]?.[1] || '');
  const stockDateMatch = titleRow.match(/ngày thả:\s*(\d{2})\/(\d{2})\/(\d{4})/i);
  const stockingDate = stockDateMatch
    ? `${stockDateMatch[3]}-${stockDateMatch[2]}-${stockDateMatch[1]}`
    : '';

  const stockingQty = parseNum(data[1]?.[2]) || 0;

  const summary: MigrationSummary = {
    pondId,
    stockingDate,
    stockingQty,
    totalRows: 0,
    rowsWithFeed: 0,
    rowsWithWaterQuality: 0,
    rowsWithTreatments: 0,
    dateRange: { from: '', to: '' },
    feedTypes: new Set(),
    totalFeedKg: 0,
    errors: [],
    warnings: [],
    parsedRows: [],
  };

  for (let i = 5; i < data.length; i++) {
    const row = data[i];
    if (!row || row.length < 3) continue;

    const docRaw = row[0];
    const dateRaw = row[1];
    if (docRaw === '' && dateRaw === '') continue;
    if (typeof docRaw !== 'number') continue;

    const doc = docRaw;
    const dateSerial = typeof dateRaw === 'number' ? dateRaw : null;
    if (!dateSerial) {
      summary.warnings.push(`Row ${i}: Invalid date serial ${dateRaw}`);
      continue;
    }

    const dateISO = excelSerialToISO(dateSerial);
    const feedKg = parseNum(row[2]) || 0;
    const feedTypeRaw = String(row[3] || '').trim();
    const feedTypeCodes = normalizeFeedType(feedTypeRaw);
    const shrimpStatus = String(row[4] || '').trim();
    const no2 = parseNum(row[5]);
    const nh3 = parseNum(row[6]);
    const ph = parseNum(row[7]);
    const salinity = parseNum(row[8]);
    const calcium = parseNum(row[9]);
    const magnesium = parseNum(row[10]);
    const potassium = parseNum(row[11]);
    const alkalinity = parseNum(row[12]);
    const shrimpSize = parseNum(row[13]);
    const pcrRaw = String(row[14] || '').trim();
    const tiptopPond = parseNum(row[16]);
    const treatKali = parseNum(row[17]);
    const treatMg = parseNum(row[18]);
    const treatCanxi = parseNum(row[19]);
    const treatVoi = parseNum(row[20]);
    const psb = parseNum(row[21]);
    const notes = String(row[22] || '').trim();

    const hasMeaningfulData = feedKg > 0 || no2 !== null || nh3 !== null || ph !== null ||
      salinity !== null || calcium !== null || magnesium !== null || potassium !== null ||
      alkalinity !== null || shrimpSize !== null || pcrRaw !== '' ||
      (tiptopPond !== null && tiptopPond > 0) ||
      (treatKali !== null && treatKali > 0) ||
      (treatMg !== null && treatMg > 0) ||
      (treatCanxi !== null && treatCanxi > 0) ||
      (treatVoi !== null && treatVoi > 0) ||
      (psb !== null && psb > 0) ||
      notes !== '';

    if (!hasMeaningfulData) continue;

    const parsed: ParsedRow = {
      doc, date: dateISO, feedKg, feedTypeRaw, feedTypeCodes,
      shrimpStatus, no2, nh3, ph, salinity, calcium, magnesium,
      potassium, alkalinity, shrimpSize, pcrRaw, tiptopPond,
      treatKali, treatMg, treatCanxi, treatVoi, psb, notes,
    };

    summary.parsedRows.push(parsed);
    summary.totalRows++;

    if (feedKg > 0) {
      summary.rowsWithFeed++;
      summary.totalFeedKg += feedKg;
    }
    if (no2 !== null || nh3 !== null || ph !== null || salinity !== null) {
      summary.rowsWithWaterQuality++;
    }
    feedTypeCodes.forEach(c => summary.feedTypes.add(c));

    const hasTreatment = (tiptopPond && tiptopPond > 0) || (treatKali && treatKali > 0) ||
      (treatMg && treatMg > 0) || (treatCanxi && treatCanxi > 0) ||
      (treatVoi && treatVoi > 0) || (psb && psb > 0);
    if (hasTreatment) summary.rowsWithTreatments++;
  }

  if (summary.parsedRows.length > 0) {
    summary.dateRange.from = summary.parsedRows[0].date;
    summary.dateRange.to = summary.parsedRows[summary.parsedRows.length - 1].date;
  }

  return summary;
}

async function ensurePondExists(pondId: string, stockingDate: string) {
  const existing = await db.select().from(pondsTable).where(eq(pondsTable.pondId, pondId));
  if (existing.length > 0) {
    console.log(`  Pond ${pondId} already exists — skipping creation`);
    return;
  }

  const zone = pondId.charAt(0);
  await db.insert(pondsTable).values({
    pondId,
    name: `Pond ${pondId}`,
    zone,
    status: 'ACTIVE',
    shrimpType: 'vannamei',
    stockingDate,
    isActive: true,
  });
  console.log(`  Created pond ${pondId} (zone ${zone}, stocking date: ${stockingDate})`);
}

async function insertReports(summary: MigrationSummary) {
  const existing = await db.select().from(dailyReportsTable).where(eq(dailyReportsTable.pondId, summary.pondId));
  const existingDates = new Set(existing.map(r => r.date));

  let inserted = 0;
  let skipped = 0;

  for (const row of summary.parsedRows) {
    if (existingDates.has(row.date)) {
      console.log(`  SKIP: Report for ${summary.pondId} on ${row.date} already exists`);
      skipped++;
      continue;
    }

    const reportId = `report-${randomUUID()}`;

    const treatments: any[] = [];
    if (row.tiptopPond && row.tiptopPond > 0) {
      treatments.push({ id: `treat-${Date.now()}-0`, typeKey: 'TIPTOPP_POND', typeName: 'Tiptopp Pond', dosage: row.tiptopPond, unit: 'L', notes: '' });
    }
    if (row.treatKali && row.treatKali > 0) {
      treatments.push({ id: `treat-${Date.now()}-1`, typeKey: 'KALI', typeName: 'Kali', dosage: row.treatKali, unit: 'kg', notes: '' });
    }
    if (row.treatMg && row.treatMg > 0) {
      treatments.push({ id: `treat-${Date.now()}-2`, typeKey: 'MG', typeName: 'Mg', dosage: row.treatMg, unit: 'kg', notes: '' });
    }
    if (row.treatCanxi && row.treatCanxi > 0) {
      treatments.push({ id: `treat-${Date.now()}-3`, typeKey: 'CANXI', typeName: 'Canxi', dosage: row.treatCanxi, unit: 'kg', notes: '' });
    }
    if (row.treatVoi && row.treatVoi > 0) {
      treatments.push({ id: `treat-${Date.now()}-4`, typeKey: 'VOI', typeName: 'Vôi', dosage: row.treatVoi, unit: 'kg', notes: '' });
    }

    const supplements: any[] = [];
    if (row.psb && row.psb > 0) {
      supplements.push({ id: `supp-${Date.now()}-0`, typeKey: 'psb', typeName: 'PSB', dosage: row.psb, unit: 'ml', notes: '' });
    }

    let healthStatus = 'GOOD';
    if (row.shrimpStatus) {
      const statusLower = row.shrimpStatus.toLowerCase();
      if (statusLower.includes('xấu') || statusLower.includes('bad') || statusLower.includes('chết')) {
        healthStatus = 'BAD';
      } else if (statusLower.includes('theo dõi') || statusLower.includes('observ') || statusLower.includes('yếu')) {
        healthStatus = 'OBSERVING';
      }
    }

    const feedTypeKey = row.feedTypeCodes.length > 0 ? row.feedTypeCodes[0] : '';

    await db.insert(dailyReportsTable).values({
      id: reportId,
      pondId: summary.pondId,
      date: row.date,
      doc: row.doc,
      sizeG: row.shrimpSize || 0,
      adgGPerDay: 0,
      foodAmount: row.feedKg,
      numberOfFeed: 4,
      feedTypeKey,
      healthStatus,
      mortalityKg: 0,
      harvestedAmountKg: 0,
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
      waterChangePercent: null,
      observations: row.notes || null,
      treatments,
      supplements,
      diagnoses: [],
      attachments: [],
      submittedBy: 'excel-import',
      submittedAt: new Date().toISOString(),
    });

    if (row.feedTypeCodes.length > 0) {
      for (const code of row.feedTypeCodes) {
        await db.insert(dailyReportFeedTypesTable).values({
          id: `drft-${randomUUID()}`,
          dailyReportId: reportId,
          feedTypeCode: code,
          createdAt: new Date(),
        });
      }
    }

    inserted++;
  }

  return { inserted, skipped };
}

async function main() {
  console.log('='.repeat(70));
  console.log(`EXCEL MIGRATION — ${DRY_RUN ? 'DRY RUN' : 'LIVE IMPORT'}`);
  console.log(`File: ${FILE_PATH}`);
  console.log('='.repeat(70));

  const summary = parseExcel(FILE_PATH);

  console.log('\n📋 MIGRATION SUMMARY');
  console.log('-'.repeat(50));
  console.log(`  Pond ID:           ${summary.pondId}`);
  console.log(`  Stocking Date:     ${summary.stockingDate}`);
  console.log(`  Stocking Qty:      ${summary.stockingQty.toLocaleString()} PL`);
  console.log(`  Date Range:        ${summary.dateRange.from} → ${summary.dateRange.to}`);
  console.log(`  Total Data Rows:   ${summary.totalRows}`);
  console.log(`  Rows with Feed:    ${summary.rowsWithFeed}`);
  console.log(`  Rows with WQ:      ${summary.rowsWithWaterQuality}`);
  console.log(`  Rows with Treats:  ${summary.rowsWithTreatments}`);
  console.log(`  Total Feed (kg):   ${summary.totalFeedKg}`);
  console.log(`  Feed Types Found:  ${Array.from(summary.feedTypes).join(', ')}`);

  if (summary.errors.length > 0) {
    console.log('\n❌ ERRORS:');
    summary.errors.forEach(e => console.log(`  - ${e}`));
  }
  if (summary.warnings.length > 0) {
    console.log('\n⚠️  WARNINGS:');
    summary.warnings.forEach(w => console.log(`  - ${w}`));
  }

  console.log('\n📄 ROW-BY-ROW PREVIEW:');
  console.log('-'.repeat(100));
  for (const row of summary.parsedRows) {
    const wq = [
      row.no2 !== null ? `NO2=${row.no2}` : null,
      row.nh3 !== null ? `NH3=${row.nh3}` : null,
      row.ph !== null ? `pH=${row.ph}` : null,
      row.salinity !== null ? `sal=${row.salinity}` : null,
      row.calcium !== null ? `Ca=${row.calcium}` : null,
      row.magnesium !== null ? `Mg=${row.magnesium}` : null,
      row.potassium !== null ? `K=${row.potassium}` : null,
      row.alkalinity !== null ? `alk=${row.alkalinity}` : null,
    ].filter(Boolean).join(' ');

    const treats = [
      row.tiptopPond && row.tiptopPond > 0 ? `Tiptop=${row.tiptopPond}L` : null,
      row.treatKali && row.treatKali > 0 ? `Kali=${row.treatKali}kg` : null,
      row.treatMg && row.treatMg > 0 ? `Mg=${row.treatMg}kg` : null,
      row.treatCanxi && row.treatCanxi > 0 ? `Ca=${row.treatCanxi}kg` : null,
      row.treatVoi && row.treatVoi > 0 ? `Voi=${row.treatVoi}kg` : null,
      row.psb && row.psb > 0 ? `PSB=${row.psb}ml` : null,
    ].filter(Boolean).join(' ');

    console.log(`  DOC ${String(row.doc).padStart(2)} | ${row.date} | ${String(row.feedKg).padStart(5)}kg "${row.feedTypeRaw}" → [${row.feedTypeCodes.join(',')}] | ${wq || 'no WQ'} | ${treats || 'no treats'}`);
  }

  if (DRY_RUN) {
    console.log('\n🔒 DRY RUN — No database changes made.');
    console.log('   Run again without --dry-run to execute the import.');
    process.exit(0);
  }

  console.log('\n🚀 EXECUTING IMPORT...');

  await ensurePondExists(summary.pondId, summary.stockingDate);

  const result = await insertReports(summary);

  console.log('\n✅ IMPORT COMPLETE');
  console.log(`  Inserted: ${result.inserted} daily reports`);
  console.log(`  Skipped:  ${result.skipped} (already existed)`);

  process.exit(0);
}

main().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
