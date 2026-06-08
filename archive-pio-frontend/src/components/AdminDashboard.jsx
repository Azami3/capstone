import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet.heat';
import 'leaflet/dist/leaflet.css';
import api from '../services/api';
import RequestDetailModal from './RequestDetailModal';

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

    return (
        <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto' }}>
            <rect x="0" y="0" width={width} height={height} rx="18" fill="#f8fbff" />
            <path d="M54 28 L54 198 L566 198" fill="none" stroke="#d8e2ef" strokeWidth="1" />
            {path && <path d={path} fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />}
            {points.map((point) => (
                <g key={point.month}>
                    <circle cx={point.x} cy={point.y} r="5" fill={color} />
                    <text x={point.x} y="218" textAnchor="middle" fontSize="11" fill="#64748b">{point.month.slice(5)}</text>
                </g>
            ))}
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
    const [detailId, setDetailId] = useState(null);
    const [statistics, setStatistics] = useState({ total: 0, pending: 0, approved: 0, rejected: 0 });
    const [monthlyOverview, setMonthlyOverview] = useState([]);
    const [geoData, setGeoData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [reportMessage, setReportMessage] = useState('');
    const [approvalModal, setApprovalModal] = useState({ show: false, requestId: null, type: null });
    const [approvalRemarks, setApprovalRemarks] = useState('');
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
            const [requestRes, pendingRes, approvedRes, rejectedRes, statusRes, analyticsRes, monthlyRes, dashboardRes, logsRes, attachmentRes, accidentRes, disasterRes, advisoryRes] = await Promise.all([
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
        } catch (err) {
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
            await api.post('/approvals/', {
                request: requestId,
                approval_status: type === 'approve' ? 'approved' : 'rejected',
                remarks: approvalRemarks || '',
            });
            setReportMessage(`Request ${type === 'approve' ? 'approved' : 'rejected'} successfully!`);
            setApprovalModal({ show: false, requestId: null, type: null });
            setApprovalRemarks('');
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
            description: 'See high-level dashboard metrics and trends.',
        },
        {
            key: 'manage',
            title: 'Manage Requests',
            description: 'Review and update incoming requests quickly.',
        },
        {
            key: 'analytics',
            title: 'Analytics',
            description: 'Track trends, request volume, and status breakdowns.',
        },
        {
            key: 'reports',
            title: 'Reports',
            description: 'Export request summaries and performance data.',
        },
        {
            key: 'mediaArchive',
            title: 'Media Archive',
            description: 'Browse archived images, videos and documents.',
        },
        {
            key: 'logs',
            title: 'Audit Logs',
            description: 'Review activity history for accountability.',
        },
    ];

    const renderManageSection = () => {
        if (loading) {
            return <p>Loading requests…</p>;
        }

        if (!requests.length) {
            return <p>No requests found yet.</p>;
        }

        return (
            <div style={{ display: 'grid', gap: '1rem' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                        <tr style={{ background: '#f5f7fb' }}>
                            <th style={thStyle}>ID</th>
                            <th style={thStyle}>Requester</th>
                            <th style={thStyle}>Type</th>
                            <th style={thStyle}>Status</th>
                            <th style={thStyle}>Submitted</th>
                            <th style={thStyle}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {requests.map((item) => (
                            <tr key={item.request_id} style={{ borderBottom: '1px solid #e9ecef' }}>
                                <td style={tdStyle}>{item.request_id}</td>
                                <td style={tdStyle}>{item.requester_name || item.requester?.contact_person || item.requester?.agency_name || item.requester?.email || 'Unknown'}</td>
                                <td
                                    style={{ ...tdStyle, cursor: 'pointer', color: '#0563c1', textDecoration: 'underline' }}
                                    onClick={() => setDetailId(item.request_id)}
                                >
                                    {item.request_type_display || item.request_type}
                                </td>
                                <td style={tdStyle}>
                                    {((item.status_name || item.status?.status_name || 'pending').toLowerCase() === 'pending') ? 'Pending' : 'Completed'}
                                </td>
                                <td style={tdStyle}>{new Date(item.submitted_at).toLocaleString()}</td>
                                <td style={tdStyle}>
                                    {((item.status_name || item.status?.status_name || 'pending').toLowerCase() === 'pending') ? (
                                        ((item.request_type || '').toLowerCase() === 'citizen_complaint' || (item.request_type_display || '').toLowerCase().includes('complaint')) ? (
                                            <button
                                                onClick={() => setDetailId(item.request_id)}
                                                style={actionButtonStyle}
                                            >
                                                View
                                            </button>
                                        ) : (
                                            <>
                                                <button
                                                    onClick={() => handleApproveRequest(item.request_id)}
                                                    style={actionButtonStyle}
                                                >
                                                    Approve
                                                </button>
                                                <button
                                                    onClick={() => handleRejectRequest(item.request_id)}
                                                    style={{ ...actionButtonStyle, background: '#e54b4b' }}
                                                >
                                                    Reject
                                                </button>
                                            </>
                                        )
                                    ) : (
                                        <span style={{ color: '#555', fontWeight: '600' }}>
                                            {(() => {
                                                const raw = (item.status_name || item.status?.status_name || '').toLowerCase();
                                                if (raw === 'approved') return 'Approved';
                                                if (raw === 'rejected') return 'Rejected';
                                                return 'Completed';
                                            })()}
                                        </span>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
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
            return <p>Loading analytics…</p>;
        }

        const pieSegments = getStatusPieSegments();
        const statusTotal = statistics.pending + statistics.approved + statistics.rejected;
        const markerData = (geoData || []).map((point, index) => ({
            ...point,
            markerPosition: getMarkerCoordinate(point, index),
        }));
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
                        scrollWheelZoom={false}
                        maxBounds={GUMACA_BOUNDS}
                        maxBoundsViscosity={1}
                        minZoom={11}
                    >
                        <TileLayer
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />
                        <GumacaBoundaryLayers />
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

        return (
            <>
                {renderAnalyticsTabs()}
                {analyticsTab === 'accidents' && renderIncidentAnalytics('accidents')}
                {analyticsTab === 'disasters' && renderIncidentAnalytics('disasters')}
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
                        <h3>Requests Overview (Monthly)</h3>
                        {monthlyOverview.length ? (
                            <div style={{ overflowX: 'auto' }}>
                                <svg viewBox="0 0 600 280" style={{ width: '100%', height: 'auto' }}>
                                    <defs>
                                        <linearGradient id="line-approved" x1="0" x2="1" y1="0" y2="0">
                                            <stop offset="0%" stopColor="#28a745" />
                                            <stop offset="100%" stopColor="#28a745" />
                                        </linearGradient>
                                        <linearGradient id="line-pending" x1="0" x2="1" y1="0" y2="0">
                                            <stop offset="0%" stopColor="#f0ad4e" />
                                            <stop offset="100%" stopColor="#f0ad4e" />
                                        </linearGradient>
                                        <linearGradient id="line-rejected" x1="0" x2="1" y1="0" y2="0">
                                            <stop offset="0%" stopColor="#dc3545" />
                                            <stop offset="100%" stopColor="#dc3545" />
                                        </linearGradient>
                                    </defs>
                                    <rect x="0" y="0" width="600" height="280" rx="20" fill="#f8fbff" />
                                    <path d="M60 44 L60 236" stroke="#cdd6dd" strokeWidth="1" />
                                    <path d="M60 236 L580 236" stroke="#cdd6dd" strokeWidth="1" />
                                    {monthlyOverview.map((item, index) => {
                                        const x = 60 + (520 / Math.max(monthlyOverview.length - 1, 1)) * index;
                                        return (
                                            <g key={item.month}>
                                                <text x={x} y={252} textAnchor="middle" fontSize="10" fill="#55606c">{item.month.slice(5)}</text>
                                            </g>
                                        );
                                    })}
                                    {['approved', 'pending', 'rejected'].map((key, idx) => {
                                        const color = key === 'approved' ? '#28a745' : key === 'pending' ? '#f0ad4e' : '#dc3545';
                                        const values = monthlyOverview.map((entry) => entry[key] || 0);
                                        const maxValue = Math.max(...values, 1);
                                        return (
                                            <g key={key} fill="none" stroke={color} strokeWidth="3">
                                                <path d={values.map((value, index) => {
                                                    const x = 60 + (520 / Math.max(monthlyOverview.length - 1, 1)) * index;
                                                    const y = 236 - (180 * value) / maxValue;
                                                    return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
                                                }).join(' ')} />
                                            </g>
                                        );
                                    })}
                                    {['approved', 'pending', 'rejected'].map((key) => {
                                        const color = key === 'approved' ? '#28a745' : key === 'pending' ? '#f0ad4e' : '#dc3545';
                                        return monthlyOverview.map((entry, index) => {
                                            const value = entry[key] || 0;
                                            const x = 60 + (520 / Math.max(monthlyOverview.length - 1, 1)) * index;
                                            const maxValue = Math.max(...monthlyOverview.map((item) => item[key] || 0), 1);
                                            const y = 236 - (180 * value) / maxValue;
                                            return <circle key={`${key}-${entry.month}`} cx={x} cy={y} r="4" fill={color} />;
                                        });
                                    })}
                                    <g>
                                        {['approved', 'pending', 'rejected'].map((key, index) => {
                                            const color = key === 'approved' ? '#28a745' : key === 'pending' ? '#f0ad4e' : '#dc3545';
                                            const label = key.charAt(0).toUpperCase() + key.slice(1);
                                            return (
                                                <g key={key} transform={`translate(${80 + index * 150}, 18)`}>
                                                    <rect x="0" y="0" width="14" height="14" rx="3" fill={color} />
                                                    <text x="20" y="11" fontSize="11" fill="#1f2937">{label}</text>
                                                </g>
                                            );
                                        })}
                                    </g>
                                </svg>
                            </div>
                        ) : (
                            <p>No monthly overview data available yet.</p>
                        )}
                    </div>

                    <div style={panelStyle}>
                        <h3>Media Gallery</h3>
                        {attachments.length ? (
                            <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
                                {attachments.map((item) => (
                                    <a
                                        key={item.attachment_id}
                                        href={buildMediaUrl(item.file_path)}
                                        target="_blank"
                                        rel="noreferrer"
                                        style={{
                                            display: 'block',
                                            textDecoration: 'none',
                                            color: 'inherit',
                                            borderRadius: '16px',
                                            overflow: 'hidden',
                                            border: '1px solid #dfe7f0',
                                            background: '#fff',
                                            boxShadow: '0 10px 20px rgba(15, 23, 42, 0.06)',
                                        }}
                                    >
                                        <div style={{ width: '100%', minHeight: '180px', background: '#f7faff', display: 'grid', placeItems: 'center' }}>
                                            {isImageUrl(buildMediaUrl(item.file_path)) ? (
                                                <img
                                                    src={buildMediaUrl(item.file_path)}
                                                    alt={item.file_name}
                                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                                />
                                            ) : (
                                                <div style={{ textAlign: 'center', padding: '2rem', color: '#334155' }}>
                                                    <div style={{ fontSize: '1.5rem', fontWeight: '700' }}>FILE</div>
                                                    <div style={{ marginTop: '0.5rem', fontSize: '0.95rem' }}>Open to preview</div>
                                                </div>
                                            )}
                                        </div>
                                        <div style={{ padding: '1rem' }}>
                                            <div style={{ fontWeight: '700', marginBottom: '0.4rem' }}>{item.file_name}</div>
                                            <div style={{ color: '#64748b', fontSize: '0.9rem' }}>Request #{item.request}</div>
                                        </div>
                                    </a>
                                ))}
                            </div>
                        ) : (
                            <p>No media attachments have been added yet.</p>
                        )}
                    </div>

                    <div style={panelStyle}>
                        <h3>Requests by Status</h3>
                        <div style={{ display: 'grid', gridTemplateColumns: '260px minmax(220px, 1fr)', gap: '1rem', alignItems: 'center' }}>
                            <div style={{ width: '100%', maxWidth: '260px', margin: '0 auto' }}>
                                {statusTotal ? (
                                    <svg viewBox="0 0 200 200" style={{ width: '100%', height: 'auto' }}>
                                        {pieSegments.map((segment) => (
                                            <path key={segment.key} d={segment.path} fill={segment.color} />
                                        ))}
                                        <circle cx="100" cy="100" r="40" fill="#fff" />
                                        <text x="100" y="100" textAnchor="middle" dominantBaseline="middle" fill="#333" fontSize="18" fontWeight="700">
                                            {Math.round((statusTotal / Math.max(statistics.total, 1)) * 100)}%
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
                                            <div key={key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', padding: '0.75rem', background: '#fff', borderRadius: '12px', border: '1px solid #eef2f6' }}>
                                                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                                    <span style={{ width: '14px', height: '14px', background: colors[key], borderRadius: '3px', display: 'inline-block' }} />
                                                    <strong>{label}</strong>
                                                </span>
                                                <span style={{ color: '#444' }}>{value} ({percentage}%)</span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div style={panelStyle}>
                    <h3>Municipality of Gumaca Reference Map</h3>
                    <div style={{ height: '520px', width: '100%', borderRadius: '16px', overflow: 'hidden', border: '1px solid #e0eef9' }}>
                        <MapContainer
                            center={GUMACA_CENTER}
                            zoom={12}
                            style={{ height: '100%', width: '100%' }}
                            scrollWheelZoom={false}
                            maxBounds={GUMACA_BOUNDS}
                            maxBoundsViscosity={1}
                            minZoom={11}
                            zoomControl={true}
                        >
                            <TileLayer
                                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            />
                            <GumacaBoundaryLayers />
                            {markerData.map((point, index) => {
                                const [lat, lng] = point.markerPosition;
                                const isComplaint = (point.request_type || '').toLowerCase() === 'citizen_complaint' || (point.request_type_display || '').toLowerCase().includes('complaint');
                                const markerColor = isComplaint ? '#7c3aed' : '#dc2626';

                                return (
                                    <CircleMarker
                                        key={`request-marker-${point.request_id || index}`}
                                        center={[lat, lng]}
                                        radius={8}
                                        pane="markerPane"
                                        pathOptions={{
                                            color: '#ffffff',
                                            weight: 2,
                                            fillColor: markerColor,
                                            fillOpacity: 0.95,
                                        }}
                                    >
                                        <Popup>
                                            <div style={{ minWidth: '180px', textAlign: 'left' }}>
                                                <strong>{point.agency_name || point.requester_name || 'Request'}</strong>
                                                <div style={{ marginTop: '0.25rem', fontSize: '0.85rem', color: '#64748b' }}>
                                                    {point.request_type_display || point.request_type || 'Standard Request'}
                                                </div>
                                                <div style={{ marginTop: '0.25rem' }}>
                                                    {point.address || point.requester_barangay_display || 'Unknown barangay'}
                                                </div>
                                                <div style={{ marginTop: '0.25rem', fontSize: '0.9rem', color: '#475569' }}>
                                                    Status: {point.status_name || 'Unknown'}
                                                </div>
                                            </div>
                                        </Popup>
                                    </CircleMarker>
                                );
                            })}
                        </MapContainer>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.5rem', marginTop: '1rem', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                            <span style={{ width: '14px', height: '14px', borderRadius: '50%', background: '#dc2626', border: '2px solid #fff', boxShadow: '0 0 0 1px #dc2626' }} />
                            <span style={{ color: '#334155', fontWeight: '600' }}>
                                Requests ({markerData.filter((point) => (point.request_type || '').toLowerCase() !== 'citizen_complaint' && !(point.request_type_display || '').toLowerCase().includes('complaint')).length})
                            </span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                            <span style={{ width: '14px', height: '14px', borderRadius: '50%', background: '#7c3aed', border: '2px solid #fff', boxShadow: '0 0 0 1px #7c3aed' }} />
                            <span style={{ color: '#334155', fontWeight: '600' }}>
                                Complaints ({markerData.filter((point) => (point.request_type || '').toLowerCase() === 'citizen_complaint' || (point.request_type_display || '').toLowerCase().includes('complaint')).length})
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
            </div >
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
                        Showing 1–10 of {reportTotal} records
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

    const renderMediaArchiveSection = () => {
        const attachmentItems = attachments.map((item) => {
            const url = buildMediaUrl(item.file_path);
            const ext = String(item.file_name || '').split('.').pop().toLowerCase();
            const category = isImageUrl(url)
                ? 'image'
                : /\.(mp4|mov|avi|webm|mkv)$/i.test(ext)
                    ? 'video'
                    : 'document';
            const year = item.uploaded_at ? item.uploaded_at.slice(0, 4) : 'Unknown';
            const date = item.uploaded_at ? new Date(item.uploaded_at).toLocaleDateString() : 'Unknown';
            const sizeText = '';
            return {
                ...item,
                url,
                category,
                year,
                date,
                type: category.charAt(0).toUpperCase() + category.slice(1),
                size: sizeText,
            };
        });

        const filteredMedia = attachmentItems.filter((item) => {
            const searchMatch = (item.file_name || item.request || '').toLowerCase().includes(mediaSearch.toLowerCase());
            const categoryMatch = mediaCategory === 'all' || item.category === mediaCategory;
            const yearMatch = mediaYear === 'all' || item.year === mediaYear;
            return searchMatch && categoryMatch && yearMatch;
        });

        const requestOptions = requests.length ? requests : [];

        return (
            <div style={{ display: 'grid', gap: '1rem' }}>
                <div style={panelStyle}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap' }}>
                        <div>
                            <h3 style={{ margin: '0 0 0.5rem 0' }}>MEDIA ARCHIVE</h3>
                            <p style={{ margin: 0, color: '#64748b' }}>Upload files and browse media attached to requests.</p>
                        </div>
                        <button
                            onClick={handleUploadSubmit}
                            disabled={uploading}
                            style={{ ...buttonStyle, padding: '0.95rem 1.1rem', minWidth: '170px' }}
                        >
                            {uploading ? 'Uploading…' : 'Upload Files'}
                        </button>
                    </div>

                    <div style={{ display: 'grid', gap: '0.75rem', marginTop: '1rem' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 180px 180px', gap: '0.75rem', alignItems: 'center' }}>
                            <input
                                type="search"
                                value={mediaSearch}
                                onChange={(e) => setMediaSearch(e.target.value)}
                                placeholder="Search attachments..."
                                style={{ padding: '0.75rem 1rem', borderRadius: '12px', border: '1px solid #e5e7eb', width: '100%' }}
                            />

                            <select
                                value={mediaCategory}
                                onChange={(e) => setMediaCategory(e.target.value)}
                                style={{ padding: '0.75rem 1rem', borderRadius: '12px', border: '1px solid #e5e7eb' }}
                            >
                                <option value="all">All Categories</option>
                                <option value="image">Image</option>
                                <option value="video">Video</option>
                                <option value="document">Document</option>
                            </select>

                            <select
                                value={mediaYear}
                                onChange={(e) => setMediaYear(e.target.value)}
                                style={{ padding: '0.75rem 1rem', borderRadius: '12px', border: '1px solid #e5e7eb' }}
                            >
                                <option value="all">All Years</option>
                                {[...new Set(attachmentItems.map((item) => item.year).filter(Boolean))].map((yearOption) => (
                                    <option key={yearOption} value={yearOption}>{yearOption}</option>
                                ))}
                            </select>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', alignItems: 'center' }}>
                            <select
                                value={uploadRequestId}
                                onChange={(e) => setUploadRequestId(e.target.value)}
                                style={{ padding: '0.75rem 1rem', borderRadius: '12px', border: '1px solid #e5e7eb' }}
                            >
                                <option value="">Select request to attach files</option>
                                {requestOptions.map((request) => (
                                    <option key={request.request_id} value={request.request_id}>
                                        {`#${request.request_id} — ${request.request_type_display || request.request_type || 'Request'}`}
                                    </option>
                                ))}
                            </select>

                            <label style={{ display: 'block', width: '100%' }}>
                                <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '100%', padding: '0.75rem 1rem', borderRadius: '12px', border: '1px dashed #cbd5e1', background: '#f8fafc', color: '#334155', cursor: 'pointer', textAlign: 'center' }}>
                                    {uploadFiles.length ? `${uploadFiles.length} file(s) selected` : 'Select files to upload'}
                                </span>
                                <input
                                    type="file"
                                    multiple
                                    onChange={handleUploadFilesChange}
                                    style={{ display: 'none' }}
                                />
                            </label>
                        </div>

                        {uploadStatus && (
                            <div style={{ color: uploadStatus.includes('failed') ? '#b91c1c' : '#0f5132', fontSize: '0.95rem' }}>
                                {uploadStatus}
                            </div>
                        )}
                    </div>
                </div>

                <div style={panelStyle}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h3 style={{ margin: 0 }}>Archived Media</h3>
                        <div style={{ color: '#475569', fontSize: '0.95rem' }}>{filteredMedia.length} item(s)</div>
                    </div>

                    {filteredMedia.length ? (
                        <div style={{ marginTop: '1rem', display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
                            {filteredMedia.map((item) => (
                                <a
                                    key={item.attachment_id}
                                    href={item.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    style={{
                                        display: 'block',
                                        textDecoration: 'none',
                                        color: 'inherit',
                                        borderRadius: '16px',
                                        overflow: 'hidden',
                                        border: '1px solid #dfe7f0',
                                        background: '#fff',
                                        boxShadow: '0 10px 20px rgba(15, 23, 42, 0.06)',
                                    }}
                                >
                                    <div style={{ width: '100%', minHeight: '180px', background: '#f7faff', display: 'grid', placeItems: 'center' }}>
                                        {item.category === 'image' ? (
                                            <img
                                                src={item.url}
                                                alt={item.file_name}
                                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                            />
                                        ) : (
                                            <div style={{ textAlign: 'center', padding: '2rem', color: '#334155' }}>
                                                <div style={{ fontSize: '1.5rem', fontWeight: '700' }}>{item.type}</div>
                                                <div style={{ marginTop: '0.5rem', fontSize: '0.95rem' }}>Open to preview</div>
                                            </div>
                                        )}
                                    </div>
                                    <div style={{ padding: '1rem' }}>
                                        <div style={{ fontWeight: '700', marginBottom: '0.4rem' }}>{item.file_name}</div>
                                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', color: '#64748b', fontSize: '0.9rem' }}>
                                            <span>Request #{item.request}</span>
                                            <span>{item.date}</span>
                                            <span>{item.year}</span>
                                        </div>
                                    </div>
                                </a>
                            ))}
                        </div>
                    ) : (
                        <div style={{ marginTop: '1rem', padding: '2rem', borderRadius: '16px', background: '#f8fafc', border: '1px solid #e2e8f0', color: '#64748b', textAlign: 'center' }}>
                            No media attachments have been added yet.
                        </div>
                    )}
                </div>
            </div>
        );
    };

    const renderLogsSection = () => {
        if (loading) {
            return <p>Loading logs…</p>;
        }

        return (
            <div style={{ display: 'grid', gap: '1rem' }}>
                {logs.length ? (
                    <ul style={{ listStyle: 'none', paddingLeft: 0, margin: 0 }}>
                        {logs.map((log) => (
                            <li key={log.log_id} style={logItemStyle}>
                                <div>
                                    <strong>{log.user?.username || 'System'}</strong>
                                    <span style={{ marginLeft: '0.75rem', color: '#666' }}>
                                        {new Date(log.created_at).toLocaleString()}
                                    </span>
                                </div>
                                <p style={{ margin: '0.5rem 0 0', color: '#444' }}>
                                    {log.action} — {log.description || 'No description'}
                                </p>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p>No audit logs available.</p>
                )}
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
                                <svg viewBox="0 0 600 280" style={{ width: '100%', height: 'auto', minHeight: '280px' }}>
                                    <defs>
                                        <linearGradient id="approved-gradient" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#28a745" stopOpacity="0.2" />
                                            <stop offset="100%" stopColor="#28a745" stopOpacity="0" />
                                        </linearGradient>
                                        <linearGradient id="pending-gradient" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#f0ad4e" stopOpacity="0.2" />
                                            <stop offset="100%" stopColor="#f0ad4e" stopOpacity="0" />
                                        </linearGradient>
                                    </defs>
                                    {/* Grid */}
                                    <path d="M60 44 L60 236" stroke="#e5e7eb" strokeWidth="1" />
                                    <path d="M60 236 L580 236" stroke="#e5e7eb" strokeWidth="1" />
                                    {/* Month labels */}
                                    {monthlyOverview.map((item, index) => {
                                        const x = 60 + (520 / Math.max(monthlyOverview.length - 1, 1)) * index;
                                        return (
                                            <g key={item.month}>
                                                <text x={x} y={256} textAnchor="middle" fontSize="11" fill="#6b7280">
                                                    {item.month.slice(5)}
                                                </text>
                                            </g>
                                        );
                                    })}
                                    {/* Approved line */}
                                    {monthlyOverview.length > 0 && (() => {
                                        const values = monthlyOverview.map((entry) => entry.approved || 0);
                                        const maxValue = Math.max(...values, 1);
                                        return (
                                            <g key="approved" fill="none" stroke="#28a745" strokeWidth="3">
                                                <path d={values.map((value, index) => {
                                                    const x = 60 + (520 / Math.max(monthlyOverview.length - 1, 1)) * index;
                                                    const y = 236 - (180 * value) / maxValue;
                                                    return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
                                                }).join(' ')} />
                                            </g>
                                        );
                                    })()}
                                    {/* Pending line */}
                                    {monthlyOverview.length > 0 && (() => {
                                        const values = monthlyOverview.map((entry) => entry.pending || 0);
                                        const maxValue = Math.max(...monthlyOverview.map((item) => item.approved || 0), 1);
                                        return (
                                            <g key="pending" fill="none" stroke="#f0ad4e" strokeWidth="3">
                                                <path d={values.map((value, index) => {
                                                    const x = 60 + (520 / Math.max(monthlyOverview.length - 1, 1)) * index;
                                                    const y = 236 - (180 * value) / maxValue;
                                                    return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
                                                }).join(' ')} />
                                            </g>
                                        );
                                    })()}
                                    {/* Data points */}
                                    {['approved', 'pending'].map((key) => {
                                        const color = key === 'approved' ? '#28a745' : '#f0ad4e';
                                        return monthlyOverview.map((entry, index) => {
                                            const value = entry[key] || 0;
                                            const x = 60 + (520 / Math.max(monthlyOverview.length - 1, 1)) * index;
                                            const maxValue = Math.max(...monthlyOverview.map((item) => item.approved || 0), 1);
                                            const y = 236 - (180 * value) / maxValue;
                                            return <circle key={`${key}-${entry.month}`} cx={x} cy={y} r="4" fill={color} stroke="#fff" strokeWidth="2" />;
                                        });
                                    })}
                                    {/* Legend */}
                                    <g transform="translate(80, 10)">
                                        <rect x="-5" y="-5" width="190" height="30" rx="6" fill="#fff" stroke="#e5e7eb" strokeWidth="1" />
                                        <rect x="0" y="0" width="12" height="12" rx="2" fill="#28a745" />
                                        <text x="18" y="9" fontSize="11" fill="#374151">Approved</text>
                                        <rect x="110" y="0" width="12" height="12" rx="2" fill="#f0ad4e" />
                                        <text x="128" y="9" fontSize="11" fill="#374151">Pending</text>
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
                                <div style={{ width: '100%', maxWidth: '220px', margin: '0 auto' }}>
                                    <svg viewBox="0 0 200 200" style={{ width: '100%', height: 'auto' }}>
                                        {pieSegments.map((segment) => (
                                            <path key={segment.key} d={segment.path} fill={segment.color} />
                                        ))}
                                        <circle cx="100" cy="100" r="50" fill="#fff" />
                                        <text x="100" y="95" textAnchor="middle" dominantBaseline="middle" fill="#1f2937" fontSize="22" fontWeight="700">
                                            100%
                                        </text>
                                        <text x="100" y="115" textAnchor="middle" fill="#6b7280" fontSize="10">
                                            Complete
                                        </text>
                                    </svg>
                                </div>
                            ) : (
                                <div style={{ height: '220px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9ca3af', fontSize: '0.95rem' }}>
                                    No status data yet
                                </div>
                            )}
                            {/* Legend */}
                            <div style={{ marginTop: '1.5rem', width: '100%', display: 'grid', gap: '0.8rem' }}>
                                {[
                                    { key: 'approved', label: 'Approved', color: '#28a745' },
                                    { key: 'pending', label: 'Pending', color: '#f0ad4e' },
                                    { key: 'rejected', label: 'Rejected', color: '#dc3545' },
                                ].map((item) => {
                                    const value = statistics[item.key];
                                    const percentage = statistics.total ? Math.round((value / statistics.total) * 100) : 0;
                                    return (
                                        <div key={item.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                                <div style={{ width: '10px', height: '10px', background: item.color, borderRadius: '2px' }} />
                                                <span style={{ fontSize: '0.9rem', color: '#374151', fontWeight: '500' }}>
                                                    {item.label}
                                                </span>
                                            </div>
                                            <span style={{ fontSize: '0.9rem', fontWeight: '700', color: item.color }}>
                                                {percentage}%
                                            </span>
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

    const buttonStyle = {
        padding: '0.9rem 1.2rem',
        cursor: 'pointer',
        borderRadius: '8px',
        border: '1px solid #0563c1',
        backgroundColor: '#0563c1',
        color: '#fff',
        fontWeight: '600',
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
        justifyContent: 'flex-start',
        backgroundColor: '#1b2740',
        color: '#f8fafc',
        borderRadius: '18px 0 0 18px',
        padding: '1.5rem',
        height: 'calc(100vh - 1rem)',
        position: 'sticky',
        top: '0.5rem',
        alignSelf: 'stretch',
    };

    const sidebarBrandStyle = {
        display: 'flex',
        alignItems: 'center',
        gap: '1rem',
        marginBottom: '2rem',
    };

    const logoMarkStyle = {
        width: '46px',
        height: '46px',
        borderRadius: '14px',
        backgroundColor: '#0563c1',
        display: 'grid',
        placeItems: 'center',
        fontSize: '1.4rem',
        boxShadow: '0 10px 30px rgba(0,0,0,0.12)',
    };

    const logoTitleStyle = {
        fontSize: '1rem',
        fontWeight: '700',
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
    };

    const logoSubtitleStyle = {
        fontSize: '0.8rem',
        color: '#cfd8e8',
        marginTop: '0.2rem',
    };

    const sidebarNavStyle = {
        display: 'grid',
        gap: '0.75rem',
    };

    const sidebarNavItemStyle = {
        width: '100%',
        textAlign: 'left',
        padding: '0.95rem 1rem',
        borderRadius: '14px',
        border: '1px solid transparent',
        background: 'transparent',
        color: '#f8fafc',
        cursor: 'pointer',
        fontSize: '1rem',
        fontWeight: '600',
        transition: 'background 0.2s ease, border-color 0.2s ease',
    };

    const sidebarNavItemActiveStyle = {
        background: '#24355b',
        borderColor: '#0563c1',
    };

    const sidebarLogoutButtonStyle = {
        width: '100%',
        padding: '0.95rem 1rem',
        borderRadius: '14px',
        border: '1px solid #4f627c',
        background: '#16243d',
        color: '#f8fafc',
        cursor: 'pointer',
        fontSize: '1rem',
        fontWeight: '600',
        marginTop: '2rem',
        transition: 'background 0.2s ease, border-color 0.2s ease',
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
        backgroundColor: '#f9fbff',
        borderRadius: '14px',
        padding: '1.5rem',
        border: '1px solid #e3ebfb',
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

    const sectionContent = {
        overview: renderOverviewSection(),
        manage: renderManageSection(),
        analytics: renderAnalyticsSection(),
        reports: renderReportsSection(),
        mediaArchive: renderMediaArchiveSection(),
        logs: renderLogsSection(),
    };

    return (
        <div
            style={{
                padding: 0,
                width: '100%',
                minHeight: '100vh',
                boxSizing: 'border-box',
                background: '#0b1020',
            }}
        >
            {error && (
                <div style={{ marginTop: '1rem', color: '#b00020' }}>
                    {error}
                </div>
            )}

            <div
                style={{
                    display: 'grid',
                    gridTemplateColumns: '280px minmax(0, 1fr)',
                    gap: 0,
                    width: '100%',
                    alignItems: 'flex-start',
                }}
            >
                {/* SIDEBAR */}
                <aside style={sidebarStyle}>
                    <div>
                        <div style={sidebarBrandStyle}>
                            <div style={logoMarkStyle}>📁</div>

                            <div>
                                <div style={logoTitleStyle}>
                                    ARCHIVE PIO
                                </div>

                                <div style={logoSubtitleStyle}>
                                    Admin dashboard
                                </div>
                            </div>
                        </div>

                        <nav style={sidebarNavStyle}>
                            {sectionCards.map((card) => (
                                <button
                                    key={card.key}
                                    onClick={() => setActiveSection(card.key)}
                                    style={{
                                        ...sidebarNavItemStyle,
                                        ...(activeSection === card.key
                                            ? sidebarNavItemActiveStyle
                                            : {}),
                                    }}
                                >
                                    <span>{card.title}</span>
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
                        padding: '1.75rem',
                        background: '#ffffff',
                        borderRadius: '0 18px 18px 0',
                        boxShadow: '0 10px 30px rgba(0,0,0,0.08)',
                        overflowX: 'auto',
                    }}
                >
                    {sectionContent[activeSection]}
                </main>
            </div>

            {detailId && (
                <RequestDetailModal
                    requestId={detailId}
                    onClose={() => setDetailId(null)}
                    onActionCompleted={() => { setDetailId(null); fetchDashboardData(); }}
                />
            )}

            {approvalModal.show && (
                <div
                    style={{
                        position: 'fixed',
                        inset: 0,
                        background: 'rgba(15,23,42,0.18)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 10000,
                        padding: 'clamp(0.75rem, 3vw, 1.5rem)',
                    }}
                >
                    <div
                        style={{
                            width: 'min(500px, calc(100vw - 1.5rem))',
                            maxHeight: 'calc(100vh - 1.5rem)',
                            overflowY: 'auto',
                            background: 'rgba(255,255,255,0.2)',
                            backdropFilter: 'blur(10px)',
                            WebkitBackdropFilter: 'blur(10px)',
                            border: '1px solid rgba(255,255,255,0.3)',
                            borderRadius: '12px',
                            padding: 'clamp(1rem, 4vw, 1.5rem)',
                            boxShadow: '0 24px 70px rgba(15,23,42,0.28)',
                            color: '#0f172a',
                        }}
                    >
                        <h2
                            style={{
                                margin: 0,
                                marginBottom: '1rem',
                            }}
                        >
                            {approvalModal.type === 'approve'
                                ? 'Approve Request'
                                : 'Reject Request'}
                        </h2>

                        <div style={{ marginBottom: '1.5rem' }}>
                            <label
                                style={{
                                    display: 'block',
                                    marginBottom: '0.5rem',
                                    fontWeight: '600',
                                }}
                            >
                                Remarks (optional):
                            </label>

                            <textarea
                                value={approvalRemarks}
                                onChange={(e) =>
                                    setApprovalRemarks(e.target.value)
                                }
                                placeholder="Add remarks..."
                                style={{
                                    width: '100%',
                                    minHeight: '100px',
                                    padding: '0.75rem',
                                    borderRadius: '8px',
                                    border: '1px solid rgba(255,255,255,0.55)',
                                    background: 'rgba(255,255,255,0.88)',
                                    color: '#0f172a',
                                    fontFamily: 'inherit',
                                    fontSize: '14px',
                                    boxSizing: 'border-box',
                                }}
                            />
                        </div>

                        <div
                            style={{
                                display: 'flex',
                                flexWrap: 'wrap',
                                gap: '1rem',
                                justifyContent: 'flex-end',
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
                                    ...buttonStyle,
                                    backgroundColor: '#ccc',
                                    color: '#000',
                                    border: '1px solid #999',
                                }}
                            >
                                Cancel
                            </button>

                            <button
                                onClick={handleSubmitApproval}
                                style={{
                                    ...buttonStyle,
                                    backgroundColor:
                                        approvalModal.type === 'approve'
                                            ? '#28a745'
                                            : '#e54b4b',
                                }}
                            >
                                {approvalModal.type === 'approve'
                                    ? 'Approve'
                                    : 'Reject'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );

}
