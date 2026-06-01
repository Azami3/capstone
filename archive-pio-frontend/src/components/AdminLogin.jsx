import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

export default function AdminLogin() {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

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
        <div className="admin-login-page" style={{ padding: '3rem', maxWidth: '420px', margin: '0 auto' }}>
            <h1>Admin Login</h1>

            <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '1rem' }}>
                <label>
                    Username
                    <input
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        required
                        autoComplete="username"
                        style={{ width: '100%', padding: '0.75rem', marginTop: '0.5rem' }}
                    />
                </label>

                <label>
                    Password
                    <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        autoComplete="current-password"
                        style={{ width: '100%', padding: '0.75rem', marginTop: '0.5rem' }}
                    />
                </label>

                <button
                    type="submit"
                    disabled={loading}
                    style={{ padding: '0.9rem 1.2rem', fontSize: '1rem', cursor: 'pointer' }}
                >
                    {loading ? 'Logging in…' : 'Login'}
                </button>
            </form>

            {error && (
                <div style={{ marginTop: '1rem', color: '#b00020' }}>
                    {error}
                </div>
            )}
        </div>
    );
}
