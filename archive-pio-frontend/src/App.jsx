import React, { useCallback, useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';

import { clearUserAuthTokens } from './services/api';

// Layout Component
import Navbar from './components/Navbar';

// Page Components
import Home from './components/Home';
import About from './components/About';
import Services from './components/Services';
import Contact from './components/Contact';
import AdminLogin from './components/AdminLogin';
import AdminDashboard from './components/AdminDashboard';
import Announcements from './components/Announcements';
import Login from './components/Login';
import Register from './components/Register';

// MGA REQUEST COMPONENTS MULA SA REQUESTS FOLDER
import SocialMediaRequest from './components/Requests/1socialmedia';
import ImageLayoutRequest from './components/Requests/2imagelayout';
import PrintedMediaRequest from './components/Requests/3printedmedia';
import PhotoCoverageRequest from './components/Requests/4photocoverage';
import VideoCoverageRequest from './components/Requests/5videocoverage';
import VideoEditingRequest from './components/Requests/6videoediting';
import RadioProgramRequest from './components/Requests/7radioprogram';
import StreamingRequest from './components/Requests/8streaming';
import ComplaintRequest from './components/Requests/11complaint';

function ProtectedRequestRoute({ children, userLoggedIn, onLoginOpen }) {
    const location = useLocation();

    useEffect(() => {
        if (!userLoggedIn) {
            onLoginOpen();
        }
    }, [location.pathname, onLoginOpen, userLoggedIn]);

    if (!userLoggedIn) {
        return null;
    }

    return children;
}

function AppRoutes() {
    const location = useLocation();
    const hideNavbar = location.pathname.startsWith('/admin/');
    const [authModal, setAuthModal] = useState(null);
    const [userLoggedIn, setUserLoggedIn] = useState(false);

    useEffect(() => {
        setUserLoggedIn(Boolean(localStorage.getItem('userAccessToken')));
    }, []);

    const openLogin = useCallback(() => setAuthModal('login'), []);
    const openRegister = useCallback(() => setAuthModal('register'), []);
    const closeAuthModal = useCallback(() => setAuthModal(null), []);
    const handleUserLogin = () => setUserLoggedIn(true);
    const handleUserLogout = () => {
        clearUserAuthTokens();
        localStorage.removeItem('userEmail');
        setUserLoggedIn(false);
        closeAuthModal();
    };

    return (
        <div className="app-wrapper">
            {!hideNavbar && <Navbar onLoginOpen={openLogin} onRegisterOpen={openRegister} onLogout={handleUserLogout} userLoggedIn={userLoggedIn} />}

            {/* ROUTES CONFIGURATION */}
            <Routes>
                {/* HOME PAGE */}
                <Route path="/" element={<Home />} />

                {/* ABOUT PAGE */}
                <Route path="/about" element={<About />} />

                {/* ANNOUNCEMENTS PAGE */}
                <Route path="/announcements" element={<Announcements />} />

                {/* SERVICES PAGE */}
                <Route path="/services" element={<Services userLoggedIn={userLoggedIn} onLoginOpen={openLogin} />} />

                {/* ROUTE PARA SA REQUEST FOR SOCIAL MEDIA */}
                <Route path="/request/social-media" element={<ProtectedRequestRoute userLoggedIn={userLoggedIn} onLoginOpen={openLogin}><SocialMediaRequest /></ProtectedRequestRoute>} />

                {/* ROUTE PARA SA REQUEST FOR IMAGE LAYOUT OR EDITING */}
                <Route path="/request/image-layout" element={<ProtectedRequestRoute userLoggedIn={userLoggedIn} onLoginOpen={openLogin}><ImageLayoutRequest /></ProtectedRequestRoute>} />

                {/* ROUTE PARA SA REQUEST FOR PRINTED MEDIA OR PUBLICATIONS */}
                <Route path="/request/printed-media" element={<ProtectedRequestRoute userLoggedIn={userLoggedIn} onLoginOpen={openLogin}><PrintedMediaRequest /></ProtectedRequestRoute>} />

                {/* ROUTE PARA SA REQUEST FOR PHOTO COVERAGE */}
                <Route path="/request/photo-coverage" element={<ProtectedRequestRoute userLoggedIn={userLoggedIn} onLoginOpen={openLogin}><PhotoCoverageRequest /></ProtectedRequestRoute>} />

                {/* ROUTE PARA SA REQUEST FOR VIDEO COVERAGE */}
                <Route path="/request/video-coverage" element={<ProtectedRequestRoute userLoggedIn={userLoggedIn} onLoginOpen={openLogin}><VideoCoverageRequest /></ProtectedRequestRoute>} />

                {/* ROUTE PARA SA REQUEST FOR VIDEO EDITING */}
                <Route path="/request/video-editing" element={<ProtectedRequestRoute userLoggedIn={userLoggedIn} onLoginOpen={openLogin}><VideoEditingRequest /></ProtectedRequestRoute>} />

                {/* ROUTE PARA SA REQUEST FOR RADIO PROGRAM */}
                <Route path="/request/radio-program" element={<ProtectedRequestRoute userLoggedIn={userLoggedIn} onLoginOpen={openLogin}><RadioProgramRequest /></ProtectedRequestRoute>} />

                {/* RUTA PARA SA REQUEST FOR LIVE STREAMING */}
                <Route path="/request/streaming" element={<ProtectedRequestRoute userLoggedIn={userLoggedIn} onLoginOpen={openLogin}><StreamingRequest /></ProtectedRequestRoute>} />
                <Route path="/request/complaint" element={<ProtectedRequestRoute userLoggedIn={userLoggedIn} onLoginOpen={openLogin}><ComplaintRequest /></ProtectedRequestRoute>} />

                {/* CONTACT PAGE */}
                <Route path="/contact" element={<Contact />} />

                {/* ADMIN LOGIN / DASHBOARD */}
                <Route path="/admin/login" element={<AdminLogin />} />
                <Route path="/admin/dashboard" element={<AdminDashboard />} />

                {/* Fallback route para sa mga maling URL */}
                <Route path="*" element={<Home />} />
            </Routes>

            <Login
                open={authModal === 'login'}
                onClose={closeAuthModal}
                onSwitchToRegister={() => setAuthModal('register')}
                onLoginSuccess={handleUserLogin}
            />
            <Register
                open={authModal === 'register'}
                onClose={closeAuthModal}
                onSwitchToLogin={() => setAuthModal('login')}
            />
        </div>
    );
}

export default function App() {
    return (
        <Router>
            <AppRoutes />
        </Router>
    );
}
