import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import './1socialmedia.css';
import logo from '../../assets/gmc-logo.png';
import { submitRequest } from '../../services/api';
import { BARANGAY_OPTIONS } from '../../services/barangays';

export default function ComplaintRequest() {
    const navigate = useNavigate();
    const [currentStep, setCurrentStep] = useState(1);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState('');

    const [formData, setFormData] = useState({
        name: '',
        email: '',
        barangay: '',
        serviceCategory: 'Citizen Complaint',
        complaintTitle: '',
        details: '',
        preferredResolution: '',
    });

    const [files, setFiles] = useState({
        document: null,
        image: null,
    });

    const docInputRef = useRef(null);
    const imageInputRef = useRef(null);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleFileChange = (e, type) => {
        if (e.target.files && e.target.files[0]) {
            setFiles((prev) => ({ ...prev, [type]: e.target.files[0] }));
        }
    };

    const handleNextStep = (e) => {
        e.preventDefault();
        setCurrentStep((prev) => prev + 1);
    };

    const handleBackStep = () => {
        setCurrentStep((prev) => prev - 1);
    };

    const handleSubmitAll = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        setSubmitError('');

        const details = [
            `Complaint Title: ${formData.complaintTitle}`,
            `Complaint Details: ${formData.details}`,
            `Preferred Resolution: ${formData.preferredResolution}`,
        ].join('\n');

        try {
            await submitRequest({
                name: formData.name,
                email: formData.email,
                barangay: formData.barangay,
                serviceCategory: formData.serviceCategory,
                details,
                files: [files.document, files.image],
            });
            alert('Complaint Successfully Submitted!');
            navigate('/services');
        } catch (err) {
            const msg = err.response?.data ? JSON.stringify(err.response.data) : err.message;
            setSubmitError('Submission failed: ' + msg);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="sm-request-page">
            <div className="sm-container">
                <div className="sm-main-box">
                    <div className="sm-header">
                        <div className="header-avatar-wrapper">
                            <img src={logo} alt="Gumaca Logo" className="header-avatar-img" />
                        </div>
                        <h1>Gumaca Public Information Office</h1>
                    </div>

                    <div className="step-tabs-container">
                        <div className={`step-tab ${currentStep === 1 ? 'active' : ''}`} onClick={() => setCurrentStep(1)}>
                            Request Information
                        </div>
                        <div className={`step-tab ${currentStep === 2 ? 'active' : ''}`} onClick={() => formData.name && setCurrentStep(2)}>
                            Complaint Details
                        </div>
                        <div className={`step-tab ${currentStep === 3 ? 'active' : ''}`} onClick={() => formData.details && setCurrentStep(3)}>
                            Attachments
                        </div>
                    </div>

                    {currentStep === 1 && (
                        <form onSubmit={handleNextStep} className="sm-request-form">
                            <div className="form-group">
                                <label>Name:</label>
                                <input type="text" name="name" value={formData.name} onChange={handleChange} required />
                            </div>
                            <div className="form-group">
                                <label>Email Address:</label>
                                <input type="email" name="email" value={formData.email} onChange={handleChange} required />
                            </div>
                            <div className="form-group">
                                <label>Barangay / Location:</label>
                                <div className="select-wrapper">
                                    <select name="barangay" value={formData.barangay} onChange={handleChange} required>
                                        <option value=""></option>
                                        {BARANGAY_OPTIONS.map((option) => (
                                            <option key={option.value} value={option.value}>{option.label}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Service Category:</label>
                                <input type="text" value={formData.serviceCategory} readOnly className="readonly-input" />
                            </div>
                            <div className="form-group">
                                <label>Complaint Title:</label>
                                <input
                                    type="text"
                                    name="complaintTitle"
                                    value={formData.complaintTitle}
                                    onChange={handleChange}
                                    required
                                    list="complaint-examples"
                                    placeholder="e.g., Noise Complaint, Illegal Dumping, Water Supply Issue"
                                />
                                <datalist id="complaint-examples">
                                    <option value="Noise Complaint" />
                                    <option value="Illegal Dumping" />
                                    <option value="Water Supply Issue" />
                                    <option value="Road Damage" />
                                    <option value="Tree/Vegetation Obstruction" />
                                </datalist>
                            </div>
                            <div className="form-actions">
                                <button type="submit" className="sm-next-btn">NEXT</button>
                            </div>
                        </form>
                    )}

                    {currentStep === 2 && (
                        <form onSubmit={handleNextStep} className="sm-request-form">
                            <div className="form-group">
                                <label>Complaint Details:</label>
                                <textarea name="details" value={formData.details} onChange={handleChange} required />
                            </div>
                            <div className="form-group">
                                <label>Preferred Resolution:</label>
                                <input type="text" name="preferredResolution" value={formData.preferredResolution} onChange={handleChange} placeholder="What outcome would you like?" />
                            </div>
                            <div className="form-actions multi-buttons">
                                <button type="button" className="sm-back-btn" onClick={handleBackStep}>Back</button>
                                <button type="submit" className="sm-next-btn">NEXT</button>
                            </div>
                        </form>
                    )}

                    {currentStep === 3 && (
                        <form onSubmit={handleSubmitAll} className="sm-request-form">
                            <div className="form-group">
                                <label>Supporting Document (optional):</label>
                                <input type="file" accept="application/pdf,image/*" ref={docInputRef} onChange={(e) => handleFileChange(e, 'document')} style={{ display: 'none' }} />
                                <div className="upload-dropzone" onClick={() => docInputRef.current.click()}>
                                    <span className="upload-main-text">Click to upload document</span>
                                    {files.document && <div className="file-selected-badge">✓ {files.document.name}</div>}
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Supporting Image (optional):</label>
                                <input type="file" accept="image/*" ref={imageInputRef} onChange={(e) => handleFileChange(e, 'image')} style={{ display: 'none' }} />
                                <div className="upload-dropzone" onClick={() => imageInputRef.current.click()}>
                                    <span className="upload-main-text">Click to upload image</span>
                                    {files.image && <div className="file-selected-badge">✓ {files.image.name}</div>}
                                </div>
                            </div>
                            {submitError && <div className="error-message">{submitError}</div>}
                            <div className="form-actions multi-buttons">
                                <button type="button" className="sm-back-btn" onClick={handleBackStep}>Back</button>
                                <button type="submit" className="sm-submit-btn" disabled={isSubmitting}>{isSubmitting ? 'Submitting...' : 'Submit'}</button>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
}
