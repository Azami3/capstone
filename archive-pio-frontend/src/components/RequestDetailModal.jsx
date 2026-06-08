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

    return (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: 'clamp(0.75rem, 3vw, 1.5rem)' }}>
            <div style={{ width: 'min(920px, calc(100vw - 1.5rem))', maxHeight: '86vh', overflowY: 'auto', background: 'rgba(255,255,255,0.2)', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.3)', borderRadius: '12px', boxShadow: '0 24px 70px rgba(15,23,42,0.28)', padding: 'clamp(1rem, 2vw, 1.25rem)', display: 'flex', flexDirection: 'column', color: '#0f172a' }}>
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', borderBottom: '1px solid #f0f0f0', paddingBottom: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Request Details</h2>
                        {data && (
                            <span style={{ fontSize: '0.85rem', padding: '0.25rem 0.6rem', borderRadius: '999px', background: '#f3f4f6', color: '#111827', fontWeight: 600, textTransform: 'capitalize' }}>
                                {data.request_type_display || data.request_type}
                            </span>
                        )}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <button onClick={onClose} aria-label="Close" style={{ border: 'none', background: 'transparent', fontSize: '1.1rem', cursor: 'pointer' }}>✕</button>
                    </div>
                </div>

                {loading && <p style={{ marginTop: '1rem' }}>Loading…</p>}
                {error && <p style={{ color: '#b00020', marginTop: '1rem' }}>{String(error)}</p>}

                {data && (
                    <div className="request-detail-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem' }}>
                        <div style={{ display: 'grid', gap: '0.6rem' }}>
                            <div>
                                <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>Requester</div>
                                <div style={{ fontWeight: 600 }}>{data.requester_name || data.requester || '—'}</div>
                            </div>

                            <div>
                                <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>Barangay / Location</div>
                                <div>{data.requester_barangay_display || 'Not specified'}</div>
                            </div>

                            <div>
                                <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>Submitted</div>
                                <div>{new Date(data.submitted_at).toLocaleString()}</div>
                            </div>

                            {data.result_link && (
                                <div>
                                    <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>Result Link</div>
                                    <div><a href={data.result_link} target="_blank" rel="noreferrer">Open result</a></div>
                                </div>
                            )}
                        </div>

                        <div style={{ display: 'grid', gap: '0.6rem' }}>
                            <div>
                                <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>Status</div>
                                <div>
                                    <span style={{ padding: '0.25rem 0.6rem', borderRadius: '999px', background: (data.status_name || data.status?.status_name || '').toLowerCase() === 'pending' ? '#fff7ed' : '#eef2ff', color: '#111827', fontWeight: 700 }}>
                                        {(data.status_name || data.status?.status_name || 'Pending')}
                                    </span>
                                </div>
                            </div>

                            <div>
                                <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>Type</div>
                                <div style={{ fontWeight: 600 }}>{data.request_type_display || data.request_type}</div>
                            </div>

                            <div>
                                <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>Last Updated</div>
                                <div>{data.updated_at ? new Date(data.updated_at).toLocaleString() : '-'}</div>
                            </div>
                        </div>

                        <div style={{ gridColumn: '1 / -1', marginTop: '0.25rem' }}>
                            <div style={{ fontSize: '0.9rem', color: '#6b7280', marginBottom: '0.4rem' }}>Details</div>
                            <div style={{ background: 'rgba(255,255,255,0.84)', padding: '0.9rem', borderRadius: '10px', whiteSpace: 'pre-wrap', lineHeight: 1.5, border: '1px solid rgba(255,255,255,0.45)' }}>{data.details || '—'}</div>
                        </div>

                        {/* Attachments (if any) */}
                        {Array.isArray(data.attachments) && data.attachments.length > 0 && (
                            <div style={{ gridColumn: '1 / -1' }}>
                                <div style={{ fontSize: '0.9rem', color: '#6b7280', marginBottom: '0.4rem' }}>Attachments</div>
                                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                                    {data.attachments.map((att, idx) => (
                                        <div key={idx} style={{ width: 120, borderRadius: 8, overflow: 'hidden', background: 'rgba(255,255,255,0.86)', border: '1px solid rgba(255,255,255,0.45)' }}>
                                            {typeof att.url === 'string' && /\.(jpe?g|png|gif|webp|svg)$/i.test(att.url.split('?')[0]) ? (
                                                <img src={att.url} alt={att.name || 'attachment'} style={{ width: '100%', height: 80, objectFit: 'cover', display: 'block' }} />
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
    );
}
