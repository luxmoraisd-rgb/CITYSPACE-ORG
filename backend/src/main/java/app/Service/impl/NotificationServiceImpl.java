package app.service.impl;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import app.dao.NotificationDao;
import app.dto.response.NotificationListResponse;
import app.dto.response.NotificationResponse;
import app.service.NotificationService;

@Service
public class NotificationServiceImpl implements NotificationService {

    @Autowired
    private NotificationDao notificationDao;
    
 // ==========================================
 // CREATE NOTIFICATION
 // ==========================================

 @Override
 public int createNotification(
         String userId,
         String title,
         String message,
         String notificationType,
         String referenceId) {

     return notificationDao.createNotification(
             userId,
             title,
             message,
             notificationType,
             referenceId
     );
 }

    // Get notifications with pagination
    @Override
    public NotificationListResponse getNotifications(
            String userId, int page, int size) {

        // Validate pagination
        if (page < 0) {
            throw new IllegalArgumentException(
                    "Page number cannot be negative");
        }

        if (size <= 0 || size > 100) {
            throw new IllegalArgumentException(
                    "Page size must be between 1 and 100");
        }

        // Calculate offset
        int offset = Math.multiplyExact(page, size);

        // Fetch notification records
        List<NotificationResponse> notifications =
                notificationDao.getNotifications(userId, size, offset);

        // Get total notification count
        Long totalNotifications =
                notificationDao.getTotalNotifications(userId);

        // Get unread notification count
        Long unreadCount =
                notificationDao.getUnreadCount(userId);

        // Calculate total pages
        int totalPages = (int) Math.ceil(
                (double) totalNotifications / size);

        // Prepare response
        return new NotificationListResponse(
                notifications,
                page,
                size,
                totalNotifications,
                totalPages,
                unreadCount
        );
    }

    // Get unread notification count
    @Override
    public Long getUnreadCount(String userId) {

        return notificationDao.getUnreadCount(userId);
    }

    // Mark individual notification as read
    @Override
    public boolean markAsRead(Long notificationId, String userId) {

        return notificationDao.markAsRead(
                notificationId, userId);
    }

    // Mark all notifications as read
    @Override
    public int markAllAsRead(String userId) {

        return notificationDao.markAllAsRead(userId);
    }

    // Delete notification
    @Override
    public boolean deleteNotification(
            Long notificationId, String userId) {

        return notificationDao.deleteNotification(
                notificationId, userId);
    }
}