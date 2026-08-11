import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, ChevronDown, User, Mail, MapPin, Tag, FileText, Calendar, Clock, Type, AlignLeft } from 'lucide-react';
import './1socialmedia.css';
import { submitRequest, isValidEmail } from '../../services/api';
import { BARANGAY_OPTIONS } from '../../services/barangays';

const STEP_LABELS = ['Request Information', 'Request Details', 'Attachments'];

function StepIndicator({ current }) {
  return (
    <div className="step-indicator">
      {STEP_LABELS.map((label, idx) => {
        const isActive = idx + 1 === current;
        const isDone = idx + 1 < current;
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
            {idx < STEP_LABELS.length - 1 && (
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

function FieldLabel({ icon: Icon, children }) {
  return (
    <label className="field-label">
      {Icon && <Icon size={14} />}
      {children}
    </label>
  );
}

function TextInput({ value, onChange, placeholder, type = 'text', name, disabled }) {
  return (
    <input
      type={type}
      name={name}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      disabled={disabled}
      className="form-input"
    />
  );
}

function SelectField({ value, onChange, options, placeholder, name }) {
  return (
    <div className="select-wrapper">
      <select name={name} value={value} onChange={onChange} className="form-select">
        <option value="" disabled>
          {placeholder}
        </option>
        {options.map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
      </select>
      <span className="select-chevron">
        <ChevronDown size={16} />
      </span>
    </div>
  );
}

function Step1({ data, onChange }) {
  return (
    <div className="fields-stack">
      <div className="field">
        <FieldLabel icon={User}>Name</FieldLabel>
        <TextInput
          name="name"
          value={data.name}
          onChange={onChange}
          placeholder="Enter your full name"
        />
      </div>
      <div className="field">
        <FieldLabel icon={Mail}>Email Address</FieldLabel>
        <TextInput
          name="email"
          type="email"
          value={data.email}
          onChange={onChange}
          placeholder="you@example.com"
        />
      </div>
      <div className="field">
        <FieldLabel icon={MapPin}>Barangay</FieldLabel>
        <div className="select-wrapper">
          <select
            name="barangay"
            value={data.barangay}
            onChange={onChange}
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
        <TextInput
          name="serviceCategory"
          value={data.serviceCategory}
          onChange={onChange}
          disabled
        />
      </div>
    </div>
  );
}

function Step2({ data, onChange, onCheckbox }) {
  return (
    <div className="fields-stack">
      <div className="field">
        <FieldLabel icon={Tag}>Media Type</FieldLabel>
        <SelectField
          name="mediaType"
          value={data.mediaType}
          onChange={onChange}
          options={['Pure Photography', 'Photo and Video Highlights', 'Live Streaming with Photo Documentation']}
          placeholder="Choose media type"
        />
      </div>
      <div className="field">
        <FieldLabel icon={Calendar}>Date of Event</FieldLabel>
        <TextInput
          name="dateOfEvent"
          type="date"
          value={data.dateOfEvent}
          onChange={onChange}
        />
      </div>
      <div className="time-grid">
        <div className="field">
          <FieldLabel icon={Clock}>Time Start</FieldLabel>
          <TextInput
            name="timeStart"
            type="time"
            value={data.timeStart}
            onChange={onChange}
          />
        </div>
        <div className="field">
          <FieldLabel icon={Clock}>Time End</FieldLabel>
          <TextInput
            name="timeEnd"
            type="time"
            value={data.timeEnd}
            onChange={onChange}
          />
        </div>
      </div>
      <div className="field">
        <FieldLabel icon={FileText}>Event</FieldLabel>
        <TextInput
          name="event"
          value={data.event}
          onChange={onChange}
          placeholder="Enter event name"
        />
      </div>
      <div className="field">
        <FieldLabel icon={FileText}>Event Type</FieldLabel>
        <TextInput
          name="eventType"
          value={data.eventType}
          onChange={onChange}
          placeholder="Workshop, Seminar, Ceremony..."
        />
      </div>
      <div className="field">
        <FieldLabel icon={Tag}>Venue</FieldLabel>
        <TextInput
          name="venue"
          value={data.venue}
          onChange={onChange}
          placeholder="Event location"
        />
      </div>
      <div className="field">
        <FieldLabel icon={Type}>Venue Setup</FieldLabel>
        <TextInput
          name="venueSetup"
          value={data.venueSetup}
          onChange={onChange}
          placeholder="Setup details"
        />
      </div>
      <div className="field">
        <FieldLabel icon={AlignLeft}>Details</FieldLabel>
        <textarea
          name="details"
          value={data.details}
          onChange={onChange}
          placeholder="Describe the coverage request details..."
          rows={4}
          className="form-textarea"
        />
      </div>
      <div className="field">
        <FieldLabel icon={FileText}>Include Image Layout</FieldLabel>
        <div className="checkboxes-row">
          <button
            type="button"
            className={`toggle-chip ${data.includeImageLayout === 'YES' ? 'active' : ''}`}
            onClick={() => onCheckbox('YES')}
          >
            YES
          </button>
          <button
            type="button"
            className={`toggle-chip ${data.includeImageLayout === 'NO' ? 'active' : ''}`}
            onClick={() => onCheckbox('NO')}
          >
            NO
          </button>
        </div>
      </div>
    </div>
  );
}

function Step3({ selectedImage, onSelectImage, fileRef }) {
  return (
    <div className="fields-stack">
      <div className="field">
        <FieldLabel icon={FileText}>Upload Reference Image</FieldLabel>
        <input type="file" accept="image/*" hidden ref={fileRef} onChange={onSelectImage} />
        <div className="upload-zone" onClick={() => fileRef.current && fileRef.current.click()}>
          <div className="upload-zone-icon">
            <Check size={18} />
          </div>
          <div>
            <p className="upload-zone-title">Click or drag to upload an image</p>
            <p className="upload-zone-subtitle">Supported formats: JPG, PNG, SVG</p>
          </div>
        </div>
        {selectedImage && <div className="upload-preview">Selected file: {selectedImage.name}</div>}
      </div>
    </div>
  );
}

export default function PhotoCoverageRequest() {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const imageInputRef = useRef(null);

  const INITIAL_FORM_DATA = {
    name: '',
    email: '',
    barangay: '',
    serviceCategory: 'Request for Photo Coverage',
    mediaType: '',
    dateOfEvent: '',
    timeStart: '',
    timeEnd: '',
    event: '',
    eventType: '',
    venue: '',
    venueSetup: '',
    details: '',
    includeImageLayout: '',
  };

  const [formData, setFormData] = useState(INITIAL_FORM_DATA);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleCheckboxChange = (value) => {
    setFormData((prev) => ({ ...prev, includeImageLayout: value }));
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedImage(e.target.files[0]);
    }
  };

  const handleNextStep = (e) => {
    e.preventDefault();
    setCurrentStep((prev) => prev + 1);
  };

  const handleBackStep = () => {
    setCurrentStep((prev) => prev - 1);
  };

  const canProceed = () => {
    if (currentStep === 1) return formData.name.trim() && isValidEmail(formData.email) && formData.barangay.trim();
    if (currentStep === 2)
      return (
        formData.mediaType && formData.dateOfEvent && formData.timeStart && formData.timeEnd && formData.event && formData.eventType && formData.venue
      );
    return true;
  };

  const handleSubmitAll = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setSubmitError('');

    const details = [
      `Media Type: ${formData.mediaType}`,
      `Date of Event: ${formData.dateOfEvent}`,
      `Time: ${formData.timeStart} - ${formData.timeEnd}`,
      `Event: ${formData.event}`,
      `Event Type: ${formData.eventType}`,
      `Venue: ${formData.venue}`,
      `Venue Setup: ${formData.venueSetup}`,
      `Details: ${formData.details}`,
      `Include Image Layout: ${formData.includeImageLayout}`,
    ].join('\n');

    try {
      await submitRequest({
        name: formData.name,
        email: formData.email,
        barangay: formData.barangay,
        serviceCategory: formData.serviceCategory,
        details,
        files: selectedImage ? [selectedImage] : [],
      });
      setSubmitted(true);
    } catch (err) {
      const msg = err.response?.data ? JSON.stringify(err.response.data) : err.message;
      setSubmitError('Submission failed: ' + msg);
    } finally {
      setIsSubmitting(false);
    }
  };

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
            Your photo coverage request has been submitted. We will contact you by email with next steps.
          </p>
          <button
            className="success-btn"
            onClick={() => {
              setFormData(INITIAL_FORM_DATA);
              setSelectedImage(null);
              setCurrentStep(1);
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
              <p className="form-subtitle">Photo Coverage Request</p>
            </div>
          </div>
        </div>

        <div className="form-body">
          <StepIndicator current={currentStep} />

          <div className="step-heading">
            <h2>{STEP_LABELS[currentStep - 1]}</h2>
            <p>
              {currentStep === 1 && 'Provide your contact information for the photo coverage request.'}
              {currentStep === 2 && 'Provide the event and coverage details.'}
              {currentStep === 3 && 'Upload a reference image if available.'}
            </p>
          </div>

          {currentStep === 1 && <Step1 data={formData} onChange={handleChange} />}
          {currentStep === 2 && <Step2 data={formData} onChange={handleChange} onCheckbox={handleCheckboxChange} />}
          {currentStep === 3 && <Step3 selectedImage={selectedImage} onSelectImage={handleFileChange} fileRef={imageInputRef} />}

          <div className="form-footer">
            {currentStep > 1 ? (
              <button type="button" className="btn-secondary" onClick={handleBackStep}>
                <ArrowLeft size={16} /> Back
              </button>
            ) : (
              <button type="button" className="btn-back-link" onClick={() => navigate('/services')}>
                <ArrowLeft size={12} /> Back to Services
              </button>
            )}

            <button
              type="button"
              className="btn-primary"
              onClick={currentStep === STEP_LABELS.length ? handleSubmitAll : handleNextStep}
              disabled={!canProceed() || isSubmitting}
            >
              {currentStep === STEP_LABELS.length ? (isSubmitting ? 'Submitting...' : 'Submit Request') : 'Next'}
            </button>
          </div>

          {submitError && <div className="submit-error">{submitError}</div>}
        </div>
      </div>
      <p className="form-caption">Municipality of Gumaca, Quezon · Public Information Office</p>
    </div>
  );
}
