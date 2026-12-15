const GOOGLE_PROFILE_KEY = 'cityspace_google_profile';
const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

let activeGoogleCallback = null;
let initializedClientId = null;
let gsiLoadPromise = null;

const loadGoogleScript = () => {
  if (window.google?.accounts?.id) {
    return Promise.resolve();
  }
  if (gsiLoadPromise) {
    return gsiLoadPromise;
  }

  gsiLoadPromise = new Promise((resolve) => {
    const existingScript = document.querySelector(`script[src="${GSI_SCRIPT_SRC}"]`);
    if (existingScript) {
      if (window.google?.accounts?.id) {
        resolve();
        return;
      }
      existingScript.addEventListener('load', () => resolve(), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = GSI_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    document.body.appendChild(script);
  });

  return gsiLoadPromise;
};

export const mountGoogleSignInButton = ({
  clientId,
  container,
  callback,
  buttonOptions,
}) => {
  if (!clientId || !container) {
    return () => {};
  }

  let cancelled = false;
  activeGoogleCallback = callback;

  loadGoogleScript().then(() => {
    if (cancelled || !window.google?.accounts?.id || !container.isConnected) {
      return;
    }

    if (initializedClientId !== clientId) {
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: (response) => {
          if (activeGoogleCallback) {
            activeGoogleCallback(response);
          }
        },
      });
      initializedClientId = clientId;
    }

    container.innerHTML = '';
    window.google.accounts.id.renderButton(container, buttonOptions);
  });

  return () => {
    cancelled = true;
  };
};

export const cacheGoogleProfile = (profile) => {
  if (profile) localStorage.setItem(GOOGLE_PROFILE_KEY, JSON.stringify(profile));
};

export const getCachedGoogleProfile = (email) => {
  try {
    const profile = JSON.parse(localStorage.getItem(GOOGLE_PROFILE_KEY) || 'null');
    if (!email || !profile) return profile;
    return profile.email?.toLowerCase() === String(email).toLowerCase() ? profile : null;
  } catch {
    return null;
  }
};
