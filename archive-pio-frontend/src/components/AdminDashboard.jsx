import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import { Download, Home, ClipboardList, BarChart3, FileText, Image as ImageIcon, ClipboardCheck, MessageCircle } from 'lucide-react';
import L from 'leaflet';
import 'leaflet.heat';
import 'leaflet/dist/leaflet.css';
import api from '../services/api';
import AdminAnnouncement from './AdminAnnouncement';
import RequestDetailModal from './RequestDetailModal';
import MediaArchive from './MediaArchive';

const GUMACA_CENTER = [13.9215, 122.1015];
const GUMACA_BOUNDS = [
    [13.7906657, 122.0193583],
    [14.0030234, 122.2180937],
];
const GUMACA_BOUNDARY_URL = 'https://nominatim.openstreetmap.org/search?format=geojson&polygon_geojson=1&addressdetails=1&q=Gumaca%2C%20Quezon%2C%20Philippines';
const ACCIDENT_TYPES = ['Motorcycle Accident', 'Vehicle Collision', 'Pedestrian Accident', 'Bicycle Accident', 'Other'];
const DISASTER_TYPES = ['Flood', 'Strong Wind', 'Landslide', 'Fire', 'Storm Surge', 'Other'];

const isWithinGumacaBounds = (lat, lng) => (
    lat >= GUMACA_BOUNDS[0][0]
    && lat <= GUMACA_BOUNDS[1][0]
    && lng >= GUMACA_BOUNDS[0][1]
    && lng <= GUMACA_BOUNDS[1][1]
);

function hashString(value = '') {
    return String(value).split('').reduce((hash, char) => (
        ((hash << 5) - hash + char.charCodeAt(0)) >>> 0
    ), 0);
}

function getBarangayFallbackCoordinate(barangay, index) {
    const hash = hashString(barangay || `request-${index}`);
    const lat = 13.835 + ((hash % 1000) / 999) * 0.115;
    const lng = 122.045 + ((Math.floor(hash / 1000) % 1000) / 999) * 0.145;
    return [Number(lat.toFixed(6)), Number(lng.toFixed(6))];
}

function getMarkerCoordinate(point, index) {
    const lat = Number(point.latitude);
    const lng = Number(point.longitude);
    if (!Number.isNaN(lat) && !Number.isNaN(lng) && isWithinGumacaBounds(lat, lng)) {
        return [lat, lng];
    }

    return getBarangayFallbackCoordinate(
        point.requester_barangay_display || point.barangay || point.requester_barangay,
        index
    );
}

function getReportText(point) {
    return `${point.request_type || ''} ${point.request_type_display || ''} ${point.details || ''}`.toLowerCase();
}

function includesAny(text, terms) {
    return terms.some((term) => text.includes(term));
}

function getAccidentType(point) {
    const text = getReportText(point);
    if (includesAny(text, ['motorcycle', 'motorbike'])) return 'Motorcycle Accident';
    if (includesAny(text, ['collision', 'vehicle', 'car ', 'truck', 'bus', 'jeep'])) return 'Vehicle Collision';
    if (includesAny(text, ['pedestrian', 'hit and run', 'hit-and-run'])) return 'Pedestrian Accident';
    if (includesAny(text, ['bicycle', 'bike'])) return 'Bicycle Accident';
    if (includesAny(text, ['accident', 'crash', 'injury', 'injured', 'fatal'])) return 'Other';
    return null;
}

function getDisasterType(point) {
    const text = getReportText(point);
    if (includesAny(text, ['flood', 'baha', 'rainfall'])) return 'Flood';
    if (includesAny(text, ['strong wind', 'wind', 'hanging', 'gust'])) return 'Strong Wind';
    if (includesAny(text, ['landslide', 'erosion'])) return 'Landslide';
    if (includesAny(text, ['fire', 'sunog'])) return 'Fire';
    if (includesAny(text, ['storm surge', 'coastal surge'])) return 'Storm Surge';
    if (includesAny(text, ['disaster', 'storm', 'typhoon', 'evacuation', 'calamity'])) return 'Other';
    return null;
}

function countMatches(records, terms) {
    return records.reduce((total, record) => total + (includesAny(getReportText(record), terms) ? 1 : 0), 0);
}

function getMonthKey(value) {
    const date = value ? new Date(value) : new Date();
    if (Number.isNaN(date.getTime())) return 'Unknown';
    return date.toISOString().slice(0, 7);
}

function summarizeByMonth(records) {
    const counts = records.reduce((acc, record) => {
        const key = getMonthKey(record.submitted_at);
        acc[key] = (acc[key] || 0) + 1;
        return acc;
    }, {});
    return Object.entries(counts).sort(([a], [b]) => a.localeCompare(b)).map(([month, total]) => ({ month, total }));
}

function summarizeByType(records, types, typeGetter) {
    return types.map((type) => ({
        type,
        count: records.filter((record) => (typeGetter(record) || 'Other') === type).length,
    }));
}

function getRiskLabel(count, highText, mediumText, lowText) {
    if (count >= 5) return highText;
    if (count >= 2) return mediumText;
    return lowText;
}

function summarizeBarangays(records, highText, mediumText, lowText) {
    const counts = records.reduce((acc, record) => {
        const barangay = record.requester_barangay_display || record.barangay || 'Unknown Barangay';
        acc[barangay] = (acc[barangay] || 0) + 1;
        return acc;
    }, {});

    return Object.entries(counts)
        .map(([barangay, count]) => ({
            barangay,
            count,
            label: getRiskLabel(count, highText, mediumText, lowText),
        }))
        .sort((a, b) => b.count - a.count);
}

function getMostCommon(items, emptyLabel = 'No Data') {
    const best = [...items].sort((a, b) => b.count - a.count)[0];
    return best?.count ? best.type || best.barangay : emptyLabel;
}

function maxMetric(values) {
    return values?.length ? Math.max(...values) : 0;
}

function toLatLngRing(ring) {
    return ring.map(([lng, lat]) => [lat, lng]);
}

function getBoundaryMaskRings(geoJson) {
    const feature = geoJson?.features?.[0];
    const geometry = feature?.geometry;
    if (!geometry) return null;

    const outerWorldRing = [
        [90, -180],
        [90, 180],
        [-90, 180],
        [-90, -180],
    ];

    if (geometry.type === 'Polygon') {
        return [outerWorldRing, ...geometry.coordinates.map(toLatLngRing)];
    }

    if (geometry.type === 'MultiPolygon') {
        return [
            outerWorldRing,
            ...geometry.coordinates.flatMap((polygon) => polygon.map(toLatLngRing)),
        ];
    }

    return null;
}

function GumacaBoundaryLayers() {
    const map = useMap();

    useEffect(() => {
        let cancelled = false;
        const createdLayers = [];

        async function loadBoundary() {
            const response = await fetch(GUMACA_BOUNDARY_URL);
            const geoJson = await response.json();
            if (cancelled) return;

            if (!map.getPane('gumaca-mask')) {
                map.createPane('gumaca-mask');
                map.getPane('gumaca-mask').style.zIndex = 430;
            }
            if (!map.getPane('gumaca-boundary')) {
                map.createPane('gumaca-boundary');
                map.getPane('gumaca-boundary').style.zIndex = 460;
            }
            if (!map.getPane('gumaca-labels')) {
                map.createPane('gumaca-labels');
                map.getPane('gumaca-labels').style.zIndex = 470;
            }

            const maskRings = getBoundaryMaskRings(geoJson);
            if (maskRings) {
                const maskLayer = L.polygon(maskRings, {
                    pane: 'gumaca-mask',
                    stroke: false,
                    fillColor: '#ffffff',
                    fillOpacity: 0.12,
                    fillRule: 'evenodd',
                    interactive: false,
                }).addTo(map);
                createdLayers.push(maskLayer);
            }

            const boundaryLayer = L.geoJSON(geoJson, {
                pane: 'gumaca-boundary',
                style: {
                    color: '#000',
                    weight: 3,
                    dashArray: '6,4',
                    fillColor: 'transparent',
                    fillOpacity: 0,
                },
                onEachFeature: (feature, layer) => {
                    const props = feature.properties || {};
                    const isBarangay = props.admin_level === '10' || props.place === 'barangay';
                    if (isBarangay && props.name) {
                        layer.bindTooltip(props.name, {
                            permanent: true,
                            direction: 'center',
                            pane: 'gumaca-labels',
                            className: 'barangay-map-label',
                        });
                    }
                },
            }).addTo(map);
            createdLayers.push(boundaryLayer);

            const boundaryBounds = boundaryLayer.getBounds();
            map.fitBounds(boundaryBounds, { padding: [20, 20] });
            map.setMaxBounds(boundaryBounds);
            map.options.maxBoundsViscosity = 1;
        }

        loadBoundary().catch(() => {
            if (cancelled) return;
            map.fitBounds(GUMACA_BOUNDS, { padding: [20, 20] });
            map.setMaxBounds(GUMACA_BOUNDS);
            map.options.maxBoundsViscosity = 1;
        });

        return () => {
            cancelled = true;
            createdLayers.forEach((layer) => {
                map.removeLayer(layer);
            });
        };
    }, [map]);

    return null;
}

function HeatmapLayer({ points }) {
    const map = useMap();

    useEffect(() => {
        if (!points.length || !L.heatLayer) return undefined;

        const layer = L.heatLayer(points, {
            radius: 34,
            blur: 22,
            maxZoom: 14,
            gradient: {
                0.2: '#22c55e',
                0.55: '#f97316',
                1: '#dc2626',
            },
        }).addTo(map);

        return () => {
            map.removeLayer(layer);
        };
    }, [map, points]);

    return null;
}

function MiniLineChart({ data, color = '#2563eb' }) {
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const values = data.length ? data.map((item) => item.total) : [0];
    const maxValue = Math.max(...values, 1);
    const width = 600;
    const height = 240;
    const points = data.map((item, index) => {
        const x = 54 + ((width - 92) / Math.max(data.length - 1, 1)) * index;
        const y = height - 42 - ((height - 82) * item.total) / maxValue;
        return { ...item, x, y };
    });
    const path = points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ');
    const areaPath = `${path} L ${points[points.length - 1].x} 198 L 54 198 Z`;

    return (
        <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto' }}>
            <defs>
                <linearGradient id={`gradient-${color}`} x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor={color} stopOpacity="0.15" />
                    <stop offset="100%" stopColor={color} stopOpacity="0" />
                </linearGradient>
                <filter id="chartShadow">
                    <feGaussianBlur in="SourceGraphic" stdDeviation="1.5" />
                </filter>
            </defs>
            <rect x="0" y="0" width={width} height={height} rx="18" fill="#f8fbff" stroke="#e5eef5" strokeWidth="1" />

            {/* Grid lines */}
            {[0.25, 0.5, 0.75].map((ratio) => (
                <line key={`grid-${ratio}`} x1="54" y1={198 - (170 * ratio)} x2="566" y2={198 - (170 * ratio)} stroke="#e8f0f8" strokeWidth="1" strokeDasharray="2,2" />
            ))}

            {/* Y-axis */}
            <line x1="54" y1="28" x2="54" y2="198" stroke="#cbd5e1" strokeWidth="1.5" />
            {/* X-axis */}
            <line x1="54" y1="198" x2="566" y2="198" stroke="#cbd5e1" strokeWidth="1.5" />

            {/* Area fill under line */}
            {path && <path d={areaPath} fill={`url(#gradient-${color})`} />}

            {/* Line with shadow */}
            {path && <path d={path} fill="none" stroke={color} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.2" filter="url(#chartShadow)" />}
            {path && <path d={path} fill="none" stroke={color} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />}

            {/* Data points and labels */}
            {points.map((point) => {
                const monthNum = parseInt(point.month.slice(5), 10) - 1;
                const monthName = monthNames[monthNum] || 'Jan';
                return (
                    <g key={point.month}>
                        <circle cx={point.x} cy={point.y} r="6" fill="#fff" stroke={color} strokeWidth="2.5" />
                        <text x={point.x} y="220" textAnchor="middle" fontSize="12" fontWeight="500" fill="#334155">{monthName}</text>
                        <text x={point.x} y={point.y - 12} textAnchor="middle" fontSize="11" fontWeight="600" fill={color} opacity="0.9">{point.total}</text>
                    </g>
                );
            })}
        </svg>
    );
}

function HorizontalBars({ data, color = '#2563eb' }) {
    const maxValue = Math.max(...data.map((item) => item.count), 1);
    return (
        <div style={{ display: 'grid', gap: '0.85rem' }}>
            {data.map((item) => (
                <div key={item.type}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', marginBottom: '0.35rem', color: '#334155', fontWeight: 600 }}>
                        <span>{item.type}</span>
                        <span>{item.count}</span>
                    </div>
                    <div style={{ height: '10px', background: '#e8eef7', borderRadius: '999px', overflow: 'hidden' }}>
                        <div style={{ width: `${(item.count / maxValue) * 100}%`, height: '100%', background: color, borderRadius: '999px' }} />
                    </div>
                </div>
            ))}
        </div>
    );
}

function AnalyticsKpiCards({ items }) {
    return (
        <div className="analytics-kpi-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '1rem' }}>
            {items.map((item) => (
                <div key={item.label} style={{
                    background: '#f8fbff',
                    borderRadius: '14px',
                    padding: '1.2rem 1.5rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    border: '1px solid #e8eff9',
                    minHeight: '100px',
                    gap: '1rem',
                }}>
                    <strong>{item.value}</strong>
                    <span>{item.label}</span>
                </div>
            ))}
        </div>
    );
}

export default function AdminDashboard() {
    const navigate = useNavigate();
    const username = localStorage.getItem('adminUsername');
    const token = localStorage.getItem('adminAccessToken');
    const [activeSection, setActiveSection] = useState('overview');
    const [requests, setRequests] = useState([]);
    const [analytics, setAnalytics] = useState([]);
    const [logs, setLogs] = useState([]);
    const [attachments, setAttachments] = useState([]);
    const [statusOptions, setStatusOptions] = useState({});
    const [manageStatusFilter, setManageStatusFilter] = useState('all');
    const [detailId, setDetailId] = useState(null);
    const [statistics, setStatistics] = useState({ total: 0, pending: 0, approved: 0, rejected: 0 });
    const [monthlyOverview, setMonthlyOverview] = useState([]);
    const [geoData, setGeoData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [reportMessage, setReportMessage] = useState('');
    const [approvalModal, setApprovalModal] = useState({ show: false, requestId: null, type: null });
    const [approvalRemarks, setApprovalRemarks] = useState('');
    const [unreadNotifications, setUnreadNotifications] = useState(0);
    const [latestNotification, setLatestNotification] = useState(null);
    const [showNotificationPopup, setShowNotificationPopup] = useState(false);
    const [notificationPopupDismissed, setNotificationPopupDismissed] = useState(false);
    const [lastNotificationId, setLastNotificationId] = useState(null);
    const [reportType, setReportType] = useState('weekly');
    const [reportStartDate, setReportStartDate] = useState(() => {
        const d = new Date();
        d.setDate(d.getDate() - 7);
        return d.toISOString().slice(0, 10);
    });
    const [reportEndDate, setReportEndDate] = useState(() => new Date().toISOString().slice(0, 10));
    const [reportCategory, setReportCategory] = useState('all');
    const [reportStatus, setReportStatus] = useState('all');
    const [mediaSearch, setMediaSearch] = useState('');
    const [mediaCategory, setMediaCategory] = useState('all');
    const [mediaYear, setMediaYear] = useState('all');
    const [uploadFiles, setUploadFiles] = useState([]);
    const [uploadRequestId, setUploadRequestId] = useState('');
    const [uploadStatus, setUploadStatus] = useState('');
    const [uploading, setUploading] = useState(false);
    const [accidentReportForm, setAccidentReportForm] = useState({
        accident_type: ACCIDENT_TYPES[0],
        barangay: '',
        severity: 'minor',
        injured_count: 0,
        fatality_count: 0,
        date_reported: new Date().toISOString().slice(0, 10),
        description: '',
    });
    const [accidentUploadStatus, setAccidentUploadStatus] = useState('');
    const [accidentUploading, setAccidentUploading] = useState(false);
    const [disasterReportForm, setDisasterReportForm] = useState({
        disaster_type: DISASTER_TYPES[0],
        barangay: '',
        severity: 'low',
        affected_families: 0,
        evacuated_persons: 0,
        active_advisory: false,
        date_reported: new Date().toISOString().slice(0, 10),
        description: '',
    });
    const [disasterUploadStatus, setDisasterUploadStatus] = useState('');
    const [disasterUploading, setDisasterUploading] = useState(false);
    const [logSearch, setLogSearch] = useState('');
    const [logFilter, setLogFilter] = useState('all');
    const [analyticsTab, setAnalyticsTab] = useState('requests');
    const [generatedAdvisory, setGeneratedAdvisory] = useState('');
    const [weatherForecast, setWeatherForecast] = useState(null);
    const [accidentAnalytics, setAccidentAnalytics] = useState(null);
    const [disasterAnalytics, setDisasterAnalytics] = useState(null);
    const [predictiveAdvisory, setPredictiveAdvisory] = useState(null);

    useEffect(() => {
        if (token) {
            fetchDashboardData();
        }
    }, [token]);

    useEffect(() => {
        if (!uploadRequestId && requests.length) {
            setUploadRequestId(requests[0].request_id);
        }
    }, [requests, uploadRequestId]);

    useEffect(() => {
        if (analyticsTab !== 'disasters' || weatherForecast) return;

        fetch('https://api.open-meteo.com/v1/forecast?latitude=13.9215&longitude=122.1015&daily=precipitation_probability_max,precipitation_sum,wind_gusts_10m_max&forecast_days=3&timezone=Asia%2FManila')
            .then((response) => response.json())
            .then((data) => setWeatherForecast(data.daily || null))
            .catch(() => setWeatherForecast({ unavailable: true }));
    }, [analyticsTab, weatherForecast]);

    useEffect(() => {
        if (!showNotificationPopup || notificationPopupDismissed) return undefined;

        const timer = setTimeout(() => {
            setShowNotificationPopup(false);
            setNotificationPopupDismissed(true);
        }, 8000);

        return () => clearTimeout(timer);
    }, [showNotificationPopup, notificationPopupDismissed]);

    // ─── Styles ───────────────────────────────────────────────────────────────
    const buttonStyle = {
        padding: '0.9rem 1.2rem',
        cursor: 'pointer',
        borderRadius: '12px',
        border: '1px solid #0f172a',
        backgroundColor: '#0f172a',
        color: '#f8fafc',
        fontWeight: '700',
        letterSpacing: '0.01em',
        transition: 'background 0.2s ease, transform 0.2s ease',
    };

    const formFieldStyle = {
        width: '100%',
        maxWidth: '420px',
        padding: '0.85rem 1rem',
        borderRadius: '12px',
        border: '1px solid #d1d5db',
        background: '#fff',
        boxSizing: 'border-box',
    };

    const formFieldMedium = {
        ...formFieldStyle,
        maxWidth: '320px',
    };

    const formFieldDate = {
        ...formFieldStyle,
        maxWidth: '260px',
    };

    const formFieldSmall = {
        ...formFieldStyle,
        maxWidth: '160px',
        padding: '0.65rem 0.9rem',
    };

    const cardStyle = {
        textAlign: 'left',
        padding: '1.3rem',
        borderRadius: '16px',
        border: '1px solid #e0e0e0',
        backgroundColor: '#fff',
        cursor: 'pointer',
        minHeight: '150px',
        transition: 'border-color 0.2s ease, background 0.2s ease',
    };

    const sidebarStyle = {
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        background: '#0b1020',
        color: '#f8fafc',
        borderRadius: '0',
        padding: '1.25rem',
        position: 'sticky',
        top: '0',
        alignSelf: 'flex-start',
        boxShadow: 'none',
        border: 'none',
        maxHeight: '100vh',
        overflowY: 'auto',
    };

    const sidebarBrandStyle = {
        display: 'flex',
        alignItems: 'center',
        gap: '0.85rem',
        marginBottom: '1.5rem',
    };

    const sidebarSectionHeaderStyle = {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '0.9rem',
    };

    const sidebarNavPanelStyle = {
        display: 'grid',
        gap: '0.5rem',
        background: 'transparent',
        borderRadius: '0',
        border: 'none',
        padding: '0',
    };

    const logoMarkStyle = {
        width: '44px',
        height: '44px',
        borderRadius: '8px',
        background: '#fbbf24',
        display: 'grid',
        placeItems: 'center',
        fontSize: '1rem',
        fontWeight: '800',
        color: '#111827',
        boxShadow: 'none',
    };

    const logoTitleStyle = {
        fontSize: '0.95rem',
        fontWeight: '700',
        letterSpacing: '0.05em',
        textTransform: 'uppercase',
    };

    const logoSubtitleStyle = {
        fontSize: '0.75rem',
        color: '#94a3b8',
        marginTop: '0.1rem',
    };

    const sidebarNavStyle = {
        display: 'grid',
        gap: '0.75rem',
    };

    const sidebarNavItemStyle = {
        width: '100%',
        textAlign: 'left',
        padding: '0.75rem 1rem',
        borderRadius: '8px',
        border: 'none',
        background: 'transparent',
        color: '#cbd5e1',
        cursor: 'pointer',
        fontSize: '0.9rem',
        fontWeight: '500',
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
        transition: 'background 0.2s ease, color 0.2s ease',
    };

    const sidebarNavItemActiveStyle = {
        background: '#1e3a8a',
        borderColor: 'transparent',
        color: '#ffffff',
        boxShadow: 'none',
        transform: 'none',
    };

    const sidebarLogoutButtonStyle = {
        width: '100%',
        padding: '0.75rem 1rem',
        borderRadius: '8px',
        border: 'none',
        background: 'transparent',
        color: '#cbd5e1',
        cursor: 'pointer',
        fontSize: '0.9rem',
        fontWeight: '500',
        marginTop: 'auto',
        transition: 'background 0.2s ease, color 0.2s ease',
        boxShadow: 'none',
    };

    const statCardStyle = {
        background: '#f8fbff',
        borderRadius: '14px',
        padding: '1.2rem 1.5rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        border: '1px solid #e8eff9',
        minHeight: '100px',
    };

    const panelStyle = {
        backgroundColor: '#ffffff',
        borderRadius: '18px',
        padding: '1.6rem',
        border: '1px solid #e5efff',
        boxShadow: '0 14px 32px rgba(15, 23, 42, 0.08)',
    };

    const thStyle = {
        padding: '0.9rem',
        textAlign: 'left',
        color: '#333',
        fontWeight: '600',
    };

    const tdStyle = {
        padding: '0.9rem',
        verticalAlign: 'top',
        color: '#444',
    };

    const actionButtonStyle = {
        padding: '0.45rem 0.8rem',
        border: 'none',
        borderRadius: '8px',
        background: '#0563c1',
        color: '#fff',
        cursor: 'pointer',
        marginRight: '0.5rem',
    };

    const logItemStyle = {
        border: '1px solid #e6ecf7',
        borderRadius: '12px',
        padding: '1rem',
        backgroundColor: '#fff',
    };

    const handleLogout = () => {
        localStorage.removeItem('adminAccessToken');
        localStorage.removeItem('adminRefreshToken');
        localStorage.removeItem('adminUsername');
        navigate('/admin/login');
    };

    const fetchDashboardData = async () => {
        setLoading(true);
        setError('');
        try {
            const [requestRes, pendingRes, approvedRes, rejectedRes, statusRes, analyticsRes, monthlyRes, dashboardRes, logsRes, attachmentRes, accidentRes, disasterRes, advisoryRes, notificationRes, notificationCountRes] = await Promise.all([
                api.get('/requests/?page_size=10&ordering=-submitted_at'),
                api.get('/requests/?page_size=1&status=pending'),
                api.get('/requests/?page_size=1&status=approved'),
                api.get('/requests/?page_size=1&status=rejected'),
                api.get('/statuses/'),
                api.get('/requests/analytics/'),
                api.get('/requests/monthly_summary/'),
                api.get('/dashboard/stats/'),
                api.get('/activity-logs/?page_size=10'),
                api.get('/attachments/?page_size=100&ordering=-attachment_id'),
                api.get('/analytics/accidents/'),
                api.get('/analytics/disasters/'),
                api.get('/analytics/disasters/predictive-advisory/'),
                api.get('/notifications/?page_size=1&ordering=-created_at'),
                api.get('/notifications/unread_count/'),
            ]);

            setRequests(requestRes.data.results);
            setStatistics({
                total: requestRes.data.count,
                pending: pendingRes.data.count,
                approved: approvedRes.data.count,
                rejected: rejectedRes.data.count,
            });
            const attachmentsList = Array.isArray(attachmentRes.data)
                ? attachmentRes.data
                : attachmentRes.data?.results || [];
            setAttachments(attachmentsList);

            const statusMap = {};
            // Support both paginated and non-paginated responses
            const statusItems = Array.isArray(statusRes.data)
                ? statusRes.data
                : statusRes.data?.results || [];
            statusItems.forEach((item) => {
                statusMap[item.status_name.toLowerCase()] = item.status_id;
            });
            setStatusOptions(statusMap);
            setAnalytics(analyticsRes.data);
            setMonthlyOverview(monthlyRes.data);
            setGeoData(dashboardRes.data.geo_data || []);
            setLogs(logsRes.data.results);
            setAccidentAnalytics(accidentRes.data);
            setDisasterAnalytics(disasterRes.data);
            setPredictiveAdvisory(advisoryRes.data);

            const fetchedNotifications = Array.isArray(notificationRes.data)
                ? notificationRes.data
                : notificationRes.data?.results || [];
            const latest = fetchedNotifications[0] || null;
            setLatestNotification(latest);
            const unreadCount = notificationCountRes.data?.unread_count || 0;
            setUnreadNotifications(unreadCount);

            if (latest && latest.notification_id !== lastNotificationId) {
                setShowNotificationPopup(unreadCount > 0);
                setNotificationPopupDismissed(false);
                setLastNotificationId(latest.notification_id);
            }
        } catch (err) {
            console.error('Dashboard data load error:', err);
            if (err.response?.status === 401) {
                handleLogout();
                return;
            }
            const serverMsg = err.response?.data?.detail || err.response?.data || err.message;
            setError(
                serverMsg || 'Unable to load dashboard data. Please refresh or try again later.'
            );
        } finally {
            setLoading(false);
        }
    };

    const handleApproveRequest = (requestId) => {
        setApprovalModal({ show: true, requestId, type: 'approve' });
        setApprovalRemarks('');
    };

    const handleRejectRequest = (requestId) => {
        setApprovalModal({ show: true, requestId, type: 'reject' });
        setApprovalRemarks('');
    };

    const handleSubmitApproval = async () => {
        const { requestId, type } = approvalModal;
        try {
            const payload = {
                request: requestId,
                approval_status: type === 'approve' ? 'approved' : 'rejected',
            };

            if (type === 'reject') {
                payload.remarks = approvalRemarks || '';
            }

            await api.post('/approvals/', payload);
            await api.patch('/notifications/mark_all_read/');
            setReportMessage(`Request ${type === 'approve' ? 'approved' : 'rejected'} successfully!`);
            setApprovalModal({ show: false, requestId: null, type: null });
            setApprovalRemarks('');
            setShowNotificationPopup(false);
            setNotificationPopupDismissed(true);
            fetchDashboardData();
        } catch (err) {
            const errMsg = err.response?.data?.detail || err.response?.data || err.message;
            setError(`Could not ${type} request: ${errMsg}`);
        }
    };

    const handleExportExcel = async () => {
        setReportMessage('Preparing download...');
        try {
            const params = {};
            if (reportType) params.report_type = reportType;
            if (reportStartDate) params.start_date = reportStartDate;
            if (reportEndDate) params.end_date = reportEndDate;
            if (reportCategory && reportCategory !== 'all') params.category = reportCategory;
            if (reportStatus && reportStatus !== 'all') params.status = reportStatus;

            const response = await api.get('/requests/export_excel/', { params, responseType: 'blob' });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `PIO_Requests_${reportStartDate || 'start'}_${reportEndDate || 'end'}.xlsx`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
            setReportMessage('Download started.');
        } catch (err) {
            const errMsg = err.response?.data?.detail || err.message || 'Failed to generate report.';
            setReportMessage(`Failed to generate report: ${errMsg}`);
        }
    };

    const sectionCards = [
        {
            key: 'overview',
            title: 'Overview',
            icon: Home,
            description: 'See high-level dashboard metrics and trends.',
        },
        {
            key: 'manage',
            title: 'Manage Requests',
            icon: ClipboardList,
            description: 'Review and update incoming requests quickly.',
        },
        {
            key: 'analytics',
            title: 'Analytics',
            icon: BarChart3,
            description: 'Track trends, request volume, and status breakdowns.',
        },
        {
            key: 'reports',
            title: 'Reports',
            icon: FileText,
            description: 'Export request summaries and performance data.',
        },
        {
            key: 'mediaArchive',
            title: 'Media Archive',
            icon: ImageIcon,
            description: 'Browse archived images, videos and documents.',
        },
        {
            key: 'logs',
            title: 'Audit Logs',
            icon: ClipboardCheck,
            description: 'Review activity history for accountability.',
        },
        {
            key: 'announcements',
            title: 'Announcements',
            icon: MessageCircle,
            description: 'Create and manage public announcements.',
        },
    ];

    const getStatusColor = (status) => {
        const lowerStatus = (status || '').toLowerCase();
        if (lowerStatus === 'pending') return { bg: '#fef3c7', text: '#b45309', border: '#fbbf24' };
        if (lowerStatus === 'approved') return { bg: '#dcfce7', text: '#166534', border: '#86efac' };
        if (lowerStatus === 'rejected') return { bg: '#fee2e2', text: '#991b1b', border: '#fca5a5' };
        return { bg: '#f3f4f6', text: '#374151', border: '#d1d5db' };
    };

    const renderManageSection = () => {
        if (loading) {
            return (
                <div style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                    <p>Loading requests...</p>
                </div>
            );
        }

        if (!requests.length) {
            return (
                <div style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8' }}>
                    <p>No requests found yet.</p>
                </div>
            );
        }

        const filteredRequests = requests.filter((item) => {
            const status = (item.status_name || item.status?.status_name || 'pending').toLowerCase();
            return manageStatusFilter === 'all' || status === manageStatusFilter;
        });

        return (
            <div style={{ display: 'grid', gap: '1.2rem' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '0.95rem', fontWeight: 700, color: '#334155' }}>Filter requests:</span>
                        <select
                            value={manageStatusFilter}
                            onChange={(e) => setManageStatusFilter(e.target.value)}
                            style={{
                                minWidth: '180px',
                                padding: '0.7rem 0.9rem',
                                borderRadius: '10px',
                                border: '1px solid #cbd5e1',
                                background: '#ffffff',
                                color: '#0f172a',
                                fontSize: '0.95rem',
                                cursor: 'pointer',
                            }}
                        >
                            <option value="all">All statuses</option>
                            <option value="pending">Pending</option>
                            <option value="approved">Approved</option>
                            <option value="rejected">Rejected</option>
                        </select>
                    </div>
                    <div style={{ fontSize: '0.9rem', color: '#64748b' }}>
                        Showing {filteredRequests.length} of {requests.length} requests
                    </div>
                </div>
                {filteredRequests.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8' }}>
                        <p>No requests match the selected filter.</p>
                    </div>
                ) : (
                    filteredRequests.map((item) => {
                        const status = (item.status_name || item.status?.status_name || 'pending').toLowerCase();
                        const statusColors = getStatusColor(status);
                        const isCitizenComplaint = (item.request_type || '').toLowerCase() === 'citizen_complaint' || (item.request_type_display || '').toLowerCase().includes('complaint');
                        const isPending = status === 'pending';
                        const isApproved = status === 'approved';
                        const isRejected = status === 'rejected';

                        return (
                            <div
                                key={item.request_id}
                                style={{
                                    background: '#ffffff',
                                    borderRadius: '14px',
                                    padding: '1.4rem',
                                    border: '1px solid #e5efff',
                                    boxShadow: '0 4px 12px rgba(15, 23, 42, 0.05)',
                                    transition: 'all 0.3s ease',
                                }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.boxShadow = '0 12px 24px rgba(15, 23, 42, 0.12)';
                                    e.currentTarget.style.transform = 'translateY(-2px)';
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(15, 23, 42, 0.05)';
                                    e.currentTarget.style.transform = 'translateY(0)';
                                }}
                            >
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', alignItems: 'start' }}>
                                    {/* Left side - Request info */}
                                    <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                                        <div style={{ flex: 1 }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                                                <span style={{ fontSize: '0.8rem', fontWeight: '600', color: '#64748b', background: '#f1f5f9', padding: '0.25rem 0.6rem', borderRadius: '6px' }}>
                                                    #{item.request_id}
                                                </span>
                                                <span
                                                    style={{
                                                        fontSize: '0.75rem',
                                                        fontWeight: '700',
                                                        color: statusColors.text,
                                                        background: statusColors.bg,
                                                        padding: '0.35rem 0.8rem',
                                                        borderRadius: '20px',
                                                        border: `1px solid ${statusColors.border}`,
                                                    }}
                                                >
                                                    {status.charAt(0).toUpperCase() + status.slice(1)}
                                                </span>
                                            </div>
                                            <p style={{ margin: '0.5rem 0 0.25rem', fontSize: '1rem', fontWeight: '600', color: '#1e293b' }}>
                                                {item.request_type_display || item.request_type}
                                            </p>
                                            <p style={{ margin: '0.25rem 0', fontSize: '0.875rem', color: '#64748b' }}>
                                                {item.requester_name || item.requester?.contact_person || item.requester?.agency_name || item.requester?.email || 'Unknown'}
                                            </p>
                                            <p style={{ margin: '0.5rem 0 0', fontSize: '0.8rem', color: '#94a3b8' }}>
                                                {new Date(item.submitted_at).toLocaleString()}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Right side - Actions */}
                                    <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end', alignItems: 'center' }}>
                                        {(() => {
                                            if (isPending) {
                                                return (
                                                    <>
                                                        <button
                                                            onClick={() => handleApproveRequest(item.request_id)}
                                                            style={{
                                                                padding: '0.6rem 1.2rem',
                                                                background: '#10b981',
                                                                color: 'white',
                                                                border: 'none',
                                                                borderRadius: '8px',
                                                                cursor: 'pointer',
                                                                fontSize: '0.875rem',
                                                                fontWeight: '600',
                                                                transition: 'all 0.2s ease',
                                                            }}
                                                            onMouseEnter={(e) => {
                                                                e.target.style.background = '#059669';
                                                                e.target.style.transform = 'scale(1.05)';
                                                            }}
                                                            onMouseLeave={(e) => {
                                                                e.target.style.background = '#10b981';
                                                                e.target.style.transform = 'scale(1)';
                                                            }}
                                                        >
                                                            ✓ Approve
                                                        </button>
                                                        <button
                                                            onClick={() => handleRejectRequest(item.request_id)}
                                                            style={{
                                                                padding: '0.6rem 1.2rem',
                                                                background: '#e54b4b',
                                                                color: 'white',
                                                                border: 'none',
                                                                borderRadius: '8px',
                                                                cursor: 'pointer',
                                                                fontSize: '0.875rem',
                                                                fontWeight: '600',
                                                                transition: 'all 0.2s ease',
                                                            }}
                                                            onMouseEnter={(e) => {
                                                                e.target.style.background = '#d93737';
                                                                e.target.style.transform = 'scale(1.05)';
                                                            }}
                                                            onMouseLeave={(e) => {
                                                                e.target.style.background = '#e54b4b';
                                                                e.target.style.transform = 'scale(1)';
                                                            }}
                                                        >
                                                            ✗ Reject
                                                        </button>
                                                        <button
                                                            onClick={() => setDetailId(item.request_id)}
                                                            style={{
                                                                padding: '0.6rem 1.2rem',
                                                                background: '#f1f5f9',
                                                                color: '#0f172a',
                                                                border: '1px solid #cbd5e1',
                                                                borderRadius: '8px',
                                                                cursor: 'pointer',
                                                                fontSize: '0.875rem',
                                                                fontWeight: '600',
                                                                transition: 'all 0.2s ease',
                                                            }}
                                                            onMouseEnter={(e) => {
                                                                e.target.style.background = '#e2e8f0';
                                                                e.target.style.border = '1px solid #94a3b8';
                                                                e.target.style.transform = 'scale(1.02)';
                                                            }}
                                                            onMouseLeave={(e) => {
                                                                e.target.style.background = '#f1f5f9';
                                                                e.target.style.border = '1px solid #cbd5e1';
                                                                e.target.style.transform = 'scale(1)';
                                                            }}
                                                        >
                                                            ℹ️ Details
                                                        </button>
                                                    </>
                                                );
                                            }

                                            return (
                                                <button
                                                    onClick={() => setDetailId(item.request_id)}
                                                    style={{
                                                        padding: '0.6rem 1.2rem',
                                                        background: '#f1f5f9',
                                                        color: '#475569',
                                                        border: '1px solid #cbd5e1',
                                                        borderRadius: '8px',
                                                        cursor: 'pointer',
                                                        fontSize: '0.875rem',
                                                        fontWeight: '600',
                                                        transition: 'all 0.2s ease',
                                                    }}
                                                    onMouseEnter={(e) => {
                                                        e.target.style.background = '#e2e8f0';
                                                        e.target.style.border = '1px solid #94a3b8';
                                                    }}
                                                    onMouseLeave={(e) => {
                                                        e.target.style.background = '#f1f5f9';
                                                        e.target.style.border = '1px solid #cbd5e1';
                                                    }}
                                                >
                                                    ℹ️ Details
                                                </button>
                                            );
                                        })()}
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        );
    };

    const getStatusPieSegments = () => {
        const { pending, approved, rejected } = statistics;
        const totalCount = pending + approved + rejected;
        if (!totalCount) return [];

        const colors = {
            pending: '#f0ad4e',
            approved: '#28a745',
            rejected: '#dc3545',
        };

        const slices = [
            { key: 'pending', value: pending, label: 'Pending', color: colors.pending },
            { key: 'approved', value: approved, label: 'Approved', color: colors.approved },
            { key: 'rejected', value: rejected, label: 'Rejected', color: colors.rejected },
        ].filter((slice) => slice.value > 0);

        let startAngle = -90;
        return slices.map((slice) => {
            const angle = (slice.value / totalCount) * 360;
            const endAngle = startAngle + angle;
            const largeArcFlag = angle > 180 ? 1 : 0;
            const radius = 80;
            const cx = 100;
            const cy = 100;
            const x1 = cx + radius * Math.cos((Math.PI / 180) * startAngle);
            const y1 = cy + radius * Math.sin((Math.PI / 180) * startAngle);
            const x2 = cx + radius * Math.cos((Math.PI / 180) * endAngle);
            const y2 = cy + radius * Math.sin((Math.PI / 180) * endAngle);
            const path = `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2} Z`;
            startAngle = endAngle;
            return { ...slice, path };
        });
    };

    const isImageUrl = (url) => {
        if (!url || typeof url !== 'string') return false;
        return /\.(jpe?g|png|gif|webp|svg)$/i.test(url.split('?')[0]);
    };

    const buildMediaUrl = (path) => {
        if (!path || typeof path !== 'string') return '';
        if (/^https?:\/\//i.test(path)) return path;
        const baseApi = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';
        const baseUrl = baseApi.replace(/\/api\/?$/, '');
        if (path.startsWith('/')) {
            return `${baseUrl}${path}`;
        }
        if (path.startsWith('media/')) {
            return `${baseUrl}/${path}`;
        }
        return `${baseUrl}/media/${path}`;
    };

    const renderAnalyticsSection = () => {
        if (loading) {
            return <p>Loading analyticsΓÇª</p>;
        }

        const pieSegments = getStatusPieSegments();
        const statusTotal = statistics.pending + statistics.approved + statistics.rejected;
        const markerData = (geoData || []).map((point, index) => ({
            ...point,
            markerPosition: getMarkerCoordinate(point, index),
        }));
        const requestHeatmapPoints = (markerData || [])
            .filter((point) => point.markerPosition)
            .map((point) => {
                const isComplaint = (point.request_type || '').toLowerCase() === 'citizen_complaint' || (point.request_type_display || '').toLowerCase().includes('complaint');
                return [point.markerPosition[0], point.markerPosition[1], isComplaint ? 0.95 : 0.8];
            });
        const emptyAnalytics = {
            cards: {},
            monthly: [],
            heatmap: [],
            type_distribution: [],
            barangays: [],
            severity_distribution: [],
        };
        const accidentData = accidentAnalytics || emptyAnalytics;
        const disasterData = disasterAnalytics || emptyAnalytics;
        const advisoryData = predictiveAdvisory || {};
        const advisoryBarangays = advisoryData.affected_barangays || [];
        const maxRainChance = maxMetric(weatherForecast?.precipitation_probability_max);
        const maxRainfall = maxMetric(weatherForecast?.precipitation_sum);
        const maxWindGust = maxMetric(weatherForecast?.wind_gusts_10m_max);
        const advisoryRisk = advisoryData.risk_level || 'Low';
        const advisoryConfidence = advisoryData.confidence_score || 0;
        const commonDisaster = advisoryData.disaster_type || disasterData.cards?.most_common_disaster || 'Flood';
        const renderAnalyticsTabs = () => (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '1rem' }}>
                {[
                    { key: 'requests', label: 'Requests' },
                    { key: 'accidents', label: 'Accidents' },
                    { key: 'disasters', label: 'Disasters' },
                ].map((tab) => (
                    <button
                        key={tab.key}
                        type="button"
                        onClick={() => setAnalyticsTab(tab.key)}
                        style={{
                            padding: '0.7rem 1rem',
                            borderRadius: '999px',
                            border: analyticsTab === tab.key ? '1px solid #0563c1' : '1px solid #dbe6f3',
                            background: analyticsTab === tab.key ? '#0563c1' : '#fff',
                            color: analyticsTab === tab.key ? '#fff' : '#334155',
                            cursor: 'pointer',
                            fontWeight: 700,
                        }}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>
        );
        const renderHeatmap = (title, heatmapPoints) => (
            <div style={panelStyle}>
                <h3>{title}</h3>
                <div style={{ height: '420px', width: '100%', borderRadius: '16px', overflow: 'hidden', border: '1px solid #e0eef9' }}>
                    <MapContainer
                        center={GUMACA_CENTER}
                        zoom={12}
                        style={{ height: '100%', width: '100%' }}
                        scrollWheelZoom={true}
                        maxBounds={GUMACA_BOUNDS}
                        maxBoundsViscosity={1}
                        minZoom={11}
                    >
                        <TileLayer
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />
                        <HeatmapLayer points={(heatmapPoints || []).map((point) => [point.lat, point.lng, point.intensity || 0.85])} />
                    </MapContainer>
                </div>
            </div>
        );
        const renderRankings = (title, items, countLabel, badgeLabel) => (
            <div style={panelStyle}>
                <h3>{title}</h3>
                <div style={{ display: 'grid', gap: '0.75rem' }}>
                    {(items.length ? items : [{ barangay: 'No Gumaca records yet', count: 0, label: 'Low' }]).slice(0, 6).map((item, idx) => (
                        <div key={`${item.barangay}-${idx}`} style={{ display: 'grid', gridTemplateColumns: '1fr auto auto', gap: '0.75rem', alignItems: 'center', padding: '0.8rem', background: '#fff', border: '1px solid #e5e7eb', borderRadius: '10px' }}>
                            <strong style={{ color: '#1f2937' }}>{item.barangay}</strong>
                            <span style={{ color: '#64748b' }}>{countLabel}: {item.count}</span>
                            <span style={{ padding: '0.25rem 0.55rem', borderRadius: '999px', background: item.label.includes('High') ? '#fee2e2' : item.label.includes('Medium') ? '#ffedd5' : '#dcfce7', color: '#1f2937', fontSize: '0.8rem', fontWeight: 700 }}>{item.label || badgeLabel}</span>
                        </div>
                    ))}
                </div>
            </div>
        );
        const renderIncidentAnalytics = (kind) => {
            const isAccident = kind === 'accidents';
            const data = isAccident ? accidentData : disasterData;
            const cards = data.cards || {};
            const typeData = data.type_distribution || [];
            const rankedBarangays = data.barangays || [];
            const severityData = data.severity_distribution || [];
            const trendTitle = isAccident ? 'Accident Trend Analysis' : 'Disaster Trend Analysis';
            const heatTitle = isAccident ? 'Accident Heatmap - Gumaca, Quezon' : 'Disaster Heatmap - Gumaca, Quezon';
            const barColor = isAccident ? '#dc2626' : '#2563eb';

            return (
                <div style={{ display: 'grid', gap: '1.5rem' }}>
                    <AnalyticsKpiCards items={isAccident ? [
                        { label: 'Total Accident Reports', value: cards.total || 0 },
                        { label: 'Injured Persons', value: cards.injured || 0 },
                        { label: 'Fatalities', value: cards.fatalities || 0 },
                        { label: 'Most Common Accident Type', value: cards.most_common_type || 'No Data' },
                        { label: 'High Risk Barangays', value: cards.high_risk_barangays || 0 },
                    ] : [
                        { label: 'Total Disaster Reports', value: cards.total || 0 },
                        { label: 'Active Advisories', value: cards.active_advisories || 0 },
                        { label: 'Affected Families', value: cards.affected_families || 0 },
                        { label: 'Most Common Disaster', value: cards.most_common_disaster || 'No Data' },
                        { label: 'High Risk Barangays', value: cards.high_risk_barangays || 0 },
                    ]} />
                    <div className="analytics-responsive-grid" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem' }}>
                        <div style={panelStyle}>
                            <h3>{trendTitle}</h3>
                            <MiniLineChart data={data.monthly || []} color={barColor} />
                        </div>
                        <div style={panelStyle}>
                            <h3>{isAccident ? 'Accident Type Distribution' : 'Disaster Type Distribution'}</h3>
                            <HorizontalBars data={typeData} color={barColor} />
                        </div>
                    </div>
                    {renderHeatmap(heatTitle, data.heatmap || [])}
                    <div className="analytics-responsive-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                        {renderRankings(isAccident ? 'High Risk Barangays' : 'Affected Barangays Ranking', rankedBarangays, isAccident ? 'Accident Count' : 'Disaster Count', isAccident ? 'Risk Badge' : 'Impact Level')}
                        <div style={panelStyle}>
                            <h3>{isAccident ? 'Accident Severity Distribution' : 'Disaster Severity Distribution'}</h3>
                            <HorizontalBars data={severityData} color={isAccident ? '#f97316' : '#0f766e'} />
                        </div>
                    </div>
                    {!isAccident && (
                        <div style={panelStyle}>
                            <h3>Predictive Disaster Advisory</h3>
                            <div className="analytics-responsive-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
                                <div style={statCardStyle}><strong>{advisoryRisk}</strong><span>Risk Level</span></div>
                                <div style={statCardStyle}><strong>{advisoryConfidence}%</strong><span>Confidence Score</span></div>
                                <div style={statCardStyle}><strong>{advisoryData.forecast_period || 'Next 72 hours'}</strong><span>Forecast Period</span></div>
                            </div>
                            <div style={{ display: 'grid', gap: '1rem' }}>
                                <div style={{ background: '#f8fafc', border: '1px solid #dbe6f3', borderRadius: '12px', padding: '1rem' }}>
                                    <strong>Weather Forecast Signal</strong>
                                    {weatherForecast?.unavailable ? (
                                        <p style={{ marginTop: '0.5rem', color: '#64748b' }}>Forecast data is currently unavailable.</p>
                                    ) : (
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '0.75rem' }}>
                                            <span style={{ color: '#334155' }}>Rain chance: <strong>{maxRainChance}%</strong></span>
                                            <span style={{ color: '#334155' }}>Rainfall: <strong>{maxRainfall} mm</strong></span>
                                            <span style={{ color: '#334155' }}>Wind gusts: <strong>{maxWindGust} km/h</strong></span>
                                        </div>
                                    )}
                                </div>
                                <div>
                                    <strong>Potentially Affected Barangays</strong>
                                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.6rem' }}>
                                        {(advisoryBarangays.length ? advisoryBarangays : ['No barangays identified']).map((barangay) => (
                                            <span key={barangay} style={{ padding: '0.35rem 0.7rem', borderRadius: '999px', background: '#eef2ff', color: '#1e3a8a', fontWeight: 700 }}>{barangay}</span>
                                        ))}
                                    </div>
                                </div>
                                <div>
                                    <strong>Recommended Actions</strong>
                                    <ul style={{ marginBottom: 0 }}>
                                        {(advisoryData.recommended_actions || ['Publish Flood Advisory', 'Publish Rainfall Advisory', 'Update Evacuation Center Information', 'Coordinate with MDRRMO', 'Publish Emergency Hotline Information']).map((action) => <li key={action}>{action}</li>)}
                                    </ul>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setGeneratedAdvisory(`${String(commonDisaster || 'FLOOD').toUpperCase()} ADVISORY\n\nBased on disaster trend analysis and weather information, ${advisoryBarangays.length ? `Barangays ${advisoryBarangays.join(', ')}` : 'selected barangays in Gumaca, Quezon'} are identified as potentially affected areas. Current risk level is ${advisoryRisk} with ${advisoryConfidence}% confidence. Residents are advised to monitor official announcements, prepare emergency supplies, and follow instructions from local authorities.\n\nRecommended actions: ${(advisoryData.recommended_actions || []).join('; ') || 'Coordinate with MDRRMO and publish emergency hotline information.'}`)}
                                    style={{ ...buttonStyle, width: 'fit-content' }}
                                >
                                    Generate Advisory
                                </button>
                                {generatedAdvisory && (
                                    <div style={{ background: '#f8fafc', border: '1px solid #dbe6f3', borderRadius: '12px', padding: '1rem', whiteSpace: 'pre-wrap', color: '#0f172a', lineHeight: 1.5 }}>
                                        {generatedAdvisory}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            );
        };

        const renderAccidentUploadForm = () => (
            <div style={{ ...panelStyle, display: 'grid', gap: '1.25rem', padding: '1.8rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                    <div>
                        <h3 style={{ margin: 0 }}>Upload Accident Report</h3>
                        <p style={{ margin: '0.5rem 0 0 0', color: '#64748b' }}>Submit details for accident analytics and heatmap updates.</p>
                    </div>
                    <button
                        type="button"
                        onClick={handleAccidentUploadSubmit}
                        disabled={accidentUploading}
                        style={{ ...buttonStyle, minWidth: '160px', alignSelf: 'center' }}
                    >
                        {accidentUploading ? 'Saving...' : 'Save Accident Report'}
                    </button>
                </div>
                <div style={{ display: 'grid', gap: '1.25rem', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', alignItems: 'start', justifyItems: 'start' }}>
                    <label style={{ display: 'grid', gap: '0.35rem' }}>
                        Accident Type
                        <select
                            value={accidentReportForm.accident_type}
                            onChange={(e) => handleAccidentFormChange('accident_type', e.target.value)}
                            style={formFieldStyle}
                        >
                            {ACCIDENT_TYPES.map((type) => (
                                <option key={type} value={type}>{type}</option>
                            ))}
                        </select>
                    </label>
                    <label style={{ display: 'grid', gap: '0.35rem' }}>
                        Barangay
                        <input
                            value={accidentReportForm.barangay}
                            onChange={(e) => handleAccidentFormChange('barangay', e.target.value)}
                            placeholder="Enter barangay code or name"
                            style={formFieldStyle}
                        />
                    </label>
                    <label style={{ display: 'grid', gap: '0.35rem' }}>
                        Severity
                        <select
                            value={accidentReportForm.severity}
                            onChange={(e) => handleAccidentFormChange('severity', e.target.value)}
                            style={formFieldMedium}
                        >
                            <option value="minor">Minor</option>
                            <option value="moderate">Moderate</option>
                            <option value="severe">Severe</option>
                        </select>
                    </label>
                    <label style={{ display: 'grid', gap: '0.35rem' }}>
                        Date Reported
                        <input
                            type="date"
                            value={accidentReportForm.date_reported}
                            onChange={(e) => handleAccidentFormChange('date_reported', e.target.value)}
                            style={formFieldDate}
                        />
                    </label>
                    <label style={{ display: 'grid', gap: '0.35rem' }}>
                        Injured Count
                        <input
                            type="number"
                            min="0"
                            value={accidentReportForm.injured_count}
                            onChange={(e) => handleAccidentFormChange('injured_count', Number(e.target.value || 0))}
                            style={formFieldSmall}
                        />
                    </label>
                    <label style={{ display: 'grid', gap: '0.35rem' }}>
                        Fatality Count
                        <input
                            type="number"
                            min="0"
                            value={accidentReportForm.fatality_count}
                            onChange={(e) => handleAccidentFormChange('fatality_count', Number(e.target.value || 0))}
                            style={formFieldSmall}
                        />
                    </label>
                </div>
                <label style={{ display: 'grid', gap: '0.35rem' }}>
                    Description
                    <textarea
                        rows="4"
                        value={accidentReportForm.description}
                        onChange={(e) => handleAccidentFormChange('description', e.target.value)}
                        placeholder="Add any additional details about the accident"
                        style={{ ...formFieldStyle, maxWidth: '840px', minHeight: '120px', resize: 'vertical', margin: '0 auto', display: 'block' }}
                    />
                </label>
                <div style={{ color: accidentUploadStatus.toLowerCase().includes('failed') ? '#dc2626' : '#0f172a', minHeight: '1.4rem' }}>
                    {accidentUploadStatus}
                </div>
            </div>
        );

        const renderDisasterUploadForm = () => (
            <div style={{ ...panelStyle, display: 'grid', gap: '1.25rem', padding: '1.8rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                    <div>
                        <h3 style={{ margin: 0 }}>Upload Disaster Report</h3>
                        <p style={{ margin: '0.5rem 0 0 0', color: '#64748b' }}>Submit details for disaster analytics and heatmap updates.</p>
                    </div>
                    <button
                        type="button"
                        onClick={handleDisasterUploadSubmit}
                        disabled={disasterUploading}
                        style={{ ...buttonStyle, minWidth: '160px', alignSelf: 'center' }}
                    >
                        {disasterUploading ? 'Saving...' : 'Save Disaster Report'}
                    </button>
                </div>
                <div style={{ display: 'grid', gap: '1.25rem', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', alignItems: 'start' }}>
                    <label style={{ display: 'grid', gap: '0.35rem' }}>
                        Disaster Type
                        <select
                            value={disasterReportForm.disaster_type}
                            onChange={(e) => handleDisasterFormChange('disaster_type', e.target.value)}
                            style={formFieldStyle}
                        >
                            {DISASTER_TYPES.map((type) => (
                                <option key={type} value={type}>{type}</option>
                            ))}
                        </select>
                    </label>
                    <label style={{ display: 'grid', gap: '0.35rem' }}>
                        Barangay
                        <input
                            value={disasterReportForm.barangay}
                            onChange={(e) => handleDisasterFormChange('barangay', e.target.value)}
                            placeholder="Enter barangay code or name"
                            style={formFieldStyle}
                        />
                    </label>
                    <label style={{ display: 'grid', gap: '0.35rem' }}>
                        Severity
                        <select
                            value={disasterReportForm.severity}
                            onChange={(e) => handleDisasterFormChange('severity', e.target.value)}
                            style={formFieldMedium}
                        >
                            <option value="low">Low</option>
                            <option value="moderate">Moderate</option>
                            <option value="severe">Severe</option>
                        </select>
                    </label>
                    <label style={{ display: 'grid', gap: '0.35rem' }}>
                        Date Reported
                        <input
                            type="date"
                            value={disasterReportForm.date_reported}
                            onChange={(e) => handleDisasterFormChange('date_reported', e.target.value)}
                            style={formFieldDate}
                        />
                    </label>
                    <label style={{ display: 'grid', gap: '0.35rem' }}>
                        Affected Families
                        <input
                            type="number"
                            min="0"
                            value={disasterReportForm.affected_families}
                            onChange={(e) => handleDisasterFormChange('affected_families', Number(e.target.value || 0))}
                            style={formFieldSmall}
                        />
                    </label>
                    <label style={{ display: 'grid', gap: '0.35rem' }}>
                        Evacuated Persons
                        <input
                            type="number"
                            min="0"
                            value={disasterReportForm.evacuated_persons}
                            onChange={(e) => handleDisasterFormChange('evacuated_persons', Number(e.target.value || 0))}
                            style={formFieldSmall}
                        />
                    </label>
                    <label style={{ display: 'grid', gap: '0.35rem' }}>
                        Active Advisory
                        <select
                            value={disasterReportForm.active_advisory ? 'true' : 'false'}
                            onChange={(e) => handleDisasterFormChange('active_advisory', e.target.value === 'true')}
                            style={formFieldSmall}
                        >
                            <option value="false">No</option>
                            <option value="true">Yes</option>
                        </select>
                    </label>
                </div>
                <label style={{ display: 'grid', gap: '0.35rem' }}>
                    Description
                    <textarea
                        rows="4"
                        value={disasterReportForm.description}
                        onChange={(e) => handleDisasterFormChange('description', e.target.value)}
                        placeholder="Add any additional details about the disaster"
                        style={{ ...formFieldStyle, maxWidth: '840px', minHeight: '120px', resize: 'vertical', margin: '0 auto', display: 'block' }}
                    />
                </label>
                <div style={{ color: disasterUploadStatus.toLowerCase().includes('failed') ? '#dc2626' : '#0f172a', minHeight: '1.4rem' }}>
                    {disasterUploadStatus}
                </div>
            </div>
        );

        return (
            <>
                {renderAnalyticsTabs()}
                {analyticsTab === 'accidents' && renderIncidentAnalytics('accidents')}
                {analyticsTab === 'accidents' && renderAccidentUploadForm()}
                {analyticsTab === 'disasters' && renderIncidentAnalytics('disasters')}
                {analyticsTab === 'disasters' && renderDisasterUploadForm()}
                {analyticsTab === 'requests' && (
                    <div style={{ display: 'grid', gap: '1.5rem' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
                            <div style={statCardStyle}>
                                <strong>{statistics.total}</strong>
                                <span>Total Requests</span>
                            </div>
                            <div style={statCardStyle}>
                                <strong>{statistics.pending}</strong>
                                <span>Pending</span>
                            </div>
                            <div style={statCardStyle}>
                                <strong>{statistics.approved}</strong>
                                <span>Approved</span>
                            </div>
                            <div style={statCardStyle}>
                                <strong>{statistics.rejected}</strong>
                                <span>Rejected</span>
                            </div>
                        </div>

                        <div style={{ display: 'grid', gap: '1.5rem', gridTemplateColumns: '2.4fr 1fr', alignItems: 'stretch' }}>
                            <div style={panelStyle}>
                                <h3>Total Requests Received (Monthly)</h3>
                                {monthlyOverview.length ? (
                                    <div style={{ overflowX: 'auto' }}>
                                        <svg viewBox="0 0 600 280" style={{ width: '100%', height: 'auto' }}>
                                            <defs>
                                                <linearGradient id="requestGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                                                    <stop offset="0%" stopColor="#0b5cff" stopOpacity="0.15" />
                                                    <stop offset="100%" stopColor="#0b5cff" stopOpacity="0" />
                                                </linearGradient>
                                                <filter id="requestShadow">
                                                    <feGaussianBlur in="SourceGraphic" stdDeviation="1.5" />
                                                </filter>
                                            </defs>
                                            <rect x="0" y="0" width="600" height="280" rx="20" fill="#f8fbff" stroke="#e5eef5" strokeWidth="1" />

                                            {/* Grid lines */}
                                            {[0.25, 0.5, 0.75].map((ratio) => (
                                                <line key={`grid-${ratio}`} x1="60" y1={236 - (180 * ratio)} x2="580" y2={236 - (180 * ratio)} stroke="#e8f0f8" strokeWidth="1" strokeDasharray="2,2" />
                                            ))}

                                            {/* Y-axis and X-axis */}
                                            <line x1="60" y1="44" x2="60" y2="236" stroke="#cbd5e1" strokeWidth="1.5" />
                                            <line x1="60" y1="236" x2="580" y2="236" stroke="#cbd5e1" strokeWidth="1.5" />

                                            {/* Month labels */}
                                            {monthlyOverview.map((item, index) => {
                                                const x = 60 + (520 / Math.max(monthlyOverview.length - 1, 1)) * index;
                                                const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                                                const monthNum = parseInt(item.month.slice(5), 10) - 1;
                                                const monthName = monthNames[monthNum] || 'Jan';
                                                return (
                                                    <text key={item.month} x={x} y={252} textAnchor="middle" fontSize="12" fontWeight="500" fill="#334155">{monthName}</text>
                                                );
                                            })}

                                            {/* Area and line chart */}
                                            {(() => {
                                                const values = monthlyOverview.map((entry) => entry.count || 0);
                                                const maxValue = Math.max(...values, 1);
                                                const linePoints = values.map((value, index) => {
                                                    const x = 60 + (520 / Math.max(monthlyOverview.length - 1, 1)) * index;
                                                    const y = 236 - (180 * value) / maxValue;
                                                    return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
                                                }).join(' ');
                                                const areaPath = `${linePoints} L ${580} 236 L 60 236 Z`;

                                                return (
                                                    <>
                                                        {/* Area fill */}
                                                        <path d={areaPath} fill="url(#requestGradient)" />

                                                        {/* Line with shadow */}
                                                        <path d={linePoints} fill="none" stroke="#0b5cff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.2" filter="url(#requestShadow)" />
                                                        <path d={linePoints} fill="none" stroke="#0b5cff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
                                                    </>
                                                );
                                            })()}

                                            {/* Data points */}
                                            {monthlyOverview.map((entry, index) => {
                                                const value = entry.count || 0;
                                                const x = 60 + (520 / Math.max(monthlyOverview.length - 1, 1)) * index;
                                                const maxValue = Math.max(...monthlyOverview.map((item) => item.count || 0), 1);
                                                const y = 236 - (180 * value) / maxValue;
                                                return (
                                                    <g key={`point-${entry.month}`}>
                                                        <circle cx={x} cy={y} r="6" fill="#fff" stroke="#0b5cff" strokeWidth="2.5" />
                                                        <text x={x} y={y - 12} textAnchor="middle" fontSize="11" fontWeight="600" fill="#0b5cff" opacity="0.9">{value}</text>
                                                    </g>
                                                );
                                            })}

                                            {/* Legend */}
                                            <g transform="translate(80, 18)">
                                                <rect x="0" y="0" width="14" height="14" rx="3" fill="#0b5cff" />
                                                <text x="20" y="11" fontSize="11" fontWeight="500" fill="#1f2937">Total requests</text>
                                            </g>
                                        </svg>
                                    </div>
                                ) : (
                                    <p>No monthly overview data available yet.</p>
                                )}
                            </div>

                            <div style={panelStyle}>
                                <h3>Requests by Status</h3>
                                <div style={{ display: 'grid', gridTemplateColumns: '260px minmax(220px, 1fr)', gap: '1rem', alignItems: 'center' }}>
                                    <div style={{ width: '100%', maxWidth: '260px', margin: '0 auto' }}>
                                        {statusTotal ? (
                                            <svg viewBox="0 0 200 200" style={{ width: '100%', height: 'auto' }}>
                                                <defs>
                                                    <filter id="pieShadow">
                                                        <feGaussianBlur in="SourceGraphic" stdDeviation="1" />
                                                    </filter>
                                                </defs>
                                                {/* Background circle for contrast */}
                                                <circle cx="100" cy="100" r="85" fill="none" stroke="#e5eef5" strokeWidth="1.5" opacity="0.5" />

                                                {/* Pie segments with enhanced styling */}
                                                {pieSegments.map((segment) => (
                                                    <g key={segment.key}>
                                                        {/* Shadow effect */}
                                                        <path d={segment.path} fill={segment.color} opacity="0.1" filter="url(#pieShadow)" />
                                                        {/* Main segment */}
                                                        <path d={segment.path} fill={segment.color} stroke="#fff" strokeWidth="2" opacity="0.95" />
                                                    </g>
                                                ))}

                                                {/* Center circle with shadow */}
                                                <circle cx="100" cy="100" r="41" fill="#fff" stroke="#e5eef5" strokeWidth="1.5" />
                                                <circle cx="100" cy="100" r="40" fill="#fff" stroke="#cbd5e1" strokeWidth="0.5" />

                                                {/* Percentage text */}
                                                <text x="100" y="95" textAnchor="middle" dominantBaseline="middle" fill="#0b5cff" fontSize="24" fontWeight="700">
                                                    {Math.round((statusTotal / Math.max(statistics.total, 1)) * 100)}%
                                                </text>
                                                <text x="100" y="110" textAnchor="middle" dominantBaseline="middle" fill="#64748b" fontSize="11" fontWeight="500">
                                                    Processed
                                                </text>
                                            </svg>
                                        ) : (
                                            <div style={{ height: '220px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#777', border: '1px dashed #ccd6dd', borderRadius: '16px' }}>
                                                No status data yet
                                            </div>
                                        )}
                                    </div>
                                    <div>
                                        <div style={{ display: 'grid', gap: '0.8rem' }}>
                                            {['approved', 'pending', 'rejected'].map((key) => {
                                                const label = key.charAt(0).toUpperCase() + key.slice(1);
                                                const value = statistics[key];
                                                const percentage = statistics.total ? Math.round((value / statistics.total) * 100) : 0;
                                                const colors = {
                                                    approved: '#28a745',
                                                    pending: '#f0ad4e',
                                                    rejected: '#dc3545',
                                                };
                                                return (
                                                    <div key={key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', padding: '0.9rem 1rem', background: '#fff', borderRadius: '12px', border: '1px solid #eef2f6', boxShadow: '0 1px 2px rgba(0,0,0,0.03)', transition: 'all 0.2s ease' }}>
                                                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1 }}>
                                                            <span style={{ width: '12px', height: '12px', background: colors[key], borderRadius: '6px', display: 'inline-block', boxShadow: `0 2px 4px ${colors[key]}40` }} />
                                                            <strong style={{ color: '#1f2937', fontSize: '14px' }}>{label}</strong>
                                                        </span>
                                                        <div style={{ textAlign: 'right' }}>
                                                            <div style={{ color: colors[key], fontSize: '14px', fontWeight: '700' }}>{value}</div>
                                                            <div style={{ color: '#94a3b8', fontSize: '12px' }}>{percentage}%</div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div style={panelStyle}>
                            <h3>Request & Complaint Heatmap</h3>
                            <div style={{ height: '520px', width: '100%', borderRadius: '16px', overflow: 'hidden', border: '1px solid #e0eef9' }}>
                                <MapContainer
                                    center={GUMACA_CENTER}
                                    zoom={12}
                                    style={{ height: '100%', width: '100%' }}
                                    scrollWheelZoom={true}
                                    maxBounds={GUMACA_BOUNDS}
                                    maxBoundsViscosity={1}
                                    minZoom={11}
                                    zoomControl={true}
                                >
                                    <TileLayer
                                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                    />
                                    <HeatmapLayer points={requestHeatmapPoints} />
                                </MapContainer>
                            </div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.5rem', marginTop: '1rem', alignItems: 'center' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                                    <span style={{ width: '14px', height: '14px', borderRadius: '50%', background: '#22c55e', border: '2px solid #fff', boxShadow: '0 0 0 1px #22c55e' }} />
                                    <span style={{ color: '#334155', fontWeight: '600' }}>
                                        Lower activity
                                    </span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                                    <span style={{ width: '14px', height: '14px', borderRadius: '50%', background: '#f97316', border: '2px solid #fff', boxShadow: '0 0 0 1px #f97316' }} />
                                    <span style={{ color: '#334155', fontWeight: '600' }}>
                                        Moderate activity
                                    </span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                                    <span style={{ width: '14px', height: '14px', borderRadius: '50%', background: '#dc2626', border: '2px solid #fff', boxShadow: '0 0 0 1px #dc2626' }} />
                                    <span style={{ color: '#334155', fontWeight: '600' }}>
                                        High activity
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div style={panelStyle}>
                            <h3>Requests by Barangay</h3>
                            {analytics.length ? (
                                <ul style={{ marginTop: '1rem', paddingLeft: '1.2rem' }}>
                                    {analytics.slice(0, 6).map((entry) => (
                                        <li key={entry.barangay} style={{ marginBottom: '0.75rem' }}>
                                            <strong>{entry.barangay}</strong>: {entry.count}
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p>No analytics data available yet.</p>
                            )}
                        </div>
                    </div>
                )}
            </>
        );
    };

    const renderReportsSection = () => {
        const reportTotal = statistics.total || 0;
        const publishedCount = statistics.approved || 0;
        const archivedCount = statistics.rejected || 0;

        return (
            <div style={{ display: 'grid', gap: '1rem' }}>
                <div style={panelStyle}>
                    <h3 style={{ margin: '0 0 0.5rem 0' }}>GENERATE REPORTS</h3>

                    <div style={{ display: 'grid', gap: '0.75rem' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr 140px 140px 220px', gap: '0.5rem', alignItems: 'center' }}>
                            <select value={reportType} onChange={(e) => setReportType(e.target.value)} style={{ padding: '0.6rem', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
                                <option value="weekly">Weekly</option>
                                <option value="monthly">Monthly</option>
                                <option value="custom">Custom</option>
                            </select>

                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                <input type="date" value={reportStartDate} onChange={(e) => setReportStartDate(e.target.value)} style={{ padding: '0.6rem', borderRadius: '8px', border: '1px solid #e5e7eb' }} />
                                <input type="date" value={reportEndDate} onChange={(e) => setReportEndDate(e.target.value)} style={{ padding: '0.6rem', borderRadius: '8px', border: '1px solid #e5e7eb' }} />
                            </div>

                            <select value={reportCategory} onChange={(e) => setReportCategory(e.target.value)} style={{ padding: '0.6rem', borderRadius: '8px', border: '1px solid #e5e7eb' }} >
                                <option value="all">All</option>
                                <option value="news">News</option>
                                <option value="event">Event</option>
                                <option value="announcement">Announcement</option>
                            </select>

                            <select value={reportStatus} onChange={(e) => setReportStatus(e.target.value)} style={{ padding: '0.6rem', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
                                <option value="all">All</option>
                                <option value="approved">Approved</option>
                                <option value="pending">Pending</option>
                                <option value="rejected">Rejected</option>
                            </select>

                            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                                <button onClick={handleExportExcel} style={{ ...buttonStyle }}>Export Excel</button>
                            </div>
                        </div>

                        <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.75rem' }}>
                            <div style={{ flex: 1, padding: '1rem', borderRadius: '10px', background: '#fff', border: '1px solid #e5eef9', textAlign: 'center' }}>
                                <div style={{ color: '#6b7280' }}>Total Archives</div>
                                <div style={{ fontSize: '1.6rem', fontWeight: '700' }}>{reportTotal}</div>
                            </div>

                            <div style={{ flex: 1, padding: '1rem', borderRadius: '10px', background: '#fff', border: '1px solid #e5eef9', textAlign: 'center' }}>
                                <div style={{ color: '#6b7280' }}>Published Posts</div>
                                <div style={{ fontSize: '1.6rem', fontWeight: '700', color: '#16a34a' }}>{publishedCount}</div>
                            </div>

                            <div style={{ flex: 1, padding: '1rem', borderRadius: '10px', background: '#fff', border: '1px solid #e5eef9', textAlign: 'center' }}>
                                <div style={{ color: '#6b7280' }}>Archived Posts</div>
                                <div style={{ fontSize: '1.6rem', fontWeight: '700', color: '#ef4444' }}>{archivedCount}</div>
                            </div>
                        </div>
                    </div>
                </div>

                <div style={panelStyle}>
                    <h3 style={{ margin: '0 0 0.75rem 0' }}>REPORT RESULTS</h3>

                    <div style={{ overflowX: 'auto', background: '#fff', borderRadius: '8px', border: '1px solid #e6ecf7' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '720px' }}>
                            <thead>
                                <tr style={{ background: '#f5f7fb' }}>
                                    <th style={{ padding: '0.75rem', textAlign: 'left' }}>Date</th>
                                    <th style={{ padding: '0.75rem', textAlign: 'left' }}>Requester</th>
                                    <th style={{ padding: '0.75rem', textAlign: 'left' }}>Types of Request</th>
                                    <th style={{ padding: '0.75rem', textAlign: 'left' }}>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(requests.slice(0, 10).length ? requests.slice(0, 10) : Array.from({ length: 5 })).map((item, idx) => {
                                    const row = item || {};
                                    const date = row.submitted_at ? new Date(row.submitted_at).toLocaleDateString() : `06/0${idx + 1}/2026`;
                                    const requester = row.requester_name || row.requester?.contact_person || row.requester?.agency_name || row.requester?.email || 'Unknown';
                                    const reqType = row.request_type_display || row.request_type || 'N/A';
                                    const rawStatus = (row.status_name || row.status?.status_name || '').toLowerCase();
                                    const status = rawStatus === 'approved' ? 'Published' : rawStatus === 'rejected' ? 'Archived' : (row.status_name || row.status?.status_name || 'Pending');
                                    return (
                                        <tr key={row.request_id || idx}>
                                            <td style={{ padding: '0.75rem', borderTop: '1px solid #eef2f6' }}>{date}</td>
                                            <td style={{ padding: '0.75rem', borderTop: '1px solid #eef2f6' }}>{requester}</td>
                                            <td style={{ padding: '0.75rem', borderTop: '1px solid #eef2f6' }}>{reqType}</td>
                                            <td style={{ padding: '0.75rem', borderTop: '1px solid #eef2f6' }}>{status}</td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    <div style={{ marginTop: '0.75rem', color: '#6b7280' }}>
                        Showing 1ΓÇô10 of {reportTotal} records
                    </div>
                </div>
            </div>
        );
    };

    const handleUploadFilesChange = (event) => {
        setUploadFiles(Array.from(event.target.files || []));
        setUploadStatus('');
    };

    const handleUploadSubmit = async () => {
        if (!uploadRequestId) {
            setUploadStatus('Please select a request before uploading.');
            return;
        }
        if (!uploadFiles.length) {
            setUploadStatus('Please select at least one file to upload.');
            return;
        }

        setUploading(true);
        setUploadStatus('Uploading files...');

        try {
            for (const file of uploadFiles) {
                const formData = new FormData();
                formData.append('request', uploadRequestId);
                formData.append('file_name', file.name);
                formData.append('file_path', file);

                await api.post('/attachments/', formData, {
                    headers: { 'Content-Type': 'multipart/form-data' },
                });
            }
            setUploadStatus('Upload complete. Refreshing media list...');
            setUploadFiles([]);
            await fetchDashboardData();
        } catch (err) {
            const errMsg = err.response?.data?.detail || err.response?.data || err.message;
            setUploadStatus(`Upload failed: ${errMsg}`);
        } finally {
            setUploading(false);
        }
    };

    const handleAccidentFormChange = (field, value) => {
        setAccidentReportForm((current) => ({ ...current, [field]: value }));
        setAccidentUploadStatus('');
    };

    const handleAccidentUploadSubmit = async () => {
        setAccidentUploading(true);
        setAccidentUploadStatus('Saving accident report...');

        try {
            const payload = {
                accident_type: accidentReportForm.accident_type,
                barangay: accidentReportForm.barangay,
                severity: accidentReportForm.severity,
                injured_count: accidentReportForm.injured_count,
                fatality_count: accidentReportForm.fatality_count,
                date_reported: accidentReportForm.date_reported,
                description: accidentReportForm.description,
            };

            const response = await api.post('/analytics/accidents/', payload);
            setAccidentUploadStatus(response.data?.detail || 'Accident report saved successfully.');
            setAccidentReportForm((current) => ({ ...current, injured_count: 0, fatality_count: 0, description: '' }));
            await fetchDashboardData();
        } catch (err) {
            const errMsg = err.response?.data?.detail || err.response?.data || err.message;
            setAccidentUploadStatus(`Failed to save accident report: ${errMsg}`);
        } finally {
            setAccidentUploading(false);
        }
    };

    const handleDisasterFormChange = (field, value) => {
        setDisasterReportForm((current) => ({ ...current, [field]: value }));
        setDisasterUploadStatus('');
    };

    const handleDisasterUploadSubmit = async () => {
        setDisasterUploading(true);
        setDisasterUploadStatus('Saving disaster report...');

        try {
            const payload = {
                disaster_type: disasterReportForm.disaster_type,
                barangay: disasterReportForm.barangay,
                severity: disasterReportForm.severity,
                affected_families: disasterReportForm.affected_families,
                evacuated_persons: disasterReportForm.evacuated_persons,
                active_advisory: disasterReportForm.active_advisory,
                date_reported: disasterReportForm.date_reported,
                description: disasterReportForm.description,
            };

            const response = await api.post('/analytics/disasters/', payload);
            setDisasterUploadStatus(response.data?.detail || 'Disaster report saved successfully.');
            setDisasterReportForm((current) => ({
                ...current,
                affected_families: 0,
                evacuated_persons: 0,
                active_advisory: false,
                description: '',
            }));
            await fetchDashboardData();
        } catch (err) {
            const errMsg = err.response?.data?.detail || err.response?.data || err.message;
            setDisasterUploadStatus(`Failed to save disaster report: ${errMsg}`);
        } finally {
            setDisasterUploading(false);
        }
    };

    const renderMediaArchiveSection = () => (
        <MediaArchive
            mediaSearch={mediaSearch}
            setMediaSearch={setMediaSearch}
            mediaCategory={mediaCategory}
            setMediaCategory={setMediaCategory}
            mediaYear={mediaYear}
            setMediaYear={setMediaYear}
            uploadRequestId={uploadRequestId}
            setUploadRequestId={setUploadRequestId}
            uploadFiles={uploadFiles}
            setUploadFiles={setUploadFiles}
            uploading={uploading}
            setUploading={setUploading}
            uploadStatus={uploadStatus}
            setUploadStatus={setUploadStatus}
            attachments={attachments}
            requests={requests}
            handleUploadSubmit={handleUploadSubmit}
            handleUploadFilesChange={handleUploadFilesChange}
            buildMediaUrl={buildMediaUrl}
            isImageUrl={isImageUrl}
            panelStyle={panelStyle}
            buttonStyle={buttonStyle}
        />
    );

    const handleFileDownload = async (fileUrl, fileName) => {
        try {
            const response = await fetch(fileUrl);
            if (!response.ok) throw new Error(`Download failed: ${response.status}`);
            const blob = await response.blob();
            const blobUrl = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = blobUrl;
            link.download = fileName || 'download';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(blobUrl);
        } catch (error) {
            console.error('Download error:', error);
            alert('Failed to download file. Please try again.');
        }
    };

    const renderMediaGallerySection = () => {
        if (loading) {
            return <p>Loading media gallery…</p>;
        }

        if (!attachments.length) {
            return (
                <div style={{ padding: '2rem', borderRadius: '16px', background: '#fff', color: '#475569', textAlign: 'center' }}>
                    <p style={{ margin: 0, fontWeight: 600 }}>No media gallery items found.</p>
                    <p style={{ margin: '0.5rem 0 0 0', color: '#94a3b8' }}>Uploaded media attachments will appear here.</p>
                </div>
            );
        }

        return (
            <div style={{ display: 'grid', gap: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.25rem', background: '#f8fbff', borderRadius: '16px', border: '1px solid #e8eff9' }}>
                    <div>
                        <h2 style={{ margin: 0, fontSize: '1.25rem', color: '#111827' }}>Media Gallery</h2>
                        <p style={{ margin: '0.35rem 0 0 0', color: '#64748b' }}>Browse recently uploaded media and attachments.</p>
                    </div>
                    <span style={{ padding: '0.5rem 0.85rem', borderRadius: '999px', background: '#e0f2fe', color: '#0369a1', fontSize: '0.85rem', fontWeight: 600 }}>
                        {attachments.length} items
                    </span>
                </div>
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '720px', background: '#fff', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 10px 30px rgba(15, 23, 42, 0.04)' }}>
                    <thead style={{ background: '#f5f7fb' }}>
                        <tr>
                            <th style={thStyle}>Attachment ID</th>
                            <th style={thStyle}>File Name</th>
                            <th style={thStyle}>Request ID</th>
                            <th style={thStyle}>Type</th>
                            <th style={thStyle}>Uploaded</th>
                            <th style={thStyle}>Download</th>
                        </tr>
                    </thead>
                    <tbody>
                        {attachments.map((item) => {
                            const url = buildMediaUrl(item.file_path || item.file_url || item.url || item.path || '');
                            return (
                                <tr key={item.attachment_id || item.id} style={{ borderBottom: '1px solid #e9ecef' }}>
                                    <td style={tdStyle}>{item.attachment_id || item.id}</td>
                                    <td style={tdStyle}>{item.file_name || item.name || 'Untitled'}</td>
                                    <td style={tdStyle}>{item.request || item.request_id || '—'}</td>
                                    <td style={tdStyle}>{item.file_type || item.mime_type || item.type || 'Unknown'}</td>
                                    <td style={tdStyle}>{item.created_at ? new Date(item.created_at).toLocaleString() : item.uploaded_at ? new Date(item.uploaded_at).toLocaleString() : 'N/A'}</td>
                                    <td style={tdStyle}>
                                        {url ? (
                                            <button
                                                onClick={() => handleFileDownload(url, item.file_name || item.name || 'download')}
                                                style={{
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    gap: '0.35rem',
                                                    padding: '0.55rem 0.85rem',
                                                    background: '#2563eb',
                                                    color: '#ffffff',
                                                    border: 'none',
                                                    borderRadius: '999px',
                                                    fontSize: '0.86rem',
                                                    fontWeight: 600,
                                                    textDecoration: 'none',
                                                    transition: 'background 0.15s ease',
                                                    cursor: 'pointer',
                                                }}
                                                onMouseEnter={(e) => e.currentTarget.style.background = '#1d4ed8'}
                                                onMouseLeave={(e) => e.currentTarget.style.background = '#2563eb'}
                                            >
                                                Download
                                            </button>
                                        ) : (
                                            <span style={{ color: '#94a3b8' }}>No file link</span>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        );
    };

    const logFilterOptions = [
        { key: 'all', label: 'All Events' },
        { key: 'login', label: 'Login' },
        { key: 'upload', label: 'Upload' },
        { key: 'approval', label: 'Approval' },
        { key: 'update', label: 'Update' },
        { key: 'create', label: 'Create' },
        { key: 'delete', label: 'Delete' },
    ];

    const normalizeLogAction = (action = '') => action.toLowerCase();

    const filterLogByType = (log) => {
        if (logFilter === 'all') return true;
        const action = normalizeLogAction(log.action || '');
        switch (logFilter) {
            case 'login':
                return action.includes('login') || action.includes('sign in');
            case 'upload':
                return action.includes('upload');
            case 'approval':
                return action.includes('approve') || action.includes('approval');
            case 'update':
                return action.includes('update');
            case 'create':
                return action.includes('create');
            case 'delete':
                return action.includes('delete');
            default:
                return true;
        }
    };

    const filteredLogs = logs.filter((log) => {
        const searchTerm = logSearch.trim().toLowerCase();
        const searchable = [
            log.action,
            log.description,
            log.user?.username,
            log.user?.email,
        ].filter(Boolean).join(' ').toLowerCase();

        return filterLogByType(log) && (!searchTerm || searchable.includes(searchTerm));
    });

    const logStats = {
        total: logs.length,
        login: logs.filter((log) => normalizeLogAction(log.action || '').includes('login')).length,
        upload: logs.filter((log) => normalizeLogAction(log.action || '').includes('upload')).length,
        approval: logs.filter((log) => normalizeLogAction(log.action || '').includes('approve') || normalizeLogAction(log.action || '').includes('approval')).length,
        changes: logs.filter((log) => {
            const action = normalizeLogAction(log.action || '');
            return action.includes('update') || action.includes('create') || action.includes('delete');
        }).length,
    };

    const getLogBadgeColor = (action = '') => {
        const normalized = normalizeLogAction(action);
        if (normalized.includes('login')) return '#0ea5e9';
        if (normalized.includes('upload')) return '#22c55e';
        if (normalized.includes('approve') || normalized.includes('approval')) return '#8b5cf6';
        if (normalized.includes('delete')) return '#ef4444';
        if (normalized.includes('update')) return '#f59e0b';
        if (normalized.includes('create')) return '#10b981';
        return '#64748b';
    };

    const renderLogsSection = () => {
        if (loading) {
            return <p>Loading logs…</p>;
        }

        const statCards = [
            { label: 'Total Events', value: logStats.total, color: '#6366f1' },
            { label: 'Login Events', value: logStats.login, color: '#3b82f6' },
            { label: 'File Uploads', value: logStats.upload, color: '#10b981' },
            { label: 'Approvals', value: logStats.approval, color: '#f59e0b' },
            { label: 'Data Changes', value: logStats.changes, color: '#8b5cf6' },
        ];

        return (
            <div style={{ display: 'grid', gap: '1.25rem' }}>
                <div style={{ padding: '0' }}>
                    <h1 style={{ margin: 0, fontSize: '1.75rem', color: '#0f172a' }}>
                        Audit Logs
                    </h1>
                    <p style={{ margin: '0.4rem 0 0', color: '#9ca3af', fontSize: '0.9rem' }}>
                        Immutable record of all system and admin activity
                    </p>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '1rem' }}>
                    {statCards.map((card) => (
                        <div
                            key={card.label}
                            style={{
                                background: '#ffffff',
                                borderRadius: '12px',
                                border: '1px solid #e5e7eb',
                                padding: '1.25rem 1rem',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '0.5rem',
                            }}
                        >
                            <strong style={{ fontSize: '2rem', lineHeight: 1, color: card.color }}>{card.value}</strong>
                            <span style={{ color: '#6b7280', fontSize: '0.85rem', fontWeight: 500 }}>{card.label}</span>
                        </div>
                    ))}
                </div>

                <div style={{ display: 'grid', gap: '1.25rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', background: '#ffffff', padding: '1rem', borderRadius: '12px', border: '1px solid #e5e7eb' }}>
                        <input
                            type="text"
                            placeholder="Search logs..."
                            value={logSearch}
                            onChange={(e) => setLogSearch(e.target.value)}
                            style={{
                                flex: 1,
                                padding: '0.65rem 0.85rem',
                                borderRadius: '8px',
                                border: '1px solid #d1d5db',
                                outline: 'none',
                                fontSize: '0.9rem',
                                color: '#0f172a',
                                background: '#f9fafb',
                            }}
                        />
                        <span style={{ color: '#6b7280', fontSize: '0.85rem' }}>{filteredLogs.length} events</span>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', paddingBottom: '0.5rem' }}>
                        {logFilterOptions.map((option) => (
                            <button
                                key={option.key}
                                type="button"
                                onClick={() => setLogFilter(option.key)}
                                style={{
                                    padding: '0.5rem 0.8rem',
                                    borderRadius: '6px',
                                    border: 'none',
                                    background: logFilter === option.key ? '#d1d5db' : '#ffffff',
                                    color: logFilter === option.key ? '#111827' : '#6b7280',
                                    cursor: 'pointer',
                                    fontSize: '0.8rem',
                                    fontWeight: '500',
                                    transition: 'all 0.2s ease',
                                }}
                            >
                                {option.label}
                            </button>
                        ))}
                    </div>

                    <div style={{ background: '#ffffff', borderRadius: '12px' }}>
                        {filteredLogs.length ? (
                            <ul style={{ listStyle: 'none', padding: '1rem', margin: 0, display: 'grid', gap: '0.75rem' }}>
                                {filteredLogs.map((log) => {
                                    const borderColor = getLogBadgeColor(log.action);
                                    return (
                                        <li
                                            key={log.log_id || `${log.action}-${log.created_at}`}
                                            style={{
                                                display: 'grid',
                                                gridTemplateColumns: 'auto 1fr auto',
                                                gap: '1rem',
                                                padding: '0.875rem 1rem',
                                                borderRadius: '8px',
                                                border: '1px solid #e5e7eb',
                                                background: '#fafafa',
                                                alignItems: 'center',
                                                borderLeft: `4px solid ${borderColor}`,
                                            }}
                                        >
                                            <div style={{
                                                width: '36px',
                                                height: '36px',
                                                borderRadius: '8px',
                                                display: 'grid',
                                                placeItems: 'center',
                                                background: borderColor + '15',
                                                flexShrink: 0,
                                            }}>
                                                <ClipboardList size={18} color={borderColor} />
                                            </div>
                                            <div style={{ minWidth: 0 }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                                                    <span style={{ padding: '0.25rem 0.6rem', borderRadius: '4px', background: borderColor + '22', color: borderColor, fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                                        {log.action || 'Activity'}
                                                    </span>
                                                    <span style={{ fontSize: '0.85rem', color: '#6b7280', fontWeight: '500' }}>• {log.user?.username || 'System'}</span>
                                                </div>
                                                <p style={{ margin: 0, color: '#374151', fontSize: '0.9rem', lineHeight: 1.5 }}>{log.description || 'No description provided.'}</p>
                                            </div>
                                            <div style={{ fontSize: '0.8rem', color: '#9ca3af', whiteSpace: 'nowrap', flexShrink: 0, textAlign: 'right' }}>
                                                <div>{new Date(log.created_at).toLocaleDateString()}</div>
                                                <div>{new Date(log.created_at).toLocaleTimeString()}</div>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                        ) : (
                            <div style={{ padding: '2rem', textAlign: 'center', color: '#6b7280' }}>
                                <p style={{ margin: 0, fontSize: '0.95rem' }}>No logs match the current search or filter.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        );
    };

    if (!token) {
        return (
            <div style={{ padding: '3rem', maxWidth: '720px', margin: '0 auto' }}>
                <h1>Admin Dashboard</h1>
                <p>You are not currently logged in.</p>
                <button
                    onClick={() => navigate('/admin/login')}
                    style={buttonStyle}
                >
                    Go to admin login
                </button>
            </div>
        );
    }

    const renderOverviewSection = () => {
        const kpiCards = [
            { label: 'Total Requests', value: statistics.total, color: '#22c55e' },
            { label: 'Pending', value: statistics.pending, color: '#a855f7' },
            { label: 'Approved', value: statistics.approved, color: '#3b82f6' },
            { label: 'Rejected', value: statistics.rejected, color: '#f97316' },
        ];

        const pieSegments = getStatusPieSegments();
        const statusTotal = statistics.pending + statistics.approved + statistics.rejected;

        return (
            <div style={{ display: 'grid', gap: '2rem' }}>
                {/* KPI Cards Row */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1.5rem' }}>
                    {kpiCards.map((card, idx) => (
                        <div
                            key={idx}
                            style={{
                                background: `linear-gradient(135deg, ${card.color}15 0%, ${card.color}08 100%)`,
                                borderRadius: '14px',
                                padding: '1.75rem',
                                border: `1px solid ${card.color}30`,
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'space-between',
                            }}
                        >
                            <div style={{ fontSize: '2.2rem', fontWeight: '700', color: card.color }}>
                                {card.value}
                            </div>
                            <div style={{ marginTop: '1rem' }}>
                                <div style={{ fontSize: '0.95rem', color: '#64748b', fontWeight: '500' }}>
                                    {card.label}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Main Charts Section: Sales Overview + Traffic Sources */}
                <div style={{ display: 'grid', gridTemplateColumns: '1.8fr 1fr', gap: '2rem', alignItems: 'stretch' }}>
                    {/* Sales Overview (Monthly Line Chart) */}
                    <div style={panelStyle}>
                        <h3 style={{ margin: '0 0 1.5rem 0', fontSize: '1.1rem', fontWeight: '700', color: '#1f2937' }}>
                            Requests Overview
                        </h3>
                        {monthlyOverview.length ? (
                            <div style={{ overflowX: 'auto' }}>
                                <svg viewBox="0 0 620 300" style={{ width: '100%', height: 'auto', minHeight: '300px' }}>
                                    <defs>
                                        <linearGradient id="approved-gradient" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#10b981" stopOpacity="0.25" />
                                            <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
                                        </linearGradient>
                                        <linearGradient id="pending-gradient" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.25" />
                                            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.02" />
                                        </linearGradient>
                                        <filter id="lineDropShadow" x="-50%" y="-50%" width="200%" height="200%">
                                            <feGaussianBlur in="SourceGraphic" stdDeviation="1.5" />
                                        </filter>
                                    </defs>
                                    {/* Horizontal grid lines */}
                                    {[0, 1, 2, 3, 4].map((i) => (
                                        <path key={`grid-${i}`} d={`M60 ${60 + (i * 45)} L600 ${60 + (i * 45)}`} stroke="#f0f1f3" strokeWidth="1" />
                                    ))}
                                    {/* Y-axis */}
                                    <path d="M60 45 L60 245" stroke="#cbd5e1" strokeWidth="1.5" />
                                    {/* X-axis */}
                                    <path d="M60 245 L600 245" stroke="#cbd5e1" strokeWidth="1.5" />

                                    {/* Month labels */}
                                    {monthlyOverview.map((item, index) => {
                                        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                                        const monthNum = parseInt(item.month.slice(5), 10) - 1;
                                        const monthLabel = monthNames[monthNum] || item.month.slice(5);
                                        const x = 60 + (540 / Math.max(monthlyOverview.length - 1, 1)) * index;
                                        return (
                                            <g key={item.month}>
                                                <line x1={x} y1="245" x2={x} y2="250" stroke="#cbd5e1" strokeWidth="1" />
                                                <text x={x} y={268} textAnchor="middle" fontSize="12" fill="#64748b" fontWeight="500">
                                                    {monthLabel}
                                                </text>
                                            </g>
                                        );
                                    })}

                                    {/* Approved fill area and line */}
                                    {monthlyOverview.length > 0 && (() => {
                                        const values = monthlyOverview.map((entry) => entry.approved || 0);
                                        const maxValue = Math.max(...values, ...monthlyOverview.map((item) => item.pending || 0), 1);
                                        const pathData = values.map((value, index) => {
                                            const x = 60 + (540 / Math.max(monthlyOverview.length - 1, 1)) * index;
                                            const y = 245 - (190 * value) / maxValue;
                                            return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
                                        }).join(' ');
                                        return (
                                            <g key="approved-area">
                                                <path d={`${pathData} L600 245 L60 245 Z`} fill="url(#approved-gradient)" />
                                                <path d={pathData} fill="none" stroke="#10b981" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" filter="url(#lineDropShadow)" />
                                            </g>
                                        );
                                    })()}

                                    {/* Pending fill area and line */}
                                    {monthlyOverview.length > 0 && (() => {
                                        const values = monthlyOverview.map((entry) => entry.pending || 0);
                                        const maxValue = Math.max(...monthlyOverview.map((item) => item.approved || 0), ...values, 1);
                                        const pathData = values.map((value, index) => {
                                            const x = 60 + (540 / Math.max(monthlyOverview.length - 1, 1)) * index;
                                            const y = 245 - (190 * value) / maxValue;
                                            return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
                                        }).join(' ');
                                        return (
                                            <g key="pending-area">
                                                <path d={`${pathData} L600 245 L60 245 Z`} fill="url(#pending-gradient)" />
                                                <path d={pathData} fill="none" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" filter="url(#lineDropShadow)" />
                                            </g>
                                        );
                                    })()}

                                    {/* Data points with value labels */}
                                    {['approved', 'pending'].map((key) => {
                                        const color = key === 'approved' ? '#10b981' : '#f59e0b';
                                        const maxValue = Math.max(...monthlyOverview.map((item) => item.approved || 0), ...monthlyOverview.map((item) => item.pending || 0), 1);
                                        return monthlyOverview.map((entry, index) => {
                                            const value = entry[key] || 0;
                                            const x = 60 + (540 / Math.max(monthlyOverview.length - 1, 1)) * index;
                                            const y = 245 - (190 * value) / maxValue;
                                            return (
                                                <g key={`${key}-${entry.month}`}>
                                                    <circle cx={x} cy={y} r="5" fill={color} stroke="#fff" strokeWidth="2.5" />
                                                    <text x={x} y={y - 15} textAnchor="middle" fontSize="11" fontWeight="600" fill={color}>
                                                        {value}
                                                    </text>
                                                </g>
                                            );
                                        });
                                    })}

                                    {/* Enhanced Legend */}
                                    <g transform="translate(65, 12)">
                                        <rect x="-8" y="-8" width="220" height="38" rx="8" fill="#fff" stroke="#e2e8f0" strokeWidth="1.5" />
                                        <circle cx="4" cy="8" r="4" fill="#10b981" />
                                        <text x="16" y="12" fontSize="12" fill="#1f2937" fontWeight="600">Approved</text>
                                        <circle cx="130" cy="8" r="4" fill="#f59e0b" />
                                        <text x="142" y="12" fontSize="12" fill="#1f2937" fontWeight="600">Pending</text>
                                    </g>
                                </svg>
                            </div>
                        ) : (
                            <p style={{ color: '#9ca3af' }}>No monthly overview data available yet.</p>
                        )}
                    </div>

                    {/* Traffic Sources (Status Pie Chart) */}
                    <div style={panelStyle}>
                        <h3 style={{ margin: '0 0 1.5rem 0', fontSize: '1.1rem', fontWeight: '700', color: '#1f2937' }}>
                            Request Status
                        </h3>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                            {statusTotal ? (
                                <div style={{ width: '100%', maxWidth: '240px', margin: '0 auto' }}>
                                    <svg viewBox="0 0 200 200" style={{ width: '100%', height: 'auto' }}>
                                        <defs>
                                            <filter id="pieShadow" x="-50%" y="-50%" width="200%" height="200%">
                                                <feGaussianBlur in="SourceGraphic" stdDeviation="2" />
                                                <feOffset dx="0" dy="1" result="offsetblur" />
                                                <feComponentTransfer>
                                                    <feFuncA type="linear" slope="0.25" />
                                                </feComponentTransfer>
                                                <feMerge>
                                                    <feMergeNode />
                                                    <feMergeNode in="SourceGraphic" />
                                                </feMerge>
                                            </filter>
                                            <linearGradient id="approved-pie-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                                                <stop offset="0%" stopColor="#10b981" />
                                                <stop offset="100%" stopColor="#059669" />
                                            </linearGradient>
                                            <linearGradient id="pending-pie-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                                                <stop offset="0%" stopColor="#f59e0b" />
                                                <stop offset="100%" stopColor="#d97706" />
                                            </linearGradient>
                                            <linearGradient id="rejected-pie-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                                                <stop offset="0%" stopColor="#ef4444" />
                                                <stop offset="100%" stopColor="#dc2626" />
                                            </linearGradient>
                                        </defs>

                                        {/* Pie segments with enhanced styling */}
                                        {pieSegments.map((segment) => (
                                            <g key={segment.key} filter="url(#pieShadow)">
                                                <path d={segment.path} fill={segment.color} opacity="0.15" />
                                                <path
                                                    d={segment.path}
                                                    fill={(() => {
                                                        if (segment.key === 'approved') return 'url(#approved-pie-grad)';
                                                        if (segment.key === 'pending') return 'url(#pending-pie-grad)';
                                                        if (segment.key === 'rejected') return 'url(#rejected-pie-grad)';
                                                        return segment.color;
                                                    })()}
                                                    stroke="#fff"
                                                    strokeWidth="2.5"
                                                />
                                            </g>
                                        ))}

                                        {/* Center circle with improved styling */}
                                        <circle cx="100" cy="100" r="53" fill="#fff" stroke="#e5e7eb" strokeWidth="2" />
                                        <circle cx="100" cy="100" r="51" fill="#fafbfc" />

                                        <text x="100" y="98" textAnchor="middle" dominantBaseline="middle" fill="#1f2937" fontSize="24" fontWeight="800">
                                            100%
                                        </text>
                                        <text x="100" y="116" textAnchor="middle" fill="#64748b" fontSize="12" fontWeight="500">
                                            Complete
                                        </text>
                                    </svg>
                                </div>
                            ) : (
                                <div style={{ height: '220px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9ca3af', fontSize: '0.95rem' }}>
                                    No status data yet
                                </div>
                            )}
                            {/* Enhanced Legend */}
                            <div style={{ marginTop: '2rem', width: '100%', display: 'grid', gap: '1rem' }}>
                                {[
                                    { key: 'approved', label: 'Approved', color: '#10b981' },
                                    { key: 'pending', label: 'Pending', color: '#f59e0b' },
                                    { key: 'rejected', label: 'Rejected', color: '#ef4444' },
                                ].map((item) => {
                                    const value = statistics[item.key];
                                    const percentage = statistics.total ? Math.round((value / statistics.total) * 100) : 0;
                                    return (
                                        <div key={item.key} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', alignItems: 'center', padding: '0.75rem', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                                                <div style={{ width: '12px', height: '12px', background: item.color, borderRadius: '4px', boxShadow: `0 2px 4px ${item.color}40` }} />
                                                <span style={{ fontSize: '0.9rem', color: '#374151', fontWeight: '600' }}>
                                                    {item.label}
                                                </span>
                                            </div>
                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                                <span style={{ fontSize: '0.9rem', color: '#64748b', fontWeight: '500' }}>
                                                    {value}
                                                </span>
                                                <span style={{ fontSize: '0.95rem', fontWeight: '700', color: item.color }}>
                                                    {percentage}%
                                                </span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Bottom Section: Recent Activity + Top Barangays */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
                    {/* Recent Activity */}
                    <div style={panelStyle}>
                        <h3 style={{ margin: '0 0 1.5rem 0', fontSize: '1.1rem', fontWeight: '700', color: '#1f2937' }}>
                            Recent Activity
                        </h3>
                        {logs.length ? (
                            <div style={{ display: 'grid', gap: '1rem' }}>
                                {logs.slice(0, 5).map((log, idx) => (
                                    <div key={log.id || idx} style={{ display: 'flex', gap: '1rem', padding: '0.75rem', background: '#fff', borderRadius: '10px', border: '1px solid #e5e7eb' }}>
                                        <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#3b82f6', marginTop: '0.5rem', flexShrink: 0 }} />
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ fontSize: '0.9rem', fontWeight: '600', color: '#1f2937', marginBottom: '0.25rem' }}>
                                                {log.action || 'Activity'}
                                            </div>
                                            <div style={{ fontSize: '0.8rem', color: '#6b7280' }}>
                                                {new Date(log.timestamp).toLocaleString()}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p style={{ color: '#9ca3af', fontSize: '0.95rem' }}>No activity logs yet.</p>
                        )}
                    </div>

                    {/* Top Barangays */}
                    <div style={panelStyle}>
                        <h3 style={{ margin: '0 0 1.5rem 0', fontSize: '1.1rem', fontWeight: '700', color: '#1f2937' }}>
                            Top Barangays
                        </h3>
                        {analytics.length ? (
                            <div style={{ display: 'grid', gap: '1rem' }}>
                                {analytics.slice(0, 5).map((entry, idx) => (
                                    <div key={entry.barangay} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem', background: '#fff', borderRadius: '10px', border: '1px solid #e5e7eb' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1 }}>
                                            <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#e0e7ff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.85rem', fontWeight: '700', color: '#4f46e5' }}>
                                                {idx + 1}
                                            </div>
                                            <div style={{ fontSize: '0.9rem', fontWeight: '600', color: '#1f2937' }}>
                                                {entry.barangay}
                                            </div>
                                        </div>
                                        <div style={{ fontSize: '0.95rem', fontWeight: '700', color: '#3b82f6' }}>
                                            {entry.count}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p style={{ color: '#9ca3af', fontSize: '0.95rem' }}>No barangay data available yet.</p>
                        )}
                    </div>
                </div>
            </div>
        );
    };

    const renderAnnouncementsSection = () => <AdminAnnouncement />;

    const sectionContent = {
        overview: renderOverviewSection,
        manage: renderManageSection,
        analytics: renderAnalyticsSection,
        reports: renderReportsSection,
        mediaArchive: renderMediaArchiveSection,
        logs: renderLogsSection,
        announcements: renderAnnouncementsSection,
    };

    return (
        <div
            style={{
                padding: 0,
                width: '100%',
                height: '100vh',
                boxSizing: 'border-box',
                background: '#0b1020',
                overflow: 'hidden',
            }}
        >
            {error && (
                <div style={{ margin: '1rem', color: '#b00020' }}>
                    {error}
                </div>
            )}

            <div
                style={{
                    display: 'grid',
                    gridTemplateColumns: '280px minmax(0, 1fr)',
                    gap: 0,
                    width: '100%',
                    alignItems: 'stretch',
                    height: '100%',
                }}
            >
                {/* SIDEBAR */}
                <aside style={sidebarStyle}>
                    <div style={{ flex: 1 }}>
                        <div style={sidebarBrandStyle}>
                            <img
                                src="/gpio-logo.svg"
                                alt="GPIO Logo"
                                style={{
                                    width: '60px',
                                    height: '60px',
                                    borderRadius: '50%',
                                    objectFit: 'contain'
                                }}
                            />

                            <div>
                                <div style={logoTitleStyle}>
                                    GUMACA PIO
                                </div>

                                <div style={logoSubtitleStyle}>
                                    Admin Portal
                                </div>
                            </div>
                        </div>

                        <div style={sidebarSectionHeaderStyle}>
                            <div>
                                <div style={{ color: '#94a3b8', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.11em' }}>
                                    Navigation
                                </div>
                                <div style={{ color: '#f8fafc', fontSize: '1.05rem', fontWeight: 700 }}>Admin Menu</div>
                            </div>
                        </div>
                        <nav style={sidebarNavPanelStyle}>
                            {sectionCards.map((card) => (
                                <button
                                    key={card.key}
                                    onClick={() => setActiveSection(card.key)}
                                    style={{
                                        ...sidebarNavItemStyle,
                                        ...(activeSection === card.key ? sidebarNavItemActiveStyle : {}),
                                    }}
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
                                        {card.icon && <card.icon size={18} />}
                                        <span>{card.title}</span>
                                    </div>
                                </button>
                            ))}
                        </nav>
                    </div>

                    <button
                        onClick={handleLogout}
                        style={sidebarLogoutButtonStyle}
                    >
                        Log out
                    </button>
                </aside>

                {/* MAIN CONTENT */}
                <main
                    style={{
                        width: '100%',
                        minWidth: 0,
                        height: '100%',
                        padding: '1.75rem',
                        boxSizing: 'border-box',
                        background: '#eff6ff',
                        borderRadius: '0 18px 18px 0',
                        boxShadow: '0 0 0 transparent',
                        borderLeft: '1px solid rgba(15, 23, 42, 0.12)',
                        overflowY: 'auto',
                        overflowX: 'hidden',
                    }}
                >
                    {sectionContent[activeSection] && sectionContent[activeSection]()}
                </main>
            </div>

            {detailId && (
                <RequestDetailModal
                    requestId={detailId}
                    onClose={() => setDetailId(null)}
                    onActionCompleted={() => { setDetailId(null); fetchDashboardData(); }}
                />
            )}

            {showNotificationPopup && latestNotification && !notificationPopupDismissed && (
                <div style={{
                    position: 'fixed',
                    bottom: '1.5rem',
                    right: '1.5rem',
                    zIndex: 9999,
                    width: '320px',
                    maxWidth: 'calc(100% - 3rem)',
                    boxShadow: '0 24px 50px rgba(15, 23, 42, 0.18)',
                    borderRadius: '20px',
                    background: '#ffffff',
                    border: '1px solid rgba(148, 163, 184, 0.18)',
                    overflow: 'hidden',
                }}>
                    <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '1rem 1rem 0.75rem',
                        borderBottom: '1px solid #e2e8f0',
                    }}>
                        <div>
                            <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a' }}>
                                New Request Notification
                            </div>
                            <div style={{ fontSize: '0.8rem', color: '#475569' }}>
                                {unreadNotifications} unread{unreadNotifications !== 1 ? 's' : ''}
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => {
                                setShowNotificationPopup(false);
                                setNotificationPopupDismissed(true);
                            }}
                            style={{
                                background: 'transparent',
                                border: 'none',
                                color: '#334155',
                                fontSize: '1.1rem',
                                cursor: 'pointer',
                                fontWeight: 700,
                            }}
                        >
                            ×
                        </button>
                    </div>
                    <div style={{ padding: '1rem' }}>
                        <p style={{ margin: 0, color: '#334155', fontSize: '0.95rem', lineHeight: 1.6 }}>
                            {latestNotification.message || 'A new request has been submitted and is awaiting review.'}
                        </p>
                        <button
                            type="button"
                            onClick={() => {
                                setShowNotificationPopup(false);
                                setNotificationPopupDismissed(true);
                                setActiveSection('manage');
                            }}
                            style={{
                                marginTop: '1rem',
                                width: '100%',
                                padding: '0.85rem 1rem',
                                borderRadius: '12px',
                                border: 'none',
                                background: '#4338ca',
                                color: '#ffffff',
                                cursor: 'pointer',
                                fontWeight: 700,
                            }}
                        >
                            Review Requests
                        </button>
                    </div>
                </div>
            )}

            {approvalModal.show && (
                <div
                    style={{
                        position: 'fixed',
                        inset: 0,
                        background: 'rgba(15,23,42,0.4)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 10000,
                        padding: 'clamp(0.75rem, 3vw, 1.5rem)',
                        backdropFilter: 'blur(4px)',
                    }}
                >
                    <div
                        style={{
                            width: 'min(500px, calc(100vw - 1.5rem))',
                            maxHeight: 'calc(100vh - 1.5rem)',
                            overflowY: 'auto',
                            background: '#ffffff',
                            borderRadius: '18px',
                            padding: 'clamp(1.5rem, 4vw, 2rem)',
                            boxShadow: '0 20px 60px rgba(15,23,42,0.15)',
                            color: '#0f172a',
                        }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
                            <div
                                style={{
                                    width: '44px',
                                    height: '44px',
                                    borderRadius: '12px',
                                    background: approvalModal.type === 'approve' ? '#dcfce7' : '#fee2e2',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '1.5rem',
                                }}
                            >
                                {approvalModal.type === 'approve' ? '✓' : '✕'}
                            </div>
                            <h2
                                style={{
                                    margin: 0,
                                    fontSize: '1.4rem',
                                    fontWeight: '700',
                                    color: '#1e293b',
                                }}
                            >
                                {approvalModal.type === 'approve'
                                    ? 'Approve Request'
                                    : 'Reject Request'}
                            </h2>
                        </div>

                        {approvalModal.type === 'reject' && (
                            <div style={{ marginBottom: '1.8rem' }}>
                                <label
                                    style={{
                                        display: 'block',
                                        marginBottom: '0.8rem',
                                        fontWeight: '600',
                                        color: '#1e293b',
                                        fontSize: '0.95rem',
                                    }}
                                >
                                    Rejection Reason (optional)
                                </label>

                                <textarea
                                    value={approvalRemarks}
                                    onChange={(e) => setApprovalRemarks(e.target.value)}
                                    placeholder="Add rejection reason..."
                                    style={{
                                        width: '100%',
                                        minHeight: '110px',
                                        padding: '0.95rem 1rem',
                                        borderRadius: '10px',
                                        border: '1.5px solid #e5efff',
                                        background: '#f8fbff',
                                        color: '#0f172a',
                                        fontFamily: 'inherit',
                                        fontSize: '0.9rem',
                                        boxSizing: 'border-box',
                                        transition: 'all 0.2s ease',
                                        outline: 'none',
                                    }}
                                    onFocus={(e) => {
                                        e.target.style.borderColor = '#0563c1';
                                        e.target.style.boxShadow = '0 0 0 3px rgba(5, 99, 193, 0.1)';
                                    }}
                                    onBlur={(e) => {
                                        e.target.style.borderColor = '#e5efff';
                                        e.target.style.boxShadow = 'none';
                                    }}
                                />
                            </div>
                        )}
                        <div
                            style={{
                                display: 'flex',
                                gap: '0.8rem',
                                justifyContent: 'flex-end',
                                paddingTop: '0.5rem',
                            }}
                        >
                            <button
                                onClick={() =>
                                    setApprovalModal({
                                        show: false,
                                        requestId: null,
                                        type: null,
                                    })
                                }
                                style={{
                                    padding: '0.75rem 1.4rem',
                                    backgroundColor: '#f1f5f9',
                                    color: '#475569',
                                    border: '1px solid #cbd5e1',
                                    borderRadius: '10px',
                                    cursor: 'pointer',
                                    fontSize: '0.95rem',
                                    fontWeight: '600',
                                    transition: 'all 0.2s ease',
                                }}
                                onMouseEnter={(e) => {
                                    e.target.style.backgroundColor = '#e2e8f0';
                                    e.target.style.borderColor = '#94a3b8';
                                }}
                                onMouseLeave={(e) => {
                                    e.target.style.backgroundColor = '#f1f5f9';
                                    e.target.style.borderColor = '#cbd5e1';
                                }}
                            >
                                Cancel
                            </button>

                            <button
                                onClick={handleSubmitApproval}
                                style={{
                                    padding: '0.75rem 1.6rem',
                                    backgroundColor:
                                        approvalModal.type === 'approve'
                                            ? '#10b981'
                                            : '#e54b4b',
                                    color: '#ffffff',
                                    border: 'none',
                                    borderRadius: '10px',
                                    cursor: 'pointer',
                                    fontSize: '0.95rem',
                                    fontWeight: '600',
                                    transition: 'all 0.2s ease',
                                    boxShadow: approvalModal.type === 'approve'
                                        ? '0 4px 12px rgba(16, 185, 129, 0.25)'
                                        : '0 4px 12px rgba(229, 75, 75, 0.25)',
                                }}
                                onMouseEnter={(e) => {
                                    e.target.style.transform = 'translateY(-2px)';
                                    e.target.style.boxShadow = approvalModal.type === 'approve'
                                        ? '0 8px 20px rgba(16, 185, 129, 0.35)'
                                        : '0 8px 20px rgba(229, 75, 75, 0.35)';
                                }}
                                onMouseLeave={(e) => {
                                    e.target.style.transform = 'translateY(0)';
                                    e.target.style.boxShadow = approvalModal.type === 'approve'
                                        ? '0 4px 12px rgba(16, 185, 129, 0.25)'
                                        : '0 4px 12px rgba(229, 75, 75, 0.25)';
                                }}
                            >
                                {approvalModal.type === 'approve'
                                    ? '✓ Approve'
                                    : '✕ Reject'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );

}
