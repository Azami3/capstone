import React from 'react';
import './Footer.css';
import logo from '../assets/706495952_1674523543583972_4158161586278922422_n-Photoroom.png'

export default function Footer() {
    return (
        <footer className="page-footer">
            <div className="footer-inner">
                <div className="footer-col">
                    <div className="footer-brand-row">
                        <div className="footer-logo">
                            <img src={logo} alt="Municipality Logo" />
                        </div>
                        <div>
                            <div className="footer-brand-name">Municipality of Gumaca</div>
                            <div className="footer-brand-sub">Lungsod ng Karangalan</div>
                        </div>
                    </div>
                    <p className="footer-brand-desc">Opisyal na portal ng pamahalaang lokal ng Gumaca, Lalawigan ng Quezon.</p>
                </div>
                <div className="footer-col">
                    <h4>Quick Links</h4>
                    <ul className="footer-links">
                        <li><a href="/#about">About Our Town</a></li>
                        <li><a href="/#services">Online Services</a></li>
                    </ul>
                </div>
                <div className="footer-col">
                    <h4>Contact Info</h4>
                    <ul className="footer-contact-list">
                        <li className="footer-contact-item">📍 Municipal Hall, Gumaca, Quezon</li>
                        <li className="footer-contact-item">✉️ pio@gumaca.gov.ph</li>
                    </ul>
                </div>
            </div>
            <div className="footer-bottom">
                &copy; 2026 Municipality of Gumaca. Public Information Office. All Rights Reserved.
            </div>
        </footer>
    );
}
