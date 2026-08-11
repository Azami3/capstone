import {
  MapPin,
  Phone,
  Mail,
  Clock,
  ArrowLeft,
  ChevronRight,
  Globe,
  Siren,
  ShieldCheck,
  Flame,
  HeartPulse,
  Building2,
  Landmark,
  ExternalLink,
} from "lucide-react";
import Footer from './Footer';
import "./Services.css";
import "./Contact.css";

const hotlines = [
  { id: 1, dept: "PNP Gumaca Station", icon: ShieldCheck, numbers: ["317-7833", "0946-333-3911"] },
  { id: 2, dept: "Bureau of Fire Protection", icon: Flame, numbers: ["317-7844", "0917-123-4567"] },
  { id: 3, dept: "Rural Health Unit", icon: HeartPulse, numbers: ["317-7855", "0908-234-5678"] },
  { id: 4, dept: "Municipal Disaster Risk", icon: Siren, numbers: ["317-7866", "0919-345-6789"] },
  { id: 5, dept: "Municipal Hall", icon: Building2, numbers: ["317-7833", "0946-333-3911"] },
  { id: 6, dept: "DILG Gumaca", icon: Landmark, numbers: ["317-7877", "0932-456-7890"] },
];

export default function Contact() {
  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", background: "var(--pio-bg)" }}>

      {/* Hero Banner */}
      <section className="contact-hero">
        <div className="hero-content">
          <div className="hero-badge">
            <ChevronRight size={10} />
            Get in Touch
          </div>
          <h1 className="hero-title">
            Contact <span>Us</span>
          </h1>
          <p className="hero-subtitle">
            Get in touch with the Gumaca Public Information Office
          </p>
        </div>
      </section>

      {/* Main Content */}
      <main className="contact-main">
        <div className="contact-layout">

          {/* Left – Contact Info Cards */}
          <div className="contact-info-stack">

            <div className="contact-info-card">
              <div className="contact-info-icon">
                <MapPin size={20} />
              </div>
              <div className="contact-info-body">
                <div className="contact-info-label">Address</div>
                <div className="contact-info-value">
                  Municipal Hall, 39 M H Del Pilar,<br />Gumaca, Quezon
                </div>
              </div>
            </div>

            <div className="contact-info-card">
              <div className="contact-info-icon">
                <Phone size={20} />
              </div>
              <div className="contact-info-body">
                <div className="contact-info-label">Phone Numbers</div>
                <div className="contact-info-value">
                  <a href="tel:3177833">317-7833</a>
                  <a href="tel:09463333911">0946-333-3911</a>
                </div>
              </div>
            </div>

            <div className="contact-info-card">
              <div className="contact-info-icon">
                <Mail size={20} />
              </div>
              <div className="contact-info-body">
                <div className="contact-info-label">Email Address</div>
                <div className="contact-info-value">
                  <a href="mailto:helpdesk@gumaca.gov.ph">helpdesk@gumaca.gov.ph</a>
                </div>
              </div>
            </div>

            <div className="contact-info-card">
              <div className="contact-info-icon">
                <Clock size={20} />
              </div>
              <div className="contact-info-body">
                <div className="contact-info-label">Office Hours</div>
                <div className="contact-info-value">
                  Monday – Friday: 8am – 5pm
                </div>
                <div className="contact-info-note">Closed on weekends & holidays</div>
              </div>
            </div>

          </div>

          {/* Right – Map + Social */}
          <div className="contact-right-col">

            {/* Map Card */}
            <div className="contact-map-card">
              <div className="contact-map-header">
                <div className="contact-info-icon" style={{ width: 40, height: 40, borderRadius: 10 }}>
                  <MapPin size={18} />
                </div>
                <div>
                  <div className="contact-map-title">Find Us on the Map</div>
                  <div className="contact-map-sub">Municipal Hall, 39 M H Del Pilar, Gumaca, Quezon</div>
                </div>
                <a
                  href="https://www.google.com/maps/place/?q=place_id:ChIJfR6IHNuQojMR_v1lQMDeJdk"
                  target="_blank"
                  rel="noreferrer"
                  className="contact-map-link"
                >
                  <ExternalLink size={14} />
                  Open in Maps
                </a>
              </div>
              <div className="contact-map-frame">
                <iframe
                  title="Gumaca Municipal Hall Map"
                  src="https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d3873.3440786967735!2d122.0984355!3d13.921398!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x33a490db1c881e7d%3A0x2525de004065fdfe!2sMunicipal%20Hall%20of%20Gumaca!5e0!3m2!1sen!2sph!4v1718304300000!5m2!1sen!2sph"
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>

            {/* Social Media Card */}
            <div className="contact-social-card">
              <div className="contact-social-title">Connect With Us Online</div>
              <p className="contact-social-sub">Stay updated with official announcements and news from the Gumaca PIO.</p>
              <div className="contact-social-links">

                {/* Facebook Link */}
                <a href="https://www.facebook.com/WeLoveGumaca" target="_blank" rel="noreferrer" className="contact-social-item facebook">
                  <div className="social-icon-wrap"><Globe size={20} /></div>
                  <div className="social-text">
                    <span className="social-platform">Facebook</span>
                    <span className="social-handle">We Love Gumaca</span>
                  </div>
                  <ExternalLink size={13} className="social-arrow" />
                </a>

                {/* Official Website Link */}
                <a href="https://gumaca.gov.ph" target="_blank" rel="noreferrer" className="contact-social-item website">
                  <div className="social-icon-wrap"><Globe size={20} /></div>
                  <div className="social-text">
                    <span className="social-platform">Official Website</span>
                    <span className="social-handle">gumaca.gov.ph</span>
                  </div>
                  <ExternalLink size={13} className="social-arrow" />
                </a>
              </div>
            </div>

          </div>

        </div>
      </main>

      {/* Emergency Hotline Section */}
      <section className="contact-hotline-section">
        <div className="contact-hotline-inner">
          <div className="contact-hotline-header">
            <div className="contact-hotline-eyebrow">24/7 Emergency</div>
            <h2 className="contact-hotline-title">Emergency Hotlines</h2>
          </div>

          <div className="contact-hotline-grid">
            {hotlines.map((h) => {
              const Icon = h.icon;
              return (
                <div className="hotline-card" key={h.id}>
                  <div className="hotline-card-icon">
                    <Icon size={20} />
                  </div>
                  <div className="hotline-card-body">
                    <div className="hotline-card-dept">{h.dept}</div>
                    <div className="hotline-card-number">
                      {h.numbers.map((n) => (
                        <a href={`tel:${n.replace(/-/g, "")}`} key={n}>{n}</a>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="contact-back-wrap">
            <button className="contact-back-btn" onClick={() => window.history.back()}>
              <ArrowLeft size={15} />
              Back to Home
            </button>
          </div>
        </div>
      </section>

      <Footer />

    </div>
  );
} 