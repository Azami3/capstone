import { useState } from "react";
import { BARANGAY_OPTIONS } from "../services/barangays";
import { userApi } from "../services/api";
import "./Register.css";

// Siguraduhing tinanggap ang props (open, onClose, onSwitchToLogin)
const Register = ({ open, onClose, onSwitchToLogin }) => {
    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState("");
    const [barangay, setBarangay] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // 🔥 ETO ANG PINAKAMAHALAGA: Kung 'false' ang 'open', itatago nito ang buong Register pop-up!
    if (!open) return null;

    const getLevenshteinDistance = (a, b) => {
        const matrix = Array.from({ length: a.length + 1 }, () => []);
        for (let i = 0; i <= a.length; i += 1) matrix[i][0] = i;
        for (let j = 0; j <= b.length; j += 1) matrix[0][j] = j;
        for (let i = 1; i <= a.length; i += 1) {
            for (let j = 1; j <= b.length; j += 1) {
                const cost = a[i - 1] === b[j - 1] ? 0 : 1;
                matrix[i][j] = Math.min(
                    matrix[i - 1][j] + 1,
                    matrix[i][j - 1] + 1,
                    matrix[i - 1][j - 1] + cost
                );
            }
        }
        return matrix[a.length][b.length];
    };

    const getEmailDomainSuggestion = (domain) => {
        const commonDomains = [
            'gmail.com',
            'yahoo.com',
            'outlook.com',
            'hotmail.com',
            'live.com',
            'icloud.com',
            'aol.com',
            'msn.com',
            'proton.me',
            'gmx.com',
            'zoho.com',
        ];

        if (commonDomains.includes(domain)) return null;

        return commonDomains.find((commonDomain) => getLevenshteinDistance(domain, commonDomain) === 1) || null;
    };

    const isValidEmailFormat = (value) => {
        if (!value || typeof value !== 'string') return false;
        const normalized = value.trim().toLowerCase();
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized);
    };

    const handleClose = () => {
        setError("");
        setSuccess("");
        onClose();
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!fullName || !email || !barangay || !password || !confirmPassword) {
            setError("Please fill in all fields.");
            setSuccess("");
            return;
        }

        if (!isValidEmailFormat(email)) {
            setError("Please enter a valid email address.");
            setSuccess("");
            return;
        }

        const [localPart, domainPart] = email.trim().toLowerCase().split('@');
        const suggestion = getEmailDomainSuggestion(domainPart || '');
        if (suggestion) {
            setError(`Email domain looks mistyped. Did you mean ${localPart}@${suggestion}?`);
            setSuccess("");
            return;
        }

        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            setSuccess("");
            return;
        }
        if (password.length < 6) {
            setError("Password must be at least 6 characters.");
            setSuccess("");
            return;
        }

        setLoading(true);
        setError("");
        setSuccess("");

        try {
            await userApi.post('/auth/register/', {
                username: email,
                email,
                name: fullName,
                password,
            });

            setFullName("");
            setEmail("");
            setBarangay("");
            setPassword("");
            setConfirmPassword("");
            setSuccess("Account created successfully! You can now log in.");

            setTimeout(() => {
                handleClose();
            }, 1800);
        } catch (err) {
            const apiError = err.response?.data;
            const message = apiError?.detail || apiError?.email?.[0] || apiError?.username?.[0] || apiError?.password?.[0] || err.message || 'Registration failed.';
            setError(message);
            setSuccess("");
        } finally {
            setLoading(false);
        }
    };

    return (
        // Isasara ang pop-up kapag kinlik ang black overlay background
        <div className="register-overlay" onClick={handleClose}>

            {/* e.stopPropagation() para hindi masara ang modal kapag nagki-click sa loob ng form o dropdown */}
            <div className="register-modal" onClick={(e) => e.stopPropagation()}>

                {/* Button na 'X' para isara ang modal */}
                <button className="register-close" type="button" onClick={onClose}>&times;</button>

                <div className="register-header">
                    <div className="register-icon">G</div>
                    <h2 className="register-title">Create an Account</h2>
                    <p className="register-subtitle">Municipality of Gumaca — Province of Quezon</p>
                </div>

                <form className="register-form" onSubmit={handleSubmit}>
                    <div className="register-field">
                        <label htmlFor="reg-name">Full Name</label>
                        <input
                            id="reg-name"
                            type="text"
                            placeholder="Enter your full name"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            required
                        />
                    </div>

                    <div className="register-field">
                        <label htmlFor="reg-email">Email Address</label>
                        <input
                            id="reg-email"
                            type="email"
                            placeholder="Enter your email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>

                    <div className="register-field">
                        <label htmlFor="reg-barangay">Barangay</label>
                        <select
                            id="reg-barangay"
                            value={barangay}
                            onChange={(e) => setBarangay(e.target.value)}
                            required
                        >
                            <option value="">-- Select your Barangay --</option>
                            {BARANGAY_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="register-field">
                        <label htmlFor="reg-password">Password</label>
                        <input
                            id="reg-password"
                            type="password"
                            placeholder="At least 6 characters"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    <div className="register-field">
                        <label htmlFor="reg-confirm">Confirm Password</label>
                        <input
                            id="reg-confirm"
                            type="password"
                            placeholder="Repeat your password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            required
                        />
                    </div>

                    {error && <div className="register-error">{error}</div>}
                    {success && <div className="register-success">{success}</div>}
                    <button type="submit" className="register-submit" disabled={loading}>
                        {loading ? "Creating account..." : "Register"}
                    </button>
                </form>

                <div className="register-switch">
                    Already have an account?{" "}
                    <button type="button" onClick={onSwitchToLogin}>
                        Login here
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Register;