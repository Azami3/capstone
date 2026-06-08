import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import './AdminLogin.css';
import loginBg from '../assets/Home-img.png';
import logoImage from '../assets/gmc-logo.png';


export default function AdminLogin() {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [loaded, setLoaded] = useState(false);
    const leftRef = useRef(null);
    const bgRef = useRef(null);
    const navigate = useNavigate();

    useEffect(() => {
        // fade-in
        const t = setTimeout(() => setLoaded(true), 80);
        return () => clearTimeout(t);
    }, []);

    useEffect(() => {
        const el = leftRef.current;
        if (!el) return;

        const handleMove = (e) => {
            const rect = el.getBoundingClientRect();
            const x = (e.clientX - rect.left) / rect.width - 0.5; // -0.5..0.5
            const y = (e.clientY - rect.top) / rect.height - 0.5;
            // subtle translate and scale
            el.style.transform = `translate3d(${x * 8}px, ${y * 6}px, 0) scale(1.03)`;
            if (bgRef.current) {
                bgRef.current.style.transform = `translate3d(${x * 20}px, ${y * 12}px, 0) scale(1.06)`;
            }
        };

        const handleLeave = () => {
            el.style.transform = '';
            if (bgRef.current) bgRef.current.style.transform = '';
        };

        el.addEventListener('mousemove', handleMove);
        el.addEventListener('mouseleave', handleLeave);

        return () => {
            el.removeEventListener('mousemove', handleMove);
            el.removeEventListener('mouseleave', handleLeave);
        };
    }, []);

    const handleTogglePassword = () => setShowPassword((s) => !s);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError('');
        setLoading(true);

        try {
            const response = await api.post('/auth/admin-login/', {
                username,
                password,
            });

            const { access, refresh, user } = response.data;
            localStorage.setItem('adminAccessToken', access);
            localStorage.setItem('adminRefreshToken', refresh);
            localStorage.setItem('adminUsername', user.username || username);
            api.defaults.headers.common.Authorization = `Bearer ${access}`;

            navigate('/admin/dashboard');
        } catch (err) {
            const message =
                err.response?.data?.detail ||
                err.response?.data?.non_field_errors?.[0] ||
                err.message ||
                'Login failed';
            setError(message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className={`admin-login-frame ${loaded ? 'loaded' : ''}`}>
            <div ref={bgRef} className="admin-login-bg" style={{ backgroundImage: `url(${loginBg})` }} />

            <div className="admin-login-shell">
                <div ref={leftRef} className="admin-login-panel admin-login-left" style={{ backgroundImage: `url(${loginBg})` }}>
                    <div className="admin-login-left-overlay" />
                    <div className="admin-login-left-content">
                        <div className="admin-login-brand">
                            <img src={logoImage} alt="Municipality logo" />
                        </div>
                        <h1 className="municipality-title">Municipality of Gumaca</h1>
                        <p className="municipality-sub">Province of Quezon</p>
                    </div>
                </div>

                <div className="admin-login-panel admin-login-right">
                    <div className="admin-login-card glass-card">
                        <div className="card-inner">
                            <h2 className="welcome">Welcome back</h2>
                            <p className="admin-login-subtitle">Sign in to your account to continue</p>

                            <form onSubmit={handleSubmit} className="admin-login-form">
                                <label className="field-label">
                                    USERNAME
                                    <input
                                        type="text"
                                        value={username}
                                        onChange={(e) => setUsername(e.target.value)}
                                        required
                                        autoComplete="username"
                                        placeholder="Enter username"
                                    />
                                </label>

                                <label className="field-label">
                                    PASSWORD
                                    <div className="password-field-wrapper">
                                        <input
                                            type={showPassword ? 'text' : 'password'}
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            required
                                            autoComplete="current-password"
                                            placeholder="Enter password"
                                        />
                                        <button
                                            type="button"
                                            className="password-visibility-btn"
                                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                                            onClick={handleTogglePassword}
                                        >
                                            {showPassword ? '🙈' : '👁️'}
                                        </button>
                                    </div>
                                </label>

                                <div className="admin-login-actions">
                                    <button type="submit" className="admin-login-submit" disabled={loading}>
                                        {loading ? 'Logging in…' : 'Login'}
                                    </button>
                                </div>

                                {error && <div className="admin-login-error">{error}</div>}
                            </form>
                        </div>
                    </div>

                </div>
            </div>

            {/* floating lights */}
            <div className="floating-blur blur-1" />
            <div className="floating-blur blur-2" />
            <div className="floating-blur blur-3" />
        </div>
    );
}
