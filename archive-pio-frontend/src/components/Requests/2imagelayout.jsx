import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, User, Mail, MapPin, Tag, FileText, Calendar, Clock, Type, AlignLeft, ChevronDown, Image as ImageIcon } from 'lucide-react';
import './1socialmedia.css';
import { submitRequest, SERVICE_CATEGORY_IMAGE_LAYOUT, isValidEmail } from '../../services/api';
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

export default function ImageLayoutRequest() {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const INITIAL_FORM_DATA = {
    name: '',
    email: '',
    barangay: '',
    serviceCategory: SERVICE_CATEGORY_IMAGE_LAYOUT,
    requestType: '',
    mediaType: '',
    dateOfEvent: '',
    timeStart: '',
    timeEnd: '',
    eventType: '',
    venue: '',
    details: '',
    imageType: '',
    materialWidth: '',
    materialHeight: '',
    includePrinting: '',
  };

  // Kumpletong pinagsamang states para sa text inputs, numeric parameters, at features
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);

  // Files object para sa dalawang imaheng hinihingi
  const [files, setFiles] = useState({
    includedImage: null,
    logoCopy: null
  });

  const includedImageInputRef = useRef(null);
  const logoCopyInputRef = useRef(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Switch mechanism para sa custom checkbox design ng Printing options
  const handlePrintingCheck = (option) => {
    setFormData((prev) => ({ ...prev, includePrinting: option }));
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

  const goToStep = (target) => {
    if (target === 1) return setCurrentStep(1);
    if (target === 2 && formData.name) return setCurrentStep(2);
    if (target === 3 && formData.eventType) return setCurrentStep(3);
  };

  const handleSubmitAll = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitError('');
    const details = [
      `Request Type: ${formData.requestType}`,
      `Media Type: ${formData.mediaType}`,
      `Date of Event: ${formData.dateOfEvent}`,
      `Time: ${formData.timeStart} - ${formData.timeEnd}`,
      `Event Type: ${formData.eventType}`,
      `Venue: ${formData.venue}`,
      `Details: ${formData.details}`,
      `Image Type: ${formData.imageType}`,
      `Material Size: ${formData.materialWidth} x ${formData.materialHeight}`,
      `Include Printing: ${formData.includePrinting}`,
    ].join('\n');
    try {
      await submitRequest({
        name: formData.name,
        email: formData.email,
        barangay: formData.barangay,
        serviceCategory: formData.serviceCategory,
        details,
        files: [files.includedImage, files.logoCopy],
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
            Your request has been submitted to the Gumaca Public Information
            Office. We'll get back to you via email shortly.
          </p>
          <button
            className="success-btn"
            onClick={() => {
              setCurrentStep(1);
              setFormData(INITIAL_FORM_DATA);
              setFiles({ includedImage: null, logoCopy: null });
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
              <p className="form-subtitle">Submit your request in 3 quick steps</p>
            </div>
          </div>
        </div>

        <div className="form-body">
          <StepIndicator current={currentStep} />

          <div className="step-heading">
            <h2>{STEP_LABELS[currentStep - 1]}</h2>
            <p>
              {currentStep === 1 && 'Provide your contact information and request type.'}
              {currentStep === 2 && 'Provide the event details for your image layout request.'}
              {currentStep === 3 && 'Attach any supporting images for the request.'}
            </p>
          </div>

          {currentStep === 1 && (
            <form onSubmit={handleNextStep}>
              <div className="fields-stack">
                <Field label="Name" icon={<User size={14} />}>
                  <input type="text" name="name" value={formData.name} onChange={handleChange} required placeholder="Juan dela Cruz" className="form-input" />
                </Field>
                <Field label="Email Address" icon={<Mail size={14} />}>
                  <input type="email" name="email" value={formData.email} onChange={handleChange} required placeholder="you@example.com" className="form-input" />
                </Field>
                <Field label="Barangay / Location" icon={<MapPin size={14} />}>
                  <div className="select-wrapper">
                    <select name="barangay" value={formData.barangay} onChange={handleChange} required className="form-select">
                      <option value="" disabled>Select barangay…</option>
                      {BARANGAY_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                      ))}
                    </select>
                    <span className="select-chevron"><ChevronDown size={16} /></span>
                  </div>
                </Field>
                <Field label="Service Category" icon={<Tag size={14} />}>
                  <input type="text" name="serviceCategory" value={formData.serviceCategory} readOnly className="form-input" />
                </Field>
                <Field label="Select Request Type" icon={<FileText size={14} />}>
                  <div className="select-wrapper">
                    <select name="requestType" value={formData.requestType} onChange={handleChange} required className="form-select">
                      <option value="" disabled>Choose a request type…</option>
                      <option value="Tarpaulin Layout">Tarpaulin Layout</option>
                      <option value="Poster Design">Poster Design</option>
                      <option value="Logo Branding">Logo / Branding Editing</option>
                    </select>
                    <span className="select-chevron"><ChevronDown size={16} /></span>
                  </div>
                </Field>
              </div>

              <div className="form-footer">
                <button type="button" className="btn-back-link" onClick={() => navigate('/services')}>
                  <ArrowLeft size={12} /> Back to Services
                </button>
                <button type="submit" className="btn-primary">Next</button>
              </div>
            </form>
          )}

          {currentStep === 2 && (
            <form onSubmit={handleNextStep}>
              <div className="fields-stack">
                <Field label="Media Type" icon={<Tag size={14} />}>
                  <div className="select-wrapper">
                    <select name="mediaType" value={formData.mediaType} onChange={handleChange} required className="form-select">
                      <option value="" disabled>Choose media type…</option>
                      <option value="Digital Formatting">Digital Format</option>
                      <option value="Print Ready">Print Format</option>
                    </select>
                    <span className="select-chevron"><ChevronDown size={16} /></span>
                  </div>
                </Field>
                <Field label="Date of Event" icon={<Calendar size={14} />}>
                  <input type="date" name="dateOfEvent" value={formData.dateOfEvent} onChange={handleChange} required className="form-input" />
                </Field>
                <Field label="Event Type" icon={<Type size={14} />}>
                  <input type="text" name="eventType" value={formData.eventType} onChange={handleChange} required placeholder="e.g. Town Fiesta 2026" className="form-input" />
                </Field>
                <Field label="Time Start" icon={<Clock size={14} />}>
                  <input type="time" name="timeStart" value={formData.timeStart} onChange={handleChange} required className="form-input" />
                </Field>
                <Field label="Time End" icon={<Clock size={14} />}>
                  <input type="time" name="timeEnd" value={formData.timeEnd} onChange={handleChange} required className="form-input" />
                </Field>
                <Field label="Venue" icon={<MapPin size={14} />}>
                  <input type="text" name="venue" value={formData.venue} onChange={handleChange} required placeholder="Event venue or location" className="form-input" />
                </Field>
                <Field label="Details" icon={<AlignLeft size={14} />}>
                  <textarea name="details" rows="5" value={formData.details} onChange={handleChange} required placeholder="Briefly describe the event or announcement…" className="form-textarea" />
                </Field>
              </div>

              <div className="form-footer">
                <button type="button" className="btn-secondary" onClick={handleBackStep}>Back</button>
                <button type="submit" className="btn-primary">Next</button>
              </div>
            </form>
          )}

          {currentStep === 3 && (
            <form onSubmit={handleSubmitAll}>
              <div className="fields-stack">
                <Field label="Image Type" icon={<ImageIcon size={14} />}>
                  <div className="select-wrapper">
                    <select name="imageType" value={formData.imageType} onChange={handleChange} required className="form-select">
                      <option value="" disabled>Choose image type…</option>
                      <option value="Tarpaulin">Tarpaulin</option>
                      <option value="Poster">Poster / Banner</option>
                      <option value="Social Media Graphic">Social Media Graphic</option>
                      <option value="Infographics">Infographics</option>
                    </select>
                    <span className="select-chevron"><ChevronDown size={16} /></span>
                  </div>
                </Field>
                <Field label="Width" icon={<Type size={14} />}>
                  <input type="text" name="materialWidth" value={formData.materialWidth} onChange={handleChange} placeholder="e.g. 4ft" required className="form-input" />
                </Field>
                <Field label="Height" icon={<Type size={14} />}>
                  <input type="text" name="materialHeight" value={formData.materialHeight} onChange={handleChange} placeholder="e.g. 6ft" required className="form-input" />
                </Field>
                <Field label="Include Printing request" icon={<Tag size={14} />}>
                  <div className="select-wrapper">
                    <select name="includePrinting" value={formData.includePrinting} onChange={handleChange} required className="form-select">
                      <option value="" disabled>Choose option…</option>
                      <option value="YES">YES</option>
                      <option value="NO">NO</option>
                    </select>
                    <span className="select-chevron"><ChevronDown size={16} /></span>
                  </div>
                </Field>
              </div>

              <div className="upload-stack">
                <UploadZone
                  label="Insert image/s to be included if any"
                  hint="PNG, JPG, JPEG"
                  icon={ImageIcon}
                  accept="image/*"
                  file={files.includedImage}
                  onChange={(f) => setFiles((prev) => ({ ...prev, includedImage: f }))}
                />
                <UploadZone
                  label="Soft copy of logo/s to be included if any"
                  hint="PNG, JPG, JPEG"
                  icon={ImageIcon}
                  accept="image/*"
                  file={files.logoCopy}
                  onChange={(f) => setFiles((prev) => ({ ...prev, logoCopy: f }))}
                />
              </div>

              {submitError && <div className="error-message">{submitError}</div>}

              <div className="form-footer">
                <button type="button" className="btn-secondary" onClick={handleBackStep}>Back</button>
                <button type="submit" className="btn-primary" disabled={isSubmitting}>{isSubmitting ? 'Submitting...' : 'Submit Request'}</button>
              </div>
            </form>
          )}
        </div>
      </div>
      <p className="form-caption">Municipality of Gumaca, Quezon · Public Information Office</p>
    </div>
  );
}

function Field({ label, icon, children }) {
  return (
    <div className="field">
      <label className="field-label">
        {icon}
        {label}
      </label>
      {children}
    </div>
  );
}

function UploadZone({ label, hint, icon: Icon, accept, file, onChange }) {
  const ref = useRef(null);
  const [drag, setDrag] = useState(false);
  const zoneClass = ['upload-zone', drag ? 'drag-over' : '', file ? 'has-file' : ''].filter(Boolean).join(' ');

  return (
    <div className="field">
      <label className="field-label">{label}</label>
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
              <button className="upload-remove" type="button" onClick={(e) => { e.stopPropagation(); onChange(null); }}>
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
