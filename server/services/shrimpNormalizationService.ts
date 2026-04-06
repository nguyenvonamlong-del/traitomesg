const FEED_TYPE_MAP: Record<string, string> = {
  'flakes': 'Flakes',
  'plakes': 'Flakes',
  'bột - de heus': 'Flakes',
  'bột - winner flake': 'Flakes',
  'no.0': 'No.0',
  'no 0': 'No.0',
  'số 0': 'No.0',
  'so 0': 'No.0',
  '0': 'No.0',
  'no.1': 'No.1',
  'no 1': 'No.1',
  'số 1': 'No.1',
  'số 1 - de heus': 'No.1',
  '1': 'No.1',
  '1 - de heus': 'No.1',
  'no.2': 'No.2',
  'no 2': 'No.2',
  '2': 'No.2',
  'no.3': 'No.3',
  'no 3': 'No.3',
  'no 0.3': 'No.3',
  '0.3': 'No.3',
  '3': 'No.3',
  'no.4': 'No.4',
  'no 4': 'No.4',
  '4': 'No.4',
  'no.5': 'No.5',
  'no 5': 'No.5',
  '5': 'No.5',
};

function resolveSingleToken(token: string): string | null {
  const t = token.toLowerCase().trim();
  if (!t) return null;

  const direct = FEED_TYPE_MAP[t];
  if (direct) return direct;

  const noPrefix = t.replace(/^(no\.?\s*|số\s*)/, '');
  if (noPrefix !== t && FEED_TYPE_MAP[noPrefix]) return FEED_TYPE_MAP[noPrefix];

  return null;
}

export function parseFeedTypes(raw: string): string[] {
  if (!raw || raw.trim() === '') return [];

  let input = raw.trim();

  const percentPattern = /(\d+%)\s*([^+,]+)\s*[+,]\s*(\d+%)\s*([^+,]+)/;
  const percentMatch = input.match(percentPattern);
  if (percentMatch) {
    const codes: Set<string> = new Set();
    for (const part of [percentMatch[2].trim(), percentMatch[4].trim()]) {
      const code = resolveSingleToken(part);
      if (code) codes.add(code);
    }
    if (codes.size > 0) return Array.from(codes);
  }

  const tokens = input.split(/[+,]/).map(t => t.trim()).filter(t => t !== '');

  if (tokens.length === 1) {
    const code = resolveSingleToken(tokens[0]);
    if (code) return [code];
    return [tokens[0]];
  }

  let prefix = '';
  const firstLower = tokens[0].toLowerCase().trim();
  const prefixMatch = firstLower.match(/^(no\.?\s*|số\s*|flakes\s*\+?\s*|plakes\s*\+?\s*)/i);
  if (prefixMatch) {
    const firstCode = resolveSingleToken(tokens[0]);
    if (firstCode) prefix = '';
  }

  const codes: Set<string> = new Set();
  for (const token of tokens) {
    const code = resolveSingleToken(token);
    if (code) {
      codes.add(code);
    } else {
      const withPrefix = resolveSingleToken('no.' + token.trim());
      if (withPrefix) {
        codes.add(withPrefix);
      } else {
        codes.add(token.trim());
      }
    }
  }

  return Array.from(codes);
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
  'D4': { sources: ['F1', 'F2', 'F3'], traceToOriginal: 'F1' },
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

export interface ParsedTransferNote {
  destinationPondId: string;
  biomassKg: number;
  shrimpSizeG: number | null;
  shrimpCount: number | null;
}

export function parseTransferNote(note: string): ParsedTransferNote | null {
  if (!note) return null;
  const lower = note.toLowerCase();
  if (!lower.includes('san tôm') && !lower.includes('san tom')) return null;

  const pondMatch = note.match(/qua\s+(?:ao\s+)?([A-Z]\d+)/i);
  if (!pondMatch) return null;
  const destinationPondId = pondMatch[1].toUpperCase();

  let biomassKg = 0;
  const qtyMatch = note.match(/lượng\s+([\d.,]+)\s*(kg)?/i);
  if (qtyMatch) {
    biomassKg = parseVietnameseNumber(qtyMatch[1]);
  }

  let shrimpSizeG: number | null = null;
  const sizeMatch = note.match(/size\s+([\d.,]+)\s*g/i);
  if (sizeMatch) {
    shrimpSizeG = parseVietnameseNumber(sizeMatch[1]);
  }

  let shrimpCount: number | null = null;
  const countMatch = note.match(/tổng\s+([\d.,]+)\s*k?\s*con/i);
  if (countMatch) {
    let count = parseVietnameseNumber(countMatch[1]);
    if (note.match(/[\d.,]+\s*k\s*con/i)) {
      count *= 1000;
    }
    shrimpCount = Math.round(count);
  }

  return { destinationPondId, biomassKg, shrimpSizeG, shrimpCount };
}
