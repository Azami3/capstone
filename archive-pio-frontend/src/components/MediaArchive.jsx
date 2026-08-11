import { useState, useRef, useCallback, useEffect } from "react";
import "./MediaArchive.css";
import api from "../services/api";

// ─── Helpers ──────────────────────────────────────────────────────────────────
function getMediaType(mimeType) {
    if (!mimeType) return "other";
    if (mimeType.startsWith("image/")) return "image";
    if (mimeType.startsWith("video/")) return "video";
    if (
        mimeType.includes("pdf") ||
        mimeType.includes("word") ||
        mimeType.includes("excel") ||
        mimeType.includes("spreadsheet") ||
        mimeType.includes("presentation") ||
        mimeType.includes("text/")
    )
        return "document";
    return "other";
}

function formatBytes(bytes) {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

// Helper to get media URL from either dataUrl or file_url
function getMediaUrl(item) {
    if (item.dataUrl) return item.dataUrl;
    if (item.file_url) return item.file_url;
    if (item.file_path) {
        const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';
        const apiRoot = baseURL.replace('/api', '');
        return `${apiRoot}${item.file_path}`;
    }
    return null;
}

// ─── Sub-components / SVG Icons ───────────────────────────────────────────────
function TypeIcon({ type }) {
    if (type === "image") {
        return (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <polyline points="21 15 16 10 5 21" />
            </svg>
        );
    }
    if (type === "video") {
        return (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="23 7 16 12 23 17 23 7" />
                <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
            </svg>
        );
    }
    if (type === "document") {
        return (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
                <polyline points="10 9 9 9 8 9" />
            </svg>
        );
    }
    return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
        </svg>
    );
}

function TypeBadge({ type }) {
    const map = {
        image: { label: "Image", mod: "ma-badge--image" },
        video: { label: "Video", mod: "ma-badge--video" },
        document: { label: "Document", mod: "ma-badge--document" },
        other: { label: "File", mod: "ma-badge--other" },
    };
    const { label, mod } = map[type] ?? map.other;
    return <span className={`ma-badge ${mod}`}>{label}</span>;
}

// ─── Native Custom Upload Dialog Component ────────────────────────────────────
function UploadDialog({ open, onClose, onSubmit, mode }) {
    if (!open) return null;

    const [file, setFile] = useState(null);
    const [dateTime, setDateTime] = useState(new Date().toISOString().slice(0, 16));
    const [description, setDesc] = useState("");
    const [dragging, setDragging] = useState(false);
    const [preview, setPreview] = useState(null);
    const inputRef = useRef(null);

    const acceptMap = {
        media: "image/*,video/*",
        document: ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv",
    };

    const reset = () => {
        setFile(null);
        setPreview(null);
        setDateTime(new Date().toISOString().slice(0, 16));
        setDesc("");
    };

    const handleClose = () => { reset(); onClose(); };

    const handleFile = (f) => {
        setFile(f);
        if (f.type.startsWith("image/")) {
            const reader = new FileReader();
            reader.onload = (e) => setPreview(e.target.result);
            reader.readAsDataURL(f);
        } else {
            setPreview(null);
        }
    };

    const handleDrop = useCallback((e) => {
        e.preventDefault();
        setDragging(false);
        const dropped = e.dataTransfer.files[0];
        if (dropped) handleFile(dropped);
    }, []);

    const handleSubmit = () => {
        if (!file) { alert("Please select a file"); return; }
        if (!dateTime) { alert("Please select a date & time"); return; }

        const reader = new FileReader();
        reader.onload = (e) => {
            onSubmit({
                name: file.name,
                type: getMediaType(file.type),
                mimeType: file.type,
                size: file.size,
                dataUrl: e.target.result,
                dateTime,
                description,
                category: mode,
            });
            reset();
            onClose();
        };
        reader.readAsDataURL(file);
    };

    const dropzoneClass = [
        "ma-dropzone",
        dragging ? "ma-dropzone--dragging" : "",
        file && !dragging ? "ma-dropzone--has-file" : "",
    ].filter(Boolean).join(" ");

    return (
        <div className="ma-modal-overlay" onClick={handleClose}>
            <div className="ma-modal-content max-w-lg" onClick={(e) => e.stopPropagation()}>
                <div className="ma-modal-header">
                    <h2 className="ma-dialog-title">
                        <TypeIcon type={mode === "media" ? "image" : "document"} />
                        {mode === "media" ? "Upload Media" : "Upload Document"}
                    </h2>
                    <button className="ma-modal-close-btn" onClick={handleClose}>&times;</button>
                </div>

                <div className="ma-dialog-form">
                    {/* File Drag and Drop Zone */}
                    <div
                        className={dropzoneClass}
                        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                        onDragLeave={() => setDragging(false)}
                        onDrop={handleDrop}
                        onClick={() => inputRef.current?.click()}
                    >
                        <input
                            ref={inputRef}
                            type="file"
                            accept={acceptMap[mode]}
                            className="ma-hidden-input"
                            onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
                        />
                        {file ? (
                            <div className="ma-dropzone__inner">
                                {preview ? (
                                    <img src={preview} alt="preview" className="ma-dropzone__preview" />
                                ) : (
                                    <span className="ma-dropzone__check">✅</span>
                                )}
                                <p className="ma-dropzone__filename">{file.name}</p>
                                <p className="ma-dropzone__filesize">{formatBytes(file.size)}</p>
                            </div>
                        ) : (
                            <div className="ma-dropzone__inner">
                                <p className="ma-dropzone__title">Drag & drop or click to select</p>
                                <p className="ma-dropzone__hint">
                                    {mode === "media" ? "Images and videos supported" : "PDF, Word, Excel, PowerPoint, TXT, CSV"}
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Date Picker Input */}
                    <div className="ma-field">
                        <label htmlFor="datetime" className="ma-field__label">
                            Date & Time
                        </label>
                        <input
                            id="datetime"
                            type="datetime-local"
                            value={dateTime}
                            onChange={(e) => setDateTime(e.target.value)}
                            className="ma-field__input"
                        />
                    </div>

                    {/* Context / Info Description Area */}
                    <div className="ma-field">
                        <label htmlFor="description" className="ma-field__label">
                            Description
                        </label>
                        <textarea
                            id="description"
                            placeholder="Add a description for this file..."
                            value={description}
                            onChange={(e) => setDesc(e.target.value)}
                            rows={3}
                            className="ma-field__textarea"
                        />
                    </div>

                    {/* Footer Interactive Actions */}
                    <div className="ma-dialog-actions">
                        <button className="ma-btn ma-btn-cancel" onClick={handleClose}>
                            Cancel
                        </button>
                        <button
                            onClick={handleSubmit}
                            className={`ma-btn ${mode === "media" ? "ma-submit-btn--media" : "ma-submit-btn--doc"}`}
                        >
                            {mode === "media" ? "Upload Media" : "Upload Document"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

// ─── Native Custom Preview Modal Dialog Component ─────────────────────────────
function PreviewDialog({ item, onClose }) {
    const [textContent, setTextContent] = useState(null);
    const [loading, setLoading] = useState(false);
    const [previewError, setPreviewError] = useState(false);

    // Load text file content on mount
    useEffect(() => {
        if (!item) return;

        const fileName = (item.file_name || item.name || '').toLowerCase();

        if (item.type === "document" && fileName.endsWith('.txt')) {
            const loadTextContent = async () => {
                try {
                    setLoading(true);
                    const url = getMediaUrl(item);
                    if (!url) {
                        console.error('No URL available for document');
                        return;
                    }
                    const response = await fetch(url);
                    if (!response.ok) throw new Error(`HTTP ${response.status}`);
                    const text = await response.text();
                    setTextContent(text);
                } catch (err) {
                    console.error('Failed to load text content:', err);
                    setTextContent(null);
                } finally {
                    setLoading(false);
                }
            };
            loadTextContent();
        } else {
            setTextContent(null);
        }
    }, [item]);

    if (!item) return null;

    const fileName = (item.file_name || item.name || '').toLowerCase();
    const isPDF = fileName.endsWith('.pdf');
    const isTXT = fileName.endsWith('.txt');
    const isWord = fileName.endsWith('.docx') || fileName.endsWith('.doc');
    const fileUrl = getMediaUrl(item);

    return (
        <div className="ma-modal-overlay" onClick={onClose}>
            <div className="ma-modal-content max-w-2xl" onClick={(e) => e.stopPropagation()}>
                <div className="ma-modal-header">
                    <h2 className="ma-preview-title">
                        <TypeIcon type={item.type} /> {item.name}
                    </h2>
                    <button className="ma-modal-close-btn" onClick={onClose}>&times;</button>
                </div>

                <div className="ma-preview-body">
                    {/* Description Section - Prominent at top */}
                    {item.description && (
                        <div className="ma-description-banner">
                            <p className="ma-description-banner__title">Description</p>
                            <p className="ma-description-banner__text">{item.description}</p>
                        </div>
                    )}

                    {/* Media Preview */}
                    {item.type === "image" && (
                        <img src={fileUrl} alt={item.name || item.file_name} className="ma-preview-media" />
                    )}
                    {item.type === "video" && (
                        <video src={fileUrl} controls className="ma-preview-media" />
                    )}

                    {/* Document Preview */}
                    {item.type === "document" && (
                        <>
                            {isPDF ? (
                                <div className="ma-doc-card ma-doc-card--pdf">
                                    <div className="ma-doc-card__icon">[PDF]</div>
                                    <p className="ma-doc-card__title">PDF Document</p>
                                    <p className="ma-doc-card__text">Download the PDF to view it in your preferred reader</p>
                                    <p className="ma-doc-card__meta">File: <strong>{item.name}</strong></p>
                                    <p className="ma-doc-card__meta">Size: <strong>{formatBytes(item.size)}</strong></p>
                                </div>
                            ) : isTXT ? (
                                loading ? (
                                    <div className="ma-preview-message">Loading document...</div>
                                ) : textContent ? (
                                    <div className="ma-preview-text">{textContent}</div>
                                ) : (
                                    <div className="ma-preview-message">
                                        <TypeIcon type={item.type} />
                                        <p className="ma-preview-message__text">Could not load document content</p>
                                    </div>
                                )
                            ) : isWord ? (
                                <div className="ma-doc-card ma-doc-card--word">
                                    <div className="ma-doc-card__icon">[DOC]</div>
                                    <p className="ma-doc-card__title">Word Document</p>
                                    <p className="ma-doc-card__text">This document needs to be opened in Microsoft Word or a compatible application</p>
                                    <p className="ma-doc-card__meta">File: <strong>{item.name}</strong></p>
                                    <p className="ma-doc-card__meta">Size: <strong>{formatBytes(item.size)}</strong></p>
                                </div>
                            ) : (
                                <div className="ma-doc-card ma-doc-card--generic">
                                    <div className="ma-doc-card__icon">[FILE]</div>
                                    <p className="ma-doc-card__title">Document File</p>
                                    <p className="ma-doc-card__text">Download to view this document</p>
                                    <p className="ma-doc-card__meta">File: <strong>{item.name}</strong></p>
                                    <p className="ma-doc-card__meta">Size: <strong>{formatBytes(item.size)}</strong></p>
                                </div>
                            )}
                            <a href={fileUrl} download={item.name || item.file_name} className="ma-preview-download">
                                Download File
                            </a>
                        </>
                    )}

                    {item.type === "other" && (
                        <div className="ma-preview-nopreview">
                            <TypeIcon type={item.type} />
                            <p className="ma-preview-message__text">Preview not available</p>
                            <a href={fileUrl} download={item.name || item.file_name} className="ma-preview-download">
                                Download File
                            </a>
                        </div>
                    )}

                    {/* Metadata Section */}
                    <div className="ma-preview-meta">
                        <div>
                            <p className="ma-preview-meta__key">Type</p>
                            <TypeBadge type={item.type} />
                        </div>
                        <div>
                            <p className="ma-preview-meta__key">Size</p>
                            <p className="ma-preview-meta__val">{formatBytes(item.size)}</p>
                        </div>
                        <div>
                            <p className="ma-preview-meta__key">Category</p>
                            <p className="ma-preview-meta__val">{item.category === 'media' ? 'Media' : 'Document'}</p>
                        </div>
                        <div>
                            <p className="ma-preview-meta__key">Uploaded</p>
                            <p className="ma-preview-meta__val">{new Date(item.uploadedAt).toLocaleString()}</p>
                        </div>
                        {item.request && (
                            <div>
                                <p className="ma-preview-meta__key">From Request</p>
                                <p className="ma-preview-meta__val ma-preview-meta__val--link">Request #{item.request}</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

// ─── Main Media Archive Layout Block ──────────────────────────────────────────
export default function MediaArchive({ onNavigate, onLogout }) {
    const [items, setItems] = useState([]);
    const [requests, setRequests] = useState([]);
    const [announcements, setAnnouncements] = useState([]);
    const [uploadDialog, setUploadDialog] = useState(null);
    const [previewItem, setPreviewItem] = useState(null);
    const [search, setSearch] = useState("");
    const [filterType, setFilterType] = useState("all");
    const [filterYear, setFilterYear] = useState("all");
    const [filterCategory, setFilterCategory] = useState("all");
    const [filterSource, setFilterSource] = useState("all"); // "all", "standalone", "request"
    const [loading, setLoading] = useState(true);
    const galleryTabs = [
        { key: 'all', title: 'All' },
        { key: 'media', title: 'Media' },
        { key: 'document', title: 'Documents' },
        { key: 'other', title: 'Other' },
    ];
    const [requestsLoading, setRequestsLoading] = useState(true);
    const [announcementsLoading, setAnnouncementsLoading] = useState(true);
    const [selectedRequest, setSelectedRequest] = useState(null);
    const [selectedAnnouncement, setSelectedAnnouncement] = useState(null);

    // Load files from API on mount
    useEffect(() => {
        const fetchMediaFiles = async () => {
            try {
                setLoading(true);
                const response = await api.get('/media-files/?ordering=-uploaded_at');
                const formattedItems = response.data.results || response.data;
                const items = Array.isArray(formattedItems) ? formattedItems : [];
                setItems(items.map(item => ({
                    ...item,
                    id: item.file_id,
                    name: item.file_name,
                    size: item.file_size || 0,
                    type: item.type || 'other',
                    category: item.category || 'media',
                    description: item.description || '',
                    uploadedAt: item.uploaded_at,
                    dateTime: item.uploaded_at,
                })));
            } catch (err) {
                console.error('Failed to load media files:', err);
                setItems([]);
            } finally {
                setLoading(false);
            }
        };
        fetchMediaFiles();
    }, []);

    // Load requests from API on mount
    useEffect(() => {
        const fetchRequests = async () => {
            try {
                setRequestsLoading(true);
                const response = await api.get('/requests/?ordering=-created_at');
                const formattedRequests = response.data.results || response.data;
                const requestsList = Array.isArray(formattedRequests) ? formattedRequests : [];
                setRequests(requestsList);
            } catch (err) {
                console.error('Failed to load requests:', err);
                setRequests([]);
            } finally {
                setRequestsLoading(false);
            }
        };
        fetchRequests();
    }, []);

    // Load announcements from API on mount
    useEffect(() => {
        const fetchAnnouncements = async () => {
            try {
                setAnnouncementsLoading(true);
                const response = await api.get('/announcements/?ordering=-pinned,-created_at');
                const formattedAnnouncements = response.data.results || response.data;
                const announcementsList = Array.isArray(formattedAnnouncements) ? formattedAnnouncements : [];
                setAnnouncements(announcementsList);
            } catch (err) {
                console.error('Failed to load announcements:', err);
                setAnnouncements([]);
            } finally {
                setAnnouncementsLoading(false);
            }
        };
        fetchAnnouncements();
    }, []);

    const handleUpload = async (item) => {
        try {
            // Convert dataUrl to blob
            const response = await fetch(item.dataUrl);
            const blob = await response.blob();
            const file = new File([blob], item.name, { type: item.mimeType });

            const formData = new FormData();
            formData.append('file_name', item.name);
            formData.append('file_path', file);
            formData.append('category', item.category);
            if (item.description) {
                formData.append('description', item.description);
            }

            const uploadResponse = await api.post('/media-files/', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });

            // Refresh media list
            const refreshResponse = await api.get('/media-files/?ordering=-uploaded_at');
            const formattedItems = refreshResponse.data.results || refreshResponse.data;
            const newItems = Array.isArray(formattedItems) ? formattedItems : [];
            setItems(newItems.map(item => ({
                ...item,
                id: item.file_id,
                name: item.file_name,
                size: item.file_size || 0,
                type: item.type || 'other',
                category: item.category || 'media',
                description: item.description || '',
                uploadedAt: item.uploaded_at,
                dateTime: item.uploaded_at,
            })));
            alert('File uploaded successfully!');
        } catch (err) {
            console.error('Upload failed:', err);
            if (err.response) {
                console.error('Error response:', err.response.status, err.response.data);
                alert(`Upload failed: ${err.response.data?.detail || err.response.statusText}`);
            } else {
                alert('Upload failed: ' + err.message);
            }
        }
    };

    const handleDelete = async (id) => {
        if (confirm("Are you sure you want to remove this file from the archive?")) {
            try {
                await api.delete(`/media-files/${id}/`);
                setItems((prev) => prev.filter((i) => i.id !== id));
            } catch (err) {
                console.error('Delete failed:', err);
                alert('Failed to delete file');
            }
        }
    };

    const handleDeleteRequest = async (requestId) => {
        if (confirm("Are you sure you want to delete this request? This action cannot be undone.")) {
            try {
                await api.delete(`/requests/${requestId}/`);
                setRequests((prev) => prev.filter((r) => r.id !== requestId && r.request_id !== requestId));
                alert('Request deleted successfully!');
            } catch (err) {
                console.error('Delete failed:', err);
                alert('Failed to delete request');
            }
        }
    };

    const handleDeleteAnnouncement = async (announcementId) => {
        if (confirm("Are you sure you want to delete this announcement? This action cannot be undone.")) {
            try {
                await api.delete(`/announcements/${announcementId}/`);
                setAnnouncements((prev) => prev.filter((a) => a.announcement_id !== announcementId));
                setSelectedAnnouncement(null);
                alert('Announcement deleted successfully!');
            } catch (err) {
                console.error('Delete failed:', err);
                alert('Failed to delete announcement');
            }
        }
    };

    const years = Array.from(
        new Set(items.map((i) => new Date(i.dateTime).getFullYear().toString()))
    ).sort((a, b) => Number(b) - Number(a));

    const filtered = items.filter((item) => {
        if (!item.name || !item.dateTime) return false;
        const q = search.toLowerCase();
        const matchSearch = item.name.toLowerCase().includes(q) || (item.description && item.description.toLowerCase().includes(q));
        const matchType = filterType === "all" || item.type === filterType;
        const matchYear = filterYear === "all" || new Date(item.dateTime).getFullYear().toString() === filterYear;
        const matchCategory = filterCategory === "all" || item.category === filterCategory;
        const matchSource = filterSource === "all" ||
            (filterSource === "standalone" && !item.request) ||
            (filterSource === "request" && item.request);
        return matchSearch && matchType && matchYear && matchCategory && matchSource;
    });

    const clearFilters = () => {
        setSearch(""); setFilterType("all"); setFilterYear("all"); setFilterCategory("all"); setFilterSource("all");
    };

    const hasFilters = search || filterType !== "all" || filterYear !== "all" || filterCategory !== "all" || filterSource !== "all";

    return (
        <div className="overview-container">
            {/* Main Work Content Structure */}
            <main className="dashboard-main ma-page">

                {/* Top Control Header */}
                <div className="ma-header">
                    <div>
                        <h1 className="ma-header__title">MEDIA ARCHIVE</h1>
                        <p className="ma-header__subtitle">Upload and browse archived media and documents.</p>
                    </div>
                    <div className="ma-header__actions">
                        <button className="ma-btn-doc" onClick={() => setUploadDialog("document")}>{/* keep existing text */}
                            Upload Document
                        </button>
                        <button className="ma-btn-media" onClick={() => setUploadDialog("media")}>{/* keep existing text */}
                            Upload Media
                        </button>
                    </div>
                </div>

                {/* Native Filter Layout Controls */}
                <div className="ma-filters">
                    <div className="ma-filter-controls">
                        <div className="ma-search-wrap">
                            <input
                                className="ma-search-input"
                                placeholder="Search by name or description..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                aria-label="Search media archive"
                            />
                            {search && (
                                <button
                                    type="button"
                                    className="ma-search-clear"
                                    onClick={() => setSearch("")}
                                    aria-label="Clear search"
                                >
                                    ✖
                                </button>
                            )}
                        </div>

                        <div className="ma-controls-right">
                            <div className="ma-gallery-tabs">
                                {galleryTabs.map((tab) => (
                                    <button
                                        key={tab.key}
                                        type="button"
                                        onClick={() => setFilterCategory(tab.key)}
                                        className={filterCategory === tab.key ? 'ma-pill ma-pill--active' : 'ma-pill'}
                                    >
                                        {tab.title}
                                    </button>
                                ))}
                            </div>

                            <select className="ma-select-trigger" value={filterSource} onChange={(e) => setFilterSource(e.target.value)}>
                                <option value="all">All Sources</option>
                                <option value="standalone">Standalone Files</option>
                                <option value="request">Request Files</option>
                            </select>

                            <select className="ma-select-trigger" value={filterType} onChange={(e) => setFilterType(e.target.value)}>
                                <option value="all">All Types</option>
                                <option value="image">Images</option>
                                <option value="video">Videos</option>
                                <option value="document">Documents</option>
                                <option value="other">Other</option>
                            </select>

                            <select className="ma-select-trigger ma-select-trigger--sm" value={filterYear} onChange={(e) => setFilterYear(e.target.value)}>
                                <option value="all">All Years</option>
                                {years.map((y) => <option key={y} value={y}>{y}</option>)}
                            </select>

                            {hasFilters && (
                                <button className="ma-btn-clear" onClick={clearFilters}>
                                    Clear Filters
                                </button>
                            )}
                        </div>
                    </div>

                </div>

                {/* Files Outputs */}
                <div className="ma-content">
                    <div className="ma-content__header">
                        <div className="ma-content__label">
                            Archived Files
                        </div>
                        <span className="ma-content__count">{filtered.length} item(s)</span>
                    </div>

                    {loading ? (
                        <div className="ma-empty">
                            <div className="ma-empty__icon-wrap">…</div>
                            <p className="ma-empty__title">
                                Loading media archive...
                            </p>
                            <p className="ma-empty__sub">
                                Please wait while we load your files.
                            </p>
                        </div>
                    ) : filtered.length === 0 ? (
                        <div className="ma-empty">
                            <div className="ma-empty__icon-wrap">∅</div>
                            <p className="ma-empty__title">
                                {items.length === 0 ? "No files archived yet." : "No results match your filters."}
                            </p>
                            <p className="ma-empty__sub">
                                {items.length === 0 ? "Use the Upload buttons above to add files." : "Try adjusting your search filters."}
                            </p>
                        </div>
                    ) : (
                        <div className="ma-grid ma-grid--files">
                            {filtered.map((item) => (
                                <div key={item.id} className="ma-card">
                                    <div className="ma-card__thumb">
                                        {item.type === "image" ? (
                                            <img src={getMediaUrl(item)} alt={item.name || item.file_name} />
                                        ) : item.type === "video" ? (
                                            <video src={getMediaUrl(item)} />
                                        ) : (
                                            <div className="ma-card__thumb-placeholder">
                                                <TypeIcon type={item.type} />
                                            </div>
                                        )}

                                        <div className="ma-card__overlay">
                                            <button className="ma-card__action-btn ma-card__action-btn--view" onClick={() => setPreviewItem(item)} title="View">👁</button>
                                            <button className="ma-card__action-btn ma-card__action-btn--delete" onClick={() => handleDelete(item.id)} title="Delete">×</button>
                                        </div>

                                        <span className={`ma-card__cat-badge ma-card__cat-badge--${item.category}`}>
                                            {item.category === "media" ? "Media" : item.category === "document" ? "Document" : "Other"}
                                        </span>
                                    </div>

                                    <div className="ma-card__info">
                                        <div className="ma-card__name-row">
                                            <p className="ma-card__name" title={item.name || item.file_name}>{item.name || item.file_name}</p>
                                        </div>
                                        {item.description && (
                                            <p className="ma-card__desc">{item.description}</p>
                                        )}
                                        {item.request && (
                                            <p className="ma-card__request">Request #{item.request}</p>
                                        )}
                                        <div className="ma-card__meta">
                                            <span>{new Date(item.dateTime).toLocaleDateString()}</span>
                                        </div>
                                        <div className="ma-card__footer">
                                            <p className="ma-card__size">{formatBytes(item.size)}</p>
                                            <TypeBadge type={item.type} />
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Requests Section */}
                <div className="ma-section">
                    <h2 className="ma-section__title">Requests</h2>
                    <p className="ma-section__subtitle">List of all requests in the system</p>

                    {requestsLoading ? (
                        <div className="ma-empty-state">Loading requests...</div>
                    ) : requests.length === 0 ? (
                        <div className="ma-empty-state">No requests found</div>
                    ) : (
                        <div className="ma-panel-grid">
                            {requests.map((req) => (
                                <div
                                    key={req.id}
                                    className="ma-panel"
                                    onClick={() => setSelectedRequest(req)}
                                >
                                    <div className="ma-panel-header">
                                        <h3 className="ma-panel-title">
                                            {req.requester_name || `Request #${req.id}`}
                                        </h3>
                                        <span className={`ma-status-badge ${req.status_display === "Completed" || req.status_display === "Approved" ? "ma-status-badge--success" : req.status_display === "Pending" ? "ma-status-badge--warning" : "ma-status-badge--danger"}`}>
                                            {req.status_display || "unknown"}
                                        </span>
                                    </div>

                                    {req.request_type && (
                                        <p className="ma-panel-copy">
                                            <strong>Type:</strong> {req.request_type}
                                        </p>
                                    )}

                                    {req.email && (
                                        <p className="ma-panel-copy">
                                            <strong>Email:</strong> {req.email || req.requester_email}
                                        </p>
                                    )}

                                    <div className="ma-panel-meta">
                                        {req.request_type && (
                                            <div><strong>Type:</strong> {req.request_type}</div>
                                        )}
                                        {req.submitted_at && (
                                            <div><strong>Created:</strong> {new Date(req.submitted_at).toLocaleDateString()}</div>
                                        )}
                                    </div>
                                    <div className="ma-panel-actions">
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setSelectedRequest(req);
                                            }}
                                            className="ma-panel-btn ma-panel-btn--primary"
                                        >
                                            View Details
                                        </button>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleDeleteRequest(req.id || req.request_id);
                                            }}
                                            className="ma-panel-btn ma-panel-btn--danger"
                                            title="Delete this request"
                                        >
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Announcements Section */}
                <div className="ma-section">
                    <h2 className="ma-section__title">Announcements</h2>
                    <p className="ma-section__subtitle">List of all announcements</p>

                    {announcementsLoading ? (
                        <div className="ma-empty-state">Loading announcements...</div>
                    ) : announcements.length === 0 ? (
                        <div className="ma-empty-state">No announcements found</div>
                    ) : (
                        <div className="ma-panel-grid">
                            {announcements.map((ann) => (
                                <div
                                    key={ann.announcement_id}
                                    className="ma-panel"
                                    onClick={() => setSelectedAnnouncement(ann)}
                                >
                                    <div className="ma-panel-header">
                                        <h3 className="ma-panel-title">
                                            {ann.title}
                                        </h3>
                                        <span className={`ma-panel-tag ${ann.pinned ? "ma-tag--pinned" : "ma-tag--general"}`}>
                                            {ann.pinned ? "Pinned" : ann.category || "General"}
                                        </span>
                                    </div>

                                    {ann.category && (
                                        <p className="ma-panel-copy">
                                            <strong>Category:</strong> {ann.category}
                                        </p>
                                    )}

                                    {ann.department && (
                                        <p className="ma-panel-copy">
                                            <strong>Department:</strong> {ann.department}
                                        </p>
                                    )}

                                    <div className="ma-panel-meta">
                                        {ann.category && (
                                            <div><strong>Category:</strong> {ann.category}</div>
                                        )}
                                        {ann.created_at && (
                                            <div><strong>Published:</strong> {new Date(ann.created_at).toLocaleDateString()}</div>
                                        )}
                                        {ann.attachments && ann.attachments.length > 0 && (
                                            <div><strong>Files:</strong> {ann.attachments.length} attachment(s)</div>
                                        )}
                                    </div>

                                    <div className="ma-panel-actions">
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setSelectedAnnouncement(ann);
                                            }}
                                            className="ma-panel-btn ma-panel-btn--primary"
                                        >
                                            View Details
                                        </button>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleDeleteAnnouncement(ann.announcement_id);
                                            }}
                                            className="ma-panel-btn ma-panel-btn--danger"
                                            title="Delete this announcement"
                                        >
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </main>

            {/* Announcement Details Modal */}
            {selectedAnnouncement && (
                <div className="ma-modal-overlay" onClick={() => setSelectedAnnouncement(null)}>
                    <div className="ma-modal-content max-w-3xl" onClick={(e) => e.stopPropagation()}>
                        <div className="ma-modal-header">
                            <div>
                                <h2 className="ma-panel-title">{selectedAnnouncement.title}</h2>
                                <p className="ma-panel-copy">{selectedAnnouncement.category && `${selectedAnnouncement.category} - ${selectedAnnouncement.department || "N/A"}`}</p>
                            </div>
                            <button className="ma-modal-close-btn" onClick={() => setSelectedAnnouncement(null)}>&times;</button>
                        </div>

                        <div className="ma-modal-body">
                            <div className="ma-info-grid">
                                <div className="ma-info-card">
                                    <p className="ma-info-card__label">Category</p>
                                    <p className="ma-info-card__value">{selectedAnnouncement.category || "N/A"}</p>
                                </div>
                                <div className="ma-info-card">
                                    <p className="ma-info-card__label">📍 Department</p>
                                    <p className="ma-info-card__value">{selectedAnnouncement.department || "N/A"}</p>
                                </div>
                                <div className="ma-info-card">
                                    <p className="ma-info-card__label">Published</p>
                                    <p className="ma-info-card__value">{selectedAnnouncement.created_at ? new Date(selectedAnnouncement.created_at).toLocaleString() : "N/A"}</p>
                                </div>
                                <div className="ma-info-card">
                                    <p className="ma-info-card__label">📌 Status</p>
                                    <span className={`ma-status-badge ${selectedAnnouncement.pinned ? "ma-tag--pinned" : "ma-tag--general"}`}>
                                        {selectedAnnouncement.pinned ? "📌 Pinned" : "Regular"}
                                    </span>
                                </div>
                            </div>

                            <div className="ma-section-divider">
                                <h3 className="ma-info-card__label">Content</h3>
                                <div className="ma-content-box ma-content-box--scroll">
                                    {selectedAnnouncement.body}
                                </div>
                            </div>

                            {selectedAnnouncement.attachments && selectedAnnouncement.attachments.length > 0 && (
                                <div className="ma-section-divider">
                                    <h3 className="ma-info-card__label">Attachments ({selectedAnnouncement.attachments.length})</h3>
                                    <div className="ma-attachment-grid">
                                        {selectedAnnouncement.attachments.map((att) => {
                                            const isImage = att.name && /\.(jpg|jpeg|png|gif|webp|bmp)$/i.test(att.name);

                                            return isImage ? (
                                                <div key={att.attachment_id} className="ma-attachment-card">
                                                    <div className="ma-attachment-card__thumb">
                                                        <img
                                                            src={att.url}
                                                            alt={att.name || `Attachment ${att.attachment_id}`}
                                                        />
                                                    </div>
                                                    <div className="ma-attachment-card__meta">
                                                        <p className="ma-attachment-card__title" title={att.name}>{att.name}</p>
                                                        <a
                                                            href={att.url}
                                                            download
                                                            className="ma-attachment-card__link"
                                                        >
                                                            Download
                                                        </a>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div key={att.attachment_id} className="ma-attachment-card">
                                                    <div className="ma-attachment-card__thumb">
                                                        <TypeIcon type="document" />
                                                    </div>
                                                    <div className="ma-attachment-card__meta">
                                                        <p className="ma-attachment-card__title" title={att.name}>{att.name || `File ${att.attachment_id}`}</p>
                                                        <a
                                                            href={att.url}
                                                            download
                                                            className="ma-attachment-card__link"
                                                        >
                                                            Download
                                                        </a>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            <div className="ma-dialog-actions">
                                <button className="ma-btn ma-btn-cancel" onClick={() => setSelectedAnnouncement(null)}>
                                    Close
                                </button>
                                <button
                                    className="ma-btn ma-panel-btn--danger"
                                    onClick={() => {
                                        handleDeleteAnnouncement(selectedAnnouncement.announcement_id);
                                    }}
                                >
                                    Delete Announcement
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Request Details Modal */}
            {selectedRequest && (
                <div className="ma-modal-overlay" onClick={() => setSelectedRequest(null)}>
                    <div className="ma-modal-content max-w-3xl" onClick={(e) => e.stopPropagation()}>
                        <div className="ma-modal-header">
                            <div>
                                <h2 className="ma-panel-title">Request Details</h2>
                                <p className="ma-panel-copy">{selectedRequest.request_type && `Request - ${selectedRequest.request_type}`}</p>
                            </div>
                            <button className="ma-modal-close-btn" onClick={() => setSelectedRequest(null)}>&times;</button>
                        </div>

                        <div className="ma-modal-body">
                            {/* Top Section - Two Columns */}
                            <div className="ma-info-grid">
                                <div className="ma-info-card">
                                    <p className="ma-info-card__label">Requester</p>
                                    <p className="ma-info-card__value">{selectedRequest.requester_name || "N/A"}</p>
                                </div>

                                {selectedRequest.requester_barangay_display && (
                                    <div className="ma-info-card">
                                        <p className="ma-info-card__label">Barangay / Location</p>
                                        <p className="ma-info-card__value">{selectedRequest.requester_barangay_display}</p>
                                    </div>
                                )}

                                {selectedRequest.submitted_at && (
                                    <div className="ma-info-card">
                                        <p className="ma-info-card__label">Submitted</p>
                                        <p className="ma-info-card__value">{new Date(selectedRequest.submitted_at).toLocaleString()}</p>
                                    </div>
                                )}

                                <div className="ma-info-card">
                                    <p className="ma-info-card__label">Status</p>
                                    <span className={`ma-status-badge ${selectedRequest.status_display === "Completed" || selectedRequest.status_display === "Approved" ? "ma-status-badge--success" : selectedRequest.status_display === "Pending" ? "ma-status-badge--warning" : "ma-status-badge--danger"}`}>
                                        {selectedRequest.status_display || "unknown"}
                                    </span>
                                </div>

                                {selectedRequest.request_type && (
                                    <div className="ma-info-card">
                                        <p className="ma-info-card__label">Type</p>
                                        <p className="ma-info-card__value">{selectedRequest.request_type}</p>
                                    </div>
                                )}

                                {selectedRequest.updated_at && (
                                    <div className="ma-info-card">
                                        <p className="ma-info-card__label">Last Updated</p>
                                        <p className="ma-info-card__value">{new Date(selectedRequest.updated_at).toLocaleString()}</p>
                                    </div>
                                )}
                            </div>

                            {(selectedRequest.details || selectedRequest.requester_email || selectedRequest.result_link) && (
                                <div className="ma-section-divider">
                                    <h3 className="ma-info-card__label">Details</h3>

                                    {selectedRequest.details && (
                                        <div className="ma-content-box">
                                            <p className="ma-info-card__label">Request Details:</p>
                                            <p className="ma-content-box">{selectedRequest.details}</p>
                                        </div>
                                    )}

                                    {selectedRequest.requester_email && (
                                        <div className="ma-content-box">
                                            <p className="ma-info-card__label">Email</p>
                                            <p className="ma-content-box__value">{selectedRequest.requester_email}</p>
                                        </div>
                                    )}

                                    {selectedRequest.result_link && (
                                        <div className="ma-content-box">
                                            <p className="ma-info-card__label">Result Link</p>
                                            <a href={selectedRequest.result_link} target="_blank" rel="noopener noreferrer" className="ma-preview-download">
                                                {selectedRequest.result_link}
                                            </a>
                                        </div>
                                    )}
                                </div>
                            )}

                            <div className="ma-section-divider">
                                <h3 className="ma-info-card__label">Attached Files ({(selectedRequest.attachments || []).length})</h3>

                                {(selectedRequest.attachments || []).length === 0 ? (
                                    <div className="ma-empty-state">No attachments submitted with this request</div>
                                ) : (
                                    <div className="ma-attachment-grid">
                                        {selectedRequest.attachments.map((attachment) => {
                                            const fileName = (attachment.file_name || '').toLowerCase();
                                            const isImage = fileName.match(/\.(jpg|jpeg|png|gif|webp|bmp|svg)$/);
                                            const isVideo = fileName.match(/\.(mp4|avi|mov|mkv|webm|flv|wmv)$/);

                                            return (
                                                <div key={attachment.attachment_id} className="ma-attachment-card">
                                                    <div className="ma-attachment-card__thumb">
                                                        {isImage ? (
                                                            <img src={attachment.file_url} alt={attachment.file_name} />
                                                        ) : isVideo ? (
                                                            <video src={attachment.file_url} />
                                                        ) : (
                                                            <TypeIcon type="document" />
                                                        )}
                                                    </div>
                                                    <div className="ma-attachment-card__meta">
                                                        <p className="ma-attachment-card__title" title={attachment.file_name}>{attachment.file_name}</p>
                                                        <p className="ma-attachment-card__date">{new Date(attachment.uploaded_at).toLocaleDateString()}</p>
                                                        <a
                                                            href={attachment.file_url}
                                                            download
                                                            className="ma-attachment-card__link"
                                                        >
                                                            Download
                                                        </a>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            <div className="ma-dialog-actions">
                                <button className="ma-btn ma-btn-cancel" onClick={() => setSelectedRequest(null)}>
                                    Close
                                </button>
                                <button
                                    className="ma-btn ma-panel-btn--danger"
                                    onClick={() => handleDeleteRequest(selectedRequest.id || selectedRequest.request_id)}
                                >
                                    Delete Request
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Popups Custom Modals */}
            <UploadDialog open={uploadDialog === "media"} onClose={() => setUploadDialog(null)} onSubmit={handleUpload} mode="media" />
            <UploadDialog open={uploadDialog === "document"} onClose={() => setUploadDialog(null)} onSubmit={handleUpload} mode="document" />
            <PreviewDialog item={previewItem} onClose={() => setPreviewItem(null)} />
        </div>
    );
}