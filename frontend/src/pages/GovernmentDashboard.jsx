import { useEffect, useMemo, useState } from 'react';
import L from 'leaflet';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import { Sidebar } from '../components/Sidebar';
import { reportService } from '../services/reportService';
import 'leaflet/dist/leaflet.css';

const IS_OFFLINE_MODE = import.meta.env.VITE_OFFLINE_MODE === 'true';

function OfflineGridTileLayer() {
  const map = useMap();

  useEffect(() => {
    const OfflineLayer = L.GridLayer.extend({
      createTile(coords) {
        const tile = document.createElement('canvas');
        const size = this.getTileSize();
        tile.width = size.x;
        tile.height = size.y;
        const ctx = tile.getContext('2d');
        ctx.fillStyle = '#eef6f3';
        ctx.fillRect(0, 0, size.x, size.y);
        ctx.strokeStyle = '#cbe2da';
        ctx.lineWidth = 1;
        ctx.strokeRect(0, 0, size.x, size.y);
        ctx.strokeStyle = '#dfeeea';
        for (let g = 64; g < size.x; g += 64) {
          ctx.beginPath();
          ctx.moveTo(g, 0);
          ctx.lineTo(g, size.y);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(0, g);
          ctx.lineTo(size.x, g);
          ctx.stroke();
        }
        ctx.fillStyle = '#7ba89b';
        ctx.font = '11px sans-serif';
        ctx.fillText(`Offline Grid z${coords.z} (${coords.x},${coords.y})`, 10, 20);
        return tile;
      },
    });
    const layer = new OfflineLayer();
    layer.addTo(map);
    return () => {
      map.removeLayer(layer);
    };
  }, [map]);

  return null;
}

const INDIA_CENTER = [22.9734, 78.6569];
const INDIA_ZOOM = 5;

const GOVERNANCE_LEVELS = {
  municipal: {
    title: 'Municipal Corporation View',
    subtitle: 'Street-level clusters for immediate ward action',
    precision: 2,
    windowDays: 30,
  },
  state: {
    title: 'State Government View',
    subtitle: 'District-scale trends and resource planning',
    precision: 1,
    windowDays: 60,
  },
  central: {
    title: 'Central Government View',
    subtitle: 'National hotspots and policy-level priorities',
    precision: 0,
    windowDays: 90,
  },
};

const ROLE_TO_DEFAULT_LEVEL = {
  officer: 'municipal',
  commissioner: 'state',
  admin: 'central',
};

const ROLE_TO_ALLOWED_LEVELS = {
  officer: ['municipal'],
  commissioner: ['municipal', 'state'],
  admin: ['municipal', 'state', 'central'],
};

const statusColors = {
  pending: 'bg-amber-100 text-amber-700',
  verified: 'bg-sky-100 text-sky-700',
  in_progress: 'bg-indigo-100 text-indigo-700',
  resolved: 'bg-emerald-100 text-emerald-700',
  rejected: 'bg-rose-100 text-rose-700',
};

function getCircleColor(count) {
  if (count >= 15) return '#b91c1c';
  if (count >= 8) return '#ea580c';
  if (count >= 4) return '#ca8a04';
  return '#0f766e';
}

function getRadius(count) {
  return Math.min(8 + count * 1.4, 26);
}

function buildMonthlySeries(reports, windowDays) {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - windowDays);

  const buckets = new Map();
  for (let i = 0; i < 6; i += 1) {
    const d = new Date(end.getFullYear(), end.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    buckets.set(key, 0);
  }

  reports.forEach((report) => {
    const createdAt = new Date(report.created_at);
    if (Number.isNaN(createdAt.getTime()) || createdAt < start || createdAt > end) return;

    const key = `${createdAt.getFullYear()}-${String(createdAt.getMonth() + 1).padStart(2, '0')}`;
    if (buckets.has(key)) {
      buckets.set(key, buckets.get(key) + 1);
    }
  });

  return Array.from(buckets.entries())
    .reverse()
    .map(([key, count]) => {
      const [year, month] = key.split('-');
      const date = new Date(Number(year), Number(month) - 1, 1);
      return {
        label: date.toLocaleDateString('en-IN', { month: 'short' }),
        count,
      };
    });
}

function groupHotspots(reports, precision) {
  const clusters = new Map();

  reports.forEach((report) => {
    if (typeof report.latitude !== 'number' || typeof report.longitude !== 'number') return;

    const lat = Number(report.latitude.toFixed(precision));
    const lng = Number(report.longitude.toFixed(precision));
    const key = `${lat},${lng}`;

    if (!clusters.has(key)) {
      clusters.set(key, {
        key,
        latitude: lat,
        longitude: lng,
        count: 0,
        unresolved: 0,
        critical: 0,
        avgLitterScore: 0,
        latestAddress: report.location_name || report.address || 'Unknown location',
      });
    }

    const hotspot = clusters.get(key);
    hotspot.count += 1;

    const unresolvedStatuses = ['pending', 'verified', 'in_progress'];
    if (unresolvedStatuses.includes(report.status)) {
      hotspot.unresolved += 1;
    }

    if (['high', 'critical'].includes(report.ml_severity)) {
      hotspot.critical += 1;
    }

    hotspot.avgLitterScore += Number(report.scene_litter_score || 0);
    hotspot.latestAddress = report.location_name || report.address || hotspot.latestAddress;
  });

  return Array.from(clusters.values())
    .map((hotspot) => ({
      ...hotspot,
      avgLitterScore: hotspot.count ? (hotspot.avgLitterScore / hotspot.count) * 100 : 0,
    }))
    .sort((a, b) => b.count - a.count);
}

function isCoordinateAddress(value) {
  if (typeof value !== 'string') return false;
  return /^\s*-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?\s*$/.test(value);
}

async function enrichReportsWithAddress(reports) {
  return Promise.all(
    (reports || []).map(async (report) => {
      const currentAddress = report.location_name || report.address || '';
      const hasCoordinates = Number.isFinite(report.latitude) && Number.isFinite(report.longitude);
      const needsReverseGeocoding = hasCoordinates && (!currentAddress || isCoordinateAddress(currentAddress));

      if (!needsReverseGeocoding) {
        return report;
      }

      const resolvedAddress = await reportService.reverseGeocode(report.latitude, report.longitude);
      return {
        ...report,
        location_name: resolvedAddress || currentAddress || 'Address unavailable',
      };
    })
  );
}

export function GovernmentDashboard() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeLevel, setActiveLevel] = useState('municipal');

  const user = useMemo(() => {
    try {
      const raw = localStorage.getItem('user');
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }, []);

  const userRole = user?.role || localStorage.getItem('userRole') || 'officer';
  const allowedLevels = ROLE_TO_ALLOWED_LEVELS[userRole] || ['municipal'];

  useEffect(() => {
    setActiveLevel((prev) => {
      if (allowedLevels.includes(prev)) return prev;
      return ROLE_TO_DEFAULT_LEVEL[userRole] || allowedLevels[0] || 'municipal';
    });
  }, [userRole, allowedLevels]);

  useEffect(() => {
    const fetchReports = async () => {
      try {
        setLoading(true);
        setError('');
        const allReports = await reportService.getAllReports();
        const reportsWithAddress = await enrichReportsWithAddress(allReports || []);
        setReports(reportsWithAddress);
      } catch (err) {
        setError(err.error || 'Unable to load government dashboard data.');
      } finally {
        setLoading(false);
      }
    };

    fetchReports();
  }, []);

  const levelConfig = GOVERNANCE_LEVELS[activeLevel];

  const analytics = useMemo(() => {
    const reportsWithCoordinates = reports.filter((r) => Number.isFinite(r.latitude) && Number.isFinite(r.longitude));
    const hotspots = groupHotspots(reportsWithCoordinates, levelConfig.precision);

    const total = reports.length;
    const unresolved = reports.filter((r) => ['pending', 'verified', 'in_progress'].includes(r.status)).length;
    const resolved = reports.filter((r) => r.status === 'resolved').length;
    const critical = reports.filter((r) => ['critical', 'high'].includes(r.ml_severity)).length;

    const monthlySeries = buildMonthlySeries(reports, levelConfig.windowDays);
    const maxMonthly = Math.max(1, ...monthlySeries.map((s) => s.count));

    const topHotspots = hotspots.slice(0, 5);
    const actionQueue = hotspots
      .filter((h) => h.unresolved > 0)
      .slice(0, 5)
      .map((h) => ({
        ...h,
        priority:
          h.unresolved >= 10 || h.critical >= 5 ? 'Immediate intervention' : h.unresolved >= 5 ? 'Deploy rapid response team' : 'Routine monitoring',
      }));

    return {
      hotspots,
      topHotspots,
      actionQueue,
      monthlySeries,
      maxMonthly,
      totals: {
        total,
        unresolved,
        resolved,
        critical,
        hotspotCount: hotspots.length,
      },
      statusBreakdown: {
        pending: reports.filter((r) => r.status === 'pending').length,
        verified: reports.filter((r) => r.status === 'verified').length,
        in_progress: reports.filter((r) => r.status === 'in_progress').length,
        resolved: reports.filter((r) => r.status === 'resolved').length,
        rejected: reports.filter((r) => r.status === 'rejected').length,
      },
    };
  }, [reports, levelConfig]);

  if (loading) {
    return (
      <div className="flex">
        <Sidebar />
        <div className="ml-72 flex-1 min-h-screen dashboard-shell flex items-center justify-center">
          <div className="text-center">
            <svg className="animate-spin h-14 w-14 text-teal-600 mx-auto mb-4" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.37 0 0 5.37 0 12h4zm2 5.29A7.96 7.96 0 014 12H0c0 3.04 1.14 5.82 3 7.94l3-2.65z"></path>
            </svg>
            <p className="text-slate-700 font-semibold">Loading governance intelligence dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex">
      <Sidebar />
      <div className="ml-72 flex-1 min-h-screen dashboard-shell">
        <div className="dashboard-content max-w-7xl mx-auto px-4 py-10 space-y-8">
          <div className="dashboard-hero p-8 md:p-10">
            <p className="text-emerald-100 uppercase tracking-[0.2em] text-xs mb-3">Government Command Dashboard</p>
            <h1 className="text-3xl md:text-5xl font-bold mb-3">{levelConfig.title}</h1>
            <p className="text-emerald-50 max-w-3xl">{levelConfig.subtitle}</p>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-700 font-medium">
              {error}
            </div>
          )}

          <div className="dashboard-panel p-5">
            <div className="flex flex-wrap gap-3">
              {allowedLevels.map((level) => (
                <button
                  key={level}
                  onClick={() => setActiveLevel(level)}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                    activeLevel === level ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {GOVERNANCE_LEVELS[level].title}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
            {[
              { label: 'Total Cases', value: analytics.totals.total, color: 'bg-slate-900 text-white' },
              { label: 'Unresolved Cases', value: analytics.totals.unresolved, color: 'bg-amber-100 text-amber-800' },
              { label: 'Resolved Cases', value: analytics.totals.resolved, color: 'bg-emerald-100 text-emerald-800' },
              { label: 'High/Critical Cases', value: analytics.totals.critical, color: 'bg-rose-100 text-rose-800' },
              { label: 'Detected Hotspots', value: analytics.totals.hotspotCount, color: 'bg-cyan-100 text-cyan-800' },
            ].map((kpi) => (
              <div key={kpi.label} className="dashboard-panel p-5">
                <p className="text-xs uppercase tracking-wider text-slate-500 mb-2">{kpi.label}</p>
                <p className={`inline-flex px-3 py-1 rounded-full text-2xl font-bold ${kpi.color}`}>{kpi.value}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <div className="xl:col-span-2 dashboard-panel p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-slate-900">Hotspot Map</h2>
                <p className="text-xs text-slate-500">
                  {IS_OFFLINE_MODE
                    ? 'Map source: Local Offline Grid Canvas (live OpenStreetMap disabled)'
                    : 'Map source: OpenStreetMap (free public tiles)'}
                </p>
              </div>
              <div className="rounded-xl overflow-hidden border border-slate-200">
                <MapContainer center={INDIA_CENTER} zoom={INDIA_ZOOM} style={{ height: '430px', width: '100%' }}>
                  {IS_OFFLINE_MODE ? (
                    <OfflineGridTileLayer />
                  ) : (
                    // Live OpenStreetMap tile layer:
                    <TileLayer
                      attribution='&copy; OpenStreetMap contributors'
                      url='https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
                    />
                  )}
                  {analytics.hotspots.map((hotspot) => (
                    <CircleMarker
                      key={hotspot.key}
                      center={[hotspot.latitude, hotspot.longitude]}
                      radius={getRadius(hotspot.count)}
                      pathOptions={{
                        color: getCircleColor(hotspot.count),
                        fillColor: getCircleColor(hotspot.count),
                        fillOpacity: 0.55,
                        weight: 1,
                      }}
                    >
                      <Popup>
                        <div className="space-y-1">
                          <p className="font-semibold text-slate-900">{hotspot.latestAddress}</p>
                          <p className="text-sm">Cases: {hotspot.count}</p>
                          <p className="text-sm">Unresolved: {hotspot.unresolved}</p>
                          <p className="text-sm">High/Critical: {hotspot.critical}</p>
                          <p className="text-sm">Avg Litter Score: {hotspot.avgLitterScore.toFixed(1)}%</p>
                        </div>
                      </Popup>
                    </CircleMarker>
                  ))}
                </MapContainer>
              </div>
            </div>

            <div className="dashboard-panel p-5">
              <h2 className="text-xl font-bold text-slate-900 mb-4">Status Distribution</h2>
              <div className="space-y-3">
                {Object.entries(analytics.statusBreakdown).map(([status, count]) => (
                  <div key={status} className="flex items-center justify-between border border-slate-200 rounded-xl px-3 py-2">
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${statusColors[status] || 'bg-slate-100 text-slate-700'}`}>
                      {status.replace('_', ' ')}
                    </span>
                    <span className="text-lg font-bold text-slate-900">{count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <div className="dashboard-panel p-5">
              <h2 className="text-xl font-bold text-slate-900 mb-4">Case Trend (Recent Months)</h2>
              <div className="space-y-3">
                {analytics.monthlySeries.map((point) => (
                  <div key={point.label}>
                    <div className="flex items-center justify-between text-sm text-slate-600 mb-1">
                      <span>{point.label}</span>
                      <span>{point.count} cases</span>
                    </div>
                    <div className="h-3 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-teal-500 to-cyan-500"
                        style={{ width: `${(point.count / analytics.maxMonthly) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="dashboard-panel p-5">
              <h2 className="text-xl font-bold text-slate-900 mb-4">Priority Action Queue</h2>
              <div className="space-y-3">
                {analytics.actionQueue.length === 0 ? (
                  <p className="text-slate-600">No active hotspots requiring immediate action.</p>
                ) : (
                  analytics.actionQueue.map((item) => (
                    <div key={item.key} className="rounded-xl border border-slate-200 p-3 bg-white">
                      <p className="font-semibold text-slate-900 text-sm">{item.latestAddress}</p>
                      <p className="text-xs text-slate-500 mt-1">
                        {item.unresolved} unresolved / {item.count} total cases
                      </p>
                      <p className="text-xs text-rose-700 mt-1">{item.priority}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="dashboard-panel p-5">
            <h2 className="text-xl font-bold text-slate-900 mb-4">Top Hotspots</h2>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-500 border-b border-slate-200">
                    <th className="py-2">Location</th>
                    <th className="py-2">Total Cases</th>
                    <th className="py-2">Unresolved</th>
                    <th className="py-2">High/Critical</th>
                    <th className="py-2">Avg Litter Score</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.topHotspots.map((hotspot) => (
                    <tr key={hotspot.key} className="border-b border-slate-100">
                      <td className="py-2 pr-3 text-slate-800">{hotspot.latestAddress}</td>
                      <td className="py-2 font-semibold text-slate-900">{hotspot.count}</td>
                      <td className="py-2">{hotspot.unresolved}</td>
                      <td className="py-2">{hotspot.critical}</td>
                      <td className="py-2">{hotspot.avgLitterScore.toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
