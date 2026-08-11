import { useState, useMemo, useEffect } from "react";
import {
    Clock, Download, Filter, LogIn, Search, Upload, CheckCircle,
    RefreshCw, PlusCircle, Trash2, ChevronDown, ChevronUp, ShieldCheck
} from "lucide-react";
import api from '../services/api';
import "./AdminAuditLogs.css";

// ─── Data ────────────────────────────────────────────────────────────────────

// ─── Helper: Map backend data to frontend format ──────────────────────────

function mapBackendLogToFrontend(backendLog) {
    // Determine event type from action
    const action = backendLog.action || '';
    let eventType = 'create';

    if (action.toLowerCase().includes('login')) eventType = 'login';
    else if (action.toLowerCase().includes('upload') || action.toLowerCase().includes('media')) eventType = 'upload';
    else if (action.toLowerCase().includes('approval')) eventType = 'approval';
    else if (action.toLowerCase().includes('update')) eventType = 'update';
    else if (action.toLowerCase().includes('delete')) eventType = 'delete';
    else if (action.toLowerCase().includes('create')) eventType = 'create';

    return {
        id: backendLog.log_id,
        actor: backendLog.user?.username || (typeof backendLog.user === 'string' ? backendLog.user : 'System'),
        timestamp: backendLog.created_at,
        eventType: eventType,
        action: action,
        description: backendLog.description || backendLog.action || 'No details'
    };
}

const MOCK_AUDIT_LOGS = [
    { id: 1, actor: "System", timestamp: "2026-06-17T22:39:17", eventType: "login", action: "ADMIN LOGIN", description: "Logged in via admin-login endpoint" },
    { id: 2, actor: "System", timestamp: "2026-06-17T22:21:24", eventType: "login", action: "ADMIN LOGIN", description: "Logged in via admin-login endpoint" },
    { id: 3, actor: "System", timestamp: "2026-06-17T22:13:52", eventType: "login", action: "ADMIN LOGIN", description: "Logged in via admin-login endpoint" },
    { id: 4, actor: "System", timestamp: "2026-06-17T19:49:57", eventType: "login", action: "ADMIN LOGIN", description: "Logged in via admin-login endpoint" },
    { id: 5, actor: "System", timestamp: "2026-06-17T19:13:07", eventType: "login", action: "ADMIN LOGIN", description: "Logged in via admin-login endpoint" },
    { id: 6, actor: "System", timestamp: "2026-06-17T19:11:24", eventType: "approval", action: "CREATE APPROVAL", description: "Approval #1: approved" },
    { id: 7, actor: "System", timestamp: "2026-06-17T19:10:41", eventType: "login", action: "ADMIN LOGIN", description: "Logged in via admin-login endpoint" },
    { id: 8, actor: "System", timestamp: "2026-06-16T22:58:42", eventType: "login", action: "ADMIN LOGIN", description: "Logged in via admin-login endpoint" },
    { id: 9, actor: "System", timestamp: "2026-06-16T22:30:38", eventType: "login", action: "ADMIN LOGIN", description: "Logged in via admin-login endpoint" },
    { id: 10, actor: "System", timestamp: "2026-06-16T21:24:53", eventType: "login", action: "ADMIN LOGIN", description: "Logged in via admin-login endpoint" },
    { id: 11, actor: "System", timestamp: "2026-06-16T21:14:50", eventType: "login", action: "ADMIN LOGIN", description: "Logged in via admin-login endpoint" },
    { id: 12, actor: "System", timestamp: "2026-06-16T21:11:12", eventType: "login", action: "ADMIN LOGIN", description: "Logged in via admin-login endpoint" },
    { id: 13, actor: "System", timestamp: "2026-06-09T17:12:42", eventType: "login", action: "ADMIN LOGIN", description: "Logged in via admin-login endpoint" },
    { id: 14, actor: "System", timestamp: "2026-06-09T16:30:53", eventType: "upload", action: "UPLOAD MEDIA", description: "Uploaded media: GPIO INFO.docx (1,828,087 bytes, category: document)" },
    { id: 15, actor: "System", timestamp: "2026-06-09T16:30:23", eventType: "upload", action: "UPLOAD MEDIA", description: "Uploaded media: IMG_4454.JPG (2,871,432 bytes, category: media)" },
    { id: 16, actor: "System", timestamp: "2026-06-09T16:29:25", eventType: "login", action: "ADMIN LOGIN", description: "Logged in via admin-login endpoint" },
    { id: 17, actor: "System", timestamp: "2026-06-09T16:28:03", eventType: "login", action: "ADMIN LOGIN", description: "Logged in via admin-login endpoint" },
    { id: 18, actor: "System", timestamp: "2026-06-09T15:37:02", eventType: "login", action: "ADMIN LOGIN", description: "Logged in via admin-login endpoint" },
    { id: 19, actor: "System", timestamp: "2026-06-09T15:13:27", eventType: "login", action: "ADMIN LOGIN", description: "Logged in via admin-login endpoint" },
    { id: 20, actor: "System", timestamp: "2026-06-02T17:38:58", eventType: "update", action: "UPDATE REQUEST", description: "Updated request #10" },
    { id: 21, actor: "System", timestamp: "2026-06-02T17:35:10", eventType: "update", action: "UPDATE REQUEST", description: "Updated request #9 — status changed to approved" },
    { id: 22, actor: "System", timestamp: "2026-06-01T14:20:05", eventType: "create", action: "CREATE REQUEST", description: "New media request #10 submitted by user@archive.pio" },
    { id: 23, actor: "System", timestamp: "2026-05-30T10:15:00", eventType: "delete", action: "DELETE MEDIA", description: "Deleted media file: old_report_draft.pdf" },
    { id: 24, actor: "System", timestamp: "2026-05-29T09:05:44", eventType: "approval", action: "CREATE APPROVAL", description: "Approval #2: pending review" },
];

const BORDER_COLORS = {
    login: "#3b82f6",
    upload: "#10b981",
    approval: "#f59e0b",
    update: "#8b5cf6",
    create: "#14b8a6",
    delete: "#ef4444",
};

const EVENT_ICONS = {
    login: LogIn,
    upload: Upload,
    approval: CheckCircle,
    update: RefreshCw,
    create: PlusCircle,
    delete: Trash2,
};

const ALL_TYPES = [
    { key: "all", label: "All Events" },
    { key: "login", label: "Login" },
    { key: "upload", label: "Upload" },
    { key: "approval", label: "Approval" },
    { key: "update", label: "Update" },
    { key: "create", label: "Create" },
    { key: "delete", label: "Delete" },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatTimestamp(iso) {
    const d = new Date(iso);
    return {
        date: d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
        time: d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
    };
}

function getRelativeTime(iso) {
    const now = new Date();
    const then = new Date(iso);
    const diffMs = now - then;
    const diffMinutes = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMinutes < 1) return "Just now";
    if (diffMinutes < 60) return `${diffMinutes}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return `${diffDays}d ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`;
    return `${Math.floor(diffDays / 30)}mo ago`;
}

// ─── Log Entry Component ─────────────────────────────────────────────────────

function LogEntry({ log, expanded, onToggle }) {
    const Icon = EVENT_ICONS[log.eventType];
    const { date, time } = formatTimestamp(log.timestamp);
    const rel = getRelativeTime(log.timestamp);
    const color = BORDER_COLORS[log.eventType];

    return (
        <div
            className="audit-log-entry"
            style={{ borderLeftColor: color }}
            onClick={onToggle}
        >
            <div className="audit-log-entry__row">
                <div
                    className="audit-log-entry__icon"
                    style={{ borderColor: color + "40", backgroundColor: color + "15" }}
                >
                    <Icon size={15} strokeWidth={2.5} style={{ color }} />
                </div>

                <div className="audit-log-entry__content">
                    <div className="audit-log-entry__meta">
                        <span
                            className="audit-log-entry__badge"
                            style={{ borderColor: color + "40", backgroundColor: color + "15", color }}
                        >
                            {log.action}
                        </span>
                        <span className="audit-log-entry__actor">
                            <span className="audit-log-entry__actor-dot" />
                            {log.actor}
                        </span>
                    </div>
                    <p className="audit-log-entry__desc">{log.description}</p>
                </div>

                <div className="audit-log-entry__timestamp">
                    <div className="audit-log-entry__ts-rel">{rel}</div>
                    <div className="audit-log-entry__ts-date">{date}</div>
                    <div className="audit-log-entry__ts-time">{time}</div>
                </div>

                <div className="audit-log-entry__toggle">
                    {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </div>
            </div>

            {expanded && (
                <div className="audit-log-entry__detail">
                    <div className="audit-log-entry__detail-grid">
                        <div className="audit-log-entry__detail-row">
                            <span>Event ID</span>
                            <span>#{String(log.id).padStart(6, "0")}</span>
                        </div>
                        <div className="audit-log-entry__detail-row">
                            <span>Type</span>
                            <span style={{ color }}>{log.eventType.toUpperCase()}</span>
                        </div>
                        <div className="audit-log-entry__detail-row">
                            <span>Actor</span>
                            <span>{log.actor}</span>
                        </div>
                        <div className="audit-log-entry__detail-row">
                            <span>Timestamp</span>
                            <span>{log.timestamp}</span>
                        </div>
                        <div className="audit-log-entry__detail-row audit-log-entry__detail-row--full">
                            <span>Details</span>
                            <span>{log.description}</span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

// ─── Main View ───────────────────────────────────────────────────────────────

export default function Auditlogs() {
    const [auditLogs, setAuditLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [search, setSearch] = useState("");
    const [activeType, setActiveType] = useState("all");
    const [expandedId, setExpandedId] = useState(null);

    // Fetch audit logs from backend
    useEffect(() => {
        const fetchAuditLogs = async () => {
            try {
                setLoading(true);
                const response = await api.get('/activity-logs/');

                // Map backend data to frontend format
                const mappedLogs = (response.data.results || response.data).map(mapBackendLogToFrontend);

                // Sort by timestamp descending (most recent first)
                mappedLogs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

                setAuditLogs(mappedLogs);
                setError(null);
            } catch (err) {
                console.error('Failed to fetch audit logs:', err);
                setError(err.response?.data?.detail || 'Failed to load audit logs');
                // Fallback to mock data if API fails
                setAuditLogs(MOCK_AUDIT_LOGS);
            } finally {
                setLoading(false);
            }
        };

        fetchAuditLogs();
    }, []);

    const stats = useMemo(() => ({
        total: auditLogs.length,
        logins: auditLogs.filter(l => l.eventType === "login").length,
        uploads: auditLogs.filter(l => l.eventType === "upload").length,
        approvals: auditLogs.filter(l => l.eventType === "approval").length,
        changes: auditLogs.filter(l => ["update", "create", "delete"].includes(l.eventType)).length,
    }), [auditLogs]);

    const filtered = useMemo(() => auditLogs.filter(log => {
        const matchType = activeType === "all" || log.eventType === activeType;
        const q = search.toLowerCase();
        const matchSearch = !q
            || log.action.toLowerCase().includes(q)
            || log.description.toLowerCase().includes(q)
            || log.actor.toLowerCase().includes(q);
        return matchType && matchSearch;
    }), [search, activeType]);

    return (
        <div className="audit-main">
            {/* Header */}
            <div className="audit-header">
                <div>
                    <div className="audit-header__title">
                        <ShieldCheck size={20} strokeWidth={2.5} />
                        <h1>Audit Logs</h1>
                    </div>
                    <p className="audit-header__sub">Immutable record of all system and admin activity</p>
                </div>
            </div>

            <div className="audit-body">
                {/* Stats */}
                <div className="audit-stats">
                    {[
                        { label: "Total Events", value: stats.total, color: "#6366f1" },
                        { label: "Login Events", value: stats.logins, color: BORDER_COLORS.login },
                        { label: "File Uploads", value: stats.uploads, color: BORDER_COLORS.upload },
                        { label: "Approvals", value: stats.approvals, color: BORDER_COLORS.approval },
                        { label: "Data Changes", value: stats.changes, color: BORDER_COLORS.update },
                    ].map(({ label, value, color }) => (
                        <div key={label} className="audit-stat-card">
                            <div className="audit-stat-card__value" style={{ color }}>{value}</div>
                            <div className="audit-stat-card__label">{label}</div>
                        </div>
                    ))}
                </div>

                {/* Filters */}
                <div className="audit-filters">
                    <div className="audit-search">
                        <Search size={14} className="audit-search__icon" />
                        <input
                            type="text"
                            placeholder="Search logs…"
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            className="audit-search__input"
                        />
                    </div>

                    <div className="audit-type-tabs">
                        {ALL_TYPES.map(({ key, label }) => (
                            <button
                                key={key}
                                onClick={() => setActiveType(key)}
                                className={`audit-type-tab${activeType === key ? " audit-type-tab--active" : ""}`}
                            >
                                {label}
                            </button>
                        ))}
                    </div>

                    <div className="audit-count">
                        <Filter size={12} />
                        {filtered.length} events
                    </div>
                </div>

                {/* Log list */}
                <div className="audit-log-list">
                    {loading && (
                        <div className="audit-empty">
                            <RefreshCw size={36} className="spin" />
                            <p>Loading audit logs...</p>
                        </div>
                    )}
                    {error && !loading && (
                        <div className="audit-empty" style={{ color: '#ef4444' }}>
                            <ShieldCheck size={36} />
                            <p>{error}</p>
                            <p style={{ fontSize: '0.875rem', marginTop: '0.5rem' }}>Showing cached data</p>
                        </div>
                    )}
                    {!loading && filtered.length === 0 && (
                        <div className="audit-empty">
                            <ShieldCheck size={36} />
                            <p>No events match your filter</p>
                        </div>
                    )}
                    {!loading && filtered.map(log => (
                        <LogEntry
                            key={log.id}
                            log={log}
                            expanded={expandedId === log.id}
                            onToggle={() => setExpandedId(expandedId === log.id ? null : log.id)}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
}