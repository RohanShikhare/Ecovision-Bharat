import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from 'react-leaflet';
import {
  AlertCircle,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  MapPin,
} from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import { AppShell } from '../components/AppShell';
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  PageHeader,
  SegmentedTabs,
  Skeleton,
  StatCard,
} from '../components/ui';
import { enrichReportsWithAddress } from '../lib/reportUtils';
import { reportService } from '../services/reportService';

const IS_OFFLINE_MODE = import.meta.env.VITE_OFFLINE_MODE === 'true';
const INDIA_CENTER = [22.9734, 78.6569];
const INDIA_ZOOM = 5;

const GOVERNANCE_LEVELS = {
  municipal: {
    tabLabel: 'Municipal',
    title: 'Municipal Corporation View',
    subtitle: 'Street-level clusters for immediate ward action',
    precision: 2,
    windowDays: 30,
  },
  state: {
    tabLabel: 'State',
    title: 'State Government View',
    subtitle: 'District-scale trends and resource planning',
    precision: 1,
    windowDays: 60,
  },
  central: {
    tabLabel: 'Central',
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

const STATUS_CHART_META = [
  { key: 'pending', label: 'Pending', color: '#D97706' },
  { key: 'verified', label: 'Verified', color: '#1D5FA8' },
  { key: 'in_progress', label: 'In progress', color: '#4338CA' },
  { key: 'resolved', label: 'Resolved', color: '#1F633B' },
  { key: 'rejected', label: 'Rejected', color: '#5C6B63' },
];

const PRIORITY_BADGE_TONE = {
  'Immediate intervention': 'red',
  'Deploy rapid response team': 'orange',
  'Routine monitoring': 'forest',
};

function formatCases(count) {
  return count === 1 ? '1 case' : `${count} cases`;
}

function getCircleColor(count) {
  if (count >= 15) return '#B42318';
  if (count >= 8) return '#9F3A0E';
  if (count >= 4) return '#8A5A00';
  return '#0E3B2C';
}

function getRadius(count) {
  return Math.min(8 + count * 1.4, 24);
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

    if (['pending', 'verified', 'in_progress'].includes(report.status)) {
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
        ctx.fillStyle = '#F0EEE6';
        ctx.fillRect(0, 0, size.x, size.y);
        ctx.strokeStyle = '#E3E0D5';
        ctx.lineWidth = 1;
        ctx.strokeRect(0, 0, size.x, size.y);
        ctx.strokeStyle = '#E8E5DC';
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
        ctx.fillStyle = '#5C6B63';
        ctx.font = '11px sans-serif';
        ctx.fillText(`Offline z${coords.z} (${coords.x},${coords.y})`, 10, 20);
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

function MapResizeHandler() {
  const map = useMap();

  useEffect(() => {
    const container = map.getContainer();
    const invalidate = () => {
      map.invalidateSize({ animate: false });
    };

    const timer = setTimeout(invalidate, 120);
    let observer;
    if (typeof ResizeObserver !== 'undefined' && container) {
      observer = new ResizeObserver(invalidate);
      observer.observe(container);
    }
    window.addEventListener('resize', invalidate);

    return () => {
      clearTimeout(timer);
      observer?.disconnect();
      window.removeEventListener('resize', invalidate);
    };
  }, [map]);

  return null;
}

function StatusDonutChart({ statusBreakdown, total }) {
  const size = 168;
  const strokeWidth = 22;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const segments = useMemo(() => {
    const sized = STATUS_CHART_META.map((item) => {
      const count = statusBreakdown[item.key] || 0;
      const fraction = total > 0 ? count / total : 0;
      return {
        ...item,
        count,
        length: fraction * circumference,
      };
    });

    return sized.map((segment, index) => ({
      ...segment,
      offset: sized.slice(0, index).reduce((sum, prev) => sum + prev.length, 0),
    }));
  }, [statusBreakdown, total, circumference]);

  const summaryLabel = `Status distribution across ${total} total cases: ${segments
    .map((s) => `${s.label} ${s.count}`)
    .join(', ')}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row items-center gap-6">
        <div className="relative shrink-0" style={{ width: size, height: size }}>
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            className="-rotate-90"
            role="img"
            aria-label={summaryLabel}
          >
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="#E3E0D5"
              strokeWidth={strokeWidth}
            />
            {segments.map(
              (seg) =>
                seg.count > 0 && (
                  <circle
                    key={seg.key}
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth={strokeWidth}
                    strokeDasharray={`${seg.length} ${circumference}`}
                    strokeDashoffset={-seg.offset}
                  />
                )
            )}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-serif text-[32px] leading-none tracking-[-0.01em] tabular-nums text-ink">
              {total}
            </span>
            <span className="text-[11px] font-medium text-muted mt-1">Total cases</span>
          </div>
        </div>

        <ul className="w-full space-y-2.5">
          {segments.map((seg) => (
            <li
              key={seg.key}
              className="flex items-center justify-between gap-3 text-sm border-b border-edge/70 pb-2 last:border-0 last:pb-0"
            >
              <span className="flex items-center gap-2 text-ink">
                <span
                  aria-hidden="true"
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: seg.color }}
                />
                <span>{seg.label}</span>
              </span>
              <span className="font-semibold tabular-nums text-ink">{seg.count}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Accessible visually hidden fallback table */}
      <table className="sr-only">
        <caption>Report status distribution</caption>
        <thead>
          <tr>
            <th>Status</th>
            <th>Cases</th>
          </tr>
        </thead>
        <tbody>
          {segments.map((seg) => (
            <tr key={seg.key}>
              <td>{seg.label}</td>
              <td>{seg.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CaseTrendBarChart({ series, maxMonthly }) {
  const [activeIdx, setActiveIdx] = useState(null);
  const svgRef = useRef(null);

  const width = 520;
  const height = 220;
  const pad = { top: 24, right: 16, bottom: 32, left: 34 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const safeMax = Math.max(1, maxMonthly);
  const ticks = [0, Math.ceil(safeMax / 2), safeMax];

  const barStep = plotW / Math.max(1, series.length);
  const barW = Math.min(40, barStep * 0.56);

  const summary = `Monthly case trend: ${series
    .map((p) => `${p.label} ${formatCases(p.count)}`)
    .join(', ')}`;

  const activePoint = activeIdx !== null ? series[activeIdx] : null;

  return (
    <div className="space-y-3">
      <div className="relative">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto overflow-visible"
          role="group"
          aria-label={summary}
        >
          {/* Horizontal gridlines + Y ticks */}
          {ticks.map((tick) => {
            const y = pad.top + plotH - (tick / safeMax) * plotH;
            return (
              <g key={tick}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={width - pad.right}
                  y2={y}
                  stroke="#E3E0D5"
                  strokeDasharray={tick === 0 ? undefined : '3 3'}
                />
                <text
                  x={pad.left - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill="#5C6B63"
                  fontSize="11"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* Bars + X labels */}
          {series.map((point, idx) => {
            const barH = Math.max(2, (point.count / safeMax) * plotH);
            const x = pad.left + idx * barStep + (barStep - barW) / 2;
            const y = pad.top + plotH - barH;
            const isActive = activeIdx === idx;

            return (
              <g
                key={point.label}
                tabIndex={0}
                role="button"
                aria-label={`${point.label}: ${formatCases(point.count)}`}
                onMouseEnter={() => setActiveIdx(idx)}
                onMouseLeave={() => setActiveIdx(null)}
                onFocus={() => setActiveIdx(idx)}
                onBlur={() => setActiveIdx(null)}
                className="cursor-pointer focus:outline-none"
              >
                <rect
                  x={x}
                  y={y}
                  width={barW}
                  height={barH}
                  rx="6"
                  fill={isActive ? '#0A2E22' : point.count > 0 ? '#0E3B2C' : '#E3E0D5'}
                />
                <text
                  x={x + barW / 2}
                  y={height - 10}
                  textAnchor="middle"
                  fill={isActive ? '#14231C' : '#5C6B63'}
                  fontSize="11"
                  fontWeight={isActive ? '600' : '400'}
                >
                  {point.label}
                </text>
              </g>
            );
          })}

          {/* SVG Tooltip on hover/focus */}
          {activePoint && activeIdx !== null && (() => {
            const barH = Math.max(2, (activePoint.count / safeMax) * plotH);
            const cx = pad.left + activeIdx * barStep + barStep / 2;
            const ty = Math.max(4, pad.top + plotH - barH - 28);
            const boxW = 92;
            const boxX = Math.max(pad.left, Math.min(width - pad.right - boxW, cx - boxW / 2));
            return (
              <g pointerEvents="none">
                <rect x={boxX} y={ty} width={boxW} height={22} rx="6" fill="#14231C" />
                <text
                  x={boxX + boxW / 2}
                  y={ty + 15}
                  textAnchor="middle"
                  fill="#F7F5EF"
                  fontSize="11"
                  fontWeight="600"
                >
                  {activePoint.label}: {formatCases(activePoint.count)}
                </text>
              </g>
            );
          })()}
        </svg>
      </div>

      {/* Accessible text fallback */}
      <ul className="sr-only">
        {series.map((point) => (
          <li key={point.label}>
            {point.label}: {formatCases(point.count)}
          </li>
        ))}
      </ul>
    </div>
  );
}

function GovernmentDashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="pb-6 border-b border-edge space-y-2">
        <Skeleton className="h-3 w-40" />
        <Skeleton className="h-10 w-72 max-w-full" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <Skeleton className="h-12 w-full max-w-sm" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Skeleton className="xl:col-span-2 h-96 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    </div>
  );
}

export function GovernmentDashboard() {
  const user = useMemo(() => {
    try {
      const raw = localStorage.getItem('user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, []);

  const userRole = user?.role || localStorage.getItem('userRole') || 'officer';
  const allowedLevels = useMemo(
    () => ROLE_TO_ALLOWED_LEVELS[userRole] || ['municipal'],
    [userRole]
  );

  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeLevel, setActiveLevel] = useState(
    () => ROLE_TO_DEFAULT_LEVEL[userRole] || allowedLevels[0] || 'municipal'
  );

  useEffect(() => {
    setActiveLevel((prev) => {
      if (allowedLevels.includes(prev)) return prev;
      return ROLE_TO_DEFAULT_LEVEL[userRole] || allowedLevels[0] || 'municipal';
    });
  }, [userRole, allowedLevels]);

  useEffect(() => {
    let active = true;

    const fetchReports = async () => {
      try {
        setLoading(true);
        setError('');
        const allReports = await reportService.getAllReports();
        const reportsWithAddress = await enrichReportsWithAddress(allReports || []);
        if (active) setReports(reportsWithAddress);
      } catch (err) {
        if (active) setError(err?.error || 'Unable to load government dashboard data.');
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchReports();
    return () => {
      active = false;
    };
  }, []);

  const levelConfig = GOVERNANCE_LEVELS[activeLevel] || GOVERNANCE_LEVELS.municipal;

  const levelTabs = useMemo(
    () =>
      allowedLevels.map((lvl) => ({
        value: lvl,
        label: GOVERNANCE_LEVELS[lvl].tabLabel,
      })),
    [allowedLevels]
  );

  const analytics = useMemo(() => {
    const reportsWithCoordinates = reports.filter(
      (r) => Number.isFinite(r.latitude) && Number.isFinite(r.longitude)
    );
    const hotspots = groupHotspots(reportsWithCoordinates, levelConfig.precision);

    const total = reports.length;
    const unresolved = reports.filter((r) =>
      ['pending', 'verified', 'in_progress'].includes(r.status)
    ).length;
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
          h.unresolved >= 10 || h.critical >= 5
            ? 'Immediate intervention'
            : h.unresolved >= 5
              ? 'Deploy rapid response team'
              : 'Routine monitoring',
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

  return (
    <AppShell>
      {loading ? (
        <GovernmentDashboardSkeleton />
      ) : (
        <div className="space-y-6 animate-fade-up min-w-0">
          <PageHeader
            eyebrow={levelConfig.title}
            title="Government Command Dashboard"
            subtitle={levelConfig.subtitle}
          />

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-[#F7BEBA] bg-[#FEE4E2] px-4 py-3 text-sm text-[#B42318]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {levelTabs.length > 1 && (
            <SegmentedTabs
              tabs={levelTabs}
              value={activeLevel}
              onChange={setActiveLevel}
              ariaLabel="Governance view level"
            />
          )}

          {/* 5 KPI StatCards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
            <StatCard label="Total cases" value={analytics.totals.total} icon={BarChart3} />
            <StatCard label="Unresolved" value={analytics.totals.unresolved} icon={Clock} />
            <StatCard label="Resolved" value={analytics.totals.resolved} icon={CheckCircle2} />
            <StatCard
              label="High priority"
              value={analytics.totals.critical}
              icon={AlertTriangle}
            />
            <StatCard
              label="Hotspots"
              value={analytics.totals.hotspotCount}
              icon={MapPin}
            />
          </div>

          {/* Hotspot Map + Status Distribution */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 min-w-0">
            <Card className="xl:col-span-2 min-w-0">
              <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <CardTitle>Hotspot Map</CardTitle>
                  <p className="text-xs text-muted">
                    {IS_OFFLINE_MODE
                      ? 'Offline grid tiles (live OpenStreetMap disabled)'
                      : 'OpenStreetMap'}
                  </p>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 min-w-0">
                <div className="h-[320px] md:h-[440px] w-full min-w-0 rounded-xl overflow-hidden border border-edge bg-subtle">
                  <MapContainer
                    center={INDIA_CENTER}
                    zoom={INDIA_ZOOM}
                    className="h-full w-full"
                  >
                    <MapResizeHandler />
                    {IS_OFFLINE_MODE ? (
                      <OfflineGridTileLayer />
                    ) : (
                      <TileLayer
                        attribution="&copy; OpenStreetMap contributors"
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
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
                          fillOpacity: 0.65,
                          weight: 1.5,
                        }}
                      >
                        <Popup>
                          <div className="space-y-1 text-ink font-sans min-w-[180px]">
                            <p className="font-semibold text-xs text-ink">
                              {hotspot.latestAddress}
                            </p>
                            <p className="text-xs text-muted tabular-nums">
                              Cases: <span className="font-semibold text-ink">{hotspot.count}</span>
                            </p>
                            <p className="text-xs text-muted tabular-nums">
                              Unresolved:{' '}
                              <span className="font-semibold text-ink">{hotspot.unresolved}</span>
                            </p>
                            <p className="text-xs text-muted tabular-nums">
                              High/Critical:{' '}
                              <span className="font-semibold text-ink">{hotspot.critical}</span>
                            </p>
                            <p className="text-xs text-muted tabular-nums">
                              Avg Litter:{' '}
                              <span className="font-semibold text-ink">
                                {hotspot.avgLitterScore.toFixed(1)}%
                              </span>
                            </p>
                          </div>
                        </Popup>
                      </CircleMarker>
                    ))}
                  </MapContainer>
                </div>

                {/* Clean severity legend */}
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
                  <div className="flex flex-wrap items-center gap-4">
                    {[
                      { label: '1–3 cases', color: '#0E3B2C' },
                      { label: '4–7 cases', color: '#8A5A00' },
                      { label: '8–14 cases', color: '#9F3A0E' },
                      { label: '15+ cases', color: '#B42318' },
                    ].map((item) => (
                      <span key={item.label} className="inline-flex items-center gap-1.5">
                        <span
                          aria-hidden="true"
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        <span>{item.label}</span>
                      </span>
                    ))}
                  </div>
                  {analytics.hotspots.length === 0 && (
                    <span>No geotagged reports available for map rendering.</span>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="min-w-0">
              <CardHeader>
                <CardTitle>Status Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <StatusDonutChart
                  statusBreakdown={analytics.statusBreakdown}
                  total={analytics.totals.total}
                />
              </CardContent>
            </Card>
          </div>

          {/* Case Trend Chart + Priority Action Queue */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 min-w-0">
            <Card className="min-w-0">
              <CardHeader>
                <CardTitle>Case Trend (Recent Months)</CardTitle>
              </CardHeader>
              <CardContent>
                <CaseTrendBarChart
                  series={analytics.monthlySeries}
                  maxMonthly={analytics.maxMonthly}
                />
              </CardContent>
            </Card>

            <Card className="min-w-0">
              <CardHeader>
                <CardTitle>Priority Action Queue</CardTitle>
              </CardHeader>
              <CardContent>
                {analytics.actionQueue.length === 0 ? (
                  <EmptyState
                    icon={CheckCircle2}
                    title="Queue clear"
                    description="No active hotspots requiring immediate action."
                  />
                ) : (
                  <ul className="space-y-3">
                    {analytics.actionQueue.map((item) => (
                      <li
                        key={item.key}
                        className="rounded-xl border border-edge bg-paper/60 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink truncate">
                            {item.latestAddress}
                          </p>
                          <p className="text-xs text-muted tabular-nums mt-0.5">
                            {item.unresolved} unresolved &middot;{' '}
                            {item.priority === 'Immediate intervention'
                              ? 'Dispatch sanitation supervisor'
                              : item.priority === 'Deploy rapid response team'
                                ? 'Assign rapid cleanup crew'
                                : 'Keep under scheduled ward sweep'}
                          </p>
                        </div>
                        <Badge
                          tone={PRIORITY_BADGE_TONE[item.priority] || 'forest'}
                          className="self-start sm:self-center shrink-0"
                        >
                          {item.priority}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Top Hotspots: Table on md+, stacked cards on mobile */}
          <Card className="min-w-0">
            <CardHeader>
              <CardTitle>Top Hotspots</CardTitle>
            </CardHeader>
            <CardContent>
              {analytics.topHotspots.length === 0 ? (
                <EmptyState
                  icon={MapPin}
                  title="No hotspot clusters"
                  description="No geotagged reports available for map rendering."
                />
              ) : (
                <>
                  {/* Desktop Table (md+) */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="min-w-full text-sm">
                      <thead>
                        <tr className="text-left text-xs uppercase tracking-wider text-muted border-b border-edge">
                          <th className="py-2.5 pr-4 font-semibold">Location</th>
                          <th className="py-2.5 px-3 font-semibold text-right">Total Cases</th>
                          <th className="py-2.5 px-3 font-semibold text-right">Unresolved</th>
                          <th className="py-2.5 px-3 font-semibold text-right">High/Critical</th>
                          <th className="py-2.5 pl-3 font-semibold text-right">Avg Litter Score</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-edge">
                        {analytics.topHotspots.map((hotspot) => (
                          <tr key={hotspot.key} className="hover:bg-paper/60 transition-colors">
                            <td className="py-3 pr-4 font-medium text-ink">
                              {hotspot.latestAddress}
                            </td>
                            <td className="py-3 px-3 text-right font-semibold text-ink tabular-nums">
                              {hotspot.count}
                            </td>
                            <td className="py-3 px-3 text-right text-ink tabular-nums">
                              {hotspot.unresolved}
                            </td>
                            <td className="py-3 px-3 text-right text-ink tabular-nums">
                              {hotspot.critical}
                            </td>
                            <td className="py-3 pl-3 text-right font-semibold text-ink tabular-nums">
                              {hotspot.avgLitterScore.toFixed(1)}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Stacked Cards (< md) */}
                  <div className="md:hidden space-y-3">
                    {analytics.topHotspots.map((hotspot) => (
                      <div
                        key={hotspot.key}
                        className="rounded-xl border border-edge bg-paper/60 p-4 space-y-3"
                      >
                        <p className="text-sm font-semibold text-ink leading-snug">
                          {hotspot.latestAddress}
                        </p>
                        <dl className="grid grid-cols-2 gap-2 text-xs">
                          <div className="rounded-lg bg-white border border-edge p-2.5">
                            <dt className="text-muted">Total cases</dt>
                            <dd className="font-semibold text-ink tabular-nums mt-0.5">
                              {hotspot.count}
                            </dd>
                          </div>
                          <div className="rounded-lg bg-white border border-edge p-2.5">
                            <dt className="text-muted">Unresolved</dt>
                            <dd className="font-semibold text-ink tabular-nums mt-0.5">
                              {hotspot.unresolved}
                            </dd>
                          </div>
                          <div className="rounded-lg bg-white border border-edge p-2.5">
                            <dt className="text-muted">High / Critical</dt>
                            <dd className="font-semibold text-ink tabular-nums mt-0.5">
                              {hotspot.critical}
                            </dd>
                          </div>
                          <div className="rounded-lg bg-white border border-edge p-2.5">
                            <dt className="text-muted">Avg litter score</dt>
                            <dd className="font-semibold text-ink tabular-nums mt-0.5">
                              {hotspot.avgLitterScore.toFixed(1)}%
                            </dd>
                          </div>
                        </dl>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
