import React, { useEffect, useState } from 'react';
import api from '../services/api';

export default function RequestDetailModal({ requestId, onClose }) {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [data, setData] = useState(null);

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
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }}>
            <div style={{ width: '760px', maxHeight: '80vh', overflowY: 'auto', background: '#fff', borderRadius: '12px', padding: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h2>Request Details</h2>
                    <button onClick={onClose} style={{ border: 'none', background: 'transparent', fontSize: '1.1rem', cursor: 'pointer' }}>✕</button>
                </div>
                {loading && <p>Loading…</p>}
                {error && <p style={{ color: '#b00020' }}>{String(error)}</p>}
                {data && (
                    <div style={{ display: 'grid', gap: '0.75rem', marginTop: '0.75rem' }}>
                        <div style={{ display: 'flex', gap: '1rem' }}>
                            <div style={{ flex: 1 }}>
                                <strong>Requester</strong>
                                <div>{data.requester_name || data.requester}</div>
                            </div>
                            <div style={{ flex: 1 }}>
                                <strong>Type</strong>
                                <div>{data.request_type_display || data.request_type}</div>
                            </div>
                        </div>

                        <div style={{ display: 'flex', gap: '1rem' }}>
                            <div style={{ flex: 1 }}>
                                <strong>Barangay</strong>
                                <div>{data.requester_barangay_display || 'Not specified'}</div>
                            </div>
                            <div style={{ flex: 1 }}>
                                <strong>Status</strong>
                                <div>{(data.status_name || data.status?.status_name || 'Pending')}</div>
                            </div>
                        </div>

                        <div>
                            <strong>Details</strong>
                            <div style={{ whiteSpace: 'pre-wrap' }}>{data.details}</div>
                        </div>

                        <div style={{ display: 'flex', gap: '1rem' }}>
                            <div>
                                <strong>Submitted</strong>
                                <div>{new Date(data.submitted_at).toLocaleString()}</div>
                            </div>
                            <div>
                                <strong>Updated</strong>
                                <div>{data.updated_at ? new Date(data.updated_at).toLocaleString() : '-'}</div>
                            </div>
                        </div>

                        {data.result_link && (
                            <div>
                                <strong>Result Link</strong>
                                <div><a href={data.result_link} target="_blank" rel="noreferrer">Open result</a></div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
