import type { IStorage } from '../storage';
import type { Pond, DailyReport, Alert } from '@shared/schema';

interface VerificationResult {
  totalChecks: number;
  issuesFound: number;
  alertsCreated: number;
  details: Array<{
    pondId: string;
    issue: string;
    severity: 'WARNING' | 'CRITICAL';
  }>;
}

export async function runDataVerification(storage: IStorage): Promise<VerificationResult> {
  const ponds = await storage.getPonds();
  const reports = await storage.getDailyReports();
  const existingAlerts = await storage.getAlerts();

  const activePonds = ponds.filter(p => p.status !== 'INACTIVE' && p.status !== 'EMPTY');
  const result: VerificationResult = {
    totalChecks: 0,
    issuesFound: 0,
    alertsCreated: 0,
    details: [],
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const existingAlertKeys = new Set(
    existingAlerts
      .filter(a => a.status !== 'RESOLVED')
      .map(a => `${a.type}:${a.pondId}:${a.message}`)
  );

  for (const pond of activePonds) {
    const pondReports = reports.filter(r => r.pondId === pond.pondId);

    result.totalChecks++;
    checkMissingFeedData(pond, pondReports, today, result, existingAlertKeys);

    result.totalChecks++;
    checkMissingWaterQuality(pond, pondReports, today, result, existingAlertKeys);

    result.totalChecks++;
    checkConsecutiveMissingDays(pond, pondReports, today, result, existingAlertKeys);

    result.totalChecks++;
    checkAbnormalMortality(pond, pondReports, result, existingAlertKeys);
  }

  for (const detail of result.details) {
    const alertKey = `Data Verification:${detail.pondId}:${detail.issue}`;
    if (!existingAlertKeys.has(alertKey)) {
      await storage.createAlert({
        type: 'Data Verification',
        severity: detail.severity,
        pondId: detail.pondId,
        message: detail.issue,
        status: 'OPEN',
        createdAt: new Date().toISOString(),
      });
      result.alertsCreated++;
      existingAlertKeys.add(alertKey);
    }
  }

  return result;
}

function checkMissingFeedData(
  pond: Pond,
  reports: DailyReport[],
  today: Date,
  result: VerificationResult,
  existingKeys: Set<string>
) {
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().split('T')[0];

  const hasYesterdayReport = reports.some(r => {
    const reportDate = new Date(r.date).toISOString().split('T')[0];
    return reportDate === yesterdayStr && r.foodAmount && r.foodAmount > 0;
  });

  if (!hasYesterdayReport) {
    const issue = `Missing feed data for ${pond.pondId} on ${yesterdayStr}`;
    const key = `Data Verification:${pond.pondId}:${issue}`;
    if (!existingKeys.has(key)) {
      result.issuesFound++;
      result.details.push({
        pondId: pond.pondId,
        issue,
        severity: 'WARNING',
      });
    }
  }
}

function checkMissingWaterQuality(
  pond: Pond,
  reports: DailyReport[],
  today: Date,
  result: VerificationResult,
  existingKeys: Set<string>
) {
  const threeDaysAgo = new Date(today);
  threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

  const recentReports = reports.filter(r => new Date(r.date) >= threeDaysAgo);
  const hasWaterQuality = recentReports.some(r =>
    r.pH !== undefined && r.pH !== null && r.pH > 0
  );

  if (!hasWaterQuality && recentReports.length > 0) {
    const issue = `No water quality data for ${pond.pondId} in the last 3 days`;
    const key = `Data Verification:${pond.pondId}:${issue}`;
    if (!existingKeys.has(key)) {
      result.issuesFound++;
      result.details.push({
        pondId: pond.pondId,
        issue,
        severity: 'WARNING',
      });
    }
  }
}

function checkConsecutiveMissingDays(
  pond: Pond,
  reports: DailyReport[],
  today: Date,
  result: VerificationResult,
  existingKeys: Set<string>
) {
  const dates = new Set(
    reports.map(r => new Date(r.date).toISOString().split('T')[0])
  );

  let consecutiveMissing = 0;
  for (let i = 1; i <= 7; i++) {
    const checkDate = new Date(today);
    checkDate.setDate(checkDate.getDate() - i);
    const dateStr = checkDate.toISOString().split('T')[0];
    if (!dates.has(dateStr)) {
      consecutiveMissing++;
    } else {
      break;
    }
  }

  if (consecutiveMissing >= 3) {
    const issue = `${pond.pondId} has ${consecutiveMissing} consecutive days with no reports`;
    const key = `Data Verification:${pond.pondId}:${issue}`;
    if (!existingKeys.has(key)) {
      result.issuesFound++;
      result.details.push({
        pondId: pond.pondId,
        issue,
        severity: consecutiveMissing >= 5 ? 'CRITICAL' : 'WARNING',
      });
    }
  }
}

function checkAbnormalMortality(
  pond: Pond,
  reports: DailyReport[],
  result: VerificationResult,
  existingKeys: Set<string>
) {
  const sorted = [...reports]
    .filter(r => r.mortalityCount !== undefined && r.mortalityCount !== null)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  if (sorted.length < 2) return;

  const latest = sorted[0];
  const avgMortality = sorted.slice(1, 8).reduce((sum, r) => sum + (r.mortalityCount || 0), 0) / Math.min(sorted.length - 1, 7);

  if (latest.mortalityCount && avgMortality > 0 && latest.mortalityCount > avgMortality * 3) {
    const issue = `Abnormal mortality spike in ${pond.pondId}: ${latest.mortalityCount} (avg: ${Math.round(avgMortality)})`;
    const key = `Data Verification:${pond.pondId}:${issue}`;
    if (!existingKeys.has(key)) {
      result.issuesFound++;
      result.details.push({
        pondId: pond.pondId,
        issue,
        severity: 'CRITICAL',
      });
    }
  }
}
