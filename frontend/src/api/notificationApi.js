import axiosInstance from './axios';

// ==========================================
// GET ALL NOTIFICATIONS (paginated)
// ==========================================
export const fetchNotifications = async (page = 0, size = 20) => {
  const res = await axiosInstance.get('/user/notifications', {
    params: { page, size },
  });
  return res.data; // NotificationListResponse
};

// ==========================================
// GET UNREAD COUNT
// ==========================================
export const fetchUnreadCount = async () => {
  const res = await axiosInstance.get('/user/notifications/unread-count');
  return res.data; // number
};

// ==========================================
// MARK SINGLE NOTIFICATION AS READ
// ==========================================
export const markNotificationAsRead = async (id) => {
  const res = await axiosInstance.put(`/user/notifications/${id}/read`);
  return res.data;
};

// ==========================================
// MARK ALL NOTIFICATIONS AS READ
// ==========================================
export const markAllNotificationsAsRead = async () => {
  const res = await axiosInstance.put('/user/notifications/read-all');
  return res.data;
};

// ==========================================
// DELETE NOTIFICATION
// ==========================================
export const deleteNotification = async (id) => {
  const res = await axiosInstance.delete(`/user/notifications/${id}`);
  return res.data;
};

export default {
  fetchNotifications,
  fetchUnreadCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
};
