import fs from 'fs';
import path from 'path';
import {
  parseAllFiles,
  generateSampleRow,
  type PondInfo,
} from '../server/services/shrimpImportService';
import { applyImport } from './import_shrimp_apply';

const DRY_RUN = process.argv.includes('--dry-run');
const APPLY = process.argv.includes('--apply');
const SHOW_SAMPLE = process.argv.includes('--sample');

const IMPORT_DIR = process.argv.find(a => !a.startsWith('-') && a !== process.argv[0] && a !== process.argv[1])
  || 'imports/shrimp';

function findExcelFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) {
    console.error(`Directory not found: ${dir}`);
    process.exit(1);
  }
  const files = fs.readdirSync(dir)
    .filter(f => f.endsWith('.xlsx') && !f.startsWith('~'))
    .filter(f => !f.startsWith('farm_bl_2026'))
    .map(f => path.join(dir, f));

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
  return deduped;
}

function printSummary(ponds: PondInfo[], summary: ReturnType<typeof parseAllFiles>['summary']) {
  console.log('\n' + '='.repeat(90));
  console.log('SHRIMP EXCEL MIGRATION — ' + (DRY_RUN ? 'DRY RUN' : APPLY ? 'LIVE IMPORT' : 'PREVIEW'));
  console.log('='.repeat(90));

  console.log(`\n  Files: ${summary.totalFiles}`);
  console.log(`  Sheets: ${summary.totalSheets}`);
  console.log(`  Ponds: ${summary.totalPonds}`);
  console.log(`  Data rows: ${summary.totalRowsWithData}`);

  console.log('\n' + '-'.repeat(90));
  console.log(
    'Pond'.padEnd(6) +
    'Stocking'.padEnd(13) +
    'Original'.padEnd(13) +
    'Source'.padEnd(10) +
    'Qty'.padEnd(12) +
    'Rows'.padEnd(6) +
    'Date Range'.padEnd(26) +
    'Feed(kg)'.padEnd(10) +
    'DOC'.padEnd(8) +
    'WQ'.padEnd(4) +
    'Treats'
  );
  console.log('-'.repeat(90));

  for (const ps of summary.pondSummaries) {
    const src = ps.sourcePonds ? ps.sourcePonds.join(',') : '-';
    const dates = ps.dateRange.from ? `${ps.dateRange.from}→${ps.dateRange.to}` : '-';
    const doc = `${ps.docRange.from}-${ps.docRange.to}`;
    console.log(
      ps.pondId.padEnd(6) +
      ps.stockingDate.padEnd(13) +
      ps.originalStockingDate.padEnd(13) +
      src.padEnd(10) +
      String(ps.stockingQty.toLocaleString()).padEnd(12) +
      String(ps.dataRows).padEnd(6) +
      dates.padEnd(26) +
      String(Math.round(ps.totalFeedKg)).padEnd(10) +
      doc.padEnd(8) +
      String(ps.rowsWithWQ).padEnd(4) +
      String(ps.rowsWithTreatments)
    );
  }

  console.log('\n  Feed types found: ' + Array.from(summary.allFeedTypes).sort().join(', '));

  if (summary.unknownStatuses.size > 0) {
    console.log('\n  Unknown shrimp statuses (mapped to best match):');
    summary.unknownStatuses.forEach(s => console.log('  - "' + s + '"'));
  }

  if (summary.unknownFeedTypes.size > 0) {
    console.log('\n  Unknown feed types:');
    summary.unknownFeedTypes.forEach(f => console.log('  - "' + f + '"'));
  }

  if (summary.warnings.length > 0) {
    console.log('\n  Warnings:');
    summary.warnings.forEach(w => console.log('  - ' + w));
  }

  if (summary.errors.length > 0) {
    console.log('\n  Errors:');
    summary.errors.forEach(e => console.log('  - ' + e));
  }
}

function printSampleRow(ponds: PondInfo[]) {
  const samplePond = ponds.find(p => p.rows.length > 5 && p.rows.some(r => r.no2 !== null)) || ponds[0];
  if (!samplePond) return;
  const sampleRow = samplePond.rows.find(r => r.feedKg > 0 && r.no2 !== null) || samplePond.rows.find(r => r.feedKg > 0) || samplePond.rows[0];
  console.log('\nSAMPLE ROW (JSON):');
  console.log(JSON.stringify(generateSampleRow(sampleRow), null, 2));
}

async function main() {
  const files = findExcelFiles(IMPORT_DIR);

  if (files.length === 0) {
    console.error('No Excel files found in ' + IMPORT_DIR);
    process.exit(1);
  }

  console.log(`Found ${files.length} Excel files in ${IMPORT_DIR}`);
  files.forEach(f => console.log('  - ' + path.basename(f)));

  const { ponds, summary } = parseAllFiles(files);
  printSummary(ponds, summary);

  if (SHOW_SAMPLE) {
    printSampleRow(ponds);
  }

  if (!APPLY && !DRY_RUN) {
    console.log('\nUsage:');
    console.log('  npx tsx scripts/import_shrimp_excel.ts --dry-run    # Parse and preview only');
    console.log('  npx tsx scripts/import_shrimp_excel.ts --apply      # Execute live import');
    console.log('  npx tsx scripts/import_shrimp_excel.ts --sample     # Show sample JSON row');
    process.exit(0);
  }

  if (DRY_RUN) {
    printSampleRow(ponds);
    console.log('\nDRY RUN — No database changes made.');
    console.log(`Would create up to ${ponds.length} ponds and ${summary.totalRowsWithData} daily reports.`);
    process.exit(0);
  }

  if (APPLY) {
    console.log('\nEXECUTING LIVE IMPORT...\n');

    const result = await applyImport(ponds);

    console.log('\n' + '='.repeat(70));
    console.log('FINAL IMPORT SUMMARY');
    console.log('='.repeat(70));
    console.log(`  Ponds created:        ${result.totalPondsCreated}`);
    console.log(`  Reports created:      ${result.totalReportsCreated}`);
    console.log(`  Reports updated:      ${result.totalReportsUpdated}`);
    console.log(`  Reports skipped:      ${result.totalReportsSkipped}`);
    console.log(`  Feed type links:      ${result.totalFeedTypeLinks}`);
    console.log(`  Transfer records:     ${result.totalTransfersCreated}`);

    if (result.conflicts.length > 0) {
      console.log(`\n  CONFLICTS (${result.conflicts.length}):`);
      for (const c of result.conflicts) {
        console.log(`  ${c.pondId} row ${c.rowNumber}: ${c.reason}`);
      }
    }

    console.log(`\n  Total import logs:    ${result.logs.length}`);
    const statusCounts: Record<string, number> = {};
    result.logs.forEach(l => { statusCounts[l.status] = (statusCounts[l.status] || 0) + 1; });
    console.log(`  By status: ${Object.entries(statusCounts).map(([k, v]) => `${k}=${v}`).join(', ')}`);

    console.log('\nImport complete!');
    process.exit(0);
  }
}

main().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
