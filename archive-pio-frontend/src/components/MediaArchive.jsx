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
            <div className="ma-modal-content max-w-lg" onClick={(e) => e.stopPropagation()} style={{ color: "#000000" }}>
                <div className="ma-modal-header">
                    <h2 className="ma-dialog-title" style={{ color: "#000000", margin: 0, display: "flex", alignItems: "center", gap: "10px" }}>
                        <TypeIcon type={mode === "media" ? "image" : "document"} />
                        {mode === "media" ? "Upload Media" : "Upload Document"}
                    </h2>
                    <button className="ma-modal-close-btn" onClick={handleClose}>&times;</button>
                </div>

                <div className="ma-dialog-form" style={{ marginTop: "20px" }}>
                    {/* File Drag and Drop Zone */}
                    <div
                        className={dropzoneClass}
                        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                        onDragLeave={() => setDragging(false)}
                        onDrop={handleDrop}
                        onClick={() => inputRef.current?.click()}
                        style={{ border: "2px dashed #cbd5e1", padding: "20px", borderRadius: "8px", textAlign: "center", cursor: "pointer", background: dragging ? "#f1f5f9" : "transparent" }}
                    >
                        <input
                            ref={inputRef}
                            type="file"
                            accept={acceptMap[mode]}
                            style={{ display: "none" }}
                            onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
                        />
                        {file ? (
                            <div className="ma-dropzone__inner">
                                {preview ? (
                                    <img src={preview} alt="preview" className="ma-dropzone__preview" style={{ maxWidth: "100%", maxHeight: "150px", borderRadius: "4px" }} />
                                ) : (
                                    <span style={{ fontSize: 32 }}>✅</span>
                                )}
                                <p className="ma-dropzone__filename" style={{ color: "#000000", margin: "8px 0 4px 0" }}>{file.name}</p>
                                <p className="ma-dropzone__filesize" style={{ color: "#64748b", margin: 0 }}>{formatBytes(file.size)}</p>
                            </div>
                        ) : (
                            <div className="ma-dropzone__inner">
                                <p className="ma-dropzone__title" style={{ color: "#000000", fontWeight: "500", margin: "0 0 4px 0" }}>Drag & drop or click to select</p>
                                <p className="ma-dropzone__hint" style={{ color: "#64748b", fontSize: "12px", margin: 0 }}>
                                    {mode === "media" ? "Images and videos supported" : "PDF, Word, Excel, PowerPoint, TXT, CSV"}
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Date Picker Input */}
                    <div className="ma-field" style={{ marginTop: "15px", display: "flex", flexDirection: "column", gap: "6px" }}>
                        <label htmlFor="datetime" className="ma-field__label" style={{ color: "#000000", fontWeight: "500", fontSize: "14px" }}>
                            📅 Date & Time
                        </label>
                        <input
                            id="datetime"
                            type="datetime-local"
                            value={dateTime}
                            onChange={(e) => setDateTime(e.target.value)}
                            className="ma-field__input"
                            style={{ color: "#000000", padding: "8px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                        />
                    </div>

                    {/* Context / Info Description Area */}
                    <div className="ma-field" style={{ marginTop: "15px", display: "flex", flexDirection: "column", gap: "6px" }}>
                        <label htmlFor="description" className="ma-field__label" style={{ color: "#000000", fontWeight: "500", fontSize: "14px" }}>
                            Description
                        </label>
                        <textarea
                            id="description"
                            placeholder="Add a description for this file..."
                            value={description}
                            onChange={(e) => setDesc(e.target.value)}
                            rows={3}
                            className="ma-field__textarea"
                            style={{ color: "#000000", padding: "8px", borderRadius: "6px", border: "1px solid #cbd5e1", resize: "none" }}
                        />
                    </div>

                    {/* Footer Interactive Actions */}
                    <div className="ma-dialog-actions" style={{ marginTop: "20px", display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                        <button className="ma-btn-cancel" onClick={handleClose} style={{ padding: "8px 16px", background: "#f1f5f9", border: "none", borderRadius: "6px", cursor: "pointer", color: "#334155" }}>
                            Cancel
                        </button>
                        <button
                            onClick={handleSubmit}
                            className={mode === "media" ? "ma-submit-btn--media" : "ma-submit-btn--doc"}
                            style={{ padding: "8px 16px", background: mode === "media" ? "#2563eb" : "#16a34a", color: "#fff", border: "none", borderRadius: "6px", cursor: "pointer" }}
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
            <div className="ma-modal-content max-w-2xl" onClick={(e) => e.stopPropagation()} style={{ color: "#000000" }}>
                <div className="ma-modal-header">
                    <h2 className="ma-preview-title" style={{ color: "#000000", margin: 0, display: "flex", alignItems: "center", gap: "10px" }}>
                        <TypeIcon type={item.type} /> {item.name}
                    </h2>
                    <button className="ma-modal-close-btn" onClick={onClose}>&times;</button>
                </div>

                <div className="ma-preview-body" style={{ marginTop: "20px", maxHeight: "600px", overflowY: "auto" }}>
                    {/* Description Section - Prominent at top */}
                    {item.description && (
                        <div style={{ marginBottom: "20px", padding: "15px", background: "#e3f2fd", borderLeft: "4px solid #2563eb", borderRadius: "6px" }}>
                            <p style={{ color: "#1e40af", margin: "0 0 8px 0", fontSize: "14px", fontWeight: "600" }}>📝 Description</p>
                            <p style={{ color: "#1e293b", margin: 0, whiteSpace: "pre-wrap", lineHeight: "1.5" }}>{item.description}</p>
                        </div>
                    )}

                    {/* Media Preview */}
                    {item.type === "image" && (
                        <img src={fileUrl} alt={item.name || item.file_name} className="ma-preview-media" style={{ width: "100%", maxHeight: "350px", objectFit: "contain", borderRadius: "6px", background: "#f8fafc", marginBottom: "20px" }} />
                    )}
                    {item.type === "video" && (
                        <video src={fileUrl} controls className="ma-preview-media" style={{ width: "100%", maxHeight: "350px", borderRadius: "6px", background: "#f8fafc", marginBottom: "20px" }} />
                    )}

                    {/* Document Preview */}
                    {item.type === "document" && (
                        <>
                            {isPDF ? (
                                <div style={{ marginBottom: "20px" }}>
                                    <div style={{ padding: "30px", background: "linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)", borderRadius: "8px", border: "2px solid #fcd34d", marginBottom: "15px", textAlign: "center" }}>
                                        <div style={{ fontSize: "48px", marginBottom: "15px" }}>📕</div>
                                        <p style={{ color: "#92400e", margin: "0 0 8px 0", fontWeight: "600", fontSize: "16px" }}>PDF Document</p>
                                        <p style={{ color: "#92400e", margin: "0 0 15px 0", fontSize: "13px" }}>Download the PDF to view it in your preferred reader</p>
                                        <p style={{ color: "#92400e", margin: "0", fontSize: "12px" }}>
                                            📁 File: <strong>{item.name}</strong>
                                        </p>
                                        <p style={{ color: "#92400e", margin: "8px 0 0 0", fontSize: "12px" }}>
                                            💾 Size: <strong>{formatBytes(item.size)}</strong>
                                        </p>
                                    </div>
                                </div>
                            ) : isTXT ? (
                                loading ? (
                                    <div style={{ padding: "40px", textAlign: "center", background: "#f8fafc", borderRadius: "6px", marginBottom: "20px", color: "#000000" }}>
                                        Loading document content...
                                    </div>
                                ) : textContent ? (
                                    <div style={{ padding: "15px", background: "#f8fafc", borderRadius: "6px", border: "1px solid #cbd5e1", marginBottom: "20px", fontFamily: "monospace", fontSize: "12px", lineHeight: "1.6", maxHeight: "400px", overflowY: "auto", whiteSpace: "pre-wrap", wordBreak: "break-word", color: "#1e293b" }}>
                                        {textContent}
                                    </div>
                                ) : (
                                    <div style={{ padding: "40px", textAlign: "center", background: "#f8fafc", borderRadius: "6px", marginBottom: "20px" }}>
                                        <TypeIcon type={item.type} />
                                        <p style={{ color: "#000000", marginTop: 8, fontWeight: "500" }}>Could not load document content</p>
                                    </div>
                                )
                            ) : isWord ? (
                                <div style={{ marginBottom: "20px" }}>
                                    <div style={{ padding: "30px", background: "linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)", borderRadius: "8px", border: "2px solid #bfdbfe", marginBottom: "15px", textAlign: "center" }}>
                                        <div style={{ fontSize: "48px", marginBottom: "15px" }}>📄</div>
                                        <p style={{ color: "#1e40af", margin: "0 0 8px 0", fontWeight: "600", fontSize: "16px" }}>Word Document</p>
                                        <p style={{ color: "#0c4a6e", margin: "0 0 15px 0", fontSize: "13px" }}>This document needs to be opened in Microsoft Word or a compatible application</p>
                                        <p style={{ color: "#0c4a6e", margin: "0", fontSize: "12px" }}>
                                            📁 File: <strong>{item.name}</strong>
                                        </p>
                                        <p style={{ color: "#0c4a6e", margin: "8px 0 0 0", fontSize: "12px" }}>
                                            💾 Size: <strong>{formatBytes(item.size)}</strong>
                                        </p>
                                    </div>
                                </div>
                            ) : (
                                <div style={{ marginBottom: "20px" }}>
                                    <div style={{ padding: "30px", background: "linear-gradient(135deg, #f3e8ff 0%, #f0e7fe 100%)", borderRadius: "8px", border: "2px solid #ddd6fe", textAlign: "center" }}>
                                        <div style={{ fontSize: "48px", marginBottom: "15px" }}>📎</div>
                                        <p style={{ color: "#6d28d9", margin: "0 0 8px 0", fontWeight: "600", fontSize: "16px" }}>Document File</p>
                                        <p style={{ color: "#6d28d9", margin: "0 0 15px 0", fontSize: "13px" }}>Download to view this document</p>
                                        <p style={{ color: "#6d28d9", margin: "0", fontSize: "12px" }}>
                                            📁 File: <strong>{item.name}</strong>
                                        </p>
                                        <p style={{ color: "#6d28d9", margin: "8px 0 0 0", fontSize: "12px" }}>
                                            💾 Size: <strong>{formatBytes(item.size)}</strong>
                                        </p>
                                    </div>
                                </div>
                            )}
                            <a href={fileUrl} download={item.name || item.file_name} className="ma-preview-download" style={{ display: "inline-block", padding: "12px 24px", background: "#2563eb", color: "#fff", borderRadius: "6px", textDecoration: "none", marginBottom: "20px", fontWeight: "600", fontSize: "14px" }}>
                                📥 Download File
                            </a>
                        </>
                    )}

                    {item.type === "other" && (
                        <div className="ma-preview-nopreview" style={{ padding: "40px", textAlign: "center", background: "#f8fafc", borderRadius: "6px", marginBottom: "20px" }}>
                            <TypeIcon type={item.type} />
                            <p style={{ color: "#000000", marginTop: 8, fontWeight: "500" }}>Preview not available</p>
                            <a href={fileUrl} download={item.name || item.file_name} className="ma-preview-download" style={{ display: "inline-block", marginTop: "10px", padding: "8px 16px", background: "#2563eb", color: "#fff", borderRadius: "6px", textDecoration: "none" }}>
                                📥 Download File
                            </a>
                        </div>
                    )}

                    {/* Metadata Section */}
                    <div className="ma-preview-meta" style={{ color: "#000000", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", background: "#f1f5f9", padding: "15px", borderRadius: "6px" }}>
                        <div>
                            <p className="ma-preview-meta__key" style={{ color: "#64748b", margin: 0, fontSize: "12px" }}>Type</p>
                            <TypeBadge type={item.type} />
                        </div>
                        <div>
                            <p className="ma-preview-meta__key" style={{ color: "#64748b", margin: 0, fontSize: "12px" }}>Size</p>
                            <p className="ma-preview-meta__val" style={{ margin: "4px 0 0 0", fontWeight: "500" }}>{formatBytes(item.size)}</p>
                        </div>
                        <div>
                            <p className="ma-preview-meta__key" style={{ color: "#64748b", margin: 0, fontSize: "12px" }}>Category</p>
                            <p className="ma-preview-meta__val" style={{ margin: "4px 0 0 0", fontWeight: "500" }}>{item.category === 'media' ? '🎬 Media' : '📄 Document'}</p>
                        </div>
                        <div>
                            <p className="ma-preview-meta__key" style={{ color: "#64748b", margin: 0, fontSize: "12px" }}>Uploaded</p>
                            <p className="ma-preview-meta__val" style={{ margin: "4px 0 0 0", fontWeight: "500", fontSize: "12px" }}>{new Date(item.uploadedAt).toLocaleString()}</p>
                        </div>
                        {item.request && (
                            <div>
                                <p className="ma-preview-meta__key" style={{ color: "#64748b", margin: 0, fontSize: "12px" }}>From Request</p>
                                <p className="ma-preview-meta__val" style={{ margin: "4px 0 0 0", fontWeight: "500", color: "#2563eb" }}>Request #{item.request}</p>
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
        <div className="overview-container" style={{ color: "#000000" }}>
            {/* Main Work Content Structure */}
            <main className="dashboard-main ma-page" style={{ padding: '40px', overflowX: 'hidden', flex: 1 }}>

                {/* Top Control Header */}
                <div className="ma-header" style={{ display: "flex", justifyContent: "between", alignItems: "center", marginBottom: "20px" }}>
                    <div>
                        <h1 className="ma-header__title" style={{ color: "#000000", margin: 0 }}>MEDIA ARCHIVE</h1>
                        <p className="ma-header__subtitle" style={{ color: "#64748b", margin: "4px 0 0 0" }}>Upload and browse archived media and documents.</p>
                    </div>
                    <div className="ma-header__actions" style={{ display: "flex", gap: "10px" }}>
                        <button className="ma-btn-doc" onClick={() => setUploadDialog("document")} style={{ padding: "10px 16px", background: "#16a34a", color: "#fff", border: "none", borderRadius: "6px", cursor: "pointer" }}>
                            📄 Upload Document
                        </button>
                        <button className="ma-btn-media" onClick={() => setUploadDialog("media")} style={{ padding: "10px 16px", background: "#2563eb", color: "#fff", border: "none", borderRadius: "6px", cursor: "pointer" }}>
                            📤 Upload Media
                        </button>
                    </div>
                </div>

                {/* Native Filter Layout Controls */}
                <div className="ma-filters" style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginBottom: "20px" }}>
                    <div className="ma-search-wrap" style={{ position: "relative", flex: 1, minWidth: "200px" }}>
                        <input
                            className="ma-search-input"
                            placeholder="🔍 Search by name or description..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            style={{ color: "#000000", width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                        />
                    </div>

                    <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} style={{ padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1", background: "#fff", color: "#000" }}>
                        <option value="all">All Categories</option>
                        <option value="media">Media</option>
                        <option value="document">Documents</option>
                    </select>

                    <select value={filterSource} onChange={(e) => setFilterSource(e.target.value)} style={{ padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1", background: "#fff", color: "#000" }}>
                        <option value="all">All Sources</option>
                        <option value="standalone">Standalone Files</option>
                        <option value="request">Request Files</option>
                    </select>

                    <select value={filterType} onChange={(e) => setFilterType(e.target.value)} style={{ padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1", background: "#fff", color: "#000" }}>
                        <option value="all">All Types</option>
                        <option value="image">Images</option>
                        <option value="video">Videos</option>
                        <option value="document">Documents</option>
                        <option value="other">Other</option>
                    </select>

                    <select value={filterYear} onChange={(e) => setFilterYear(e.target.value)} style={{ padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1", background: "#fff", color: "#000" }}>
                        <option value="all">All Years</option>
                        {years.map((y) => <option key={y} value={y}>{y}</option>)}
                    </select>

                    {hasFilters && (
                        <button className="ma-btn-clear" onClick={clearFilters} style={{ padding: "8px 12px", background: "#ef4444", color: "#fff", border: "none", borderRadius: "6px", cursor: "pointer" }}>
                            Clear Filters
                        </button>
                    )}
                </div>

                {/* Files Outputs */}
                <div className="ma-content">
                    <div className="ma-content__header" style={{ display: "flex", justifyContent: "space-between", marginBottom: "15px" }}>
                        <div className="ma-content__label" style={{ color: "#000000", fontWeight: 'bold' }}>
                            📁 Archived Files
                        </div>
                        <span className="ma-content__count" style={{ color: "#000000" }}>{filtered.length} item(s)</span>
                    </div>

                    {filtered.length === 0 ? (
                        <div className="ma-empty" style={{ padding: "40px", textAlign: "center", background: "#f8fafc", borderRadius: "8px" }}>
                            <div className="ma-empty__icon-wrap" style={{ fontSize: 40, marginBottom: "10px" }}>📦</div>
                            <p className="ma-empty__title" style={{ color: "#000000", fontWeight: 600, margin: 0 }}>
                                {items.length === 0 ? "No files archived yet." : "No results match your filters."}
                            </p>
                            <p className="ma-empty__sub" style={{ color: "#64748b", margin: "4px 0 0 0" }}>
                                {items.length === 0 ? "Use the Upload buttons above to add files." : "Try adjusting your search filters."}
                            </p>
                        </div>
                    ) : (
                        <div className="ma-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "20px" }}>
                            {filtered.map((item) => (
                                <div key={item.id} className="ma-card" style={{ border: "1px solid #e2e8f0", borderRadius: "8px", overflow: "hidden", background: "#fff" }}>
                                    <div className="ma-card__thumb" style={{ height: "140px", background: "#f1f5f9", position: "relative" }}>
                                        {item.type === "image" ? (
                                            <img src={getMediaUrl(item)} alt={item.name || item.file_name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                                        ) : item.type === "video" ? (
                                            <video src={getMediaUrl(item)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                                        ) : (
                                            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: "#64748b" }}>
                                                <TypeIcon type={item.type} />
                                            </div>
                                        )}

                                        <div className="ma-card__overlay">
                                            <button className="ma-card__action-btn" onClick={() => setPreviewItem(item)} title="View">👁️</button>
                                            <button className="ma-card__action-btn" onClick={() => handleDelete(item.id)} title="Delete">🗑️</button>
                                        </div>

                                        <span className={`ma-card__cat-badge ma-card__cat-badge--${item.category}`} style={{ position: "absolute", top: "8px", left: "8px", padding: "2px 6px", borderRadius: "4px", fontSize: "11px", fontWeight: "bold", color: "#fff", background: item.category === "media" ? "#2563eb" : "#16a34a" }}>
                                            {item.category === "media" ? "Media" : "Doc"}
                                        </span>
                                    </div>

                                    <div className="ma-card__info" style={{ padding: "12px", color: "#000000" }}>
                                        <div className="ma-card__name-row" style={{ display: "flex", justifyContent: "space-between", alignItems: "start", gap: "4px" }}>
                                            <p className="ma-card__name" title={item.name || item.file_name} style={{ color: "#000000", fontWeight: 600, margin: 0, fontSize: "14px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1 }}>{item.name || item.file_name}</p>
                                        </div>
                                        {item.description && (
                                            <p className="ma-card__desc" style={{ color: "#64748b", fontSize: "12px", margin: "4px 0 0 0", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.description}</p>
                                        )}
                                        {item.request && (
                                            <p style={{ color: "#2563eb", fontSize: "11px", margin: "6px 0 0 0", fontWeight: "500", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>📋 Request #{item.request}</p>
                                        )}
                                        <div className="ma-card__meta" style={{ color: "#64748b", fontSize: "11px", marginTop: "8px" }}>
                                            <span>📅 {new Date(item.dateTime).toLocaleDateString()}</span>
                                        </div>
                                        <p className="ma-card__size" style={{ color: "#000000", fontWeight: '500', fontSize: "12px", margin: "4px 0 0 0" }}>{formatBytes(item.size)}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Requests Section */}
                <div style={{ marginTop: "40px" }}>
                    <h2 style={{ color: "#000000", margin: "0 0 15px 0", fontSize: "22px", fontWeight: "600" }}>📋 Requests</h2>
                    <p style={{ color: "#64748b", margin: "0 0 20px 0" }}>List of all requests in the system</p>

                    {requestsLoading ? (
                        <div style={{ padding: "40px", textAlign: "center", color: "#64748b" }}>Loading requests...</div>
                    ) : requests.length === 0 ? (
                        <div style={{ padding: "40px", textAlign: "center", background: "#f1f5f9", borderRadius: "6px", color: "#64748b" }}>
                            No requests found
                        </div>
                    ) : (
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "16px" }}>
                            {requests.map((req) => (
                                <div
                                    key={req.id}
                                    style={{
                                        padding: "16px",
                                        background: "#fff",
                                        border: "1px solid #cbd5e1",
                                        borderRadius: "8px",
                                        cursor: "pointer",
                                        transition: "all 0.2s",
                                        boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                                    }}
                                    onMouseEnter={(e) => {
                                        e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.15)";
                                        e.currentTarget.style.transform = "translateY(-2px)";
                                    }}
                                    onMouseLeave={(e) => {
                                        e.currentTarget.style.boxShadow = "0 1px 3px rgba(0,0,0,0.1)";
                                        e.currentTarget.style.transform = "translateY(0)";
                                    }}
                                >
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", marginBottom: "10px" }}>
                                        <h3 style={{ color: "#1e293b", margin: 0, fontSize: "16px", fontWeight: "600", flex: 1 }}>
                                            👤 {req.requester_name || `Request #${req.id}`}
                                        </h3>
                                        <span style={{
                                            padding: "4px 8px",
                                            borderRadius: "4px",
                                            fontSize: "11px",
                                            fontWeight: "600",
                                            background: req.status_display === "Completed" || req.status_display === "Approved" ? "#dcfce7" : req.status_display === "Pending" ? "#fef3c7" : "#fee2e2",
                                            color: req.status_display === "Completed" || req.status_display === "Approved" ? "#15803d" : req.status_display === "Pending" ? "#b45309" : "#991b1b",
                                        }}>
                                            {req.status_display || "unknown"}
                                        </span>
                                    </div>

                                    {req.request_type && (
                                        <p style={{ color: "#475569", margin: "0 0 8px 0", fontSize: "13px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                            🏷️ <strong>Type:</strong> {req.request_type}
                                        </p>
                                    )}

                                    {req.email && (
                                        <p style={{ color: "#64748b", margin: "0 0 8px 0", fontSize: "12px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                            📧 <strong>Email:</strong> {req.email || req.requester_email}
                                        </p>
                                    )}

                                    <div style={{ color: "#64748b", fontSize: "12px", marginTop: "10px", display: "flex", flexDirection: "column", gap: "4px" }}>
                                        {req.request_type && (
                                            <div>🏷️ <strong>Type:</strong> {req.request_type}</div>
                                        )}
                                        {req.submitted_at && (
                                            <div>📅 <strong>Created:</strong> {new Date(req.submitted_at).toLocaleDateString()}</div>
                                        )}
                                    </div>
                                    <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
                                        <button
                                            onClick={() => setSelectedRequest(req)}
                                            style={{
                                                flex: 1,
                                                padding: "8px",
                                                background: "#2563eb",
                                                color: "#fff",
                                                border: "none",
                                                borderRadius: "6px",
                                                cursor: "pointer",
                                                fontWeight: "600",
                                                fontSize: "12px",
                                                transition: "all 0.2s",
                                            }}
                                            onMouseEnter={(e) => e.currentTarget.style.background = "#1d4ed8"}
                                            onMouseLeave={(e) => e.currentTarget.style.background = "#2563eb"}
                                        >
                                            👁️ View Details
                                        </button>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleDeleteRequest(req.id || req.request_id);
                                            }}
                                            style={{
                                                flex: 0.4,
                                                padding: "8px",
                                                background: "#ef4444",
                                                color: "#fff",
                                                border: "none",
                                                borderRadius: "6px",
                                                cursor: "pointer",
                                                fontWeight: "600",
                                                fontSize: "12px",
                                                transition: "all 0.2s",
                                            }}
                                            onMouseEnter={(e) => e.currentTarget.style.background = "#dc2626"}
                                            onMouseLeave={(e) => e.currentTarget.style.background = "#ef4444"}
                                            title="Delete this request"
                                        >
                                            🗑️ Delete
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Announcements Section */}
                <div style={{ marginTop: "40px" }}>
                    <h2 style={{ color: "#000000", margin: "0 0 15px 0", fontSize: "22px", fontWeight: "600" }}>📢 Announcements</h2>
                    <p style={{ color: "#64748b", margin: "0 0 20px 0" }}>List of all announcements</p>

                    {announcementsLoading ? (
                        <div style={{ padding: "40px", textAlign: "center", color: "#64748b" }}>Loading announcements...</div>
                    ) : announcements.length === 0 ? (
                        <div style={{ padding: "40px", textAlign: "center", background: "#f1f5f9", borderRadius: "6px", color: "#64748b" }}>
                            No announcements found
                        </div>
                    ) : (
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "16px" }}>
                            {announcements.map((ann) => (
                                <div
                                    key={ann.announcement_id}
                                    style={{
                                        padding: "16px",
                                        background: "#fff",
                                        border: "1px solid #cbd5e1",
                                        borderRadius: "8px",
                                        cursor: "pointer",
                                        transition: "all 0.2s",
                                        boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                                    }}
                                    onMouseEnter={(e) => {
                                        e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.15)";
                                        e.currentTarget.style.transform = "translateY(-2px)";
                                    }}
                                    onMouseLeave={(e) => {
                                        e.currentTarget.style.boxShadow = "0 1px 3px rgba(0,0,0,0.1)";
                                        e.currentTarget.style.transform = "translateY(0)";
                                    }}
                                >
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", marginBottom: "10px" }}>
                                        <h3 style={{ color: "#1e293b", margin: 0, fontSize: "16px", fontWeight: "600", flex: 1 }}>
                                            {ann.title}
                                        </h3>
                                        <span style={{
                                            padding: "4px 8px",
                                            borderRadius: "4px",
                                            fontSize: "11px",
                                            fontWeight: "600",
                                            background: ann.pinned ? "#fbbf24" : "#e0e7ff",
                                            color: ann.pinned ? "#78350f" : "#3730a3",
                                        }}>
                                            {ann.pinned ? "📌 Pinned" : ann.category || "General"}
                                        </span>
                                    </div>

                                    {ann.category && (
                                        <p style={{ color: "#475569", margin: "0 0 8px 0", fontSize: "13px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                            🏷️ <strong>Category:</strong> {ann.category}
                                        </p>
                                    )}

                                    {ann.department && (
                                        <p style={{ color: "#64748b", margin: "0 0 8px 0", fontSize: "12px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                            🏢 <strong>Department:</strong> {ann.department}
                                        </p>
                                    )}

                                    <div style={{ color: "#64748b", fontSize: "12px", marginTop: "10px", display: "flex", flexDirection: "column", gap: "4px" }}>
                                        {ann.category && (
                                            <div>🏷️ <strong>Category:</strong> {ann.category}</div>
                                        )}
                                        {ann.created_at && (
                                            <div>📅 <strong>Published:</strong> {new Date(ann.created_at).toLocaleDateString()}</div>
                                        )}
                                        {ann.attachments && ann.attachments.length > 0 && (
                                            <div>📎 <strong>Files:</strong> {ann.attachments.length} attachment(s)</div>
                                        )}
                                    </div>
                                    
                                    <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
                                        <button
                                            onClick={() => setSelectedAnnouncement(ann)}
                                            style={{
                                                flex: 1,
                                                padding: "8px",
                                                background: "#2563eb",
                                                color: "#fff",
                                                border: "none",
                                                borderRadius: "6px",
                                                cursor: "pointer",
                                                fontWeight: "600",
                                                fontSize: "12px",
                                                transition: "all 0.2s",
                                            }}
                                            onMouseEnter={(e) => e.currentTarget.style.background = "#1d4ed8"}
                                            onMouseLeave={(e) => e.currentTarget.style.background = "#2563eb"}
                                        >
                                            👁️ View Details
                                        </button>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleDeleteAnnouncement(ann.announcement_id);
                                            }}
                                            style={{
                                                flex: 0.4,
                                                padding: "8px",
                                                background: "#ef4444",
                                                color: "#fff",
                                                border: "none",
                                                borderRadius: "6px",
                                                cursor: "pointer",
                                                fontWeight: "600",
                                                fontSize: "12px",
                                                transition: "all 0.2s",
                                            }}
                                            onMouseEnter={(e) => e.currentTarget.style.background = "#dc2626"}
                                            onMouseLeave={(e) => e.currentTarget.style.background = "#ef4444"}
                                            title="Delete this announcement"
                                        >
                                            🗑️ Delete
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
                <div className="ma-modal-overlay" onClick={() => setSelectedAnnouncement(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}>
                    <div className="ma-modal-content max-w-3xl" onClick={(e) => e.stopPropagation()} style={{ color: "#000000", background: "#fff", borderRadius: "8px", maxWidth: "700px", maxHeight: "80vh", overflowY: "auto" }}>
                        <div className="ma-modal-header" style={{ padding: "20px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "start" }}>
                            <div>
                                <h2 style={{ color: "#1e293b", margin: 0, fontSize: "20px", fontWeight: "600" }}>{selectedAnnouncement.title}</h2>
                                <p style={{ color: "#64748b", margin: "8px 0 0 0", fontSize: "14px" }}>{selectedAnnouncement.category && `${selectedAnnouncement.category} - ${selectedAnnouncement.department || "N/A"}`}</p>
                            </div>
                            <button className="ma-modal-close-btn" onClick={() => setSelectedAnnouncement(null)} style={{ background: "none", border: "none", fontSize: "24px", cursor: "pointer", color: "#64748b", padding: 0 }}>&times;</button>
                        </div>

                        <div className="ma-modal-body" style={{ padding: "20px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
                            <div>
                                <h3 style={{ color: "#475569", margin: "0 0 12px 0", fontSize: "14px", fontWeight: "600" }}>📋 Category</h3>
                                <div style={{ background: "#f8fafc", padding: "12px", borderRadius: "6px" }}>
                                    <p style={{ color: "#1e293b", margin: 0, fontSize: "14px" }}>{selectedAnnouncement.category || "N/A"}</p>
                                </div>
                            </div>

                            <div>
                                <h3 style={{ color: "#475569", margin: "0 0 12px 0", fontSize: "14px", fontWeight: "600" }}>📍 Department</h3>
                                <div style={{ background: "#f8fafc", padding: "12px", borderRadius: "6px" }}>
                                    <p style={{ color: "#1e293b", margin: 0, fontSize: "14px" }}>{selectedAnnouncement.department || "N/A"}</p>
                                </div>
                            </div>

                            <div>
                                <h3 style={{ color: "#475569", margin: "0 0 12px 0", fontSize: "14px", fontWeight: "600" }}>📅 Published</h3>
                                <div style={{ background: "#f8fafc", padding: "12px", borderRadius: "6px" }}>
                                    <p style={{ color: "#1e293b", margin: 0, fontSize: "14px" }}>{selectedAnnouncement.created_at ? new Date(selectedAnnouncement.created_at).toLocaleString() : "N/A"}</p>
                                </div>
                            </div>

                            <div>
                                <h3 style={{ color: "#475569", margin: "0 0 12px 0", fontSize: "14px", fontWeight: "600" }}>📌 Status</h3>
                                <div style={{ background: "#f8fafc", padding: "12px", borderRadius: "6px" }}>
                                    <span style={{
                                        display: "inline-block",
                                        padding: "6px 12px",
                                        borderRadius: "4px",
                                        fontSize: "12px",
                                        fontWeight: "600",
                                        background: selectedAnnouncement.pinned ? "#fbbf24" : "#e0e7ff",
                                        color: selectedAnnouncement.pinned ? "#78350f" : "#3730a3",
                                    }}>
                                        {selectedAnnouncement.pinned ? "📌 Pinned" : "Regular"}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div style={{ padding: "20px", borderTop: "1px solid #e2e8f0" }}>
                            <h3 style={{ color: "#475569", margin: "0 0 12px 0", fontSize: "14px", fontWeight: "600" }}>📝 Content</h3>
                            <div style={{ background: "#f8fafc", padding: "12px", borderRadius: "6px", color: "#1e293b", lineHeight: "1.6", whiteSpace: "pre-wrap", wordBreak: "break-word", maxHeight: "300px", overflowY: "auto" }}>
                                {selectedAnnouncement.body}
                            </div>
                        </div>

                        {selectedAnnouncement.attachments && selectedAnnouncement.attachments.length > 0 && (
                            <div style={{ padding: "20px", borderTop: "1px solid #e2e8f0" }}>
                                <h3 style={{ color: "#475569", margin: "0 0 12px 0", fontSize: "14px", fontWeight: "600" }}>📎 Attachments ({selectedAnnouncement.attachments.length})</h3>
                                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "12px" }}>
                                    {selectedAnnouncement.attachments.map((att) => {
                                        const isImage = att.name && /\.(jpg|jpeg|png|gif|webp|bmp)$/i.test(att.name);
                                        
                                        return isImage ? (
                                            <div key={att.attachment_id} style={{ overflow: "hidden", borderRadius: "6px", border: "1px solid #e2e8f0", background: "#f8fafc" }}>
                                                <img
                                                    src={att.url}
                                                    alt={att.name || `Attachment ${att.attachment_id}`}
                                                    style={{
                                                        width: "100%",
                                                        height: "200px",
                                                        objectFit: "cover",
                                                        display: "block",
                                                    }}
                                                />
                                                <div style={{ padding: "8px", textAlign: "center", borderTop: "1px solid #e2e8f0" }}>
                                                    <a
                                                        href={att.url}
                                                        download
                                                        style={{
                                                            color: "#2563eb",
                                                            fontSize: "11px",
                                                            fontWeight: "600",
                                                            textDecoration: "none",
                                                            cursor: "pointer",
                                                        }}
                                                    >
                                                        📥 Download
                                                    </a>
                                                </div>
                                            </div>
                                        ) : (
                                            <a
                                                key={att.attachment_id}
                                                href={att.url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                style={{
                                                    padding: "10px",
                                                    background: "#2563eb",
                                                    color: "#fff",
                                                    borderRadius: "6px",
                                                    textDecoration: "none",
                                                    fontSize: "12px",
                                                    fontWeight: "600",
                                                    textAlign: "center",
                                                    transition: "all 0.2s",
                                                    display: "flex",
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                    minHeight: "44px",
                                                    overflow: "hidden",
                                                    textOverflow: "ellipsis",
                                                    whiteSpace: "nowrap",
                                                }}
                                                onMouseEnter={(e) => e.currentTarget.style.background = "#1d4ed8"}
                                                onMouseLeave={(e) => e.currentTarget.style.background = "#2563eb"}
                                            >
                                                📥 {att.name || `File ${att.attachment_id}`}
                                            </a>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        <div style={{ padding: "20px", borderTop: "1px solid #e2e8f0", display: "flex", justifyContent: "flex-end", gap: "8px" }}>
                            <button
                                onClick={() => setSelectedAnnouncement(null)}
                                style={{
                                    padding: "8px 16px",
                                    background: "#f1f5f9",
                                    color: "#334155",
                                    border: "none",
                                    borderRadius: "6px",
                                    cursor: "pointer",
                                    fontWeight: "600",
                                    fontSize: "13px",
                                    transition: "all 0.2s",
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.background = "#e2e8f0"}
                                onMouseLeave={(e) => e.currentTarget.style.background = "#f1f5f9"}
                            >
                                Close
                            </button>
                            <button
                                onClick={() => {
                                    handleDeleteAnnouncement(selectedAnnouncement.announcement_id);
                                }}
                                style={{
                                    padding: "8px 16px",
                                    background: "#ef4444",
                                    color: "#fff",
                                    border: "none",
                                    borderRadius: "6px",
                                    cursor: "pointer",
                                    fontWeight: "600",
                                    fontSize: "13px",
                                    transition: "all 0.2s",
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.background = "#dc2626"}
                                onMouseLeave={(e) => e.currentTarget.style.background = "#ef4444"}
                            >
                                🗑️ Delete Announcement
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Request Details Modal */}
            {selectedRequest && (
                <div className="ma-modal-overlay" onClick={() => setSelectedRequest(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}>
                    <div className="ma-modal-content max-w-3xl" onClick={(e) => e.stopPropagation()} style={{ color: "#000000", background: "#fff", borderRadius: "8px", maxWidth: "700px", maxHeight: "80vh", overflowY: "auto" }}>
                        <div className="ma-modal-header" style={{ padding: "20px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "start" }}>
                            <div>
                                <h2 style={{ color: "#1e293b", margin: "0 0 8px 0", fontSize: "16px", fontWeight: "600" }}>Request Details</h2>
                                <p style={{ color: "#64748b", margin: 0, fontSize: "14px" }}>{selectedRequest.request_type && `Request - ${selectedRequest.request_type}`}</p>
                            </div>
                            <button className="ma-modal-close-btn" onClick={() => setSelectedRequest(null)} style={{ background: "none", border: "none", fontSize: "24px", cursor: "pointer", color: "#64748b", padding: 0 }}>&times;</button>
                        </div>

                        <div className="ma-preview-body" style={{ padding: "20px" }}>
                            {/* Top Section - Two Columns */}
                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "30px", marginBottom: "30px" }}>
                                {/* Left Column */}
                                <div>
                                    <div style={{ marginBottom: "20px" }}>
                                        <p style={{ color: "#64748b", margin: "0 0 4px 0", fontSize: "12px", fontWeight: "600" }}>Requester</p>
                                        <p style={{ color: "#1e293b", margin: 0, fontSize: "16px", fontWeight: "600" }}>{selectedRequest.requester_name || "N/A"}</p>
                                    </div>

                                    {selectedRequest.requester_barangay_display && (
                                        <div style={{ marginBottom: "20px" }}>
                                            <p style={{ color: "#64748b", margin: "0 0 4px 0", fontSize: "12px", fontWeight: "600" }}>Barangay / Location</p>
                                            <p style={{ color: "#1e293b", margin: 0, fontSize: "14px" }}>{selectedRequest.requester_barangay_display}</p>
                                        </div>
                                    )}

                                    {selectedRequest.submitted_at && (
                                        <div>
                                            <p style={{ color: "#64748b", margin: "0 0 4px 0", fontSize: "12px", fontWeight: "600" }}>Submitted</p>
                                            <p style={{ color: "#1e293b", margin: 0, fontSize: "14px" }}>{new Date(selectedRequest.submitted_at).toLocaleString()}</p>
                                        </div>
                                    )}
                                </div>

                                {/* Right Column */}
                                <div>
                                    <div style={{ marginBottom: "20px" }}>
                                        <p style={{ color: "#64748b", margin: "0 0 4px 0", fontSize: "12px", fontWeight: "600" }}>Status</p>
                                        <span style={{
                                            display: "inline-block",
                                            padding: "6px 12px",
                                            borderRadius: "4px",
                                            fontSize: "13px",
                                            fontWeight: "600",
                                            background: selectedRequest.status_display === "Completed" || selectedRequest.status_display === "Approved" ? "#dcfce7" : selectedRequest.status_display === "Pending" ? "#fef3c7" : "#fee2e2",
                                            color: selectedRequest.status_display === "Completed" || selectedRequest.status_display === "Approved" ? "#15803d" : selectedRequest.status_display === "Pending" ? "#b45309" : "#991b1b",
                                        }}>
                                            {selectedRequest.status_display || "unknown"}
                                        </span>
                                    </div>

                                    {selectedRequest.request_type && (
                                        <div style={{ marginBottom: "20px" }}>
                                            <p style={{ color: "#64748b", margin: "0 0 4px 0", fontSize: "12px", fontWeight: "600" }}>Type</p>
                                            <p style={{ color: "#1e293b", margin: 0, fontSize: "14px" }}>{selectedRequest.request_type}</p>
                                        </div>
                                    )}

                                    {selectedRequest.updated_at && (
                                        <div>
                                            <p style={{ color: "#64748b", margin: "0 0 4px 0", fontSize: "12px", fontWeight: "600" }}>Last Updated</p>
                                            <p style={{ color: "#1e293b", margin: 0, fontSize: "14px" }}>{new Date(selectedRequest.updated_at).toLocaleString()}</p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Details Section */}
                            {(selectedRequest.details || selectedRequest.requester_email) && (
                                <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: "20px" }}>
                                    <h3 style={{ color: "#1e293b", margin: "0 0 15px 0", fontSize: "14px", fontWeight: "600" }}>Details</h3>

                                    {selectedRequest.details && (
                                        <div style={{ marginBottom: "12px" }}>
                                            <p style={{ color: "#1e293b", margin: "0 0 8px 0", fontSize: "12px", fontWeight: "600", color: "#64748b" }}>Request Details:</p>
                                            <p style={{ color: "#1e293b", margin: 0, fontSize: "13px", lineHeight: "1.5", whiteSpace: "pre-wrap" }}>{selectedRequest.details}</p>
                                        </div>
                                    )}

                                    {selectedRequest.requester_email && (
                                        <div style={{ marginTop: "15px" }}>
                                            <p style={{ color: "#64748b", margin: "0 0 4px 0", fontSize: "12px", fontWeight: "600" }}>📧 Email</p>
                                            <p style={{ color: "#1e293b", margin: 0, fontSize: "13px", wordBreak: "break-all" }}>{selectedRequest.requester_email}</p>
                                        </div>
                                    )}

                                    {selectedRequest.result_link && (
                                        <div style={{ marginTop: "15px" }}>
                                            <p style={{ color: "#64748b", margin: "0 0 4px 0", fontSize: "12px", fontWeight: "600" }}>📎 Result Link</p>
                                            <a href={selectedRequest.result_link} target="_blank" rel="noopener noreferrer" style={{ color: "#2563eb", textDecoration: "none", wordBreak: "break-all" }}>
                                                {selectedRequest.result_link}
                                            </a>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Attached Media/Files Section */}
                            <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: "20px", marginTop: "20px" }}>
                                <h3 style={{ color: "#1e293b", margin: "0 0 15px 0", fontSize: "14px", fontWeight: "600" }}>📎 Attached Files ({(selectedRequest.attachments || []).length})</h3>

                                {(selectedRequest.attachments || []).length === 0 ? (
                                    <div style={{ padding: "20px", textAlign: "center", background: "#f1f5f9", borderRadius: "6px", color: "#64748b" }}>
                                        No attachments submitted with this request
                                    </div>
                                ) : (
                                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))", gap: "12px" }}>
                                        {selectedRequest.attachments.map((attachment) => {
                                            const fileName = (attachment.file_name || '').toLowerCase();
                                            const isImage = fileName.match(/\.(jpg|jpeg|png|gif|webp|bmp|svg)$/);
                                            const isVideo = fileName.match(/\.(mp4|avi|mov|mkv|webm|flv|wmv)$/);

                                            return (
                                                <div
                                                    key={attachment.attachment_id}
                                                    style={{
                                                        border: "1px solid #cbd5e1",
                                                        borderRadius: "6px",
                                                        overflow: "hidden",
                                                        background: "#f8fafc",
                                                        cursor: "pointer",
                                                        transition: "all 0.2s",
                                                    }}
                                                    onMouseEnter={(e) => {
                                                        e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.1)";
                                                        e.currentTarget.style.transform = "translateY(-2px)";
                                                    }}
                                                    onMouseLeave={(e) => {
                                                        e.currentTarget.style.boxShadow = "none";
                                                        e.currentTarget.style.transform = "translateY(0)";
                                                    }}
                                                >
                                                    {/* Thumbnail */}
                                                    <div style={{ height: "100px", background: "#f1f5f9", position: "relative", overflow: "hidden" }}>
                                                        {isImage ? (
                                                            <img src={attachment.file_url} alt={attachment.file_name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                                                        ) : isVideo ? (
                                                            <video src={attachment.file_url} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                                                        ) : (
                                                            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: "#64748b" }}>
                                                                <TypeIcon type="document" />
                                                            </div>
                                                        )}
                                                    </div>
                                                    {/* Info */}
                                                    <div style={{ padding: "8px", borderTop: "1px solid #e2e8f0" }}>
                                                        <p style={{ color: "#1e293b", margin: 0, fontSize: "11px", fontWeight: "600", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={attachment.file_name}>
                                                            {attachment.file_name}
                                                        </p>
                                                        <p style={{ color: "#64748b", margin: "2px 0 0 0", fontSize: "10px" }}>
                                                            {new Date(attachment.uploaded_at).toLocaleDateString()}
                                                        </p>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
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