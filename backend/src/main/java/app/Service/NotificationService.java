package app.service;

import app.dto.response.NotificationListResponse;

public interface NotificationService {

    // Create notification
    int createNotification(
            String userId,
            String title,
            String message,
            String notificationType,
            String referenceId
    );

    // Get notifications with pagination
    NotificationListResponse getNotifications(
            String userId, int page, int size);

    // Get unread notification count
    Long getUnreadCount(String userId);

    // Mark individual notification as read
    boolean markAsRead(Long notificationId, String userId);

    // Mark all notifications as read
    int markAllAsRead(String userId);

    // Delete notification
    boolean deleteNotification(Long notificationId, String userId);
}