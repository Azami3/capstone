import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom'; // 👈 1. I-import ang useNavigate
import api from '../services/api';
import './Home.css';
import Footer from './Footer';
import home_img from '../assets/Home-img.png';
import home_video from '../assets/Gumaca Quezon Province Vol. 1(1080P_HD).mp4';
import pio from '../assets/munisipyo.jpg';
import municipal from '../assets/municipal.jpg';
import social_media from '../assets/image 32.png';
import radio_program from '../assets/image 38.png';
import printed_media from '../assets/image 34.png';

export default function Home() {
  const navigate = useNavigate(); // 👈 2. I-initialize ang navigate function
  const [latestAnnouncements, setLatestAnnouncements] = useState([]);

  // Fetch latest announcements from API
  useEffect(() => {
    const fetchLatestAnnouncements = async () => {
      try {
        const res = await api.get('/announcements/');
        const data = res.data.results || res.data || [];

        // Map API data to component format
        const formatted = data
          .slice(0, 4) // Show only first 4 latest announcements
          .map((a) => ({
            id: a.announcement_id || a.id,
            title: a.title,
            description: a.body.substring(0, 100) + (a.body.length > 100 ? '...' : ''),
            type: a.category,
            badgeClass: getBadgeClass(a.category),
            date: new Date(a.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }),
            author: a.department || "Office of the Mayor",
            image: a.attachments?.length ? a.attachments[0].url : null,
          }));

        setLatestAnnouncements(formatted);
      } catch (err) {
        console.error('Failed to fetch latest announcements:', err);
      }
    };

    fetchLatestAnnouncements();
  }, []);

  // Helper function to determine badge class based on category
  const getBadgeClass = (category) => {
    const classMap = {
      'Advisory': 'badge-advisory',
      'Event': 'badge-event',
      'General': 'badge-general',
      'Emergency': 'badge-emergency',
    };
    return classMap[category] || 'badge-general';
  };

  // Functions para sa paglipat ng page
  const handleNavigateToAbout = () => {
    navigate('/about');
  };

  const handleNavigateToAnnouncements = () => {
    navigate('/announcements');
  };

  // 👈 BAGONG FUNCTION: Para sa View More Services button papuntang Services Page
  const handleNavigateToServices = () => {
    navigate('/services');
  };

  // 👈 BAGONG FUNCTION: Para sa mga Open button ng bawat individual card
  const handleOpenForm = (path) => {
    navigate(path);
  };

  return (
    <div className="home">
      {/* HOME SECTION */}
      <div className="home-main">
        {/* LEFT IMAGE */}
        <div className="home-left">
          <img src={home_img} alt="Home" />
        </div>

        {/* RIGHT: Video content */}
        <div className="home-right">
          <video className="home-video" autoPlay muted loop playsInline>
            <source src={home_video} type="video/mp4" />
            Your browser does not support the video tag.
          </video>
        </div>
      </div>

      {/* PUBLIC INFO & MUNICIPAL PROFILE SECTION */}
      <div className="home-info-section">
        <div className="home-info-bg-section">
          <div className="container">
            {/* GUMACA PIO ROW */}
            <div className="info-row">
              <div className="info-text">
                <h1>Gumaca Public Information Office</h1>
                <p>Delivering timely and accessible public information through digital innovation and community engagement.</p>
              </div>
              <div className="info-image">
                <img src={pio} alt="Gumaca Public Information Office" />
              </div>
            </div>

            {/* MUNICIPAL PROFILE ROW */}
            <div className="info-row">
              <div className="info-text">
                <h1>Municipal Profile</h1>
                <p>"One of the oldest and most progressive municipalities in Quezon Province, serving as a center of trade, religion, and governance."</p>
              </div>
              <div className="info-image">
                <img src={municipal} alt="Gumaca Town Hall" />
              </div>
            </div>

            {/* STATS / INFO BOXES */}
            <div className="stats-container">
              <div className="stat-box">
                <span>Province</span>
                <strong>Quezon Province</strong>
              </div>
              <div className="stat-box">
                <span>Classification</span>
                <strong>1st Class Municipality</strong>
              </div>
              <div className="stat-box">
                <span>Barangays</span>
                <strong>59</strong>
              </div>
            </div>

            {/* LEARN MORE BUTTON */}
            <div className="learn-more-wrapper">
              <button className="learn-more-btn" onClick={handleNavigateToAbout}>
                Learn More
              </button>
            </div>
          </div>
        </div>

        {/* 🌟 LATEST ANNOUNCEMENTS SECTION 🌟 */}
        <div className="home-pinned-section">
          <hr className="services-divider" />
          <h2 className="pinned-section-title" onClick={handleNavigateToAnnouncements}>
            Latest Announcements
          </h2>

          {latestAnnouncements.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: '#64748b' }}>
              <p>No announcements yet.</p>
            </div>
          ) : (
            <>
              <div className="home-pinned-grid">
                {latestAnnouncements.map((ann) => (
                  <div key={ann.id} className="home-pinned-card">
                    <div className="home-pinned-card-image">
                      <img src={ann.image || home_img} alt={ann.title} />
                    </div>

                    <div className="home-pinned-card-content">
                      <div className="home-pinned-meta">
                        <span className={`home-pinned-badge ${ann.badgeClass}`}>{ann.type}</span>
                        <span className="home-pinned-date">📅 {ann.date} • {ann.author}</span>
                      </div>

                      <h3>{ann.title}</h3>
                      <p>{ann.description}</p>

                      <button className="home-pinned-readmore" onClick={handleNavigateToAnnouncements}>
                        Read more →
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* 👈 BAGONG BUTTON: SEE MORE ANNOUNCEMENTS */}
              <div className="see-more-ann-wrapper">
                <button className="see-more-ann-btn" onClick={handleNavigateToAnnouncements}>
                  See More Announcements
                </button>
              </div>
            </>
          )}
        </div>

        <div className="container">
          {/* REQUEST SERVICES SECTION */}
          <div className="request-services-section">
            <hr className="services-divider" />
            <h2 className="services-main-title">Request Services</h2>

            <div className="services-cards-grid">
              {/* Card 1 - Social Media */}
              <div className="service-card-item">
                <div className="service-card-top">
                  <img src={social_media} alt="Social Media" />
                </div>
                <div className="service-card-bottom">
                  <h3>Request for Social Media</h3>
                  {/* 👈 Idinagdag ang onClick papuntang /request/social-media */}
                  <button className="service-open-btn" onClick={() => handleOpenForm('/request/social-media')}>
                    Open
                  </button>
                </div>
              </div>

              {/* Card 2 - Radio Program */}
              <div className="service-card-item">
                <div className="service-card-top">
                  <img src={radio_program} alt="Radio Program" />
                </div>
                <div className="service-card-bottom">
                  <h3>Request Radio Program</h3>
                  {/* 👈 Idinagdag ang onClick papuntang /request/radio-program */}
                  <button className="service-open-btn" onClick={() => handleOpenForm('/request/radio-program')}>
                    Open
                  </button>
                </div>
              </div>

              {/* Card 3 - Printed Media */}
              <div className="service-card-item">
                <div className="service-card-top">
                  <img src={printed_media} alt="Printed Media" />
                </div>
                <div className="service-card-bottom">
                  <h3>Request for Printed Media</h3>
                  {/* 👈 Idinagdag ang onClick papuntang /request/printed-media */}
                  <button className="service-open-btn" onClick={() => handleOpenForm('/request/printed-media')}>
                    Open
                  </button>
                </div>
              </div>
            </div>

            {/* VIEW MORE SERVICES BUTTON */}
            <div className="view-more-wrapper">
              {/* 👈 Binago ang onClick mula handleNavigateToAbout patungong handleNavigateToServices */}
              <button className="view-more-btn" onClick={handleNavigateToServices}>
                View More Services
              </button>
            </div>
          </div>

        </div>
      </div>
      <Footer />
    </div>
  );
}