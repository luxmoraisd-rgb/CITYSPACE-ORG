import Swal from 'sweetalert2';
import { toast } from 'react-toastify';

export const AUTH_STORAGE_KEY = 'cityspace_user';

/**
 * Checks if the user is currently signed in.
 * @returns {boolean}
 */
export const isUserLoggedIn = () => {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return false;
    const user = JSON.parse(raw);
    if (!user || typeof user !== 'object') return false;
    const token = user.token || user.accessToken || user.jwt;
    if (!token || typeof token !== 'string' || !token.trim()) {
      return false;
    }
    const parts = token.split('.');
    if (parts.length === 3) {
      try {
        const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
        const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
        const payload = JSON.parse(atob(padded));
        if (payload && typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now()) {
          return false;
        }
      } catch {
        return false;
      }
    }
    return Boolean(
      user.email ||
      user.userId ||
      user.id ||
      user.authId ||
      user.fullName ||
      user.name
    );
  } catch {
    return false;
  }
};

/**
 * Retrieves the currently logged-in user profile from localStorage.
 * @returns {object|null}
 */
export const getAuthUser = () => {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

/**
 * Validates authentication before proceeding to a booking.
 * If signed out, displays a warning dialog and toast, prompting the user to sign in first.
 *
 * @param {Function} navigate - React Router navigate function
 * @param {string} [customMessage] - Optional custom warning message
 * @returns {boolean} true if authenticated, false if blocked
 */
export const requireAuthForBooking = (navigate, customMessage) => {
  if (isUserLoggedIn()) {
    return true;
  }

  const message = customMessage || 'Please sign in first to proceed with your booking.';

  // Show toast notification if container is available
  try {
    toast.warn(message, {
      position: 'top-right',
      autoClose: 4000,
      hideProgressBar: false,
      closeOnClick: true,
      pauseOnHover: true,
    });
  } catch {
    // ignore if toast container not mounted
  }

  // Show SweetAlert2 warning modal
  Swal.fire({
    icon: 'warning',
    title: 'Sign In Required',
    text: message,
    footer: '<span style="font-size: 13px; color: #71717a;">First sign in to your CitySpace account, then proceed with booking.</span>',
    showCancelButton: true,
    confirmButtonText: 'Sign In to Proceed',
    cancelButtonText: 'Cancel',
    confirmButtonColor: '#e5a935', // CitySpace emerald green
    cancelButtonColor: '#6b7280',
    background: '#ffffff',
    color: '#18181b',
    iconColor: '#f59e0b',
    reverseButtons: true,
    backdrop: 'rgba(24, 24, 27, 0.45)',
  }).then((result) => {
    if (result.isConfirmed && typeof navigate === 'function') {
      navigate('/signin', {
        state: { from: window.location.pathname },
      });
    }
  });

  return false;
};
