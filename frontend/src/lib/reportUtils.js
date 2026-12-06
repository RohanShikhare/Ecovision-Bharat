import { reportService } from '../services/reportService';

export function isCoordinateAddress(value) {
  if (typeof value !== 'string') return false;
  return /^\s*-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?\s*$/.test(value);
}

export async function enrichReportsWithAddress(items) {
  return Promise.all(
    (items || []).map(async (report) => {
      const currentAddress = report.location_name || report.address || '';
      const needsReverseGeocoding =
        (!currentAddress || isCoordinateAddress(currentAddress)) &&
        report.latitude &&
        report.longitude;

      if (!needsReverseGeocoding) {
        return report;
      }

      const resolvedAddress = await reportService.reverseGeocode(
        report.latitude,
        report.longitude
      );
      return {
        ...report,
        location_name: resolvedAddress || currentAddress || 'Address unavailable',
      };
    })
  );
}

export function getMlStat(report, key) {
  return report?.ml_analysis?.stats?.[key] ?? null;
}

export function formatPercent(value, assumeUnitScale = false) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return 'N/A';
  }
  const numeric = Number(value);
  const normalized = assumeUnitScale && numeric <= 1 ? numeric * 100 : numeric;
  return `${normalized.toFixed(1)}%`;
}
