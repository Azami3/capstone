import { useNavigate } from "react-router-dom";
import { ArrowLeft, ChevronRight } from "lucide-react";
import Footer from './Footer';

import socialMediaImg from '../assets/services_section/socialmedia.jpg';
import imageLayoutImg from '../assets/services_section/imagelayout.jpg';
import printedMediaImg from '../assets/services_section/printedmedia.jpg';
import photoCoverageImg from '../assets/services_section/photocoverage.jpg';
import videoCoverageImg from '../assets/services_section/videcoverage.jpg';
import videoEditingImg from '../assets/services_section/videoediting.jpg';
import radioImg from '../assets/services_section/radioprogram.jpg';
import livestreamImg from '../assets/services_section/videolivestream.jpg';
import complaintImg from '../assets/services_section/complain.jpg';

import "./Services.css";

const services = [
  { id: 1, title: "Request for Social Media", image: socialMediaImg, path: "/request/social-media" },
  { id: 2, title: "Request for Image Layout or Editing", image: imageLayoutImg, path: "/request/image-layout" },
  { id: 3, title: "Request for Printed Media", image: printedMediaImg, path: "/request/printed-media" },
  { id: 4, title: "Request Photo Coverage", image: photoCoverageImg, path: "/request/photo-coverage" },
  { id: 5, title: "Request Video Coverage", image: videoCoverageImg, path: "/request/video-coverage" },
  { id: 6, title: "Request Video Editing", image: videoEditingImg, path: "/request/video-editing" },
  { id: 7, title: "Request Radio Program", image: radioImg, path: "/request/radio-program" },
  { id: 8, title: "Request for Live Video Streaming", image: livestreamImg, path: "/request/streaming" },
  { id: 9, title: "Citizen Complaint", image: complaintImg, path: "/request/complaint" },
];

export default function Services({ userLoggedIn, onLoginOpen }) {
  const navigate = useNavigate();

  const handleNavigateTo = (path) => {
    if (!path) return;

    if (!userLoggedIn) {
      onLoginOpen?.();
      return;
    }

    navigate(path);
  };

  return (
    <>
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          background: "var(--pio-bg)",
        }}
      >
        {/* Tinanggal ang <Navbar /> dito para maiwasan ang pagdu-double */}

        {/* Hero Banner */}
        <section className="contact-hero">
          <div className="hero-content">
            <div className="hero-badge">
              <ChevronRight size={10} />
              Public Information Office
            </div>
            <h1 className="hero-title">
              PIO <span>Services</span>
            </h1>
            <p className="hero-subtitle">
              Public Information Office online request and management services
            </p>
          </div>
        </section>

        {/* Services Section */}
        <main className="pio-services-section">
          <div className="section-header">
            <div className="section-eyebrow">
              Available Requests
            </div>

            <h2 className="section-title">
              Available PIO Request Services
            </h2>

            <p className="section-desc">
              Select a service below to submit your request to the Gumaca Public Information Office.
            </p>
            {!userLoggedIn && (
              <p className="section-desc" style={{ marginTop: "0.5rem", color: "var(--pio-accent)" }}>
                Please log in to continue with any request service.
              </p>
            )}
          </div>

          <div className="pio-services-grid">
            {services.map((svc) => {
              return (
                <div
                  className="pio-card"
                  key={svc.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleNavigateTo(svc.path)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      handleNavigateTo(svc.path);
                    }
                  }}
                >
                  <div className="card-image-wrap">
                    <img src={svc.image} alt={svc.title} className="card-service-image" />
                  </div>

                  <div className="card-body">
                    <p className="card-title">
                      {svc.title}
                    </p>

                    <button
                      type="button"
                      className="card-btn"
                      onClick={(event) => {
                        event.stopPropagation();
                        handleNavigateTo(svc.path);
                      }}
                    >
                      {userLoggedIn ? "Open" : "Log in"}
                      <ChevronRight size={11} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pio-back-btn-wrap">
            <button
              type="button"
              className="pio-back-btn"
              onClick={() => handleNavigateTo('/')}
            >
              <ArrowLeft size={15} />
              Back to Home
            </button>
          </div>
        </main>
      </div>

      <Footer />
    </>
  );
}