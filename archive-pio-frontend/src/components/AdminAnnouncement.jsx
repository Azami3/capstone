import React, { useEffect, useState } from "react";
import { FileText, Calendar, AlertTriangle, AlertCircle } from 'lucide-react';
import api from '../services/api';

const STORAGE_KEY = "archive-pio:announcements";

const templates = [
    {
        id: "general",
        label: "General Notice",
        icon: <FileText size={18} />,
        description: "Standard public information post",
        fill: {
            title: "General Public Notice",
            body: "Please be informed that effective immediately, all residents are advised to follow the updated guidelines. For questions, contact the barangay office during regular hours.",
            category: "General",
            pinned: false,
            department: "Office of the Mayor",
        },
    },
    {
        id: "event",
        label: "Barangay Event",
        icon: <Calendar size={18} />,
        description: "Upcoming meeting or gathering",
        fill: {
            title: "Barangay Assembly — Save the Date",
            body: "There will be a barangay assembly on [DATE] at [TIME] at the covered court. Agenda includes budget review and upcoming projects. Attendance is highly encouraged.",
            category: "Event",
            pinned: true,
            department: "Office of the Mayor",
        },
    },
    {
        id: "advisory",
        label: "Service Advisory",
        icon: <AlertTriangle size={18} />,
        description: "Scheduled maintenance or interruption",
        fill: {
            title: "Water Interruption Advisory",
            body: "Please be advised that water supply will be temporarily interrupted on [DATE] from [TIME] to [TIME] due to maintenance work. Kindly store enough water for your needs. We apologize for the inconvenience.",
            category: "Advisory",
            pinned: false,
            department: "Office of the Mayor",
        },
    },
    {
        id: "emergency",
        label: "Urgent Advisory",
        icon: <AlertCircle size={18} />,
        description: "Critical and time-sensitive notice",
        fill: {
            title: "URGENT: Emergency Advisory",
            body: "This is an urgent advisory for all residents. Please stay tuned for further updates and follow official instructions immediately.",
            category: "Emergency",
            pinned: true,
            department: "Office of the Mayor",
        },
    },
];

const categoryColors = {
    General: { bg: "#e2e8f0", fg: "#1e293b" },
    Event: { bg: "#dbeafe", fg: "#1e40af" },
    Advisory: { bg: "#fef3c7", fg: "#92400e" },
    Emergency: { bg: "#fee2e2", fg: "#991b1b" },
};

const s = {
    page: { display: "flex", minHeight: "100vh", background: "#f8fafc", color: "#0f172a", fontFamily: "system-ui, -apple-system, sans-serif" },
    sidebar: { width: 256, background: "#0f172a", color: "#e2e8f0", padding: 16, display: "flex", flexDirection: "column" },
    brand: { display: "flex", alignItems: "center", gap: 12, marginBottom: 32, padding: "8px 8px 0" },
    brandIcon: { height: 40, width: 40, borderRadius: 8, background: "#dc2626", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 },
    brandTitle: { fontWeight: 700, lineHeight: 1.1, margin: 0, color: "#fff" },
    brandSub: { fontSize: 12, color: "#94a3b8", margin: 0 },
    navLink: (active) => ({
        display: "flex", alignItems: "center", gap: 12, padding: "10px 16px", borderRadius: 6,
        fontSize: 14, fontWeight: 500, textDecoration: "none",
        color: active ? "#fff" : "#cbd5e1",
        background: active ? "#334155" : "transparent",
        cursor: "pointer", border: "none", textAlign: "left", width: "100%",
    }),
    logout: { marginTop: "auto", display: "flex", alignItems: "center", gap: 12, padding: "10px 16px", borderRadius: 6, background: "#1e293b", color: "#fff", border: "none", cursor: "pointer", fontSize: 14, fontWeight: 500 },
    main: { flex: 1, padding: 40, overflowX: "hidden" },
    header: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, marginBottom: 32, flexWrap: "wrap" },
    h1: { fontSize: 30, fontWeight: 700, margin: 0 },
    subtitle: { color: "#64748b", marginTop: 4 },
    btnPrimary: { display: "inline-flex", alignItems: "center", gap: 8, background: "#0f172a", color: "#fff", padding: "10px 20px", borderRadius: 6, border: "none", cursor: "pointer", fontSize: 14, fontWeight: 500 },
    statsGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16, marginBottom: 32 },
    stat: (bg) => ({ background: bg, borderRadius: 12, padding: 20 }),
    statVal: { fontSize: 30, fontWeight: 700, margin: 0 },
    statLabel: { fontSize: 14, color: "#64748b", marginTop: 4 },
    searchWrap: { position: "relative", marginBottom: 24, maxWidth: 420, marginTop: 20 },
    searchIcon: { position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" },
    input: { width: "100%", padding: "10px 14px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 14, boxSizing: "border-box", background: "#fff" },
    inputWithIcon: { paddingLeft: 36 },
    textarea: { width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 14, boxSizing: "border-box", fontFamily: "inherit", resize: "vertical", background: "#fff" },
    card: (pinned) => ({ background: "#fff", border: pinned ? "1px solid #dc2626" : "1px solid #e2e8f0", borderRadius: 12, padding: 20, marginBottom: 16, boxShadow: pinned ? "0 1px 3px rgba(0,0,0,0.05)" : "none" }),
    cardHead: { display: "flex", justifyContent: "space-between", gap: 16, marginBottom: 12 },
    badgeRow: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, marginBottom: 8 },
    badge: (c) => ({ display: "inline-flex", alignItems: "center", gap: 4, background: c.bg, color: c.fg, padding: "2px 10px", borderRadius: 999, fontSize: 12, fontWeight: 500 }),
    badgeOutline: { display: "inline-flex", alignItems: "center", gap: 4, border: "1px solid #cbd5e1", padding: "2px 10px", borderRadius: 999, fontSize: 12, color: "#475569" },
    dateText: { fontSize: 12, color: "#64748b" },
    cardTitle: { fontSize: 18, fontWeight: 600, margin: 0 },
    cardBody: { fontSize: 14, color: "#475569", whiteSpace: "pre-wrap", marginTop: 8 },
    iconBtn: { background: "transparent", border: "1px solid #cbd5e1", padding: "8px 12px", borderRadius: 6, cursor: "pointer", fontSize: 13, fontWeight: 500, color: "#475569", transition: "all 0.2s" },
    iconBtnActive: { background: "#fef2f2", border: "1px solid #dc2626", color: "#dc2626" },
    empty: { background: "#fff", border: "2px dashed #cbd5e1", borderRadius: 12, padding: 64, textAlign: "center" },
    overlay: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 50 },
    modal: { background: "#fff", borderRadius: 12, padding: 24, maxWidth: 640, width: "100%", maxHeight: "90vh", overflowY: "auto" },
    modalHeader: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
    modalTitle: { display: "flex", alignItems: "center", gap: 8, fontSize: 18, fontWeight: 600, margin: 0 },
    templateGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12, marginBottom: 16 },
    templateCard: (active) => ({
        textAlign: "left", borderRadius: 12, padding: 16, cursor: "pointer",
        border: active ? "2px solid #dc2626" : "1px solid #e2e8f0",
        background: active ? "#fef2f2" : "#fff",
    }),
    divider: { border: "none", borderTop: "1px solid #e2e8f0", margin: "16px 0" },
    field: { marginBottom: 16 },
    label: { display: "block", fontSize: 14, fontWeight: 500, marginBottom: 6 },
    row2: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 },
    select: { width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 14, background: "#fff" },
    pinBtn: (on) => ({
        width: "100%", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8,
        padding: "8px 12px", borderRadius: 6,
        background: on ? "#0f172a" : "#fff",
        color: on ? "#fff" : "#0f172a",
        border: on ? "1px solid #0f172a" : "1px solid #cbd5e1",
        cursor: "pointer", fontSize: 14, fontWeight: 500,
    }),
    modalFooter: { display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16 },
    btnGhost: { background: "transparent", color: "#0f172a", padding: "8px 16px", borderRadius: 6, border: "none", cursor: "pointer", fontSize: 14, fontWeight: 500 },
    helperText: { fontSize: 13, fontWeight: 500, color: "#64748b", marginBottom: 8 },
};

export default function AdminAnnouncement() {
    const [items, setItems] = useState([]);
    const [query, setQuery] = useState("");
    const [open, setOpen] = useState(false);
    const [detailOpen, setDetailOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [fullImageOpen, setFullImageOpen] = useState(false);
    const [fullImageUrl, setFullImageUrl] = useState(null);
    const [draft, setDraft] = useState({ title: "", body: "", category: "General", pinned: false, department: "Office of the Mayor", pinDurationDays: 7, pinUntil: null });

    useEffect(() => {
        // Try backend first, fall back to localStorage
        let mounted = true;
        (async () => {
            try {
                const res = await api.get('/announcements/');
                const data = res.data.results || res.data || [];
                if (!mounted) return;
                const normalized = data.map((a) => ({
                    id: a.announcement_id || a.id,
                    title: a.title,
                    body: a.body,
                    category: a.category,
                    pinned: !!a.pinned,
                    pinUntil: a.pin_until ? new Date(a.pin_until).toISOString() : null,
                    createdAt: a.created_at,
                    department: a.department || "Office of the Mayor",
                    attachments: (a.attachments || []).map((att) => ({ name: att.name || '', url: att.url || att.file || att }))
                }));

                // Merge localStorage items (created when backend was unreachable) so they aren't lost
                try {
                    const raw = localStorage.getItem(STORAGE_KEY);
                    if (raw) {
                        const local = JSON.parse(raw);
                        const localOnly = (local || []).filter((li) => !normalized.some((n) => n.id === li.id));
                        setItems([...normalized, ...localOnly]);
                        return;
                    }
                } catch (e) {
                    // ignore and fall back to backend-only
                }

                setItems(normalized);
                return;
            } catch (err) {
                try {
                    const raw = localStorage.getItem(STORAGE_KEY);
                    if (raw && mounted) setItems(JSON.parse(raw));
                } catch (e) { }
            }
        })();
        return () => { mounted = false };
    }, []);

    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
        } catch (err) {
            try {
                const withoutAttachments = items.map((it) => ({ ...it, attachments: [] }));
                localStorage.setItem(STORAGE_KEY, JSON.stringify(withoutAttachments));
                // sync state to the saved version so remount reads the same data
                if (JSON.stringify(withoutAttachments) !== JSON.stringify(items)) {
                    setItems(withoutAttachments);
                    alert('Attachments were too large to persist. Announcements were saved without attachments.');
                }
            } catch (err2) {
                console.error('Failed to persist announcements to localStorage', err2);
                alert('Unable to save announcements to local storage. Your announcements may be lost when navigating.');
            }
        }
    }, [items]);

    const readFileAsDataUrl = (file) => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve({ name: file.name, type: file.type, url: reader.result });
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });

    const filtered = items
        .filter((a) => [a.title, a.body, a.category].join(" ").toLowerCase().includes(query.toLowerCase()))
        .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt.localeCompare(a.createdAt));

    function resetDraft() {
        setDraft({ title: "", body: "", category: "General", pinned: false, department: "Office of the Mayor", pinDurationDays: 7, pinUntil: null, attachments: [] });
    }

    function handleCreate() {
        if (!draft.title.trim() || !draft.body.trim()) {
            alert("Please fill in both title and message.");
            return;
        }
        (async () => {
            try {
                const formData = new FormData();
                formData.append('title', draft.title.trim());
                formData.append('body', draft.body.trim());
                formData.append('category', draft.category);
                formData.append('department', (draft.department || "Office of the Mayor").trim());
                formData.append('pinned', draft.pinned ? 'true' : 'false');
                if (draft.pinned && draft.pinDurationDays > 0) {
                    const expiration = new Date(Date.now() + draft.pinDurationDays * 24 * 60 * 60 * 1000);
                    formData.append('pin_until', expiration.toISOString());
                } else {
                    formData.append('pin_until', '');
                }
                (draft.files || []).forEach((f) => formData.append('attachments', f));

                const res = await api.post('/announcements/', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
                const a = res.data;
                const normalized = {
                    id: a.announcement_id || a.id,
                    title: a.title,
                    body: a.body,
                    category: a.category,
                    pinned: !!a.pinned,
                    pinUntil: a.pin_until ? new Date(a.pin_until).toISOString() : null,
                    createdAt: a.created_at,
                    department: a.department || "Office of the Mayor",
                    attachments: (a.attachments || []).map((att) => ({ name: att.name || '', url: att.url || att.file || att }))
                };
                setItems((prev) => [normalized, ...prev]);
                resetDraft();
                setOpen(false);
                return;
            } catch (err) {
                console.error('Error creating announcement:', err.response?.data || err.message);
                alert('Error: ' + (err.response?.data?.detail || err.response?.data?.error || err.message || 'Failed to create announcement'));
                // fallback to localStorage behaviour
                const newItem = {
                    id: Math.random().toString(36).substring(2, 9),
                    title: draft.title.trim(),
                    body: draft.body.trim(),
                    category: draft.category,
                    pinned: draft.pinned,
                    pinUntil: draft.pinned && draft.pinDurationDays > 0 ? new Date(Date.now() + draft.pinDurationDays * 24 * 60 * 60 * 1000).toISOString() : null,
                    department: (draft.department || "Office of the Mayor").trim(),
                    createdAt: new Date().toISOString(),
                    attachments: draft.attachments || [],
                };
                setItems((prev) => {
                    const next = [newItem, ...prev];
                    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch (e) { }
                    return next;
                });
                resetDraft();
                setOpen(false);
            }
        })();
    }

    const handleAttachmentChange = async (event) => {
        const files = Array.from(event.target.files || []);
        if (!files.length) return;
        try {
            const previews = await Promise.all(files.map(readFileAsDataUrl));
            setDraft((prev) => ({ ...prev, attachments: previews, files }));
        } catch (err) {
            console.error(err);
            alert('Unable to attach files. Please try again.');
        }
    };

    const showDetails = (item) => {
        setSelectedItem(item);
        setDetailOpen(true);
    };

    const openFullImage = (url) => {
        setFullImageUrl(url);
        setFullImageOpen(true);
    };

    const closeFullImage = () => {
        setFullImageOpen(false);
        setFullImageUrl(null);
    };

    function togglePin(id) {
        (async () => {
            const existing = items.find((it) => it.id === id);
            if (!existing) return;
            try {
                await api.patch(`/announcements/${id}/`, { pinned: !existing.pinned });
                setItems((prev) => prev.map((a) => (a.id === id ? { ...a, pinned: !a.pinned } : a)));
            } catch (err) {
                setItems((prev) => {
                    const next = prev.map((a) => (a.id === id ? { ...a, pinned: !a.pinned } : a));
                    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch (e) { }
                    return next;
                });
            }
        })();
    }

    function remove(id) {
        if (confirm("Are you sure you want to delete this announcement?")) {
            (async () => {
                try {
                    await api.delete(`/announcements/${id}/`);
                    setItems((prev) => prev.filter((a) => a.id !== id));
                } catch (err) {
                    setItems((prev) => {
                        const next = prev.filter((a) => a.id !== id);
                        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch (e) { }
                        return next;
                    });
                }
            })();
        }
    }

    const stats = {
        total: items.length,
        pinned: items.filter((a) => a.pinned).length,
        emergency: items.filter((a) => a.category === "Emergency").length,
    };

    return (
        <div style={s.page}>
            <main style={s.main}>
                <header style={s.header}>
                    <div>
                        <h1 style={s.h1}>Announcements</h1>
                        <p style={s.subtitle}>Publish updates and advisories to the public.</p>
                    </div>
                    <button style={s.btnPrimary} onClick={() => setOpen(true)}>
                        + New Announcement
                    </button>
                </header>

                <div style={s.statsGrid}>
                    <div style={s.stat("#ecfdf5")}>
                        <p style={s.statVal}>{stats.total}</p>
                        <p style={s.statLabel}>Total</p>
                    </div>
                    <div style={s.stat("#f5f3ff")}>
                        <p style={s.statVal}>{stats.pinned}</p>
                        <p style={s.statLabel}>Pinned</p>
                    </div>
                    <div style={s.stat("#fff1f2")}>
                        <p style={s.statVal}>{stats.emergency}</p>
                        <p style={s.statLabel}>Emergency</p>
                    </div>
                </div>

                <div style={s.searchWrap}>
                    <input
                        style={s.input}
                        placeholder="Search announcements..."
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                    />
                </div>

                {filtered.length === 0 ? (
                    <div style={s.empty}>
                        <div style={{ fontSize: 40, marginBottom: 12 }}>📣</div>
                        <p style={{ fontWeight: 500, margin: 0 }}>No announcements yet</p>
                        <p style={{ fontSize: 14, color: "#64748b", marginTop: 4 }}>
                            Click "New Announcement" to publish your first post.
                        </p>
                    </div>
                ) : (
                    <div>
                        {filtered.map((a) => {
                            const thumbnailImage = a.attachments?.length ? a.attachments[0].url : null;
                            const dateStr = new Date(a.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
                            return (
                                <div key={a.id} style={{ ...s.card(a.pinned), display: 'flex', gap: 20, alignItems: 'stretch' }}>
                                    {thumbnailImage ? (
                                        <div style={{ width: 180, height: 140, flexShrink: 0, borderRadius: 12, overflow: 'hidden', border: '1px solid #e2e8f0', cursor: 'pointer' }} onClick={() => openFullImage(thumbnailImage)}>
                                            <img src={thumbnailImage} alt="thumbnail" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                        </div>
                                    ) : (
                                        <div style={{ width: 180, height: 140, flexShrink: 0, borderRadius: 12, background: '#f1f5f9', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontSize: 40 }}>
                                            📣
                                        </div>
                                    )}
                                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                                        <div>
                                            <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 8, flexWrap: 'wrap' }}>
                                                <span style={{ ...s.badge(categoryColors[a.category]), fontSize: 11 }}>{a.category}</span>
                                                {a.pinned && (
                                                    <span style={{ ...s.badgeOutline, fontSize: 11 }}>
                                                        Pinned
                                                    </span>
                                                )}
                                                <span style={{ fontSize: 13, color: '#64748b', fontWeight: 500 }}>{dateStr}</span>
                                                {a.pinUntil && (
                                                    <span style={{ fontSize: 13, color: '#dc2626', fontWeight: 600 }}>• Expires {new Date(a.pinUntil).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</span>
                                                )}
                                                <span style={{ fontSize: 13, color: '#64748b' }}>•</span>
                                                <span style={{ fontSize: 13, color: '#0f172a', fontWeight: 500 }}>{a.department}</span>
                                            </div>
                                            <h3 style={{ ...s.cardTitle, cursor: 'pointer', color: '#0b5cff', marginBottom: 8 }} onClick={() => showDetails(a)}>
                                                {a.title}
                                            </h3>
                                            <p style={{ ...s.cardBody, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', margin: 0 }}>
                                                {a.body}
                                            </p>
                                        </div>
                                    </div>
                                    <div style={{ display: 'flex', gap: 4, alignSelf: 'flex-start', paddingTop: 4 }}>
                                        <button style={{ ...s.iconBtn, ...(a.pinned ? s.iconBtnActive : {}) }} onClick={() => togglePin(a.id)} title={a.pinned ? "Unpin" : "Pin"}>
                                            {a.pinned ? "Unpin" : "Pin"}
                                        </button>
                                        <button style={s.iconBtn} onClick={() => remove(a.id)} title="Delete">
                                            ×
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </main>

            {open && (
                <div style={s.overlay} onClick={() => setOpen(false)}>
                    <div style={s.modal} onClick={(e) => e.stopPropagation()}>
                        <div style={s.modalHeader}>
                            <h2 style={s.modalTitle}>
                                Create Announcement
                            </h2>
                            <button style={s.iconBtn} onClick={() => setOpen(false)}>
                                ❌
                            </button>
                        </div>

                        <p style={s.helperText}>Choose a template or start from scratch</p>
                        <div style={s.templateGrid}>
                            {templates.map((t) => {
                                const active = draft.title === t.fill.title && draft.body === t.fill.body;
                                return (
                                    <button
                                        key={t.id}
                                        type="button"
                                        onClick={() => setDraft({ ...t.fill })}
                                        style={s.templateCard(active)}
                                    >
                                        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                                            <span style={{ fontSize: 18 }}>{t.icon}</span>
                                            <span style={{ fontWeight: 600, fontSize: 14 }}>{t.label}</span>
                                        </div>
                                        <p style={{ fontSize: 12, color: "#64748b", margin: 0 }}>{t.description}</p>
                                    </button>
                                );
                            })}
                        </div>

                        <hr style={s.divider} />

                        <div style={s.field}>
                            <label style={s.label}>Title</label>
                            <input
                                style={s.input}
                                placeholder="e.g. Brownout schedule for June 10"
                                value={draft.title}
                                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                            />
                        </div>
                        <div style={s.field}>
                            <label style={s.label}>Message</label>
                            <textarea
                                style={s.textarea}
                                rows={5}
                                placeholder="Write the announcement details here..."
                                value={draft.body}
                                onChange={(e) => setDraft({ ...draft, body: e.target.value })}
                            />
                        </div>
                        <div style={s.field}>
                            <label style={s.label}>Attach images</label>
                            <input
                                type="file"
                                accept="image/*"
                                multiple
                                onChange={handleAttachmentChange}
                                style={{ width: '100%', borderRadius: 6, border: '1px solid #cbd5e1', padding: 8, background: '#fff' }}
                            />
                            {draft.attachments?.length ? (
                                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 12 }}>
                                    {draft.attachments.map((file, index) => (
                                        <div key={`${file.name}-${index}`} style={{ width: 80, height: 80, position: 'relative' }}>
                                            <img
                                                src={file.url}
                                                alt={file.name}
                                                style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 12, border: '1px solid #cbd5e1' }}
                                            />
                                        </div>
                                    ))}
                                </div>
                            ) : null}
                        </div>
                        <div style={s.row2}>
                            <div>
                                <label style={s.label}>Category</label>
                                <select
                                    style={s.select}
                                    value={draft.category}
                                    onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                                >
                                    <option value="General">General</option>
                                    <option value="Event">Event</option>
                                    <option value="Advisory">Advisory</option>
                                    <option value="Emergency">Emergency</option>
                                </select>
                            </div>
                            <div>
                                <label style={s.label}>Department/Source</label>
                                <input
                                    style={s.input}
                                    placeholder="e.g. Office of the Mayor"
                                    value={draft.department}
                                    onChange={(e) => setDraft({ ...draft, department: e.target.value })}
                                />
                            </div>
                        </div>
                        <div style={s.field}>
                            <label style={s.label}>Pin to top</label>
                            <button
                                type="button"
                                style={s.pinBtn(draft.pinned)}
                                onClick={() => setDraft({ ...draft, pinned: !draft.pinned })}
                            >
                                📌 {draft.pinned ? "Pinned" : "Not pinned"}
                            </button>
                        </div>
                        {draft.pinned && (
                            <div style={{ ...s.field, maxWidth: 320 }}>
                                <label style={s.label}>Pin duration (days)</label>
                                <input
                                    type="number"
                                    min={1}
                                    max={30}
                                    style={s.input}
                                    value={draft.pinDurationDays}
                                    onChange={(e) => setDraft({ ...draft, pinDurationDays: Number(e.target.value) || 1 })}
                                />
                                <div style={s.helperText}>Pinned announcements will automatically unpin after this many days.</div>
                            </div>
                        )}

                        <div style={s.modalFooter}>
                            <button style={s.btnGhost} onClick={() => { setOpen(false); resetDraft(); }}>
                                Cancel
                            </button>
                            <button style={s.btnPrimary} onClick={handleCreate}>
                                Publish
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {detailOpen && selectedItem && (
                <div style={s.overlay} onClick={() => setDetailOpen(false)}>
                    <div style={s.modal} onClick={(e) => e.stopPropagation()}>
                        <div style={s.modalHeader}>
                            <h2 style={s.modalTitle}>Announcement details</h2>
                            <button style={s.iconBtn} onClick={() => setDetailOpen(false)}>
                                ❌
                            </button>
                        </div>
                        <div style={{ marginBottom: 16 }}>
                            <div style={s.badgeRow}>
                                <span style={s.badge(categoryColors[selectedItem.category])}>{selectedItem.category}</span>
                                {selectedItem.pinned && <span style={s.badgeOutline}>📌 Pinned</span>}
                                <span style={s.dateText}>{new Date(selectedItem.createdAt).toLocaleDateString()}</span>
                                <span style={{ fontSize: 12, color: '#64748b' }}>•</span>
                                <span style={{ fontSize: 13, color: '#0f172a', fontWeight: 500 }}>{selectedItem.department}</span>
                            </div>
                            {selectedItem.pinUntil && (
                                <div style={{ marginTop: 8, color: '#0f172a', fontSize: 13, fontWeight: 600 }}>
                                    Expires {new Date(selectedItem.pinUntil).toLocaleDateString()}
                                </div>
                            )}
                            <h3 style={{ margin: '12px 0 8px', fontSize: 22 }}>{selectedItem.title}</h3>
                            <p style={{ color: '#475569', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{selectedItem.body}</p>
                        </div>
                        {selectedItem.attachments?.length ? (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 12 }}>
                                {selectedItem.attachments.map((attachment, index) => (
                                    <div
                                        key={`${attachment.name}-${index}`}
                                        onClick={() => openFullImage(attachment.url)}
                                        style={{ display: 'block', borderRadius: 12, overflow: 'hidden', border: '1px solid #e2e8f0', cursor: 'pointer' }}
                                    >
                                        <img
                                            src={attachment.url}
                                            alt={attachment.name}
                                            style={{ width: '100%', height: 'auto', objectFit: 'contain', display: 'block' }}
                                        />
                                    </div>
                                ))}
                            </div>
                        ) : null}
                        <div style={{ marginTop: 20, display: 'flex', justifyContent: 'flex-end' }}>
                            <button style={s.btnGhost} onClick={() => setDetailOpen(false)}>Close</button>
                        </div>
                    </div>
                </div>
            )}
            {fullImageOpen && fullImageUrl && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000 }} onClick={closeFullImage}>
                    <div style={{ maxWidth: '92%', maxHeight: '92%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={(e) => e.stopPropagation()}>
                        <button onClick={closeFullImage} style={{ position: 'absolute', right: -12, top: -12, background: '#111827', color: '#fff', border: 'none', borderRadius: 999, width: 36, height: 36, cursor: 'pointer', fontSize: 16 }}>✕</button>
                        <img src={fullImageUrl} alt="full" style={{ maxWidth: '100%', maxHeight: '80vh', objectFit: 'contain', borderRadius: 8 }} />
                    </div>
                </div>
            )}
        </div>
    );
}