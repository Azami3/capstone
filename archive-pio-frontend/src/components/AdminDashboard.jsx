import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import RequestDetailModal from './RequestDetailModal';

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

    useEffect(() => {
        if (token) {
            fetchDashboardData();
        }
    }, [token]);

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
            const [requestRes, pendingRes, approvedRes, rejectedRes, statusRes, analyticsRes, monthlyRes, dashboardRes, logsRes, attachmentRes] = await Promise.all([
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
            ]);

            setRequests(requestRes.data.results);
            setStatistics({
                total: requestRes.data.count,
                pending: pendingRes.data.count,
                approved: approvedRes.data.count,
                rejected: rejectedRes.data.count,
            });
            setAttachments(Array.isArray(attachmentRes.data)
                ? attachmentRes.data
                : attachmentRes.data?.results || []);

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
            setAttachments(Array.isArray(attachmentRes.data)
                ? attachmentRes.data
                : attachmentRes.data?.results || []);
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
            const response = await api.get('/requests/export_excel/', { responseType: 'blob' });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', 'PIO_Requests.xlsx');
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
            setReportMessage('Download started.');
        } catch (err) {
            setReportMessage('Failed to generate report.');
        }
    };

    const sectionCards = [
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

    const getRequestGeoBounds = (points) => {
        if (!points.length) return null;
        const latitudes = points.map((point) => Number(point.latitude));
        const longitudes = points.map((point) => Number(point.longitude));
        const minLat = Math.min(...latitudes);
        const maxLat = Math.max(...latitudes);
        const minLng = Math.min(...longitudes);
        const maxLng = Math.max(...longitudes);
        return { minLat, maxLat, minLng, maxLng };
    };

    const renderAnalyticsSection = () => {
        if (loading) {
            return <p>Loading analytics…</p>;
        }

        const pieSegments = getStatusPieSegments();
        const statusTotal = statistics.pending + statistics.approved + statistics.rejected;
        const bounds = getRequestGeoBounds(geoData);

        const mapPoints = (geoData || []).map((point, index) => {
            const lat = Number(point.latitude);
            const lng = Number(point.longitude);
            if (!bounds || Number.isNaN(lat) || Number.isNaN(lng)) {
                return null;
            }
            const x = bounds.minLng === bounds.maxLng
                ? 100
                : 40 + ((lng - bounds.minLng) / (bounds.maxLng - bounds.minLng)) * 520;
            const y = bounds.minLat === bounds.maxLat
                ? 160
                : 240 - ((lat - bounds.minLat) / (bounds.maxLat - bounds.minLat)) * 180;
            return { ...point, x, y, key: `geo-${index}` };
        }).filter(Boolean);

        return (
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
                                        href={item.file_path}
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
                                            {isImageUrl(item.file_path) ? (
                                                <img
                                                    src={item.file_path}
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
                    <h3>Gumaca - Request Distribution Map</h3>
                    <div style={{ position: 'relative', borderRadius: '12px', overflow: 'hidden', background: '#f0f9ff', border: '1px solid #e0eef9' }}>
                        <svg viewBox="0 0 700 550" style={{ width: '100%', height: 'auto', background: 'linear-gradient(135deg, #e0f4ff 0%, #f0f9ff 100%)' }}>
                            <defs>
                                <linearGradient id="gumacaMapGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                                    <stop offset="0%" stopColor="#d4e8f7" />
                                    <stop offset="100%" stopColor="#b8ddf0" />
                                </linearGradient>
                            </defs>
                            {/* Title */}
                            <text x="350" y="35" textAnchor="middle" fontSize="20" fontWeight="700" fill="#1f2937">GUMACA MUNICIPALITY MAP</text>
                            {/* Mountain/Forest area - North */}
                            <path d="M 80 60 L 150 120 L 120 80 L 180 140 L 140 60 Z" fill="#90ee90" opacity="0.4" />
                            {/* Main municipality area */}
                            <path
                                d="M 100 150 Q 120 100, 200 95 L 350 85 Q 500 80, 580 140 L 600 220 L 620 350 Q 600 420, 500 450 Q 380 480, 250 470 Q 150 465, 80 420 L 40 320 Q 20 280, 30 200 Z"
                                fill="url(#gumacaMapGradient)"
                                stroke="#0b5cff"
                                strokeWidth="3"
                            />
                            {/* Barangay regions - distributed across map */}
                            {[
                                { cx: 130, cy: 180, name: 'Adia Bitaog' },
                                { cx: 180, cy: 150, name: 'Anonangin' },
                                { cx: 240, cy: 140, name: 'Bagong Buhay' },
                                { cx: 300, cy: 130, name: 'Bamban' },
                                { cx: 360, cy: 135, name: 'Bantad' },
                                { cx: 420, cy: 145, name: 'Batong Dalig' },
                                { cx: 500, cy: 160, name: 'Biga' },
                                { cx: 560, cy: 190, name: 'Binambang' },
                                { cx: 590, cy: 250, name: 'Buensuceso' },
                                { cx: 150, cy: 240, name: 'Bungahan' },
                                { cx: 200, cy: 270, name: 'Butaguin' },
                                { cx: 260, cy: 260, name: 'Calumangin' },
                                { cx: 310, cy: 280, name: 'Camohaguin' },
                                { cx: 370, cy: 290, name: 'Casasahan Ibaba' },
                                { cx: 430, cy: 310, name: 'Casasahan Ilaya' },
                                { cx: 500, cy: 330, name: 'Cawayan' },
                                { cx: 550, cy: 370, name: 'Gayagayaan' },
                                { cx: 100, cy: 320, name: 'Gitnang Barrio' },
                                { cx: 150, cy: 360, name: 'Hagakhakin' },
                                { cx: 220, cy: 350, name: 'Hardinan' },
                                { cx: 280, cy: 370, name: 'Inaclagan' },
                                { cx: 340, cy: 380, name: 'Inagbuhan Ilaya' },
                                { cx: 400, cy: 390, name: 'Labnig' },
                                { cx: 480, cy: 400, name: 'Laguna' },
                                { cx: 300, cy: 210, name: 'Lagyo' },
                                { cx: 350, cy: 220, name: 'Mabini' },
                                { cx: 100, cy: 260, name: 'Mabunga' },
                                { cx: 240, cy: 310, name: 'Malabtog' },
                                { cx: 500, cy: 280, name: 'Manlayaan' },
                            ].map((barangay, index) => (
                                <g key={barangay.name}>
                                    <circle cx={barangay.cx} cy={barangay.cy} r="18" fill="none" stroke="#0b5cff" strokeWidth="1" opacity="0.4" />
                                </g>
                            ))}
                            {/* Request points */}
                            {mapPoints.slice(0, 20).map((point) => (
                                <g key={point.key}>
                                    <circle cx={point.x} cy={point.y} r="8" fill="#ff6b6b" stroke="#ffffff" strokeWidth="3" opacity="0.95" />
                                    <circle cx={point.x} cy={point.y} r="14" fill="none" stroke="#ff6b6b" strokeWidth="1.5" opacity="0.2" />
                                    <title>{`${point.agency_name || point.address || 'Request'}`}</title>
                                </g>
                            ))}
                            {/* Legend box */}
                            <rect x="20" y="480" width="380" height="60" rx="10" fill="#fff" stroke="#cdd6dd" strokeWidth="1.5" />
                            <text x="30" y="500" fontSize="13" fontWeight="700" fill="#1f2937">Legend</text>
                            <circle cx="35" cy="520" r="5" fill="#ff6b6b" />
                            <text x="50" y="524" fontSize="11" fill="#4b5563">Request Location</text>
                            <line x1="185" y1="520" x2="205" y2="520" stroke="#0b5cff" strokeWidth="2" />
                            <text x="220" y="524" fontSize="11" fill="#4b5563">Municipality Boundary</text>
                            <circle cx="35" cy="540" r="6" fill="none" stroke="#0b5cff" strokeWidth="1" opacity="0.4" />
                            <text x="50" y="544" fontSize="11" fill="#4b5563">Barangay</text>
                            <path d="M 185 535 L 210 545" fill="#90ee90" opacity="0.4" />
                            <text x="220" y="544" fontSize="11" fill="#4b5563">Mountain/Forest</text>
                            {/* Compass/Direction */}
                            <g transform="translate(600, 490)">
                                <circle cx="0" cy="0" r="25" fill="none" stroke="#cdd6dd" strokeWidth="1.5" />
                                <path d="M 0,-20 L 4,-5 L 0,0 L -4,-5 Z" fill="#0b5cff" />
                                <text x="0" y="-28" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0b5cff">N</text>
                            </g>
                        </svg>
                    </div>
                    <div style={{ marginTop: '1rem', padding: '1rem', background: '#f0f9ff', borderRadius: '12px', border: '1px solid #e0eef9' }}>
                        <p style={{ margin: '0 0 0.75rem 0', fontSize: '13px', color: '#0b5cff', fontWeight: '600' }}>Request Summary</p>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.75rem' }}>
                            {['approved', 'pending', 'rejected'].map((key) => {
                                const colors = { approved: '#28a745', pending: '#f0ad4e', rejected: '#dc3545' };
                                const label = key.charAt(0).toUpperCase() + key.slice(1);
                                const count = statistics[key] || 0;
                                return (
                                    <div key={key} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem', borderRadius: '10px', background: '#fff', border: `1px solid ${colors[key]}40` }}>
                                        <span style={{ width: '10px', height: '10px', background: colors[key], borderRadius: '2px' }} />
                                        <div>
                                            <div style={{ fontSize: '12px', color: '#334155' }}>{label}</div>
                                            <div style={{ fontSize: '14px', fontWeight: '700', color: colors[key] }}>{count}</div>
                                        </div>
                                    </div>
                                );
                            })}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem', borderRadius: '10px', background: '#fff', border: '1px solid #0b5cff40' }}>
                                <span style={{ width: '10px', height: '10px', background: '#0b5cff', borderRadius: '2px' }} />
                                <div>
                                    <div style={{ fontSize: '12px', color: '#334155' }}>Total</div>
                                    <div style={{ fontSize: '14px', fontWeight: '700', color: '#0b5cff' }}>{statistics.total}</div>
                                </div>
                            </div>
                        </div>
                        <p style={{ margin: '0.75rem 0 0 0', fontSize: '11px', color: '#64748b' }}>
                            Showing geographic distribution of requests across Gumaca municipality's 59 barangays.
                        </p>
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
        );
    };

    const renderReportsSection = () => (
        <div style={{ display: 'grid', gap: '1rem' }}>
            <div style={panelStyle}>
                <h3>Export Reports</h3>
                <p>Download the latest request report as an Excel file.</p>
                <button onClick={handleExportExcel} style={buttonStyle}>
                    Export Excel
                </button>
                {reportMessage && <p style={{ marginTop: '0.75rem', color: '#555' }}>{reportMessage}</p>}
            </div>
            <div style={panelStyle}>
                <h3>Report Summary</h3>
                <p>The report will include request details, statuses, and submission timestamps.</p>
            </div>
        </div>
    );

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

    const sectionContent = {
        overview: renderOverviewSection(),
        manage: renderManageSection(),
        analytics: renderAnalyticsSection(),
        reports: renderReportsSection(),
        logs: renderLogsSection(),
    };

    return (
        <div style={{ padding: '3rem', maxWidth: '1800px', width: '100%', margin: '0 auto' }}>
            {error && <div style={{ marginTop: '1rem', color: '#b00020' }}>{error}</div>}

            <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: '2rem', marginTop: '2rem', alignItems: 'flex-start' }}>
                <aside style={sidebarStyle}>
                    <div>
                        <div style={sidebarBrandStyle}>
                            <div style={logoMarkStyle}>📁</div>
                            <div>
                                <div style={logoTitleStyle}>ARCHIVE PIO</div>
                                <div style={logoSubtitleStyle}>Admin Dashboard</div>
                            </div>
                        </div>
                        <nav style={sidebarNavStyle}>
                            {sectionCards.map((card) => (
                                <button
                                    key={card.key}
                                    onClick={() => setActiveSection(card.key)}
                                    style={{
                                        ...sidebarNavItemStyle,
                                        ...(activeSection === card.key ? sidebarNavItemActiveStyle : {}),
                                    }}
                                >
                                    <span>{card.title}</span>
                                </button>
                            ))}
                        </nav>
                    </div>
                    <button onClick={handleLogout} style={sidebarLogoutButtonStyle}>
                        Log out
                    </button>
                </aside>

                <main style={{ padding: '2rem', background: '#fff', borderRadius: '14px', boxShadow: '0 10px 30px rgba(0,0,0,0.05)' }}>
                    {sectionContent[activeSection]}
                </main>
            </div>
            {detailId && <RequestDetailModal requestId={detailId} onClose={() => setDetailId(null)} />}

            {approvalModal.show && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10000 }}>
                    <div style={{ width: '500px', background: '#fff', borderRadius: '12px', padding: '1.5rem', boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }}>
                        <h2 style={{ margin: 0, marginBottom: '1rem' }}>
                            {approvalModal.type === 'approve' ? 'Approve Request' : 'Reject Request'}
                        </h2>
                        <div style={{ marginBottom: '1.5rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>
                                Remarks (optional):
                            </label>
                            <textarea
                                value={approvalRemarks}
                                onChange={(e) => setApprovalRemarks(e.target.value)}
                                placeholder="Add any remarks or reason for this decision..."
                                style={{
                                    width: '100%',
                                    minHeight: '100px',
                                    padding: '0.75rem',
                                    borderRadius: '8px',
                                    border: '1px solid #e0e0e0',
                                    fontFamily: 'inherit',
                                    fontSize: '14px',
                                    boxSizing: 'border-box',
                                }}
                            />
                        </div>
                        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                            <button
                                onClick={() => setApprovalModal({ show: false, requestId: null, type: null })}
                                style={{ ...buttonStyle, backgroundColor: '#ccc', color: '#000', border: '1px solid #999' }}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleSubmitApproval}
                                style={{
                                    ...buttonStyle,
                                    backgroundColor: approvalModal.type === 'approve' ? '#28a745' : '#e54b4b',
                                }}
                            >
                                {approvalModal.type === 'approve' ? 'Approve' : 'Reject'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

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
    justifyContent: 'space-between',
    backgroundColor: '#1b2740',
    color: '#f8fafc',
    borderRadius: '18px',
    padding: '1.5rem',
    minHeight: 'calc(100vh - 180px)',
    position: 'sticky',
    top: '2rem',
    alignSelf: 'start',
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
