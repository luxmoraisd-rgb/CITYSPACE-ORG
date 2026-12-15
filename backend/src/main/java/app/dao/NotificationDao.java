package app.dao;

import java.util.List;

import app.dto.response.NotificationResponse;

public interface NotificationDao {
	
	 // Create notification
    int createNotification(
            String userId,
            String title,
            String message,
            String notificationType,
            String referenceId
    );

    List<NotificationResponse> getNotifications(
            String userId, int limit, int offset);

    Long getTotalNotifications(String userId);

    Long getUnreadCount(String userId);

    boolean markAsRead(Long notificationId, String userId);

    int markAllAsRead(String userId);

    boolean deleteNotification(Long notificationId, String userId);
}