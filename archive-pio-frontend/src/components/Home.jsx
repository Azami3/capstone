import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import api from '../services/api';
import Footer from './Footer';
import './Home.css';

// I-adjust ang mga path depende sa totoong folder structure mo
import home_img from '../assets/Home-img.png';
import office from '../assets/munisipyo.jpg'
import heritage from '../assets/about_section/iki_ormoc_city-1920x.jpg'
import socialMediaImg from '../assets/services_section/socialmedia.jpg';
import printedMediaImg from '../assets/services_section/printedmedia.jpg';
import radioImg from '../assets/services_section/radioprogram.jpg';

const categoryMapping = {
  General: 'News',
  Event: 'Event',
  Advisory: 'Advisory',
  Emergency: 'Advisory',
};

const DEFAULT_ANNOUNCEMENTS = [
  {
    id: 1,
    title: 'Suspension of Classes on June 10, 2026',
    summary: 'In view of the inclement weather brought by Typhoon Aghon, the Local Government of Gumaca hereby announces the suspension of classes in all levels, both public and private.',
    category: 'Advisory',
    date: 'June 8, 2026',
    source: 'Office of the Mayor',
    pinned: true,
  },
  {
    id: 2,
    title: 'Araw ng Gumaca 2026 — Schedule of Activities',
    summary: 'Join us as we celebrate the rich history and culture of Gumaca. A week-long celebration featuring parades, fiestas, and cultural performances awaits every Gumaqueño.',
    category: 'Event',
    date: 'June 6, 2026',
    source: 'PIO Gumaca',
    pinned: true,
  },
];

const homeServices = [
  { id: 1, title: "Request for Social Media", image: socialMediaImg, path: "/request/social-media" },
  { id: 2, title: "Request Radio Program", image: radioImg, path: "/request/radio-program" },
  { id: 3, title: "Request for Printed Media", image: printedMediaImg, path: "/request/printed-media" },
];

export default function Home() {
  const navigate = useNavigate();
  const [announcements, setAnnouncements] = useState([]);
  const [loadingAnnouncements, setLoadingAnnouncements] = useState(true);

  const handleNavigateToAbout = () => {
    navigate('/about');
  };

  const handleNavigateToAnnouncements = () => {
    navigate('/announcements');
  };

  const handleNavigateToServices = () => {
    navigate('/services');
  };

  const handleOpenForm = (path) => {
    navigate(path);
  };

  useEffect(() => {
    const fetchAnnouncements = async () => {
      try {
        const res = await api.get('/announcements/?ordering=-pinned,-created_at');
        const data = Array.isArray(res.data?.results)
          ? res.data.results
          : Array.isArray(res.data)
            ? res.data
            : [];

        const formatted = data.map((a) => {
          const category = categoryMapping[a.category] || a.category || 'News';
          const badgeClass = category === 'Advisory' ? 'badge-advisory' : 'badge-event';

          return {
            id: a.announcement_id || a.id,
            title: a.title,
            summary: a.body?.substring(0, 150) + (a.body?.length > 150 ? '...' : ''),
            category,
            badgeClass,
            date: a.created_at
              ? new Date(a.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
              : '',
            source: a.department || 'Office of the Mayor',
            pinned: !!a.pinned,
            pinUntil: a.pin_until
              ? new Date(a.pin_until).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
              : null,
            image: a.attachments?.length ? a.attachments[0].url : null,
          };
        });

        setAnnouncements(formatted);
      } catch (err) {
        console.error('Failed to fetch home announcements:', err);
        setAnnouncements([]);
      } finally {
        setLoadingAnnouncements(false);
      }
    };

    fetchAnnouncements();
  }, []);

  const pinnedAnnouncements = announcements.filter((item) => item.pinned).slice(0, 2);
  const featuredAnnouncements = pinnedAnnouncements.length ? pinnedAnnouncements : announcements.slice(0, 2);

  return (
    <div className="home-page">

      {/* ==================== HERO SECTION ==================== */}
      <section className="hero-section">
        <div className="hero-bg-pattern"></div>
        <div className="hero-glow"></div>
        <div className="hero-container">
          <div className="hero-content">
            <div className="hero-location-badge">
              <svg width="14" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                <circle cx="12" cy="10" r="3"></circle>
              </svg>
              <span>Province of Quezon, Philippines</span>
            </div>
            <h1 className="hero-title">
              Welcome to <span className="hero-title-accent">Gumaca</span>
            </h1>
            <p className="hero-description">
              Isang makasaysayan at progresibong bayan na nagkakaisa sa ilalim ng tapat, mabilis, at maaasahang paglilingkod sa mamamayan.
            </p>
            <div className="hero-buttons">
              <a href="#services" className="btn-hero-primary">Our Services</a>
              <a href="#about" className="btn-hero-secondary">Learn More</a>
            </div>
            <div className="hero-stats">
              <div>
                <div className="hero-stat-label">Establishment</div>
                <div className="hero-stat-value">1582</div>
              </div>
              <div>
                <div className="hero-stat-label">Barangays</div>
                <div className="hero-stat-value">59</div>
              </div>
            </div>
          </div>
          <div className="hero-image-wrap">
            <div className="hero-image-inner">
              <div className="hero-image-glow"></div>
              <div className="hero-image-box">
                <img src={home_img} alt="Municipality of Gumaca" />
                <div className="hero-image-overlay"></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== PINNED ANNOUNCEMENTS SECTION ==================== */}
      <section className="home-pinned-section">
        <div className="section-container">
          <div className="section-eyebrow">
            <div className="eyebrow-line"></div>
            <span className="eyebrow-text">Featured Updates</span>
          </div>
          <h2 className="pinned-section-title" onClick={handleNavigateToAnnouncements}>
            ★ Pinned Announcements
          </h2>
          <div className="home-pinned-grid">
            {loadingAnnouncements ? (
              <div className="home-pinned-loading">Loading announcements...</div>
            ) : featuredAnnouncements.length > 0 ? (
              featuredAnnouncements.map((ann) => (
                <div key={ann.id} className="home-pinned-card">
                  <div className="home-pinned-card-image">
                    <img src={ann.image || home_img} alt={ann.title} />
                  </div>
                  <div className="home-pinned-card-content">
                    <div className="home-pinned-meta">
                      <span className={`home-pinned-badge ${ann.badgeClass || 'badge-advisory'}`}>{ann.category}</span>
                      <span className="home-pinned-date">📅 {ann.date} • {ann.source}</span>
                      {ann.pinUntil && (
                        <span className="home-pinned-expiry">• Expires {ann.pinUntil}</span>
                      )}
                    </div>
                    <h3>{ann.title}</h3>
                    <p>{ann.summary}</p>
                    <button className="home-pinned-readmore" onClick={handleNavigateToAnnouncements}>
                      Read more →
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="home-pinned-empty">
                <p>No announcements are available right now.</p>
                <p>Check back later for the latest updates from Gumaca PIO.</p>
              </div>
            )}
          </div>
          <div className="see-more-ann-wrapper">
            <button className="see-more-ann-btn" onClick={handleNavigateToAnnouncements}>
              See More Announcements
            </button>
          </div>
        </div>
      </section>

      {/* ==================== PIO SECTION ==================== */}
      <section className="pio-section">
        <div className="section-container">
          <div className="pio-grid">
            <div className="pio-left">
              <div className="section-eyebrow">
                <div className="eyebrow-line"></div>
                <span className="eyebrow-text">Public Information Office</span>
              </div>
              <h2 className="section-title">Connecting Gumaqueños to Transparency</h2>
              <p className="pio-desc">
                Ang Public Information Office (PIO) ay nakatuon sa mabilis, tumpak, at malinaw na paghahatid ng balita, anunsyo, at mga programang pambayan upang mapanatiling konektado at maayos ang bawat mamamayan ng Gumaca.
              </p>
            </div>
            <div className="pio-photo-wrap">
              <img src={office} className="pio-photo" alt="PIO Office" />
              <div className="pio-photo-badge">PIO Official Archive</div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== ABOUT SECTION ==================== */}
      <section id="about" className="about-section">
        <div className="section-container">
          <div className="about-grid">
            <div className="about-image-wrap">
              <div className="about-image-bg"></div>
              <div className="about-image-box">
                <img src={heritage} alt="Historical Gumaca Landmark" />
                <div className="about-image-overlay"></div>
              </div>
              <div className="about-float-card">
                <div className="about-float-year">440+</div>
                <div className="about-float-label">Years of Heritage</div>
                <div className="about-float-sub">Founded during the Spanish Era</div>
              </div>
            </div>
            <div className="about-content">
              <div className="section-eyebrow">
                <div className="eyebrow-line"></div>
                <span className="eyebrow-text">Kultura at Kasaysayan</span>
              </div>
              <h2 className="section-title">The Heritage Town of South Quezon</h2>
              <p className="about-quote">
                "Sa pag-unlad ng bayan, dala ang kultura at yamang pamana ng ating mga ninuno."
              </p>
              <p className="about-desc">
                Kilala ang Gumaca sa kanyang makulay na kasaysayan, mga lumang estruktura, at masaganang tradisyon tulad ng Baluarte at San Diego de Alcala Fortress. Patuloy kaming sumasabay sa makabagong panahon habang pinapahalagahan ang aming pinagmulan.
              </p>
              <div className="about-stats-grid">
                <div className="stat-card">
                  <div className="stat-card-label">Classification</div>
                  <div className="stat-card-value">1st Class Municipality</div>
                </div>
                <div className="stat-card">
                  <div className="stat-card-label">Patron Saint</div>
                  <div className="stat-card-value">San Diego de Alcala</div>
                </div>
                <div className="stat-card">
                  <div className="stat-card-label">Major Festival</div>
                  <div className="stat-card-value">Baluarte Festival</div>
                </div>
              </div>
              <button className="btn-learn-more" onClick={handleNavigateToAbout}>Read Full History</button>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== E-SERVICES PORTAL SECTION ==================== */}
      <section id="services" className="services-section">
        <div className="section-container">

          <div className="services-section-header">
            <div className="services-eyebrow">
              <div className="eyebrow-line"></div>
              <span className="eyebrow-text">E-Services Portal</span>
            </div>
            <h2 className="section-title">Online Government Services</h2>
            <p className="services-section-desc">
              Iwas pila, mabilis na transaksyon. I-access ang mga pangunahing serbisyo ng lokal na pamahalaan online. 
            </p>
          </div>

          <div className="home-services-grid">
            {homeServices.map((svc) => {
              return (
                <div
                  className="home-service-card"
                  key={svc.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleOpenForm(svc.path)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      handleOpenForm(svc.path);
                    }
                  }}
                >
                  <div className="home-card-image-wrap">
                    <img src={svc.image} alt={svc.title} className="home-card-service-image" />
                  </div>

                  <div className="home-card-body">
                    <p className="home-card-title">
                      {svc.title}
                    </p>

                    <button
                      type="button"
                      className="home-card-btn"
                      onClick={(event) => {
                        event.stopPropagation();
                        handleOpenForm(svc.path);
                      }}
                    >
                      Open
                      <ChevronRight size={11} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="view-more-wrapper">
            <button className="view-more-btn" onClick={handleNavigateToServices}>
              View More Services
            </button>
          </div>

        </div>
      </section>

      {/* ==================== FOOTER ==================== */}
      <Footer />

    </div>
  );
} 