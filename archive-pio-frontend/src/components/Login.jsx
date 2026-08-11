import { useState } from "react";
import { userApi, setUserAuthTokens } from "../services/api";
import "./Login.css";

const Login = ({ open, onClose, onSwitchToRegister, onLoginSuccess }) => {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // Kapag false ang open property, pinipigilan nito magpakita ang HTML sa screen
    if (!open) return null;

    const handleClose = () => {
        setError("");
        setSuccess("");
        onClose();
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!email || !password) {
            setError("Please fill in all fields.");
            return;
        }

        setLoading(true);
        setError("");
        setSuccess("");

        try {
            const response = await userApi.post('/auth/login/', {
                username: email,
                password,
            });

            const { access, refresh } = response.data;
            setUserAuthTokens(access, refresh);
            localStorage.setItem('userEmail', email);
            onLoginSuccess?.();

            setEmail("");
            setPassword("");
            setSuccess("Welcome back! You have successfully logged in.");

            setTimeout(() => {
                handleClose();
            }, 1200);
        } catch (err) {
            const apiError = err.response?.data;
            const message = apiError?.detail || apiError?.non_field_errors?.[0] || apiError?.username?.[0] || apiError?.password?.[0] || err.message || 'Login failed.';
            setError(message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-overlay" onClick={handleClose}>
            <div className="login-modal" onClick={(e) => e.stopPropagation()}>
                <button className="login-close" type="button" onClick={onClose}>&times;</button>

                <div className="login-header">
                    <div className="login-icon">G</div>
                    <h2 className="login-title">Login to Your Account</h2>
                    <p className="login-subtitle">Municipality of Gumaca — Province of Quezon</p>
                </div>

                <form className="login-form" onSubmit={handleSubmit}>
                    <div className="login-field">
                        <label htmlFor="login-email">Email Address</label>
                        <input
                            id="login-email"
                            type="email"
                            placeholder="Enter your email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>

                    <div className="login-field">
                        <label htmlFor="login-password">Password</label>
                        <input
                            id="login-password"
                            type="password"
                            placeholder="Enter your password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    {error && <div className="login-error">{error}</div>}
                    {success && <div className="login-success">{success}</div>}

                    <button type="submit" className="login-submit" disabled={loading}>
                        {loading ? "Logging in..." : "Login"}
                    </button>
                </form>

                <div className="login-switch">
                    Don't have an account?{" "}
                    <button type="button" onClick={onSwitchToRegister}>
                        Register here
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Login;