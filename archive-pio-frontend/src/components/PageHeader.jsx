import React from 'react';
import './PageHeader.css';

export default function PageHeader({ title, subtitle, backgroundImage }) {
    return (
        <header className="page-header" style={{ backgroundImage: `url(${backgroundImage})` }}>
            <div className="page-header-overlay">
                <div className="container page-header-content">
                    <div className="page-header-brand">
                        <div className="page-header-text">
                            <h2>{title}</h2>
                            <h4>{subtitle}</h4>
                        </div>
                    </div>
                </div>
            </div>
        </header>
    );
}
