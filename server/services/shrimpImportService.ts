import XLSX from 'xlsx';
import { randomUUID } from 'crypto';
import {
  parseFeedTypes,
  normalizeHealthStatus,
  parseVietnameseNumber,
  excelSerialToISO,
  excelSerialToDate,
  daysBetween,
  extractPondId,
  extractSourcePonds,
  getTransferChain,
} from './shrimpNormalizationService';

export interface ParsedRow {
  fileIndex: number;
  fileName: string;
  sheetName: string;
  rowNumber: number;
  pondId: string;
  sourcePonds: string[] | null;
  date: string;
  docExcel: number;
  docCorrected: number;
  feedKg: number;
  feedTypeRaw: string;
  feedTypeCodes: string[];
  healthStatusRaw: string;
  healthStatusCode: string;
  healthStatusUnknown: boolean;
  sizeG: number | null;
  harvestYieldKg: number | null;
  no2: number | null;
  nh3: number | null;
  ph: number | null;
  salinity: number | null;
  calcium: number | null;
  magnesium: number | null;
  potassium: number | null;
  alkalinity: number | null;
  waterChangePercent: number | null;
  tiptopPond: number | null;
  treatKali: number | null;
  treatMg: number | null;
  treatCanxi: number | null;
  treatVoi: number | null;
  psb: number | null;
  notes: string;
}

export interface PondInfo {
  pondId: string;
  sheetName: string;
  fileName: string;
  stockingDate: string;
  stockingQty: number;
  originalStockingDate: string;
  sourcePonds: string[] | null;
  shrimpBreed: string;
  transferSizeG: number | null;
  zone: string;
  rows: ParsedRow[];
}

export interface ImportSummary {
  totalFiles: number;
  totalSheets: number;
  totalPonds: number;
  totalRowsParsed: number;
  totalRowsWithData: number;
  totalRowsSkipped: number;
  pondSummaries: PondSummary[];
  unknownStatuses: Set<string>;
  unknownFeedTypes: Set<string>;
  allFeedTypes: Set<string>;
  warnings: string[];
  errors: string[];
}

export interface PondSummary {
  pondId: string;
  fileName: string;
  sheetName: string;
  stockingDate: string;
  originalStockingDate: string;
  stockingQty: number;
  sourcePonds: string[] | null;
  dataRows: number;
  dateRange: { from: string; to: string };
  totalFeedKg: number;
  feedTypes: string[];
  rowsWithWQ: number;
  rowsWithTreatments: number;
  docRange: { from: number; to: number };
}

interface ColumnMap {
  doc: number;
  date: number;
  feedKg: number;
  feedType: number;
  status: number;
  no2: number;
  nh3: number;
  ph: number;
  salinity: number;
  calcium: number;
  magnesium: number;
  potassium: number;
  alkalinity: number;
  sizeG: number;
  pcr: number;
  waterChange: number;
  tiptopPond: number;
  treatKali: number;
  treatMg: number;
  treatCanxi: number;
  treatVoi: number;
  psb: number;
  notes: number;
}

function detectColumns(headers: any[]): ColumnMap {
  const find = (patterns: string[]): number => {
    for (let i = 0; i < headers.length; i++) {
      const h = String(headers[i]).toLowerCase().trim();
      for (const p of patterns) {
        if (h.includes(p)) return i;
      }
    }
    return -1;
  };

  const docCol = find(['ngày nuôi']);
  const dateCol = find(['ngày/tháng']);
  const feedKgCol = find(['lượng ăn']);
  const feedTypeCol = find(['loại thức ăn']);
  const statusCol = find(['tình trạng']);
  const no2Col = find(['no2']);
  const nh3Col = find(['nh3']);
  const phCol = find(['ph']);
  const salinityCol = find(['độ mặn']);

  const caEnvCol = (() => {
    for (let i = 0; i < headers.length; i++) {
      const h = String(headers[i]).toLowerCase().trim();
      if (h === 'ca') {
        const prev = i > 0 ? String(headers[i - 1]).toLowerCase().trim() : '';
        if (prev.includes('mặn') || prev.includes('ph') || prev === '') return i;
      }
    }
    return find(['ca']);
  })();

  const mgEnvCol = (() => {
    for (let i = 0; i < headers.length; i++) {
      const h = String(headers[i]).toLowerCase().trim();
      if (h === 'mg' && i > caEnvCol && i < caEnvCol + 3) return i;
    }
    return -1;
  })();

  const kaliEnvCol = (() => {
    for (let i = 0; i < headers.length; i++) {
      const h = String(headers[i]).toLowerCase().trim();
      if (h === 'kali' && i > mgEnvCol && i < mgEnvCol + 3) return i;
    }
    return -1;
  })();

  const alkalinityCol = find(['kiềm']);
  const sizeCol = find(['size tôm']);
  const pcrCol = find(['kiểm pcr', 'pcr']);
  const waterChangeCol = find(['thay nước']);

  const tiptopCol = find(['tiptop']);

  const treatKaliCol = (() => {
    for (let i = tiptopCol + 1; i < headers.length; i++) {
      const h = String(headers[i]).toLowerCase().trim();
      if (h === 'kali') return i;
    }
    return -1;
  })();

  const treatMgCol = (() => {
    for (let i = treatKaliCol + 1; i < headers.length; i++) {
      const h = String(headers[i]).toLowerCase().trim();
      if (h === 'mg') return i;
    }
    return -1;
  })();

  const canxiCol = find(['canxi']);
  const voiCol = find(['vôi']);
  const psbCol = find(['psb']);
  const notesCol = find(['ghi chú']);

  return {
    doc: docCol,
    date: dateCol,
    feedKg: feedKgCol,
    feedType: feedTypeCol,
    status: statusCol,
    no2: no2Col,
    nh3: nh3Col,
    ph: phCol,
    salinity: salinityCol,
    calcium: caEnvCol,
    magnesium: mgEnvCol,
    potassium: kaliEnvCol,
    alkalinity: alkalinityCol,
    sizeG: sizeCol,
    pcr: pcrCol,
    waterChange: waterChangeCol,
    tiptopPond: tiptopCol,
    treatKali: treatKaliCol,
    treatMg: treatMgCol,
    treatCanxi: canxiCol,
    treatVoi: voiCol,
    psb: psbCol,
    notes: notesCol,
  };
}

function parseOneSheet(
  data: any[][],
  sheetName: string,
  fileName: string,
  fileIndex: number,
  pondStockingDates: Map<string, string>,
): PondInfo | null {
  if (data.length < 5) return null;

  let headerRow = -1;
  for (let i = 0; i < Math.min(10, data.length); i++) {
    if (data[i]?.some((v: any) => String(v).includes('Ngày Nuôi') || String(v).includes('Ngày nuôi'))) {
      headerRow = i;
      break;
    }
  }
  if (headerRow < 0) return null;

  const pondId = extractPondId(sheetName);
  const sourcePonds = extractSourcePonds(sheetName);

  const titleRow = String(data[0]?.[1] || '');
  const stockMatch = titleRow.match(/ngày thả:\s*(\d{1,2})\/(\d{1,2})\/(\d{4})/i);
  const stockingDate = stockMatch
    ? `${stockMatch[3]}-${stockMatch[2].padStart(2, '0')}-${stockMatch[1].padStart(2, '0')}`
    : '';

  let stockingQty = 0;
  for (let c = 0; c < 20; c++) {
    const val = data[1]?.[c];
    if (typeof val === 'number' && val > 1000) {
      stockingQty = val;
      break;
    }
  }

  let shrimpBreed = '';
  const breedCell = String(data[1]?.[0] || '').trim();
  if (breedCell && breedCell !== '' && !/^\d/.test(breedCell) && !breedCell.includes('kg')) {
    shrimpBreed = breedCell;
  }

  let transferSizeG: number | null = null;
  const sizeCell = String(data[2]?.[0] || data[0]?.[0] || '').trim();
  if (sizeCell && sizeCell !== '') {
    const sizeMatch = sizeCell.match(/([\d,\.]+)\s*g/i);
    if (sizeMatch) {
      transferSizeG = parseVietnameseNumber(sizeMatch[1]);
    }
  }

  let originalStockingDate = stockingDate;
  const chain = getTransferChain(pondId);
  if (chain) {
    const origPondDate = pondStockingDates.get(chain.traceToOriginal);
    if (origPondDate) {
      originalStockingDate = origPondDate;
    }
  }

  pondStockingDates.set(pondId, stockingDate);

  const headers = data[headerRow];
  const cols = detectColumns(headers);

  const zone = pondId.charAt(0);
  const rows: ParsedRow[] = [];

  for (let i = headerRow + 2; i < data.length; i++) {
    const row = data[i];
    if (!row) continue;
    if (typeof row[cols.doc] !== 'number') continue;

    const docExcel = row[cols.doc] as number;
    const dateSerial = row[cols.date];
    if (typeof dateSerial !== 'number') continue;

    const dateISO = excelSerialToISO(dateSerial);
    const docCorrected = originalStockingDate
      ? daysBetween(originalStockingDate, dateISO)
      : docExcel;

    const feedKg = parseVietnameseNumber(row[cols.feedKg]) || 0;
    const feedTypeRaw = cols.feedType >= 0 ? String(row[cols.feedType] || '').trim() : '';
    const feedTypeCodes = parseFeedTypes(feedTypeRaw);

    const healthStatusRaw = cols.status >= 0 ? String(row[cols.status] || '').trim() : '';
    const { code: healthStatusCode, isUnknown: healthStatusUnknown } = normalizeHealthStatus(healthStatusRaw);

    const sizeG = cols.sizeG >= 0 ? parseVietnameseNumber(row[cols.sizeG]) : null;
    const no2 = cols.no2 >= 0 ? parseVietnameseNumber(row[cols.no2]) : null;
    const nh3 = cols.nh3 >= 0 ? parseVietnameseNumber(row[cols.nh3]) : null;
    const ph = cols.ph >= 0 ? parseVietnameseNumber(row[cols.ph]) : null;
    const salinity = cols.salinity >= 0 ? parseVietnameseNumber(row[cols.salinity]) : null;
    const calcium = cols.calcium >= 0 ? parseVietnameseNumber(row[cols.calcium]) : null;
    const magnesium = cols.magnesium >= 0 ? parseVietnameseNumber(row[cols.magnesium]) : null;
    const potassium = cols.potassium >= 0 ? parseVietnameseNumber(row[cols.potassium]) : null;
    const alkalinity = cols.alkalinity >= 0 ? parseVietnameseNumber(row[cols.alkalinity]) : null;
    const waterChangePercent = cols.waterChange >= 0 ? parseVietnameseNumber(row[cols.waterChange]) : null;
    const tiptopPond = cols.tiptopPond >= 0 ? parseVietnameseNumber(row[cols.tiptopPond]) : null;
    const treatKali = cols.treatKali >= 0 ? parseVietnameseNumber(row[cols.treatKali]) : null;
    const treatMg = cols.treatMg >= 0 ? parseVietnameseNumber(row[cols.treatMg]) : null;
    const treatCanxi = cols.treatCanxi >= 0 ? parseVietnameseNumber(row[cols.treatCanxi]) : null;
    const treatVoi = cols.treatVoi >= 0 ? parseVietnameseNumber(row[cols.treatVoi]) : null;
    const psb = cols.psb >= 0 ? parseVietnameseNumber(row[cols.psb]) : null;
    const notes = cols.notes >= 0 ? String(row[cols.notes] || '').trim() : '';

    const hasMeaningfulData = feedKg > 0 || no2 !== null || nh3 !== null || ph !== null ||
      salinity !== null || calcium !== null || magnesium !== null || potassium !== null ||
      alkalinity !== null || sizeG !== null || healthStatusRaw !== '' ||
      (tiptopPond !== null && tiptopPond > 0) ||
      (treatKali !== null && treatKali > 0) ||
      (treatMg !== null && treatMg > 0) ||
      (treatCanxi !== null && treatCanxi > 0) ||
      (treatVoi !== null && treatVoi > 0) ||
      (psb !== null && psb > 0) ||
      waterChangePercent !== null ||
      notes !== '';

    if (!hasMeaningfulData) continue;

    rows.push({
      fileIndex, fileName, sheetName, rowNumber: i,
      pondId, sourcePonds,
      date: dateISO, docExcel, docCorrected,
      feedKg, feedTypeRaw, feedTypeCodes,
      healthStatusRaw, healthStatusCode, healthStatusUnknown,
      sizeG, harvestYieldKg: null,
      no2, nh3, ph, salinity, calcium, magnesium, potassium, alkalinity,
      waterChangePercent, tiptopPond, treatKali, treatMg, treatCanxi, treatVoi, psb,
      notes,
    });
  }

  return {
    pondId, sheetName, fileName, stockingDate, stockingQty,
    originalStockingDate, sourcePonds, shrimpBreed, transferSizeG,
    zone, rows,
  };
}

export function parseAllFiles(filePaths: string[]): { ponds: PondInfo[]; summary: ImportSummary } {
  const summary: ImportSummary = {
    totalFiles: filePaths.length,
    totalSheets: 0,
    totalPonds: 0,
    totalRowsParsed: 0,
    totalRowsWithData: 0,
    totalRowsSkipped: 0,
    pondSummaries: [],
    unknownStatuses: new Set(),
    unknownFeedTypes: new Set(),
    allFeedTypes: new Set(),
    warnings: [],
    errors: [],
  };

  const allPonds: PondInfo[] = [];
  const pondStockingDates = new Map<string, string>();

  const sortedPaths = [...filePaths].sort((a, b) => {
    const getOrder = (f: string) => {
      if (f.includes('đợt_1') || f.includes('đợt 1') || f.includes('22_1')) return 1;
      if (f.includes('đợt_2') || f.includes('đợt 2') || f.includes('10_02')) return 2;
      if (f.includes('đợt_3') || f.includes('đợt 3') || f.includes('20_02')) return 3;
      if (f.includes('đợt_4') || f.includes('đợt 4') || f.includes('28_02')) return 4;
      if (f.includes('đợt_5') || f.includes('đợt 5') || f.includes('05_03')) return 5;
      if (f.includes('đợt_6') || f.includes('đợt 6') || f.includes('08_03')) return 6;
      if (f.includes('đợt_7') || f.includes('Đợt_7') || f.includes('25_03')) return 7;
      return 99;
    };
    return getOrder(a) - getOrder(b);
  });

  for (let fileIdx = 0; fileIdx < sortedPaths.length; fileIdx++) {
    const filePath = sortedPaths[fileIdx];
    const fileName = filePath.split('/').pop() || filePath;

    let workbook: XLSX.WorkBook;
    try {
      workbook = XLSX.readFile(filePath);
    } catch (err: any) {
      summary.errors.push(`Failed to read file ${fileName}: ${err.message}`);
      continue;
    }

    for (const sheetName of workbook.SheetNames) {
      summary.totalSheets++;
      const sheet = workbook.Sheets[sheetName];
      const data: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

      if (data.length === 0) {
        summary.warnings.push(`Empty sheet "${sheetName}" in ${fileName}`);
        continue;
      }

      const pondInfo = parseOneSheet(data, sheetName, fileName, fileIdx, pondStockingDates);
      if (!pondInfo) {
        if (data.length > 3) {
          summary.warnings.push(`No header detected in sheet "${sheetName}" of ${fileName}`);
        }
        continue;
      }

      allPonds.push(pondInfo);
      summary.totalPonds++;
      summary.totalRowsWithData += pondInfo.rows.length;

      for (const row of pondInfo.rows) {
        if (row.healthStatusUnknown) {
          summary.unknownStatuses.add(row.healthStatusRaw);
        }
        row.feedTypeCodes.forEach(c => {
          summary.allFeedTypes.add(c);
          if (!c.startsWith('NO_') && c !== 'FLAKES') {
            summary.unknownFeedTypes.add(c);
          }
        });
      }

      const feedTypesInPond = new Set<string>();
      pondInfo.rows.forEach(r => r.feedTypeCodes.forEach(c => feedTypesInPond.add(c)));

      summary.pondSummaries.push({
        pondId: pondInfo.pondId,
        fileName,
        sheetName,
        stockingDate: pondInfo.stockingDate,
        originalStockingDate: pondInfo.originalStockingDate,
        stockingQty: pondInfo.stockingQty,
        sourcePonds: pondInfo.sourcePonds,
        dataRows: pondInfo.rows.length,
        dateRange: {
          from: pondInfo.rows[0]?.date || '',
          to: pondInfo.rows[pondInfo.rows.length - 1]?.date || '',
        },
        totalFeedKg: pondInfo.rows.reduce((sum, r) => sum + r.feedKg, 0),
        feedTypes: Array.from(feedTypesInPond),
        rowsWithWQ: pondInfo.rows.filter(r => r.no2 !== null || r.nh3 !== null || r.ph !== null).length,
        rowsWithTreatments: pondInfo.rows.filter(r =>
          (r.tiptopPond && r.tiptopPond > 0) || (r.treatKali && r.treatKali > 0) ||
          (r.treatMg && r.treatMg > 0) || (r.treatCanxi && r.treatCanxi > 0) ||
          (r.treatVoi && r.treatVoi > 0) || (r.psb && r.psb > 0)
        ).length,
        docRange: {
          from: pondInfo.rows[0]?.docCorrected ?? 0,
          to: pondInfo.rows[pondInfo.rows.length - 1]?.docCorrected ?? 0,
        },
      });
    }
  }

  return { ponds: allPonds, summary };
}

export interface ImportResult {
  totalPondsCreated: number;
  totalReportsCreated: number;
  totalReportsUpdated: number;
  totalReportsSkipped: number;
  totalFeedTypeLinks: number;
  totalTransfersCreated: number;
  logs: ImportLogEntry[];
  conflicts: ImportLogEntry[];
}

export interface ImportLogEntry {
  fileName: string;
  sheetName: string;
  pondId: string;
  rowNumber: number;
  status: 'imported' | 'updated' | 'skipped' | 'conflict' | 'error';
  reason: string;
  dailyReportId?: string;
}

export function buildTreatments(row: ParsedRow): any[] {
  const treatments: any[] = [];
  const ts = Date.now();
  if (row.tiptopPond && row.tiptopPond > 0) {
    treatments.push({ id: `treat-${ts}-tip`, typeKey: 'TIPTOPP_POND', typeName: 'Tiptopp Pond', dosage: row.tiptopPond, unit: 'L', notes: '' });
  }
  if (row.treatKali && row.treatKali > 0) {
    treatments.push({ id: `treat-${ts}-kali`, typeKey: 'KALI', typeName: 'Kali', dosage: row.treatKali, unit: 'kg', notes: '' });
  }
  if (row.treatMg && row.treatMg > 0) {
    treatments.push({ id: `treat-${ts}-mg`, typeKey: 'MG', typeName: 'Mg', dosage: row.treatMg, unit: 'kg', notes: '' });
  }
  if (row.treatCanxi && row.treatCanxi > 0) {
    treatments.push({ id: `treat-${ts}-canxi`, typeKey: 'CANXI', typeName: 'Canxi', dosage: row.treatCanxi, unit: 'kg', notes: '' });
  }
  if (row.treatVoi && row.treatVoi > 0) {
    treatments.push({ id: `treat-${ts}-voi`, typeKey: 'VOI', typeName: 'Vôi', dosage: row.treatVoi, unit: 'kg', notes: '' });
  }
  return treatments;
}

export function buildSupplements(row: ParsedRow): any[] {
  const supplements: any[] = [];
  if (row.psb && row.psb > 0) {
    supplements.push({ id: `supp-${Date.now()}-psb`, typeKey: 'PSB', typeName: 'PSB', dosage: row.psb, unit: 'ml', notes: '' });
  }
  return supplements;
}

export function buildTransferRecord(pondInfo: PondInfo): any {
  if (!pondInfo.sourcePonds || pondInfo.sourcePonds.length === 0) return null;
  return {
    sourcePonds: pondInfo.sourcePonds,
    destinationPondId: pondInfo.pondId,
    stockingDate: pondInfo.stockingDate,
    originalStockingDate: pondInfo.originalStockingDate,
    stockingQty: pondInfo.stockingQty,
    transferSizeG: pondInfo.transferSizeG,
  };
}

export function generateSampleRow(row: ParsedRow): object {
  return {
    pond_id: row.pondId,
    date: row.date,
    doc: row.docCorrected,
    doc_excel_original: row.docExcel,
    food_amount: row.feedKg,
    feed_type_key: row.feedTypeCodes[0] || null,
    feed_types: row.feedTypeCodes,
    health_status: row.healthStatusCode,
    size_g: row.sizeG || 0,
    environment: {
      no2_mg_l: row.no2,
      nh3_mg_l: row.nh3,
      ph: row.ph,
      salinity_ppt: row.salinity,
      calcium_mg_l: row.calcium,
      magnesium_mg_l: row.magnesium,
      potassium_mg_l: row.potassium,
      alkalinity_mg_l: row.alkalinity,
    },
    water_management: {
      water_change_percent: row.waterChangePercent,
    },
    treatments: buildTreatments(row),
    supplements: buildSupplements(row),
    notes: row.notes,
    source: {
      file: row.fileName,
      sheet: row.sheetName,
      row: row.rowNumber,
    },
  };
}
