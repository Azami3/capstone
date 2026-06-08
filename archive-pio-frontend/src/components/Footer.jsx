import React from 'react';
import './Footer.css';
import logo from '../assets/706495952_1674523543583972_4158161586278922422_n-Photoroom.png';
import fb from '../assets/fb-home.png';
import email from '../assets/email-home.png';
import phone from '../assets/phone-home.png';
import footerBg from '../assets/About_header_bg.png';

export default function Footer() {
    return (
        <footer className="page-footer" style={{ backgroundImage: `url(${footerBg})` }}>
            <div className="container footer-content">
                <div className="footer-logo">
                    <img src={logo} alt="Gumaca Logo" />
                    <div className="logo-text">
                        <h2>Municipality of Gumaca</h2>
                        <h4>Province of Quezon</h4>
                    </div>
                </div>
                <div className="footer-contacts">
                    <div className="info-item">
                        <img src={fb} alt="Facebook" />
                        <p>We love Gumaca</p>
                    </div>
                    <div className="info-item">
                        <img src={email} alt="Email" />
                        <p>gumaca@gmail.com</p>
                    </div>
                    <div className="info-item">
                        <img src={phone} alt="Phone" />
                        <p>09102312232</p>
                    </div>
                </div>
            </div>
        </footer>
    );
}
