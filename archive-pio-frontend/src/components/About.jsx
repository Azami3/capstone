import { CheckCircle2, ChevronRight, MapPin, Building2, LayoutGrid } from "lucide-react";
import Footer from './Footer';
import "./About.css";

import teamphoto from "../assets/about_section/694674091_1679844323104838_4565373359760705609_n.jpg";
import aerial from "../assets/municipal2.jpg";
import historical from "../assets/about_section/GumacaQuezon.jpg";
import lamon from "../assets/about_section/geogra.jpg";
import economy from "../assets/about_section/Department-of-Agrarian-Reform-DAR.jpg";
import government from "../assets/about_section/690624410_1401328755356551_561823440325145679_n.jpg";
import education from "../assets/about_section/OIP.webp";
import health from "../assets/about_section/hospital.webp";
import transportation from "../assets/about_section/Maharlika-Highway_NWP.webp";
import tourism from "../assets/about_section/maxresdefault.jpg";
import festivals from "../assets/about_section/700143879_1410253157797444_1504762364074111138_n.jpg";

// ─── DATA ────────────────────────────────────────────────────────────────────

const missionPoints = [
  "Delivering timely, accurate, and relevant information to the public through various communication platforms.",
  "Upholding transparency and accountability by providing clear and accessible government updates.",
  "Strengthening public trust and engagement through open dialogue and community-centered initiatives.",
  "Utilizing data-driven strategies to enhance governance and service delivery.",
  "Promoting a culture of responsible communication that fosters unity, inclusivity, and progress for all.",
];

const municipalStats = [
  { icon: MapPin, label: "Province", value: "Quezon Province" },
  { icon: Building2, label: "Classification", value: "1st Class Municipality" },
  { icon: LayoutGrid, label: "Barangays", value: "59" },
];

const townSections = [
  {
    title: "Historical Background",
    img: historical,
    text: [
      "Gumaca is one of the oldest towns in Quezon Province and was already a well-established community even before the arrival of the Spaniards. As early as the 14th century, it had its own barangay government led by rulers such as Lakan Bugtali and Lakan Gitingan.",
      "The town once covered territories that now belong to several municipalities including Atimonan, Plaridel, Lopez, Calauag, Alabat, Perez, Unisan, Pitogo, and Macalelon. In 1582, Franciscan friar Fray Diego de Oropesa introduced Christianity and declared St. Diego de Alcala as the patron saint. By 1686, Gumaca became a full-fledged town with its own civil government.",
    ],
  },
  {
    title: "Geographical Location",
    img: lamon,
    text: [
      "Gumaca is a coastal municipality located in the southeastern part of Quezon Province, Philippines. It lies along Lamon Bay and serves as an important transportation and commercial center in Southern Quezon.",
      "The municipality is strategically situated along the Maharlika Highway, connecting Quezon Province to the Bicol Region. Its landscape consists of coastal areas, plains, and upland regions near the Sierra Madre mountain range.",
    ],
  },
  {
    title: "Economy & Industry",
    img: economy,
    text: [
      "Gumaca is a first-class municipality recognized as the financial, commercial, and religious center of Southern Quezon. It hosts several banking institutions, financing companies, and over 600 registered business establishments.",
      "Major corporations maintain warehouses in the municipality to serve nearby towns. Industrial operations such as oil mills, wood industries, and food processing contribute to local economic growth.",
    ],
  },
  {
    title: "Government & Public Service",
    img: government,
    text: [
      "Gumaca is becoming a center for national and provincial government agencies. It hosts offices such as the Department of Agrarian Reform, Bureau of Internal Revenue, Philippine Coconut Authority, Social Security System, and DENR.",
      "The municipality is also home to the Regional Trial Court and the Department of Public Works and Highways, strengthening its role as an administrative center in the region.",
    ],
  },
  {
    title: "Education",
    img: education,
    text: [
      "Gumaca provides a wide range of educational services through public and private institutions. Colleges such as Eastern Quezon College, Mt. St. Aloysius College Seminary, and Holy Child Jesus College serve higher education needs.",
      "Several public and private high schools and elementary schools operate within the municipality, along with technical and vocational institutions such as Aceba Systems Technology Institute.",
    ],
  },
  {
    title: "Health Services",
    img: health,
    text: [
      "Healthcare services in Gumaca include a government district hospital, a private general hospital, and several medical, dental, and diagnostic clinics.",
      "The municipality is supported by pharmacies, pre-need service providers, and other healthcare facilities that ensure access to essential medical services for residents.",
    ],
  },
  {
    title: "Transportation & Communication",
    img: transportation,
    text: [
      "Gumaca is accessible through the Maharlika Highway and is served by multiple bus lines connecting it to Metro Manila, Bicol, and other regions. Rail services are also available through the Philippine National Railways.",
      "Communication services are supported by major telecommunications providers, ensuring connectivity through mobile networks, internet, cable services, and radio broadcasting.",
    ],
  },
  {
    title: "Tourism & Landmarks",
    img: tourism,
    text: [
      "Gumaca offers a variety of natural and historical attractions. Visitors can enjoy the scenic views of Lamon Bay, beach resorts, and the San Diego Park.",
      "Historical landmarks include the San Diego Fort, built during the Spanish period, and the centuries-old Gumaca Cathedral, known as one of the largest churches in the province.",
    ],
  },
  {
    title: "Festivals & Culture",
    img: festivals,
    text: [
      "Gumaca celebrates vibrant cultural and religious festivals, including the Araña at Baluarte Festival, which highlights local traditions and agricultural abundance.",
      "The town honors its patron saint, St. Diego de Alcala, every November 12. Other celebrations include the Peñafrancia festival and the Feast of San Isidro Labrador.",
    ],
  },
];

// ─── SUB-COMPONENTS ──────────────────────────────────────────────────────────

function SectionLabel({ children }) {
  return (
    <div className="about-section-label">
      <div className="section-divider" />
      <h2>{children}</h2>
      <div className="section-divider" />
    </div>
  );
}

function MissionCard() {
  return (
    <div className="about-mv-card">
      <div className="about-mv-card-header mission">
        <h3>Mission</h3>
      </div>
      <ul className="about-mission-list">
        {missionPoints.map((pt, i) => (
          <li key={i}>
            <CheckCircle2 size={16} className="about-mission-icon" />
            <span>{pt}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function VisionCard() {
  return (
    <div className="about-mv-card">
      <div className="about-mv-card-header vision">
        <h3>Vision</h3>
      </div>
      <div className="about-vision-body">
        <blockquote>
          "A dynamic and trusted government information hub committed to promoting transparency,
          accountability, and public engagement, ensuring that every Gumaqueño is well-informed,
          empowered, and actively involved in the progress of our community."
        </blockquote>
      </div>
    </div>
  );
}

function TownSection({ section, index }) {
  const isEven = index % 2 === 0;
  return (
    <div className={`about-town-item${isEven ? "" : " reverse"}`}>
      <div className="about-town-item-image">
        <img src={section.img} alt={section.title} />
      </div>
      <div className="about-town-item-text">
        <div className="about-town-item-title-row">
          <div className="about-town-item-accent-bar" />
          <h3>{section.title}</h3>
        </div>
        {section.text.map((para, i) => (
          <p key={i} className="about-town-item-para">{para}</p>
        ))}
      </div>
    </div>
  );
}

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────

export default function About() {
  return (
    <div className="about-page">

      {/* ── HERO ──────────────────────────────────────────────── */}
      <section className="contact-hero">
        <div className="hero-content">
          <div className="hero-badge">
            <ChevronRight size={10} />
            About the Public Information Office
          </div>
          <h1 className="hero-title">
            About <span>Gumaca</span>
          </h1>
          <p className="hero-subtitle">
            Learn about Gumaca&apos;s history, governance, culture, and the Public Information
            Office&apos;s commitment to transparency.
          </p>
        </div>
      </section>

      {/* ── PIO SECTION ───────────────────────────────────────── */}
      <section className="about-pio-section">
        <div className="about-pio-text">
          <p className="about-pio-label">Public Information Office</p>
          <h2 className="about-pio-heading">Gumaca Public Information Office</h2>
          <div className="about-pio-divider" />
          <blockquote className="about-pio-quote">
            &ldquo;Delivering timely and accessible public information through digital innovation
            and community engagement.&rdquo;
          </blockquote>
        </div>
        <div className="about-pio-image-wrap">
          <img
            src={teamphoto}
            alt="PIO Team"
          />
          <div className="about-pio-image-accent" />
        </div>
      </section>

      {/* ── MISSION & VISION ──────────────────────────────────── */}
      <section className="about-mv-section">
        <div className="about-mv-section-inner">
          <SectionLabel>Mission &amp; Vision</SectionLabel>
          <div className="about-mv-cards">
            <MissionCard />
            <VisionCard />
          </div>
        </div>
      </section>

      {/* ── MUNICIPAL PROFILE ─────────────────────────────────── */}
      <section className="about-municipal-section">
        <div className="about-municipal-top">
          <div className="about-municipal-text">
            <p className="about-pio-label">At a Glance</p>
            <h2 className="about-pio-heading">Municipal Profile</h2>
            <div className="about-pio-divider" />
            <blockquote className="about-pio-quote">
              &ldquo;One of the oldest and most progressive municipalities in Quezon Province,
              serving as a center of trade, religion, and governance.&rdquo;
            </blockquote>
          </div>
          <div className="about-municipal-image-wrap">
            <img
              src={aerial}
              alt="Aerial view of Gumaca"
            />
          </div>
        </div>

        {/* Stats */}
        <div className="about-stats-grid">
          {municipalStats.map(({ icon: Icon, label, value }) => (
            <div key={label} className="about-stat-card">
              <div className="about-stat-icon-wrap">
                <Icon size={18} />
              </div>
              <div>
                <div className="about-stat-label">{label}</div>
                <div className="about-stat-value">{value}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── TOWN PROFILE ──────────────────────────────────────── */}
      <section className="about-town-section">
        <div className="about-town-inner">
          <SectionLabel>Town Profile</SectionLabel>
          {townSections.map((section, i) => (
            <TownSection key={section.title} section={section} index={i} />
          ))}
        </div>
      </section>

      {/* ==================== FOOTER ==================== */}
      <Footer />

    </div>
  );
}
