import React from 'react';
import {
    LayoutDashboard, ListChecks, BarChart2, FileText,
    Folder, ShieldCheck, Megaphone, BookOpen, Image, LogOut
} from 'lucide-react';
import './AdminSidebar.css';

const ICON_MAP = {
    overview: LayoutDashboard,
    manage: ListChecks,
    analytics: BarChart2,
    reports: FileText,
    mediaArchive: Folder,
    gallery: Image,
    logs: ShieldCheck,
    announcements: Megaphone,
};

export default function Sidebar({ sectionCards = [], activeSection, setActiveSection, username = 'Admin', handleLogout }) {
    return (
        <aside className="sidebar">
            <div className="sidebar__brand">
                <div className="sidebar__logo">
                    <BookOpen size={18} strokeWidth={2.5} />
                </div>
                <div>
                    <div className="sidebar__app-name">Archive Pio</div>
                    <div className="sidebar__app-sub">Admin Dashboard</div>
                </div>
            </div>

            <nav className="sidebar__nav">
                {sectionCards.map(({ key, title }) => {
                    const Icon = ICON_MAP[key] || LayoutDashboard;
                    const isActive = activeSection === key;

                    return (
                        <button
                            key={key}
                            type="button"
                            onClick={() => setActiveSection(key)}
                            className={`sidebar__nav-item${isActive ? ' sidebar__nav-item--active' : ''}`}
                        >
                            <Icon size={16} strokeWidth={isActive ? 2.5 : 2} />
                            {title}
                            {isActive && <span className="sidebar__nav-dot" />}
                        </button>
                    );
                })}
            </nav>

            <div className="sidebar__footer">
                <div className="sidebar__user-label">Signed in as</div>
                <div className="sidebar__username">{username}</div>
                <button className="sidebar__logout" type="button" onClick={handleLogout}>
                    <LogOut size={16} strokeWidth={2} />
                    Log out
                </button>
            </div>
        </aside>
    );
}
