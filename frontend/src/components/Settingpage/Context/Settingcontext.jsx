import { createContext, useContext, useEffect, useState } from 'react';
import {
  fetchCurrentUserProfile,
  fetchUserPreferences,
  updateCurrentUserProfile,
  updateUserPreferences,
} from '../../../api/userSettingsApi';

const AUTH_KEY = 'cityspace_user';
const DEFAULT_LANGUAGE = 'English';
const DEFAULT_THEME = 'Light';

const readAuthUser = () => {
  try {
    return JSON.parse(localStorage.getItem(AUTH_KEY) || 'null');
  } catch (error) {
    console.error('Unable to read the signed-in user:', error);
    return null;
  }
};

const getUserId = (user) => {
  const id = user?.authId ?? user?.userId ?? user?.id;
  return id === undefined || id === null || id === '' ? null : String(id);
};

const toProfile = (data = {}, fallback = {}) => ({
  name: data.name || data.fullName || fallback.name || fallback.fullName || '',
  email: data.email || fallback.email || '',
  phone: data.phone || data.mobile || fallback.phone || fallback.mobile || '',
  imageUrl:
    data.profilePicture ||
    data.picture ||
    data.photoURL ||
    data.imageUrl ||
    fallback.profilePicture ||
    fallback.picture ||
    fallback.photoURL ||
    fallback.imageUrl ||
    '',
});

const getErrorMessage = (error, fallback) =>
  (typeof error.response?.data === 'string'
    ? error.response.data
    : error.response?.data?.message) ||
  error.message ||
  fallback;

const getSavedTheme = () => {
  try {
    const savedTheme = localStorage.getItem('cityspace_theme');
    return ['Light', 'Dark', 'System Default'].includes(savedTheme) ? savedTheme : 'Light';
  } catch (error) {
    console.error('Unable to load the saved theme:', error);
    return 'Light';
  }
};
const SettingsContext = createContext(null);
export function SettingsProvider({ children }) {
  const [authUser] = useState(readAuthUser);
  const [bookingUpdates, setBookingUpdates] = useState(true);
  const [eventReminders, setEventReminders] = useState(true);
  const [language, setLanguageState] = useState(DEFAULT_LANGUAGE);
  const [theme, setThemeState] = useState(getSavedTheme);
  const [currentLocation, setCurrentLocation] = useState('Chennai');
  const [profile, setProfile] = useState(() => toProfile(authUser || {}));
  const [profileLoading, setProfileLoading] = useState(Boolean(authUser?.token));
  const [profileError, setProfileError] = useState('');
  const [preferencesLoading, setPreferencesLoading] = useState(Boolean(authUser?.token));
  const [preferencesError, setPreferencesError] = useState('');
  const [activeModal, setActiveModal] = useState(null);

  useEffect(() => {
    let isActive = true;

    if (!authUser?.token) {
      setProfileLoading(false);
      setProfileError('Please sign in to load your profile.');
      return () => {
        isActive = false;
      };
    }

    fetchCurrentUserProfile()
      .then(({ data }) => {
        if (!isActive) return;
        const nextProfile = toProfile(data, authUser);
        setProfile(nextProfile);
        setProfileError('');

        const storedUser = readAuthUser();
        if (storedUser) {
          try {
            localStorage.setItem(
              AUTH_KEY,
              JSON.stringify({
                ...storedUser,
                ...data,
                profilePicture: nextProfile.imageUrl,
              })
            );
            window.dispatchEvent(new Event('auth-change'));
          } catch (error) {
            console.error('Unable to save the refreshed profile locally:', error);
          }
        }
      })
      .catch((error) => {
        if (!isActive) return;
        console.error('Unable to load the signed-in profile:', error);
        setProfileError(getErrorMessage(error, 'Unable to load your profile.'));
      })
      .finally(() => {
        if (isActive) setProfileLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [authUser]);

  useEffect(() => {
    let isActive = true;
    const userId = getUserId(authUser);

    if (!authUser?.token || !userId) {
      setPreferencesLoading(false);
      setPreferencesError('Unable to identify the signed-in account for preferences.');
      return () => {
        isActive = false;
      };
    }

    fetchUserPreferences(userId)
      .then(({ data }) => {
        if (!isActive) return;
        setLanguageState(data.language || DEFAULT_LANGUAGE);
        setThemeState(data.theme || DEFAULT_THEME);
        setPreferencesError('');
      })
      .catch((error) => {
        if (!isActive) return;
        console.error('Unable to load user preferences:', error);
        setPreferencesError(
          getErrorMessage(error, 'Unable to load your preferences.')
        );
      })
      .finally(() => {
        if (isActive) setPreferencesLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [authUser]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme === 'Dark' ? 'dark' : 'light';
    try {
      localStorage.setItem('cityspace_theme', theme);
    } catch (error) {
      console.error('Unable to save the selected theme:', error);
    }
  }, [theme]);

  const persistProfile = (nextProfile) => {
    const storedUser = readAuthUser();
    if (!storedUser) return;

    try {
      localStorage.setItem(
        AUTH_KEY,
        JSON.stringify({
          ...storedUser,
          name: nextProfile.name,
          email: nextProfile.email,
          phone: nextProfile.phone,
          profilePicture: nextProfile.imageUrl,
        })
      );
      window.dispatchEvent(new Event('auth-change'));
    } catch (error) {
      console.error('Unable to save the updated profile locally:', error);
    }
  };

  const updateProfile = async (updates) => {
    if (!authUser?.token) {
      throw new Error('Please sign in again to update your profile.');
    }

    const request = {};
    if (updates.name !== undefined) {
      const nextName = updates.name.trim();
      if (!nextName) throw new Error('Name cannot be empty.');
      if (nextName !== profile.name) request.name = nextName;
    }

    const nextPhone = updates.phone?.trim();
    if (nextPhone !== undefined && nextPhone !== profile.phone) {
      let normalizedPhone = nextPhone.replace(/\D/g, '');
      if (normalizedPhone.length === 12 && normalizedPhone.startsWith('91')) {
        normalizedPhone = normalizedPhone.slice(2);
      }
      if (normalizedPhone && !/^\d{10}$/.test(normalizedPhone)) {
        throw new Error('Enter a valid 10-digit phone number.');
      }
      request.phone = normalizedPhone;
    }

    if (updates.imageUrl !== undefined && updates.imageUrl !== profile.imageUrl) {
      request.profilePicture = updates.imageUrl;
    }

    if (Object.keys(request).length === 0) return profile;

    const { data } = await updateCurrentUserProfile(request);
    const nextProfile = toProfile(data, { ...profile, ...updates });
    setProfile(nextProfile);
    setProfileError('');
    persistProfile(nextProfile);
    return nextProfile;
  };

  const savePreferences = async (nextLanguage, nextTheme) => {
    if (!authUser?.token) {
      throw new Error('Please sign in again to update your preferences.');
    }
    const userId = getUserId(authUser);
    if (!userId) {
      throw new Error('Unable to identify the signed-in account.');
    }

    const { data } = await updateUserPreferences(userId, {
      language: nextLanguage,
      theme: nextTheme,
    });
    setLanguageState(data.language || nextLanguage);
    setThemeState(data.theme || nextTheme);
    setPreferencesError('');
  };

  const setLanguage = (nextLanguage) =>
    savePreferences(nextLanguage, theme);
  const setTheme = (nextTheme) =>
    savePreferences(language, nextTheme);

  const openModal = (name) => setActiveModal(name);
  const closeModal = () => setActiveModal(null);

  return (
    <SettingsContext.Provider
      value={{
        bookingUpdates, setBookingUpdates,
        eventReminders, setEventReminders,
        language, setLanguage,
        theme, setTheme,
        currentLocation, setCurrentLocation,
        profile, setProfile, updateProfile,
        profileLoading, profileError,
        preferencesLoading, preferencesError,
        activeModal, openModal, closeModal,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}
export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
}
