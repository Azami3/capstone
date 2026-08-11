import React, { useState, useEffect } from "react";
import { NavLink } from "react-router-dom";
import header_about from '../assets/About_header_bg.png';
import logo from '../assets/706495952_1674523543583972_4158161586278922422_n-Photoroom.png';
import "./Navbar.css";

export default function Navbar({ onLoginOpen, onRegisterOpen, onLogout, userLoggedIn }) {
  const [time, setTime] = useState(new Date());
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 30);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const date = time.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const day = time.toLocaleDateString("en-US", { weekday: "long" });
  const currentTime = time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <>
      <div className="topbar">
        <div className="container topbar-container">
          <div className="topbar-left">
            Welcome to the Information of Gumaca, Quezon website.
          </div>
          <div className="topbar-right">
            {date} | {day} | {currentTime}
          </div>
        </div>
      </div>

      <nav className={`home-navbar${isScrolled ? " scrolled" : ""}`} style={{ backgroundImage: `url(${header_about})` }}>
        <div className="navbar-overlay">
          <div className="container navbar-content">
            <div className="navbar-logo-section">
              <img src={logo} alt="Logo" className="navbar-logo" />
              <div className="navbar-text">
                <h2>Municipality of Gumaca</h2>
                <h4>Province of Quezon</h4>
              </div>
            </div>
            <div className="navbar-menu">
              <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')}>
                Home
              </NavLink>
              <NavLink to="/about" className={({ isActive }) => (isActive ? 'active' : '')}>
                About
              </NavLink>
              <NavLink to="/announcements" className={({ isActive }) => (isActive ? 'active' : '')}>
                Announcements
              </NavLink>
              <NavLink to="/services" className={({ isActive }) => (isActive ? 'active' : '')}>
                Services
              </NavLink>
              <NavLink to="/contact" className={({ isActive }) => (isActive ? 'active' : '')}>
                Contact Us
              </NavLink>
              <div className="navbar-auth">
                {userLoggedIn ? (
                  <button onClick={onLogout} className="navbar-btn navbar-btn-gold">LOGOUT</button>
                ) : (
                  <>
                    <button onClick={onLoginOpen} className="navbar-btn navbar-btn-outline">LOGIN</button>
                    <button onClick={onRegisterOpen} className="navbar-btn navbar-btn-gold">REGISTER</button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </nav>
    </>
  );
}