import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  Video,
  Image as ImageIcon,
  Music,
  ChevronDown,
  Calendar,
  Clock,
  FileText,
  User,
  Mail,
  Tag,
  Layers,
  MapPin,
} from "lucide-react";
import "./1socialmedia.css";
import { submitRequest, isValidEmail } from "../../services/api";
import { BARANGAY_OPTIONS } from "../../services/barangays";

// ─── Constants ────────────────────────────────────────────────────────────────

const STEPS = ["Request Information", "Request Details", "Attachments"];

const REQUEST_TYPES = [
  "Press Release",
  "Social Media Post",
  "Public Announcement",
  "Event Coverage",
  "Official Statement",
];

const MEDIA_TYPES = [
  "Facebook Post",
  "Instagram Story",
  "Twitter/X Thread",
  "YouTube Video",
  "Official Bulletin",
];

const INITIAL = {
  name: "",
  email: "",
  barangay: "",
  requestType: "",
  mediaType: "",
  dateOfEvent: "",
  timeStart: "",
  timeEnd: "",
  event: "",
  details: "",
  video: null,
  image: null,
  audio: null,
};

// ─── Sub-components ───────────────────────────────────────────────────────────

function StepIndicator({ current }) {
  return (
    <div className="step-indicator">
      {STEPS.map((label, idx) => {
        const isActive = idx === current;
        const isDone = idx < current;
        const stateClass = isDone ? "done" : isActive ? "active" : "pending";

        return (
          <div key={idx} className="step-item">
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
                <div
                  className="step-connector-fill"
                  style={{ width: isDone ? "100%" : "0%" }}
                />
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

function TextInput({ value, onChange, placeholder, type = "text", disabled }) {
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

function SelectInput({ value, onChange, options, placeholder = "Select an option" }) {
  return (
    <div className="select-wrapper">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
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

  const zoneClass = [
    "upload-zone",
    drag ? "drag-over" : "",
    file ? "has-file" : "",
  ]
    .filter(Boolean)
    .join(" ");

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
        <div className={`upload-icon-wrap ${file ? "filled" : "empty"}`}>
          <Icon />
        </div>
        {file ? (
          <div className="upload-text">
            <p className="upload-filename">{file.name}</p>
            <button
              className="upload-remove"
              onClick={(e) => {
                e.stopPropagation();
                onChange(null);
              }}
            >
              Remove
            </button>
          </div>
        ) : (
          <div className="upload-text">
            <p>Click or drag to upload</p>
            <span>{hint}</span>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Form Steps ───────────────────────────────────────────────────────────────

function Step1({ data, onChange }) {
  return (
    <div className="fields-stack">
      <div className="field">
        <FieldLabel icon={User}>Name</FieldLabel>
        <TextInput
          value={data.name}
          onChange={(v) => onChange("name", v)}
          placeholder="Enter your full name"
        />
      </div>
      <div className="field">
        <FieldLabel icon={Mail}>Email Address</FieldLabel>
        <TextInput
          value={data.email}
          onChange={(v) => onChange("email", v)}
          placeholder="your@email.com"
          type="email"
        />
      </div>
      <div className="field">
        <FieldLabel icon={MapPin}>Barangay</FieldLabel>
        <div className="select-wrapper">
          <select
            value={data.barangay}
            onChange={(e) => onChange("barangay", e.target.value)}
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
        <TextInput value="Request for Social Media Announcements" disabled />
      </div>
      <div className="field">
        <FieldLabel icon={Layers}>Select Request Type</FieldLabel>
        <SelectInput
          value={data.requestType}
          onChange={(v) => onChange("requestType", v)}
          options={REQUEST_TYPES}
          placeholder="Choose a request type"
        />
      </div>
    </div>
  );
}

function Step2({ data, onChange }) {
  return (
    <div className="fields-stack">
      <div className="field">
        <FieldLabel icon={Layers}>Media Type</FieldLabel>
        <SelectInput
          value={data.mediaType}
          onChange={(v) => onChange("mediaType", v)}
          options={MEDIA_TYPES}
          placeholder="Choose a media type"
        />
      </div>
      <div className="field">
        <FieldLabel icon={Calendar}>Date of Event</FieldLabel>
        <TextInput
          value={data.dateOfEvent}
          onChange={(v) => onChange("dateOfEvent", v)}
          type="date"
        />
      </div>
      <div className="time-grid">
        <div className="field">
          <FieldLabel icon={Clock}>Time Start</FieldLabel>
          <TextInput
            value={data.timeStart}
            onChange={(v) => onChange("timeStart", v)}
            type="time"
          />
        </div>
        <div className="field">
          <FieldLabel icon={Clock}>Time End</FieldLabel>
          <TextInput
            value={data.timeEnd}
            onChange={(v) => onChange("timeEnd", v)}
            type="time"
          />
        </div>
      </div>
      <div className="field">
        <FieldLabel icon={FileText}>Event Name</FieldLabel>
        <TextInput
          value={data.event}
          onChange={(v) => onChange("event", v)}
          placeholder="Enter event name"
        />
      </div>
      <div className="field">
        <FieldLabel icon={FileText}>Details</FieldLabel>
        <textarea
          value={data.details}
          onChange={(e) => onChange("details", e.target.value)}
          placeholder="Describe the event or announcement details..."
          rows={4}
          className="form-textarea"
        />
      </div>
    </div>
  );
}

function Step3({ data, onFileChange }) {
  return (
    <div className="upload-stack">
      <UploadZone
        label="Video (if any)"
        hint="MP4, WebM, MOV"
        icon={Video}
        accept="video/mp4,video/webm,video/quicktime"
        file={data.video}
        onChange={(f) => onFileChange("video", f)}
      />
      <UploadZone
        label="Image (if any)"
        hint="PNG, JPG, JPEG"
        icon={ImageIcon}
        accept="image/png,image/jpeg"
        file={data.image}
        onChange={(f) => onFileChange("image", f)}
      />
      <UploadZone
        label="Audio (if any)"
        hint="MP3, WAV, M4A"
        icon={Music}
        accept="audio/mpeg,audio/wav,audio/mp4"
        file={data.audio}
        onChange={(f) => onFileChange("audio", f)}
      />
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function RequestForm() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [data, setData] = useState(INITIAL);

  function handleChange(k, v) {
    setData((d) => ({ ...d, [k]: v }));
  }

  function handleFileChange(k, f) {
    setData((d) => ({ ...d, [k]: f }));
  }

  async function handleSubmit() {
    if (isSubmitting) {
      return;
    }

    setSubmitError("");
    setIsSubmitting(true);

    const details = [
      `Request Type: ${data.requestType || "N/A"}`,
      `Media Type: ${data.mediaType || "N/A"}`,
      `Date of Event: ${data.dateOfEvent || "N/A"}`,
      `Time Start: ${data.timeStart || "N/A"}`,
      `Time End: ${data.timeEnd || "N/A"}`,
      `Event Name: ${data.event || "N/A"}`,
      `Details: ${data.details || "N/A"}`,
    ].join("\n");

    try {
      await submitRequest({
        name: data.name,
        email: data.email,
        barangay: data.barangay,
        serviceCategory: "Request for Social Media Announcements",
        details,
        files: [data.video, data.image, data.audio].filter(Boolean),
      });

      setSubmitted(true);
    } catch (err) {
      const errorMessage = err.response?.data
        ? JSON.stringify(err.response.data)
        : err.message;
      setSubmitError(`Submission failed: ${errorMessage}`);
      console.error("Social media request submit error:", err);
    } finally {
      setIsSubmitting(false);
    }
  }

  function canProceed() {
    if (step === 0) return data.name.trim() && isValidEmail(data.email) && data.barangay.trim() && data.requestType;
    if (step === 1) return data.mediaType && data.dateOfEvent && data.event;
    return true;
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
            Your request has been submitted to the Gumaca Public Information
            Office. We'll get back to you via email shortly.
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
        {/* Header */}
        <div className="form-header">
          <div className="form-header-inner">
            <div className="form-seal">
              <img
                src="https://upload.wikimedia.org/wikipedia/commons/thumb/8/80/Seal_of_Gumaca%2C_Quezon.png/240px-Seal_of_Gumaca%2C_Quezon.png"
                alt="Gumaca Seal"
                onError={(e) => {
                  e.target.style.display = "none";
                }}
              />
            </div>
            <div>
              <h1 className="form-title">Gumaca Public Information Office</h1>
              <p className="form-subtitle">Social Media Announcement Request</p>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="form-body">
          <StepIndicator current={step} />

          <div className="step-heading">
            <h2>{STEPS[step]}</h2>
            <p>
              {step === 0 && "Provide your contact information and request type."}
              {step === 1 && "Describe the event details for your announcement."}
              {step === 2 && "Attach any relevant media files (optional)."}
            </p>
          </div>

          {step === 0 && <Step1 data={data} onChange={handleChange} />}
          {step === 1 && <Step2 data={data} onChange={handleChange} />}
          {step === 2 && <Step3 data={data} onFileChange={handleFileChange} />}

          {/* Navigation */}
          <div className="form-footer">
            {step > 0 ? (
              <button
                className="btn-secondary"
                onClick={() => setStep((s) => s - 1)}
              >
                <ChevronLeft size={16} />
                Back
              </button>
            ) : (
              <button type="button" className="btn-back-link" onClick={() => navigate('/services')}>
                <ChevronLeft size={12} />
                Back to Services
              </button>
            )}

            {step < STEPS.length - 1 ? (
              <button
                className="btn-primary"
                onClick={() => setStep((s) => s + 1)}
                disabled={!canProceed()}
              >
                Next
              </button>
            ) : (
              <button
                className="btn-primary"
                onClick={handleSubmit}
                disabled={isSubmitting}
              >
                {isSubmitting ? "Submitting..." : "Submit Request"}
              </button>
            )}
          </div>
          {submitError && <div className="submit-error">{submitError}</div>}
        </div>
      </div>

      <p className="form-caption">
        Municipality of Gumaca, Quezon · Public Information Office
      </p>
    </div>
  );
}
