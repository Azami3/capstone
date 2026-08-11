import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, FileText, User, Mail, Tag, MapPin, ChevronDown, Image as ImageIcon } from 'lucide-react';
import './1socialmedia.css';
import { submitRequest, isValidEmail } from '../../services/api';
import { BARANGAY_OPTIONS } from '../../services/barangays';

const STEPS = ['Request Information', 'Complaint Details', 'Attachments'];

const INITIAL = {
    name: '',
    email: '',
    barangay: '',
    complaintTitle: '',
    details: '',
    preferredResolution: '',
    document: null,
    image: null,
};

function StepIndicator({ current }) {
    return (
        <div className="step-indicator">
            {STEPS.map((label, idx) => {
                const isActive = idx === current;
                const isDone = idx < current;
                const stateClass = isDone ? 'done' : isActive ? 'active' : 'pending';

                return (
                    <div key={label} className="step-item">
                        <div className="step-meta">
                            <div className={`step-circle ${stateClass}`}>
                                {isDone ? (
                                    <svg viewBox="0 0 16 16" fill="none" width="16" height="16">
                                        <path
                                            d="M3 8l3.5 3.5L13 5"
                                            stroke="currentColor"
                                            strokeWidth="2"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                        />
                                    </svg>
                                ) : (
                                    idx + 1
                                )}
                            </div>
                            <span className={`step-label ${stateClass}`}>{label}</span>
                        </div>
                        {idx < STEPS.length - 1 && (
                            <div className="step-connector">
                                <div className="step-connector-fill" style={{ width: isDone ? '100%' : '0%' }} />
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
}

function FieldLabel({ children, icon: Icon }) {
    return (
        <label className="field-label">
            {Icon && <Icon size={14} />}
            {children}
        </label>
    );
}

function TextInput({ value, onChange, placeholder, type = 'text', disabled }) {
    return (
        <input
            type={type}
            value={value}
            onChange={(e) => onChange && onChange(e.target.value)}
            placeholder={placeholder}
            disabled={disabled}
            className="form-input"
        />
    );
}

function SelectInput({ value, onChange, options, placeholder = 'Select an option' }) {
    return (
        <div className="select-wrapper">
            <select
                value={value}
                onChange={(e) => onChange && onChange(e.target.value)}
                className="form-select"
            >
                <option value="" disabled>
                    {placeholder}
                </option>
                {options.map((opt) => (
                    <option key={opt} value={opt}>
                        {opt}
                    </option>
                ))}
            </select>
            <span className="select-chevron">
                <ChevronDown size={16} />
            </span>
        </div>
    );
}

function UploadZone({ label, hint, icon: Icon, accept, file, onChange }) {
    const ref = useRef(null);
    const [drag, setDrag] = useState(false);

    const zoneClass = ['upload-zone', drag ? 'drag-over' : '', file ? 'has-file' : '']
        .filter(Boolean)
        .join(' ');

    return (
        <div className="field">
            <FieldLabel icon={Icon}>{label}</FieldLabel>
            <div
                className={zoneClass}
                onClick={() => ref.current && ref.current.click()}
                onDragOver={(e) => {
                    e.preventDefault();
                    setDrag(true);
                }}
                onDragLeave={() => setDrag(false)}
                onDrop={(e) => {
                    e.preventDefault();
                    setDrag(false);
                    const f = e.dataTransfer.files[0];
                    if (f) onChange(f);
                }}
            >
                <input
                    ref={ref}
                    type="file"
                    accept={accept}
                    className="hidden"
                    onChange={(e) => onChange(e.target.files ? e.target.files[0] : null)}
                />
                <div className={`upload-icon-wrap ${file ? 'filled' : 'empty'}`}>
                    <Icon />
                </div>
                <div className="upload-text">
                    {file ? (
                        <>
                            <p className="upload-filename">{file.name}</p>
                            <button
                                className="upload-remove"
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onChange(null);
                                }}
                            >
                                Remove
                            </button>
                        </>
                    ) : (
                        <>
                            <p>Click or drag to upload</p>
                            <span>{hint}</span>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}

export default function ComplaintRequest() {
    const navigate = useNavigate();
    const [step, setStep] = useState(0);
    const [submitted, setSubmitted] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState('');
    const [data, setData] = useState(INITIAL);

    function handleChange(key, value) {
        setData((prev) => ({ ...prev, [key]: value }));
    }

    function handleFileChange(key, file) {
        setData((prev) => ({ ...prev, [key]: file }));
    }

    function canProceed() {
        if (step === 0) {
            return (
                data.name.trim() &&
                isValidEmail(data.email) &&
                data.barangay.trim() &&
                data.complaintTitle.trim()
            );
        }
        if (step === 1) {
            return data.details.trim();
        }
        return true;
    }

    async function handleSubmit() {
        if (isSubmitting) return;

        setSubmitError('');
        setIsSubmitting(true);

        const details = [
            `Complaint Title: ${data.complaintTitle || 'N/A'}`,
            `Complaint Details: ${data.details || 'N/A'}`,
            `Preferred Resolution: ${data.preferredResolution || 'N/A'}`,
        ].join('\n');

        try {
            await submitRequest({
                name: data.name,
                email: data.email,
                barangay: data.barangay,
                serviceCategory: 'Citizen Complaint',
                details,
                files: [data.document, data.image].filter(Boolean),
            });
            setSubmitted(true);
        } catch (err) {
            const msg = err.response?.data ? JSON.stringify(err.response.data) : err.message;
            setSubmitError(`Submission failed: ${msg}`);
        } finally {
            setIsSubmitting(false);
        }
    }

    if (submitted) {
        return (
            <div className="success-wrap">
                <div className="success-card">
                    <div className="success-icon">
                        <svg viewBox="0 0 24 24" fill="none">
                            <path
                                d="M5 13l4 4L19 7"
                                stroke="currentColor"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        </svg>
                    </div>
                    <h2 className="success-title">Request Submitted</h2>
                    <p className="success-desc">
                        Your complaint has been submitted to the Gumaca Public Information Office. We'll get back to you via email shortly.
                    </p>
                    <button
                        className="success-btn"
                        onClick={() => {
                            setStep(0);
                            setData(INITIAL);
                            setSubmitted(false);
                        }}
                    >
                        Submit Another Request
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="form-wrapper">
            <div className="form-card">
                <div className="form-header">
                    <div className="form-header-inner">
                        <div>
                            <h1 className="form-title">Gumaca Public Information Office</h1>
                            <p className="form-subtitle">Citizen Complaint Request</p>
                        </div>
                    </div>
                </div>

                <div className="form-body">
                    <StepIndicator current={step} />

                    <div className="step-heading">
                        <h2>{STEPS[step]}</h2>
                        <p>
                            {step === 0 && 'Provide your contact information and complaint summary.'}
                            {step === 1 && 'Describe the complaint and your desired resolution.'}
                            {step === 2 && 'Attach any supporting documents or images (optional).'}
                        </p>
                    </div>

                    {step === 0 && (
                        <div className="fields-stack">
                            <div className="field">
                                <FieldLabel icon={User}>Name</FieldLabel>
                                <TextInput
                                    value={data.name}
                                    onChange={(value) => handleChange('name', value)}
                                    placeholder="Enter your full name"
                                />
                            </div>
                            <div className="field">
                                <FieldLabel icon={Mail}>Email Address</FieldLabel>
                                <TextInput
                                    value={data.email}
                                    onChange={(value) => handleChange('email', value)}
                                    placeholder="your@email.com"
                                    type="email"
                                />
                            </div>
                            <div className="field">
                                <FieldLabel icon={MapPin}>Barangay</FieldLabel>
                                <div className="select-wrapper">
                                    <select
                                        value={data.barangay}
                                        onChange={(e) => handleChange('barangay', e.target.value)}
                                        className="form-select"
                                    >
                                        <option value="" disabled>
                                            Select your barangay
                                        </option>
                                        {BARANGAY_OPTIONS.map((option) => (
                                            <option key={option.value} value={option.value}>
                                                {option.label}
                                            </option>
                                        ))}
                                    </select>
                                    <span className="select-chevron">
                                        <ChevronDown size={16} />
                                    </span>
                                </div>
                            </div>
                            <div className="field">
                                <FieldLabel icon={Tag}>Service Category</FieldLabel>
                                <TextInput value="Citizen Complaint" disabled />
                            </div>
                            <div className="field">
                                <FieldLabel icon={FileText}>Complaint Title</FieldLabel>
                                <TextInput
                                    value={data.complaintTitle}
                                    onChange={(value) => handleChange('complaintTitle', value)}
                                    placeholder="e.g. Noise Complaint, Illegal Dumping"
                                />
                            </div>
                        </div>
                    )}

                    {step === 1 && (
                        <div className="fields-stack">
                            <div className="field">
                                <FieldLabel icon={FileText}>Complaint Details</FieldLabel>
                                <textarea
                                    value={data.details}
                                    onChange={(e) => handleChange('details', e.target.value)}
                                    placeholder="Describe the issue in as much detail as possible..."
                                    rows={5}
                                    className="form-textarea"
                                />
                            </div>
                            <div className="field">
                                <FieldLabel icon={Tag}>Preferred Resolution</FieldLabel>
                                <TextInput
                                    value={data.preferredResolution}
                                    onChange={(value) => handleChange('preferredResolution', value)}
                                    placeholder="What outcome would you like?"
                                />
                            </div>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="upload-stack">
                            <UploadZone
                                label="Supporting Document (optional)"
                                hint="PDF, PNG, JPG, JPEG"
                                icon={FileText}
                                accept="application/pdf,image/png,image/jpeg"
                                file={data.document}
                                onChange={(file) => handleFileChange('document', file)}
                            />
                            <UploadZone
                                label="Supporting Image (optional)"
                                hint="PNG, JPG, JPEG"
                                icon={ImageIcon}
                                accept="image/png,image/jpeg"
                                file={data.image}
                                onChange={(file) => handleFileChange('image', file)}
                            />
                        </div>
                    )}

                    <div className="form-footer">
                        {step > 0 ? (
                            <button className="btn-secondary" type="button" onClick={() => setStep((prev) => prev - 1)}>
                                <ChevronLeft size={16} />
                                Back
                            </button>
                        ) : (
                            <button className="btn-back-link" type="button" onClick={() => navigate('/services')}>
                                <ChevronLeft size={12} />
                                Back to Services
                            </button>
                        )}

                        {step < STEPS.length - 1 ? (
                            <button
                                type="button"
                                className="btn-primary"
                                onClick={() => setStep((prev) => prev + 1)}
                                disabled={!canProceed()}
                            >
                                Next
                            </button>
                        ) : (
                            <button
                                type="button"
                                className="btn-primary"
                                onClick={handleSubmit}
                                disabled={isSubmitting}
                            >
                                {isSubmitting ? 'Submitting...' : 'Submit Request'}
                            </button>
                        )}
                    </div>
                    {submitError && <div className="submit-error">{submitError}</div>}
                </div>
            </div>
            <p className="form-caption">Municipality of Gumaca, Quezon · Public Information Office</p>
        </div>
    );
}
