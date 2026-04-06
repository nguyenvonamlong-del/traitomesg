const FEED_TYPE_MAP: Record<string, string> = {
  'flakes': 'NO_0',
  'plakes': 'NO_0',
  'bột - de heus': 'NO_0',
  'bột - winner flake': 'NO_0',
  'no.0': 'NO_0',
  'no 0': 'NO_0',
  'số 0': 'NO_0',
  'so 0': 'NO_0',
  '0': 'NO_0',
  'no.0,3': 'NO_03',
  'no. 0,3': 'NO_03',
  'no 0.3': 'NO_03',
  'no 0,3': 'NO_03',
  '0.3': 'NO_03',
  '0,3': 'NO_03',
  'no.0,5': 'NO_05',
  'no. 0,5': 'NO_05',
  '0,5': 'NO_05',
  '0.5': 'NO_05',
  'no.1': 'NO_1',
  'no 1': 'NO_1',
  'số 1': 'NO_1',
  'số 1 - de heus': 'NO_1',
  '1': 'NO_1',
  '1 - de heus': 'NO_1',
  'no.2': 'NO_2',
  'no 2': 'NO_2',
  '2': 'NO_2',
  'no.3': 'NO_3',
  'no 3': 'NO_3',
  '3': 'NO_3',
  'no.4': 'NO_4',
  'no 4': 'NO_4',
  '4': 'NO_4',
};

export function parseFeedTypes(raw: string): string[] {
  if (!raw || raw.trim() === '') return [];
  
  let input = raw.trim();

  const percentPattern = /(\d+%)\s*([^+,]+)\s*\+\s*(\d+%)\s*([^+,]+)/;
  const percentMatch = input.match(percentPattern);
  if (percentMatch) {
    const parts = [percentMatch[2].trim(), percentMatch[4].trim()];
    const codes: Set<string> = new Set();
    for (const p of parts) {
      const sub = parseSingleFeedType(p);
      sub.forEach(c => codes.add(c));
    }
    return Array.from(codes);
  }

  const directLower = input.toLowerCase().trim();
  const directMatch = FEED_TYPE_MAP[directLower];
  if (directMatch) return [directMatch];

  const noPrefix = directLower.replace(/^(no\.?\s*|số\s*)/, '');
  if (FEED_TYPE_MAP[noPrefix]) return [FEED_TYPE_MAP[noPrefix]];

  const parts = input.split(/\+/).map(p => p.trim()).filter(p => p !== '');

  const codes: Set<string> = new Set();
  for (const part of parts) {
    const sub = parseSingleFeedType(part);
    sub.forEach(c => codes.add(c));
  }
  return Array.from(codes);
}

function parseSingleFeedType(raw: string): string[] {
  const lower = raw.toLowerCase().trim();

  const direct = FEED_TYPE_MAP[lower];
  if (direct) return [direct];

  const noPrefix = lower.replace(/^(no\.?\s*|số\s*)/, '');
  if (FEED_TYPE_MAP[noPrefix]) return [FEED_TYPE_MAP[noPrefix]];

  const noPrefixDot = noPrefix.replace(',', '.');
  if (FEED_TYPE_MAP[noPrefixDot]) return [FEED_TYPE_MAP[noPrefixDot]];

  const commaListMatch = lower.match(/^(?:no\.?\s*)([\d.,]+)\s*,\s*(\d+)$/);
  if (commaListMatch) {
    const first = commaListMatch[1].replace(',', '.');
    const second = commaListMatch[2];
    const codes: string[] = [];
    const k1 = FEED_TYPE_MAP[first] || FEED_TYPE_MAP['no.' + first] || FEED_TYPE_MAP[first.replace('.', ',')];
    if (k1) codes.push(k1);
    const k2 = FEED_TYPE_MAP[second];
    if (k2) codes.push(k2);
    if (codes.length > 0) return codes;
  }

  const multiNum = lower.match(/(?:no\.?\s*)?([\d,\.]+)\s*[+]\s*([\d,\.]+)/);
  if (multiNum) {
    const codes: string[] = [];
    for (const n of [multiNum[1], multiNum[2]]) {
      const norm = n.replace(',', '.');
      const key = FEED_TYPE_MAP[norm] || FEED_TYPE_MAP['no.' + norm] || FEED_TYPE_MAP[n];
      if (key) codes.push(key);
    }
    if (codes.length > 0) return codes;
  }

  const cleanedComma = lower.replace(/^[,\s]+/, '').replace(/[,\s]+$/, '');
  if (cleanedComma !== lower) {
    const fromCleaned = FEED_TYPE_MAP[cleanedComma] || FEED_TYPE_MAP['0.' + cleanedComma] || FEED_TYPE_MAP['0,' + cleanedComma];
    if (fromCleaned) return [fromCleaned];
  }

  for (const [key, code] of Object.entries(FEED_TYPE_MAP)) {
    if (lower.includes(key) && key.length > 1) return [code];
  }

  return [raw.trim()];
}

const STATUS_MAP: Record<string, string> = {
  'khỏe': 'GOOD',
  'ổn': 'GOOD',
  'tốt': 'GOOD',
  'bình thường': 'GOOD',
  'yếu': 'OBSERVING',
  'theo dõi': 'OBSERVING',
  'trống ruột': 'BAD',
  'hao': 'BAD',
  'rớt cục thịt': 'BAD',
  'chết': 'BAD',
  'xấu': 'BAD',
};

export function normalizeHealthStatus(raw: string): { code: string; isUnknown: boolean } {
  if (!raw || raw.trim() === '') return { code: 'GOOD', isUnknown: false };

  const lower = raw.toLowerCase().trim();

  for (const [key, code] of Object.entries(STATUS_MAP)) {
    if (lower === key) return { code, isUnknown: false };
  }

  if (lower.includes('trống ruột') || lower.includes('rớt cục thịt') || lower.includes('hao')) {
    return { code: 'BAD', isUnknown: false };
  }
  if (lower.includes('yếu') || lower.includes('theo dõi')) {
    return { code: 'OBSERVING', isUnknown: false };
  }
  if (lower.includes('khỏe') || lower.includes('ổn')) {
    return { code: 'GOOD', isUnknown: false };
  }

  return { code: raw.trim(), isUnknown: true };
}

export function parseVietnameseNumber(val: any): number | null {
  if (val === '' || val === null || val === undefined) return null;
  if (typeof val === 'number') return val;

  const str = String(val).trim();
  if (str === '') return null;

  const normalized = str.replace(/,/g, '.');
  const cleaned = normalized.replace(/[^\d.\-]/g, '');
  
  const n = Number(cleaned);
  return isNaN(n) ? null : n;
}

const EXCEL_EPOCH = new Date(1899, 11, 30);

export function excelSerialToDate(serial: number): Date {
  return new Date(EXCEL_EPOCH.getTime() + serial * 86400000);
}

export function excelSerialToISO(serial: number): string {
  const d = excelSerialToDate(serial);
  return d.toISOString().split('T')[0];
}

export function daysBetween(date1: string, date2: string): number {
  const d1 = new Date(date1);
  const d2 = new Date(date2);
  return Math.round((d2.getTime() - d1.getTime()) / 86400000);
}

export interface TransferInfo {
  pondId: string;
  sourcePonds: string[];
  originalStockingDate: string;
}

const TRANSFER_CHAINS: Record<string, { sources: string[]; traceToOriginal: string }> = {
  'B5': { sources: ['B1'], traceToOriginal: 'B1' },
  'B4': { sources: ['B2'], traceToOriginal: 'B2' },
  'D2': { sources: ['F2', 'F3', 'F4'], traceToOriginal: 'F2' },
  'B6': { sources: ['D2'], traceToOriginal: 'F2' },
  'D4': { sources: ['F1', 'F3'], traceToOriginal: 'F1' },
  'D1': { sources: ['D4'], traceToOriginal: 'F1' },
};

export function getTransferChain(pondId: string): { sources: string[]; traceToOriginal: string } | null {
  return TRANSFER_CHAINS[pondId] || null;
}

export function extractPondId(sheetName: string): string {
  const match = sheetName.match(/(?:Ao\s+)?([A-Z]\d+)/i);
  return match ? match[1].toUpperCase() : sheetName.trim().toUpperCase();
}

export function extractSourcePonds(sheetName: string): string[] | null {
  const match = sheetName.match(/\(([^)]+)\)/);
  if (!match) return null;
  const inner = match[1].trim();

  const rangeMatch = inner.match(/^([A-Z])(\d+)-([A-Z])(\d+)$/i);
  if (rangeMatch) {
    const prefix = rangeMatch[1].toUpperCase();
    const start = parseInt(rangeMatch[2]);
    const end = parseInt(rangeMatch[4]);
    const result: string[] = [];
    for (let i = start; i <= end; i++) {
      result.push(prefix + i);
    }
    return result;
  }

  const ponds = inner.split(/[,]/).map(p => p.trim().toUpperCase()).filter(p => /^[A-Z]\d+$/.test(p));
  return ponds.length > 0 ? ponds : null;
}
