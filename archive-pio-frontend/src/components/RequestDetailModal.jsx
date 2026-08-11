import React, { useEffect, useState } from 'react';
import api from '../services/api';

export default function RequestDetailModal({ requestId, onClose, onActionCompleted }) {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [data, setData] = useState(null);
    const [remarks, setRemarks] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (!requestId) return;
        setLoading(true);
        setError('');
        api.get(`/requests/${requestId}/`)
            .then((res) => {
                setData(res.data);
            })
            .catch((err) => {
                setError(err.response?.data || err.message || 'Failed to load request');
            })
            .finally(() => setLoading(false));
    }, [requestId]);

    if (!requestId) return null;

    // helper: status color mapping
    const getStatusColor = (status) => {
        const s = (status || '').toString().toLowerCase();
        if (s.includes('approved') || s.includes('approve')) return { bg: '#ecfdf5', color: '#064e3b' };
        if (s.includes('rejected') || s.includes('reject')) return { bg: '#fff1f2', color: '#7f1d1d' };
        return { bg: '#fffbeb', color: '#7c2d12' }; // pending/yellow
    };

    const Icon = ({ name, size = 14 }) => {
        const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', xmlns: 'http://www.w3.org/2000/svg' };
        switch (name) {
            case 'user':
                return (
                    <svg {...common}><path d="M12 12c2.761 0 5-2.239 5-5s-2.239-5-5-5-5 2.239-5 5 2.239 5 5 5z" stroke="#6b7280" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" /><path d="M4 20c0-3.313 4.03-6 8-6s8 2.687 8 6" stroke="#6b7280" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                );
            case 'map':
                return (
                    <svg {...common}><path d="M20 6l-8 4-8-4v12l8 4 8-4V6z" stroke="#6b7280" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" fill="rgba(99,102,241,0.03)" /></svg>
                );
            case 'calendar':
                return (
                    <svg {...common}><rect x="3" y="4" width="18" height="18" rx="2" stroke="#6b7280" strokeWidth="1" fill="rgba(99,102,241,0.02)" /><path d="M16 2v4M8 2v4M3 10h18" stroke="#6b7280" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" /></svg>
                );
            case 'clock':
                return (
                    <svg {...common}><circle cx="12" cy="12" r="9" stroke="#6b7280" strokeWidth="1" fill="rgba(99,102,241,0.02)" /><path d="M12 7v6l4 2" stroke="#6b7280" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" /></svg>
                );
            case 'tag':
                return (
                    <svg {...common}><path d="M20.59 13.41L12 4.83 3.41 13.41 12 22l8.59-8.59z" stroke="#6b7280" strokeWidth="0.9" fill="rgba(99,102,241,0.02)" /><circle cx="7.5" cy="7.5" r="1.5" fill="#6b7280" /></svg>
                );
            default:
                return null;
        }
    };

    // parse details into rows of label:value when possible
    const detailsRows = (text) => {
        if (!text) return [];
        return text.split('\n').map((line) => line.trim()).filter(Boolean).map((line) => {
            const idx = line.indexOf(':');
            if (idx > 0) {
                return { label: line.slice(0, idx).trim(), value: line.slice(idx + 1).trim() };
            }
            return { label: null, value: line };
        });
    };

    const sectionCard = {
        background: '#ffffff',
        border: '1px solid rgba(15,23,42,0.06)',
        borderRadius: '16px',
        padding: '1rem',
        boxShadow: '0 10px 30px rgba(15,23,42,0.06)',
    };

    const infoCard = {
        display: 'flex',
        alignItems: 'flex-start',
        gap: '0.85rem',
        padding: '0.95rem',
        borderRadius: '14px',
        background: '#f8fbff',
        border: '1px solid rgba(15,23,42,0.04)',
    };

    const infoLabel = {
        fontSize: '0.78rem',
        color: '#6b7280',
        marginBottom: '0.35rem',
        textTransform: 'uppercase',
        letterSpacing: '0.08em',
    };

    const infoValue = {
        fontWeight: 700,
        color: '#111827',
        lineHeight: 1.4,
    };

    const detailCard = {
        background: '#f8fbff',
        padding: '1rem',
        borderRadius: '14px',
        border: '1px solid rgba(15,23,42,0.04)',
    };

    return (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.22)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: 'clamp(0.75rem, 3vw, 1.5rem)' }}>
            <div style={{ width: 'min(900px, calc(100% - 1.5rem))', maxHeight: '86vh', background: 'rgba(255,255,255,0.92)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)', border: '1px solid rgba(15,23,42,0.06)', borderRadius: '14px', boxShadow: '0 18px 50px rgba(15,23,42,0.18)', display: 'flex', flexDirection: 'column', color: '#0f172a', overflow: 'hidden' }}>
                {/* Header - Fixed */}
                <div style={{ borderBottom: '1px solid rgba(15,23,42,0.06)', paddingBottom: '0.6rem', flexShrink: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', padding: 'clamp(1rem, 2vw, 1.25rem)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
                            <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700 }}>Request Details</h2>
                            {data && (
                                <>
                                    <span style={{ fontSize: '0.85rem', padding: '0.28rem 0.65rem', borderRadius: '999px', background: '#eef2ff', color: '#0f172a', fontWeight: 700, textTransform: 'capitalize' }}>
                                        {data.request_type_display || data.request_type}
                                    </span>
                                    {data && (() => {
                                        const statusText = (data.status_name || data.status?.status_name || 'Pending');
                                        const sc = getStatusColor(statusText);
                                        return (
                                            <span style={{ fontSize: '0.85rem', marginLeft: '0.5rem', padding: '0.28rem 0.65rem', borderRadius: '999px', background: sc.bg, color: sc.color, fontWeight: 700, textTransform: 'capitalize', display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="6" fill={sc.color} /></svg>
                                                {statusText}
                                            </span>
                                        );
                                    })()}
                                </>
                            )}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <button onClick={onClose} aria-label="Close" style={{ border: 'none', background: '#f8fafc', fontSize: '1.05rem', cursor: 'pointer', padding: '6px 8px', borderRadius: '8px' }}>✕</button>
                        </div>
                    </div>
                </div>

                {/* Content - Scrollable */}
                <div style={{ flex: 1, overflowY: 'auto', padding: 'clamp(1rem, 2vw, 1.25rem)' }}>
                    {loading && <p style={{ marginTop: '0' }}>Loading…</p>}
                    {error && <p style={{ color: '#b00020', marginTop: '0' }}>{String(error)}</p>}

                    {data && (
                        <div style={{ display: 'grid', gap: '1rem' }}>
                            <div style={sectionCard}>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', alignItems: 'stretch' }}>
                                    <div style={infoCard}>
                                        <div><Icon name="user" size={16} /></div>
                                        <div>
                                            <div style={infoLabel}>Requester</div>
                                            <div style={infoValue}>{data.requester_name || data.requester || '—'}</div>
                                        </div>
                                    </div>
                                    <div style={infoCard}>
                                        <div><Icon name="map" size={16} /></div>
                                        <div>
                                            <div style={infoLabel}>Barangay / Location</div>
                                            <div style={infoValue}>{data.requester_barangay_display || 'Not specified'}</div>
                                        </div>
                                    </div>
                                    <div style={infoCard}>
                                        <div><Icon name="calendar" size={16} /></div>
                                        <div>
                                            <div style={infoLabel}>Submitted</div>
                                            <div style={infoValue}>{new Date(data.submitted_at).toLocaleString()}</div>
                                        </div>
                                    </div>
                                    <div style={infoCard}>
                                        <div><Icon name="tag" size={16} /></div>
                                        <div>
                                            <div style={infoLabel}>Request Type</div>
                                            <div style={infoValue}>{data.request_type_display || data.request_type}</div>
                                        </div>
                                    </div>
                                    <div style={infoCard}>
                                        <div><Icon name="calendar" size={16} /></div>
                                        <div>
                                            <div style={infoLabel}>Last Updated</div>
                                            <div style={infoValue}>{data.updated_at ? new Date(data.updated_at).toLocaleString() : '-'}</div>
                                        </div>
                                    </div>
                                    <div style={infoCard}>
                                        <div><Icon name="clock" size={16} /></div>
                                        <div>
                                            <div style={infoLabel}>Status</div>
                                            {(() => {
                                                const statusText = (data.status_name || data.status?.status_name || 'Pending');
                                                const sc = getStatusColor(statusText);
                                                return (
                                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.85rem', padding: '0.28rem 0.65rem', borderRadius: '999px', background: sc.bg, color: sc.color, fontWeight: 700, textTransform: 'capitalize' }}>
                                                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: sc.color, display: 'inline-block' }} />
                                                        {statusText}
                                                    </span>
                                                );
                                            })()}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div style={sectionCard}>
                                <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#111827', marginBottom: '0.85rem' }}>Event Details</div>
                                <div style={detailCard}>
                                    {(() => {
                                        const rows = detailsRows(data.details);
                                        if (!rows.length) return <div style={{ textAlign: 'center', color: '#6b7280' }}>No details provided</div>;
                                        return (
                                            <div style={{ display: 'grid', gap: '0.75rem' }}>
                                                {rows.map((r, i) => {
                                                    if (!r.label) return (
                                                        <div key={i} style={{ padding: '0.75rem 0.9rem', background: '#fff', borderRadius: '12px', border: '1px solid rgba(15,23,42,0.04)', color: '#374151', fontWeight: 600 }}>{r.value}</div>
                                                    );
                                                    const keyLower = r.label.toLowerCase();
                                                    let iconName = 'tag';
                                                    if (keyLower.includes('date')) iconName = 'calendar';
                                                    else if (keyLower.includes('time')) iconName = 'clock';
                                                    else if (keyLower.includes('venue') || keyLower.includes('location')) iconName = 'map';
                                                    else if (keyLower.includes('media') || keyLower.includes('type')) iconName = 'tag';

                                                    return (
                                                        <div key={i} style={{ display: 'grid', gap: '0.3rem', padding: '0.8rem 0.95rem', borderRadius: 12, background: '#f8fbff', border: '1px solid rgba(15,23,42,0.04)' }}>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', color: '#6b7280', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                                                <Icon name={iconName} size={16} />
                                                                {r.label}
                                                            </div>
                                                            <div style={{ color: '#111827', fontWeight: 600, lineHeight: 1.5 }}>{r.value}</div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        );
                                    })()}
                                </div>
                            </div>

                            {/* Attachments (if any) */}
                            {Array.isArray(data.attachments) && data.attachments.length > 0 && (
                                <div style={{ gridColumn: '1 / -1' }}>
                                    <div style={{ fontSize: '0.9rem', color: '#6b7280', marginBottom: '0.4rem', textAlign: 'center' }}>Attachments</div>
                                    <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                                        {data.attachments.map((att, idx) => (
                                            <div key={idx} style={{ width: 120, borderRadius: 10, overflow: 'hidden', background: '#fff', border: '1px solid rgba(15,23,42,0.06)', boxShadow: '0 6px 18px rgba(15,23,42,0.05)' }}>
                                                {typeof att.url === 'string' && /\.(jpe?g|png|gif|webp|svg)$/i.test(att.url.split('?')[0]) ? (
                                                    <img src={att.url} alt={att.name || 'attachment'} style={{ width: '100%', height: 88, objectFit: 'cover', display: 'block' }} />
                                                ) : (
                                                    <div style={{ padding: '0.6rem', fontSize: '0.85rem' }}><a href={att.url || '#'} target="_blank" rel="noreferrer">{att.name || 'Open'}</a></div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Admin actions for Citizen Complaint: allow remarks and Resolve/Reject */}
                            {((data.request_type || '').toLowerCase() === 'citizen_complaint' || (data.request_type_display || '').toLowerCase().includes('complaint')) &&
                                ((data.status_name || data.status?.status_name || '').toLowerCase() === 'pending') && (
                                    <div style={{ gridColumn: '1 / -1', marginTop: '0.25rem', borderTop: '1px solid #f3f4f6', paddingTop: '0.75rem' }}>
                                        <div style={{ fontSize: '0.9rem', color: '#6b7280', marginBottom: '0.45rem' }}>Admin Remarks</div>
                                        <textarea
                                            value={remarks}
                                            onChange={(e) => setRemarks(e.target.value)}
                                            placeholder="Add remarks about this complaint..."
                                            style={{ width: '100%', minHeight: '120px', padding: '0.75rem', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.55)', background: 'rgba(255,255,255,0.88)', color: '#0f172a', boxSizing: 'border-box', marginBottom: '0.6rem' }}
                                        />
                                        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                                            <button
                                                onClick={async () => {
                                                    if (isSubmitting) return;
                                                    setIsSubmitting(true);
                                                    try {
                                                        await api.post('/approvals/', {
                                                            request: requestId,
                                                            approval_status: 'approved',
                                                            remarks: remarks || '',
                                                        });
                                                        await api.patch('/notifications/mark_all_read/');
                                                        onActionCompleted && onActionCompleted();
                                                        onClose && onClose();
                                                    } catch (err) {
                                                        setError(err.response?.data?.detail || err.response?.data || err.message || 'Failed to resolve');
                                                    } finally {
                                                        setIsSubmitting(false);
                                                    }
                                                }}
                                                style={{ padding: '0.55rem 1rem', background: '#16a34a', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}
                                            >
                                                {isSubmitting ? 'Processing...' : 'Resolve'}
                                            </button>
                                            <button
                                                onClick={async () => {
                                                    if (isSubmitting) return;
                                                    setIsSubmitting(true);
                                                    try {
                                                        await api.post('/approvals/', {
                                                            request: requestId,
                                                            approval_status: 'rejected',
                                                            remarks: remarks || '',
                                                        });
                                                        await api.patch('/notifications/mark_all_read/');
                                                        onActionCompleted && onActionCompleted();
                                                        onClose && onClose();
                                                    } catch (err) {
                                                        setError(err.response?.data?.detail || err.response?.data || err.message || 'Failed to reject');
                                                    } finally {
                                                        setIsSubmitting(false);
                                                    }
                                                }}
                                                style={{ padding: '0.55rem 1rem', background: '#dc2626', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}
                                            >
                                                {isSubmitting ? 'Processing...' : 'Reject'}
                                            </button>
                                        </div>
                                    </div>
                                )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
