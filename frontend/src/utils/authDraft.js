// ==========================================================================
// 🔐 AUTH DRAFT PERSISTENCE UTILITY
// Preserves entered login / register / forgot-password form details across:
// - Switching browser tabs (or background tab discards)
// - Navigating between pages (e.g. Terms, Privacy, Signin <-> Signup, Home)
// - Page reloads / browser refreshes
// Cleared automatically on successful authentication.
// ==========================================================================

const SIGNIN_DRAFT_KEY = 'cityspace_auth_signin_draft';
const SIGNUP_DRAFT_KEY = 'cityspace_auth_signup_draft';
const FORGOT_DRAFT_KEY = 'cityspace_auth_forgot_draft';

const safeGet = (key) => {
  try {
    const sessionVal = sessionStorage.getItem(key);
    if (sessionVal) return JSON.parse(sessionVal);
  } catch {
    // ignore
  }

  try {
    const localVal = localStorage.getItem(key);
    if (localVal) return JSON.parse(localVal);
  } catch {
    // ignore
  }

  return null;
};

const safeSet = (key, data) => {
  try {
    const str = JSON.stringify(data);
    sessionStorage.setItem(key, str);
    localStorage.setItem(key, str);
  } catch {
    // ignore storage quota / sandbox issues
  }
};

const safeRemove = (key) => {
  try {
    sessionStorage.removeItem(key);
  } catch {
    // ignore
  }

  try {
    localStorage.removeItem(key);
  } catch {
    // ignore
  }
};

// --- Sign In Draft ---
export const getSigninDraft = () => safeGet(SIGNIN_DRAFT_KEY);
export const saveSigninDraft = (data) => safeSet(SIGNIN_DRAFT_KEY, data);
export const clearSigninDraft = () => safeRemove(SIGNIN_DRAFT_KEY);

// --- Sign Up Draft ---
export const getSignupDraft = () => safeGet(SIGNUP_DRAFT_KEY);
export const saveSignupDraft = (data) => safeSet(SIGNUP_DRAFT_KEY, data);
export const clearSignupDraft = () => safeRemove(SIGNUP_DRAFT_KEY);

// --- Forgot Password Draft ---
export const getForgotDraft = () => safeGet(FORGOT_DRAFT_KEY);
export const saveForgotDraft = (data) => safeSet(FORGOT_DRAFT_KEY, data);
export const clearForgotDraft = () => safeRemove(FORGOT_DRAFT_KEY);

// --- Clear All on Successful Auth ---
export const clearAllAuthDrafts = () => {
  clearSigninDraft();
  clearSignupDraft();
  clearForgotDraft();
};

// --- Check and clean drafts when page is manually reloaded/refreshed ---
export const checkAndCleanReload = (key, sessionTimeKey) => {
  try {
    const navEntries = performance.getEntriesByType('navigation');
    const isReload =
      (navEntries && navEntries[0]?.type === 'reload') ||
      (window.performance && window.performance.navigation?.type === 1);
    const lastOrigin = sessionStorage.getItem(sessionTimeKey);
    const currentOrigin = String(
      performance.timeOrigin || window.performance?.timing?.navigationStart || Date.now()
    );

    if (isReload && lastOrigin !== currentOrigin) {
      safeRemove(key);
      sessionStorage.setItem(sessionTimeKey, currentOrigin);
      return true;
    }
  } catch {
    // ignore
  }
  return false;
};

export const isSigninReloaded = () => checkAndCleanReload(SIGNIN_DRAFT_KEY, 'cs_signin_last_time_origin');
export const isSignupReloaded = () => checkAndCleanReload(SIGNUP_DRAFT_KEY, 'cs_signup_last_time_origin');
export const isForgotReloaded = () => checkAndCleanReload(FORGOT_DRAFT_KEY, 'cs_forgot_last_time_origin');
