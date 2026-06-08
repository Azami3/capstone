import React from 'react';
import { useNavigate } from 'react-router-dom';
import './Services.css';
import PageHeader from './PageHeader';
import Footer from './Footer';
import header_about from '../assets/headerbgg.png';
import socialMediaImg from '../assets/services_section/socialmedia.png';
import imageLayoutImg from '../assets/services_section/imagelayout.png';
import printedMediaImg from '../assets/services_section/printedmedia.png';
import photoCoverageImg from '../assets/services_section/photocoverage.png';
import videoCoverageImg from '../assets/services_section/videocoverage.png';
import videoEditingImg from '../assets/services_section/videoediting.png';
import radioImg from '../assets/services_section/radio.png';
import streamingImg from '../assets/services_section/livestream.png';
import equipmentImg from '../assets/services_section/itequipment.png';
import leaveImg from '../assets/services_section/leaveofabsence.png';

export default function Services() {
  const navigate = useNavigate();

  const handleBackToHome = () => {
    navigate('/');
  };

  const pioServices = [
    { id: 1, title: 'Request for Social Media', path: '/request/social-media', image: socialMediaImg },
    {
      id: 2,
      title: 'Request for Image Layout or Editing',
      path: '/request/image-layout',
      image: imageLayoutImg,
    },
    {
      id: 3,
      title: 'Request for Printed Media',
      path: '/request/printed-media',
      image: printedMediaImg,
    },
    { id: 4, title: 'Request Photo Coverage', path: '/request/photo-coverage', image: photoCoverageImg },
    { id: 5, title: 'Request Video Coverage', path: '/request/video-coverage', image: videoCoverageImg },
    { id: 6, title: 'Request Video Editing', path: '/request/video-editing', image: videoEditingImg },
    { id: 7, title: 'Request Radio Program', path: '/request/radio-program', image: radioImg },
    {
      id: 8,
      title: 'Request for Live Video Streaming',
      path: '/request/streaming',
      image: streamingImg,
    },
    { id: 9, title: 'Request for IT Equipment', path: '/request/equipment', image: equipmentImg }, // Itinama ang path para mag-match sa App.jsx route
    {
      id: 10,
      title: 'Application for Leave of Absence',
      path: '/request/leave-absence',
      image: leaveImg,
    },
  ];

  const handleOpenService = (path) => {
    if (path) {
      navigate(path);
    } else {
      alert('Ang service na ito ay hindi pa available.');
    }
  };

  return (
    <div className="services-page">
      <PageHeader
        title="PIO Services"
        subtitle="Public Information Office online request and management services"
        backgroundImage={header_about}
      />
      {/* MAIN SERVICES CONTENT */}
      <div className="container services-content-wrapper">
        <div className="request-services-section">
          <h2 className="services-main-title">
            Available PIO Request Services
          </h2>

          <div className="services-cards-grid">
            {pioServices.map((service) => (
              <div key={service.id} className="service-card-item">
                <div className="service-card-top">
                  {service.image && <img src={service.image} alt={service.title} />}
                </div>
                <div className="service-card-bottom">
                  <h3>{service.title}</h3>
                  <button
                    className="service-open-btn"
                    onClick={() => handleOpenService(service.path)}
                  >
                    Open
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="back-home-wrapper">
            <button className="back-home-btn" onClick={handleBackToHome}>
              Back to Home
            </button>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}