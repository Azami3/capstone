import { useState, useMemo, useEffect } from "react";
import { ChevronRight } from "lucide-react";
import api from '../services/api';
import Footer from './Footer';
import "./Announcement.css";

/* ─────────────── Category Mapping ─────────────── */
const categoryMapping = {
    "General": "News",
    "Event": "Event",
    "Advisory": "Advisory",
    "Emergency": "Advisory",
};

/* ─────────────── Data ─────────────── */
const DEFAULT_ANNOUNCEMENTS = [
    {
        id: 1,
        category: "Advisory",
        date: "June 8, 2026",
        source: "Office of the Mayor",
        title: "Suspension of Classes on June 10, 2026",
        summary:
            "In view of the inclement weather brought by Typhoon Aghon, the Local Government of Gumaca hereby announces the suspension of classes in all levels, both public and private.",
        fullContent: `In view of the inclement weather brought by Typhoon Aghon, the Local Government Unit of Gumaca, Quezon hereby officially announces the SUSPENSION OF CLASSES in all levels — Kindergarten, Elementary, Junior High School, Senior High School, Tertiary, and Technical-Vocational institutions — both public and private on June 10, 2026 (Wednesday).

This precautionary measure is issued to ensure the safety and welfare of all students, faculty, and staff. Parents and guardians are advised to keep their children at home and avoid unnecessary travel during this period.

Work in government offices shall likewise be suspended. Employees rendering skeleton workforce and those in essential services are exempted.

The Local Disaster Risk Reduction and Management Office (LDRRMO) is continuously monitoring weather developments and will provide updates as necessary.

For more information, please contact the Public Information Office at (042) 315-XXXX or visit the official Facebook page of the LGU Gumaca.

Stay safe, Gumaqueños!`,
        image: "https://grazia-prod.oss-ap-southeast-1.aliyuncs.com/resources/uid_100079961/ann_typhoon_a9b0461e.png",
        pinned: true,
    },
    {
        id: 2,
        category: "Event",
        date: "June 6, 2026",
        source: "PIO Gumaca",
        title: "Araw ng Gumaca 2026 — Schedule of Activities",
        summary:
            "Join us as we celebrate the rich history and culture of Gumaca. A week-long celebration featuring parades, fiestas, and cultural performances awaits every Gumaqueño.",
        fullContent: `The Municipality of Gumaca proudly presents the ARAW NG GUMACA 2026 — a week-long celebration honoring the rich heritage, culture, and history of our beloved municipality!

SCHEDULE OF ACTIVITIES:

June 12 (Friday) — Founding Anniversary Parade & Float Competition
  • 7:00 AM — Gathering at Municipal Hall
  • 8:00 AM — Grand Parade along Quezon Avenue
  • 3:00 PM — Colorful Float Competition

June 13 (Saturday) — Cultural Night
  • 6:00 PM — Cultural Performances at Municipal Plaza
  • 8:00 PM — Live Band & Musical Showcase
  
June 14 (Sunday) — Thanksgiving Mass & Civic Program
  • 8:00 AM — Thanksgiving Mass at St. Joseph Parish Church
  • 10:00 AM — Civic Program at the Municipal Plaza

June 15 (Monday) — Sports Festival Opening
  • 7:00 AM — Opening Ceremony
  • 8:00 AM — Various Sports Events

June 18 (Thursday) — Grand Fiesta & Trade Fair
  • 9:00 AM — Trade Fair opens to the public
  • 7:00 PM — Grand Closing Ceremony & Fireworks Display

All events are open to the public. Join us and celebrate the Gumaqueño spirit!`,
        image: "https://grazia-prod.oss-ap-southeast-1.aliyuncs.com/resources/uid_100079961/ann_fiesta_f954f86c.png",
        pinned: true,
    },
    {
        id: 3,
        category: "News",
        date: "June 5, 2026",
        source: "MHO Gumaca",
        title: "Free Medical Mission at Barangay Bantad",
        summary:
            "The Municipal Health Office, in partnership with PIO, will conduct a free medical and dental mission. Bring a valid ID and barangay certificate.",
        fullContent: `The Municipal Health Office (MHO) of Gumaca, in partnership with the Public Information Office (PIO) and various volunteer medical professionals, will conduct a FREE MEDICAL AND DENTAL MISSION on June 18, 2026 at Barangay Bantad Multi-Purpose Hall.

SERVICES AVAILABLE:
  • General Consultation (Internal Medicine)
  • Dental Check-up and Tooth Extraction
  • Blood Pressure and Blood Sugar Monitoring
  • Free Medicines Distribution
  • Maternal and Child Health Services
  • Eye Examination

ELIGIBILITY: All residents of Gumaca are welcome, with priority given to senior citizens, persons with disability, pregnant women, and children below 5 years old.

REQUIREMENTS:
  • Valid Government-Issued ID
  • Barangay Certificate or Cedula

SCHEDULE:
  • Registration: 7:00 AM – 9:00 AM
  • Medical Mission Proper: 8:00 AM – 3:00 PM

Slots are limited! Early registration is encouraged. For inquiries, please call the Municipal Health Office at (042) 315-XXXX.

This service is FREE OF CHARGE. All participants are advised to bring food and water as waiting times may vary.`,
        image: "https://grazia-prod.oss-ap-southeast-1.aliyuncs.com/resources/uid_100079961/ann_medical_b2c9e5f5.png",
    },
    {
        id: 4,
        category: "Notice",
        date: "June 4, 2026",
        source: "Gumaca Water District",
        title: "Water Service Interruption — June 12, 2026",
        summary:
            "Please be informed of a scheduled water service interruption from 8:00 AM to 5:00 PM affecting Barangays Poblacion 1 to 9 due to pipeline maintenance.",
        fullContent: `The Gumaca Water District hereby informs all its valued consumers of a SCHEDULED WATER SERVICE INTERRUPTION on June 12, 2026 (Friday) from 8:00 AM to 5:00 PM.

AFFECTED AREAS:
  • Barangay Poblacion 1
  • Barangay Poblacion 2
  • Barangay Poblacion 3
  • Barangay Poblacion 4
  • Barangay Poblacion 5
  • Barangay Poblacion 6
  • Barangay Poblacion 7
  • Barangay Poblacion 8
  • Barangay Poblacion 9

REASON: The interruption is necessary to facilitate pipeline maintenance and replacement works along Quezon Avenue. This is part of the ongoing Infrastructure Improvement Program of the Gumaca Water District to improve water service quality and reliability.

DURATION: 8:00 AM – 5:00 PM (approximately 9 hours)

Water service is expected to resume by 5:00 PM on the same day. However, due to the nature of the works, there may be slight delays.

RECOMMENDATIONS FOR CONSUMERS:
  • Store sufficient water supply ahead of time
  • Hospitals, clinics, and establishments with critical water needs are advised to prepare accordingly
  • Avoid doing laundry and other water-intensive activities during the interruption period

We apologize for any inconvenience this may cause. The Gumaca Water District is committed to delivering better and more reliable water service to all Gumaqueños.

For concerns and inquiries, please contact our Customer Service Hotline: (042) 315-XXXX or visit our office at Quezon Avenue, Gumaca, Quezon.`,
        image: "https://grazia-prod.oss-ap-southeast-1.aliyuncs.com/resources/uid_100079961/ann_water_1abe1ff1.png",
    },
];

/* ─────────────── Badge ─────────────── */
const badgeClass = {
    Advisory: "ann-badge ann-badge-advisory",
    Event: "ann-badge ann-badge-event",
    News: "ann-badge ann-badge-news",
    Notice: "ann-badge ann-badge-notice",
};

/* ─────────────── Icons (inline SVG) ─────────────── */
const CalIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="14" height="14">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
);

const SearchIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="15" height="15">
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
);

const PinIcon = () => (
    <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
        <path d="M12 2L9.5 9H3l5.5 4-2 7L12 16l5.5 4-2-7L21 9h-6.5z" />
    </svg>
);

const ArrowIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" width="14" height="14">
        <line x1="5" y1="12" x2="19" y2="12" />
        <polyline points="12 5 19 12 12 19" />
    </svg>
);

const CloseIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" width="16" height="16">
        <line x1="18" y1="6" x2="6" y2="18" />
        <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
);

const InboxIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" width="48" height="48">
        <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
        <path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
    </svg>
);

/* ─────────────── Modal ─────────────── */
function AnnouncementModal({ item, onClose }) {
    return (
        <div className="ann-modal-overlay" onClick={onClose}>
            <div className="ann-modal" onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className="ann-modal-header">
                    <button className="ann-modal-close" onClick={onClose} aria-label="Close">
                        <CloseIcon />
                    </button>
                    <div className="ann-modal-meta">
                        <span className={badgeClass[item.category]}>{item.category}</span>
                        <CalIcon />
                        <span>{item.date}</span>
                        <span>•</span>
                        <span>{item.source}</span>
                        {item.pinUntil && (
                            <><span>•</span><span>Expires {item.pinUntil}</span></>
                        )}
                    </div>
                    <h2 className="ann-modal-title">{item.title}</h2>
                </div>

                {/* Cover Image */}
                {item.image && (
                    <div className="ann-modal-image-wrap">
                        <img src={item.image} alt={item.title} crossOrigin="anonymous" className="ann-modal-image" />
                    </div>
                )}

                {/* Body */}
                <div className="ann-modal-body">
                    {item.fullContent.split("\n\n").map((para, i) => (
                        <p key={i} style={{ whiteSpace: "pre-line" }}>{para}</p>
                    ))}
                </div>

                <div className="ann-modal-divider" />

                {/* Footer */}
                <div className="ann-modal-footer">
                    <button className="ann-btn-close" onClick={onClose}>
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}

/* ─────────────── Main Page ─────────────── */
export default function Announcements() {
    const [activeFilter, setActiveFilter] = useState("All");
    const [search, setSearch] = useState("");
    const [selected, setSelected] = useState(null);
    const [announcements, setAnnouncements] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchAnnouncements = async () => {
            try {
                const res = await api.get('/announcements/');
                const data = res.data.results || res.data || [];

                // Map API data to component format
                const formatted = data.map((a) => ({
                    id: a.announcement_id || a.id,
                    title: a.title,
                    summary: a.body.substring(0, 150) + (a.body.length > 150 ? '...' : ''),
                    fullContent: a.body,
                    category: categoryMapping[a.category] || a.category,
                    date: new Date(a.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
                    source: a.department || "Office of the Mayor",
                    image: a.attachments?.length ? a.attachments[0].url : null,
                    pinned: !!a.pinned,
                    pinUntil: a.pin_until ? new Date(a.pin_until).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : null,
                }));

                setAnnouncements(formatted);
            } catch (err) {
                console.error('Failed to fetch announcements:', err);
                // Fallback to default announcements
                setAnnouncements(DEFAULT_ANNOUNCEMENTS);
            } finally {
                setLoading(false);
            }
        };

        fetchAnnouncements();
    }, []);

    const filters = ["All", "News", "Advisory", "Event"];

    const pinned = announcements.filter((a) => a.pinned);

    const all = useMemo(() => {
        return announcements.filter((a) => {
            const matchCat = activeFilter === "All" || a.category === activeFilter;
            const matchSearch =
                search.trim() === "" ||
                a.title.toLowerCase().includes(search.toLowerCase()) ||
                a.summary.toLowerCase().includes(search.toLowerCase());
            return matchCat && matchSearch;
        });
    }, [activeFilter, search, announcements]);

    if (loading) {
        return (
            <div className="ann-page">
                <div className="ann-hero">
                    <div className="ann-hero-content">
                        <h1>Announcements</h1>
                        <p>Loading announcements...</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="ann-page">
            {/* Page Header */}
            <section className="contact-hero ann-contact-hero">
                <div className="hero-content">
                    <div className="hero-badge">
                        <ChevronRight size={10} />
                        Announcements
                    </div>
                    <h1 className="hero-title">
                        Official <span>Announcements</span>
                    </h1>
                    <p className="hero-subtitle">
                        Latest news, advisories, and notices from the Public Information Office.
                    </p>
                </div>
            </section>

            {/* Toolbar */}
            <div className="ann-toolbar">
                {filters.map((f) => (
                    <button
                        key={f}
                        className={`ann-filter-btn${activeFilter === f ? " active" : ""}`}
                        onClick={() => setActiveFilter(f)}
                    >
                        {f}
                    </button>
                ))}
                <div className="ann-search-wrap">
                    <SearchIcon />
                    <input
                        className="ann-search"
                        type="text"
                        placeholder="Search announcements..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
            </div>

            {/* Body */}
            <div className="ann-body">
                {/* Pinned — only show when filter is All and no search */}
                {activeFilter === "All" && search === "" && (
                    <section style={{ marginBottom: 36 }}>
                        <h2 className="ann-section-title">
                            <PinIcon />
                            Pinned
                        </h2>
                        <div className="ann-pinned-grid">
                            {pinned.map((item) => (
                                <div key={item.id} className="ann-card ann-card-pinned">
                                    {item.image && (
                                        <div className="ann-card-image-wrap">
                                            <img src={item.image} alt={item.title} crossOrigin="anonymous" className="ann-card-image" />
                                        </div>
                                    )}
                                    <div className="ann-card-meta">
                                        <span className={badgeClass[item.category]}>{item.category}</span>
                                        <CalIcon />
                                        <span>{item.date}</span>
                                        <span>•</span>
                                        <span>{item.source}</span>
                                        {item.pinUntil && (
                                            <><span>•</span><span>Expires {item.pinUntil}</span></>
                                        )}
                                    </div>
                                    <h3 className="ann-card-title">{item.title}</h3>
                                    <p className="ann-card-body">{item.summary}</p>
                                    <button className="ann-read-more" onClick={() => setSelected(item)}>
                                        Read more <ArrowIcon />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {/* All Announcements */}
                <section>
                    <h2 className="ann-section-title">
                        {activeFilter === "All" && search === ""
                            ? "All Announcements"
                            : activeFilter !== "All"
                                ? activeFilter
                                : "Search Results"}
                        <span className="ann-count-badge">{all.length}</span>
                    </h2>

                    {all.length === 0 ? (
                        <div className="ann-empty">
                            <div><InboxIcon /></div>
                            No announcements found.
                        </div>
                    ) : (
                        <div className="ann-list">
                            {all.map((item) => (
                                <div key={item.id} className="ann-list-card">
                                    <div className="ann-list-card-inner">
                                        {item.image && (
                                            <div className="ann-list-thumb-wrap">
                                                <img src={item.image} alt={item.title} crossOrigin="anonymous" className="ann-list-thumb" />
                                            </div>
                                        )}
                                        <div className="ann-list-card-content">
                                            <div className="ann-card-meta" style={{ marginBottom: 6 }}>
                                                <span className={badgeClass[item.category]}>{item.category}</span>
                                                <CalIcon />
                                                <span>{item.date}</span>
                                                <span>•</span>
                                                <span>{item.source}</span>
                                            </div>
                                            <h3 className="ann-card-title" style={{ marginBottom: 6 }}>{item.title}</h3>
                                            <p className="ann-card-body" style={{ marginBottom: 10 }}>{item.summary}</p>
                                            <button className="ann-read-more" onClick={() => setSelected(item)}>
                                                Read more <ArrowIcon />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>

            {/* Modal */}
            {selected && (
                <AnnouncementModal item={selected} onClose={() => setSelected(null)} />
            )}
            <Footer />
        </div>
    );
}