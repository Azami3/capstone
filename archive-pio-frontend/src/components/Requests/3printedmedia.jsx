import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ChevronDown, User, Mail, MapPin, Tag, FileText, Calendar, Clock, Type, AlignLeft, Layers } from 'lucide-react';
import './1socialmedia.css';
import { submitRequest, isValidEmail } from '../../services/api';
import { BARANGAY_OPTIONS } from '../../services/barangays';

const STEP_LABELS = ['Request Information', 'Request Details', 'Attachments'];

const INITIAL_FORM_DATA = {
  name: '',
  email: '',
  barangay: '',
  serviceCategory: 'Request for Printed Media or Publications',
  requestType: '',
  mediaType: '',
  dateOfEvent: '',
  timeStart: '',
  timeEnd: '',
  event: '',
  details: '',
  imageType: '',
  materialWidth: '',
  materialHeight: '',
  additionalNotes: '',
};

function StepIndicator({ current }) {
  return (
    <div className="step-indicator">
      {STEP_LABELS.map((label, idx) => {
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

function Step1({ data, onChange }) {
  return (
    <div className="fields-stack">
      <div className="field">
        <FieldLabel icon={User}>Name</FieldLabel>
        <TextInput
          value={data.name}
          onChange={(v) => onChange('name', v)}
          placeholder="Enter your full name"
        />
      </div>
      <div className="field">
        <FieldLabel icon={Mail}>Email Address</FieldLabel>
        <TextInput
          value={data.email}
          onChange={(v) => onChange('email', v)}
          placeholder="your@email.com"
          type="email"
        />
      </div>
      <div className="field">
        <FieldLabel icon={MapPin}>Barangay</FieldLabel>
        <div className="select-wrapper">
          <select
            value={data.barangay}
            onChange={(e) => onChange('barangay', e.target.value)}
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
        <TextInput value={data.serviceCategory} disabled />
      </div>
      <div className="field">
        <FieldLabel icon={Layers}>Select Request Type</FieldLabel>
        <div className="select-wrapper">
          <select
            value={data.requestType}
            onChange={(e) => onChange('requestType', e.target.value)}
            className="form-select"
          >
            <option value="" disabled>
              Choose a request type
            </option>
            <option value="Newsletter">Newsletter / Gazette Feature</option>
            <option value="Brochure">Brochure / Pamphlet</option>
            <option value="Souvenir Program">Souvenir Program</option>
          </select>
          <span className="select-chevron">
            <ChevronDown size={16} />
          </span>
        </div>
      </div>
    </div>
  );
}

function Step2({ data, onChange }) {
  return (
    <div className="fields-stack">
      <div className="field">
        <FieldLabel icon={Tag}>Media Type</FieldLabel>
        <div className="select-wrapper">
          <select
            value={data.mediaType}
            onChange={(e) => onChange('mediaType', e.target.value)}
            className="form-select"
          >
            <option value="" disabled>
              Choose media type
            </option>
            <option value="Print Component">Printed Material / Hard Copy</option>
            <option value="Digital Archive">Digital Publication (PDF)</option>
          </select>
          <span className="select-chevron">
            <ChevronDown size={16} />
          </span>
        </div>
      </div>
      <div className="field">
        <FieldLabel icon={Calendar}>Date of Event</FieldLabel>
        <TextInput
          value={data.dateOfEvent}
          onChange={(v) => onChange('dateOfEvent', v)}
          type="date"
        />
      </div>
      <div className="time-grid">
        <div className="field">
          <FieldLabel icon={Clock}>Time Start</FieldLabel>
          <TextInput
            value={data.timeStart}
            onChange={(v) => onChange('timeStart', v)}
            type="time"
          />
        </div>
        <div className="field">
          <FieldLabel icon={Clock}>Time End</FieldLabel>
          <TextInput
            value={data.timeEnd}
            onChange={(v) => onChange('timeEnd', v)}
            type="time"
          />
        </div>
      </div>
      <div className="field">
        <FieldLabel icon={FileText}>Event</FieldLabel>
        <TextInput
          value={data.event}
          onChange={(v) => onChange('event', v)}
          placeholder="Enter event name"
        />
      </div>
      <div className="field">
        <FieldLabel icon={FileText}>Details</FieldLabel>
        <textarea
          value={data.details}
          onChange={(e) => onChange('details', e.target.value)}
          placeholder="Describe the event or announcement details..."
          rows={4}
          className="form-textarea"
        />
      </div>
    </div>
  );
}

function Step3({ data, onChange }) {
  return (
    <div className="fields-stack">
      <div className="field">
        <FieldLabel icon={FileText}>Image Type</FieldLabel>
        <TextInput
          value={data.imageType}
          onChange={(v) => onChange('imageType', v)}
          placeholder="Tarpaulin Banner, Flyer, Poster..."
        />
      </div>
      <div className="time-grid">
        <div className="field">
          <FieldLabel icon={Type}>Width</FieldLabel>
          <TextInput
            value={data.materialWidth}
            onChange={(v) => onChange('materialWidth', v)}
            placeholder="e.g. 4ft"
          />
        </div>
        <div className="field">
          <FieldLabel icon={Type}>Height</FieldLabel>
          <TextInput
            value={data.materialHeight}
            onChange={(v) => onChange('materialHeight', v)}
            placeholder="e.g. 6ft"
          />
        </div>
      </div>
      <div className="field">
        <FieldLabel icon={AlignLeft}>Additional Notes</FieldLabel>
        <textarea
          value={data.additionalNotes}
          onChange={(e) => onChange('additionalNotes', e.target.value)}
          placeholder="Any special instructions or requirements..."
          rows={4}
          className="form-textarea"
        />
      </div>
    </div>
  );
}

export default function PrintedMediaRequest() {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);

  const handleChange = (k, v) => {
    setFormData((prev) => ({ ...prev, [k]: v }));
  };

  const handleNextStep = (e) => {
    e.preventDefault();
    setCurrentStep((prev) => prev + 1);
  };

  const handleBackStep = () => {
    setCurrentStep((prev) => prev - 1);
  };

  const canProceed = () => {
    if (currentStep === 0) return formData.name.trim() && isValidEmail(formData.email) && formData.barangay.trim() && formData.requestType;
    if (currentStep === 1) return formData.mediaType && formData.dateOfEvent && formData.event;
    return true;
  };

  const handleSubmitAll = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setSubmitError('');

    const details = [
      `Request Type: ${formData.requestType}`,
      `Media Type: ${formData.mediaType}`,
      `Date of Event: ${formData.dateOfEvent}`,
      `Time: ${formData.timeStart} - ${formData.timeEnd}`,
      `Event: ${formData.event}`,
      `Details: ${formData.details}`,
      `Image Type: ${formData.imageType}`,
      `Material Size: ${formData.materialWidth} x ${formData.materialHeight}`,
      `Additional Notes: ${formData.additionalNotes}`,
    ].join('\n');

    try {
      await submitRequest({
        name: formData.name,
        email: formData.email,
        barangay: formData.barangay,
        serviceCategory: formData.serviceCategory,
        details,
        files: [],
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
            Your request has been submitted to the Gumaca Public Information Office. We'll get back to you via email shortly.
          </p>
          <button
            className="success-btn"
            onClick={() => {
              setFormData(INITIAL_FORM_DATA);
              setCurrentStep(0);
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
              <p className="form-subtitle">Printed Media Request</p>
            </div>
          </div>
        </div>

        <div className="form-body">
          <StepIndicator current={currentStep} />

          <div className="step-heading">
            <h2>{STEP_LABELS[currentStep]}</h2>
            <p>
              {currentStep === 0 && 'Provide your contact information and request type.'}
              {currentStep === 1 && 'Provide the printed media request details.'}
              {currentStep === 2 && 'Add the final size and notes for your printed media.'}
            </p>
          </div>

          {currentStep === 0 && <Step1 data={formData} onChange={handleChange} />}
          {currentStep === 1 && <Step2 data={formData} onChange={handleChange} />}
          {currentStep === 2 && <Step3 data={formData} onChange={handleChange} />}

          <div className="form-footer">
            {currentStep > 0 ? (
              <button className="btn-secondary" onClick={handleBackStep}>
                <ArrowLeft size={16} />
                Back
              </button>
            ) : (
              <button type="button" className="btn-back-link" onClick={() => navigate('/services')}>
                <ArrowLeft size={12} />
                Back to Services
              </button>
            )}

            {currentStep < STEP_LABELS.length - 1 ? (
              <button className="btn-primary" onClick={handleNextStep} disabled={!canProceed()}>
                Next
              </button>
            ) : (
              <button className="btn-primary" onClick={handleSubmitAll} disabled={isSubmitting}>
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
