import axiosInstance from './axios';

export const fetchCurrentUserProfile = () =>
  axiosInstance.get('/auth/profile');

export const updateCurrentUserProfile = (updates) =>
  axiosInstance.put('/auth/profile', updates);

export const fetchUserPreferences = (userId) =>
  axiosInstance.get(`/user-settings/preferences/${encodeURIComponent(userId)}`);

export const updateUserPreferences = (userId, preferences) =>
  axiosInstance.put(
    `/user-settings/preferences/${encodeURIComponent(userId)}`,
    preferences
  );
