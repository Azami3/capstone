import axios from 'axios';

// ─── Base Axios Instance ──────────────────────────────────────────────────────
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

const storedAccessToken = localStorage.getItem('adminAccessToken');
if (storedAccessToken) {
  api.defaults.headers.common.Authorization = `Bearer ${storedAccessToken}`;
}

// ─── Auto-refresh logic for expired access tokens ──────────────────────────
let isRefreshing = false;
let refreshSubscribers = [];

function subscribeTokenRefresh(cb) {
  refreshSubscribers.push(cb);
}

function onRefreshed(token) {
  refreshSubscribers.forEach((cb) => cb(token));
  refreshSubscribers = [];
}

async function attemptRefresh() {
  const refresh = localStorage.getItem('adminRefreshToken');
  if (!refresh) throw new Error('No refresh token available');

  // Use a bare axios instance to avoid interceptor recursion
  const refreshResp = await axios.post(`${api.defaults.baseURL}/auth/refresh/`, { refresh });
  const newAccess = refreshResp.data?.access;
  if (!newAccess) throw new Error('Refresh did not return access token');
  localStorage.setItem('adminAccessToken', newAccess);
  api.defaults.headers.common.Authorization = `Bearer ${newAccess}`;
  return newAccess;
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const data = error.response?.data || {};

    // If unauthorized and token expired / not valid, try refresh once
    const tokenExpired = data?.code === 'token_not_valid' || (data?.detail && String(data.detail).toLowerCase().includes('expired'));
    if (status === 401 && tokenExpired && !originalRequest._retry) {
      if (isRefreshing) {
        // Queue the request until refresh completes
        return new Promise((resolve, reject) => {
          subscribeTokenRefresh((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            resolve(api(originalRequest));
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const newToken = await attemptRefresh();
        onRefreshed(newToken);
        return api(originalRequest);
      } catch (err) {
        // Refresh failed — clear stored tokens and redirect to login
        localStorage.removeItem('adminAccessToken');
        localStorage.removeItem('adminRefreshToken');
        isRefreshing = false;
        refreshSubscribers = [];
        // if in browser context, navigate to admin login
        if (typeof window !== 'undefined') window.location.href = '/admin/login';
        return Promise.reject(err);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

// ─── Request Type Map ─────────────────────────────────────────────────────────
// Maps each form's service category to the backend's request_type key
const publicApi = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

async function getBrowserLocation() {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return {};
  }

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: Number(position.coords.latitude.toFixed(6)),
          longitude: Number(position.coords.longitude.toFixed(6)),
        });
      },
      () => resolve({}),
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  });
}

const userStorageKeys = {
  access: 'userAccessToken',
  refresh: 'userRefreshToken',
};

const userApi = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

const storedUserAccessToken = localStorage.getItem(userStorageKeys.access);
if (storedUserAccessToken) {
  userApi.defaults.headers.common.Authorization = `Bearer ${storedUserAccessToken}`;
}

export function setUserAuthTokens(access, refresh) {
  localStorage.setItem(userStorageKeys.access, access);
  localStorage.setItem(userStorageKeys.refresh, refresh);
  userApi.defaults.headers.common.Authorization = `Bearer ${access}`;
}

export function clearUserAuthTokens() {
  localStorage.removeItem(userStorageKeys.access);
  localStorage.removeItem(userStorageKeys.refresh);
  delete userApi.defaults.headers.common.Authorization;
}

export default api;
export { publicApi, userApi };

export function isValidEmail(email) {
  if (!email || typeof email !== 'string') return false;
  const normalized = email.trim().toLowerCase();
  return normalized.endsWith('.com') && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized);
}

export const REQUEST_TYPE_MAP = {
  'Request for Social Media Announcements': 'social_media',
  'Request for Image Layout or Editing': 'image_editing',
  'Request for Printed Media or Publications': 'printed_media',
  'Request for Photo Coverage': 'photo_coverage',
  'Request for Video Coverage': 'video_coverage',
  'Request for Video Editing': 'video_editing',
  'Request for Radio Program': 'radio_program',
  // Form 7 uses this exact string:
  '7. Request radio program': 'radio_program',
  'Request for Live Streaming': 'live_streaming',
  // Form 8 uses these exact strings:
  'Request for Live Video Streaming': 'live_streaming',
  'Request for live video streaming': 'live_streaming',
  'Citizen Complaint': 'citizen_complaint',
};

export const SERVICE_CATEGORY_IMAGE_LAYOUT = 'Request for Image Layout or Editing';

// ─── Main Submission Function ─────────────────────────────────────────────────
/**
 * Submits a guest request to the Archive-PIO backend.
 *
 * @param {object} params
 * @param {string} params.name         - Requester's full name
 * @param {string} params.email        - Requester's email address
 * @param {string} params.barangay     - Requester's barangay code
 * @param {string} params.serviceCategory - Must match a key in REQUEST_TYPE_MAP
 * @param {string} params.details      - Full formatted details string
 * @param {File[]} params.files        - Array of File objects (can be empty/null)
 * @returns {Promise<object>}          - The created Request object from the API
 */
export async function submitRequest({ name, email, barangay, serviceCategory, details, files = [] }) {
  const requestType = REQUEST_TYPE_MAP[serviceCategory];
  if (!requestType) {
    throw new Error(`Unknown service category: ${serviceCategory}`);
  }

  // ── Step 1: Create the Requester profile ────────────────────────────────────
  const location = await getBrowserLocation();

  const requesterRes = await publicApi.post('/requesters/', {
    agency_name: name,
    contact_person: name,
    contact_number: 'N/A',   // Forms currently don't collect phone number
    email: email,
    barangay: barangay || null,
    latitude: location.latitude,
    longitude: location.longitude,
  });
  const requester = requesterRes.data;

  // ── Step 2: Create the Request linked to the Requester ─────────────────────
  const requestRes = await publicApi.post('/requests/', {
    requester: requester.requester_id,
    request_type: requestType,
    details: details,
  });
  const request = requestRes.data;

  // ── Step 3: Upload any attachments ─────────────────────────────────────────
  const validFiles = (files || []).filter(Boolean);
  for (const file of validFiles) {
    const formData = new FormData();
    formData.append('request', request.request_id);
    formData.append('file_name', file.name);
    formData.append('file_path', file);

    await publicApi.post('/attachments/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  }

  return request;
}
