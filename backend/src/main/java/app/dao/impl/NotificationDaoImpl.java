
package app.dao.impl;

import java.util.Collections;
import java.util.List;

import jakarta.annotation.PostConstruct;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import app.dao.NotificationDao;
import app.dto.response.NotificationResponse;
import app.mapper.NotificationRowMapper;

@Repository
public class NotificationDaoImpl implements NotificationDao {

    private static final Logger logger = LoggerFactory.getLogger(NotificationDaoImpl.class);

    // ==========================================
    // JDBC TEMPLATE
    // ==========================================

    @Autowired
    private JdbcTemplate jdbcTemplate;

    // ==========================================
    // ROW MAPPER
    // ==========================================

    @Autowired
    private NotificationRowMapper notificationRowMapper;

    // ==========================================
    // SQL QUERIES
    // ==========================================

    @Value("${notification.create}")
    private String createNotificationQuery;

    @Value("${notification.getAll}")
    private String getNotificationsQuery;

    @Value("${notification.totalCount}")
    private String totalNotificationsQuery;

    @Value("${notification.unreadCount}")
    private String unreadCountQuery;

    @Value("${notification.markRead}")
    private String markAsReadQuery;

    @Value("${notification.markAllRead}")
    private String markAllAsReadQuery;

    @Value("${notification.delete}")
    private String deleteNotificationQuery;

    @PostConstruct
    public void initTable() {
        try {
            jdbcTemplate.execute(
                "CREATE TABLE IF NOT EXISTS notifications (" +
                "notification_id BIGINT AUTO_INCREMENT PRIMARY KEY, " +
                "user_id VARCHAR(100) NOT NULL, " +
                "title VARCHAR(255) NOT NULL, " +
                "message TEXT NOT NULL, " +
                "notification_type VARCHAR(50) NOT NULL, " +
                "is_read BOOLEAN NOT NULL DEFAULT FALSE, " +
                "reference_id VARCHAR(100), " +
                "created_at DATETIME DEFAULT CURRENT_TIMESTAMP, " +
                "INDEX idx_notifications_user (user_id)" +
                ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"
            );
        } catch (Exception e) {
            logger.warn("Could not ensure notifications table exists: {}", e.getMessage());
        }
    }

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

        try {
            return jdbcTemplate.update(
                    createNotificationQuery,
                    userId,
                    title,
                    message,
                    notificationType,
                    false,
                    referenceId
            );
        } catch (Exception e) {
            logger.warn("Error creating notification: {}", e.getMessage());
            return 0;
        }
    }

    // ==========================================
    // GET ALL NOTIFICATIONS
    // ==========================================

    @Override
    public List<NotificationResponse> getNotifications(
            String userId,
            int limit,
            int offset) {

        if (userId == null || userId.isBlank()) {
            return Collections.emptyList();
        }

        try {
            return jdbcTemplate.query(
                    getNotificationsQuery,
                    notificationRowMapper,
                    userId,
                    limit,
                    offset
            );
        } catch (Exception e) {
            logger.warn("Error fetching notifications for user {}: {}", userId, e.getMessage());
            return Collections.emptyList();
        }
    }

    // ==========================================
    // TOTAL NOTIFICATION COUNT
    // ==========================================

    @Override
    public Long getTotalNotifications(String userId) {

        if (userId == null || userId.isBlank()) {
            return 0L;
        }

        try {
            Long count = jdbcTemplate.queryForObject(
                    totalNotificationsQuery,
                    Long.class,
                    userId
            );
            return count != null ? count : 0L;
        } catch (Exception e) {
            return 0L;
        }
    }

    // ==========================================
    // UNREAD NOTIFICATION COUNT
    // ==========================================

    @Override
    public Long getUnreadCount(String userId) {

        if (userId == null || userId.isBlank()) {
            return 0L;
        }

        try {
            Long count = jdbcTemplate.queryForObject(
                    unreadCountQuery,
                    Long.class,
                    userId
            );
            return count != null ? count : 0L;
        } catch (Exception e) {
            return 0L;
        }
    }

    // ==========================================
    // MARK INDIVIDUAL NOTIFICATION AS READ
    // ==========================================

    @Override
    public boolean markAsRead(
            Long notificationId,
            String userId) {

        try {
            int rowsAffected = jdbcTemplate.update(
                    markAsReadQuery,
                    notificationId,
                    userId
            );
            return rowsAffected > 0;
        } catch (Exception e) {
            return false;
        }
    }

    // ==========================================
    // MARK ALL NOTIFICATIONS AS READ
    // ==========================================

    @Override
    public int markAllAsRead(String userId) {

        try {
            return jdbcTemplate.update(
                    markAllAsReadQuery,
                    userId
            );
        } catch (Exception e) {
            return 0;
        }
    }

    // ==========================================
    // DELETE NOTIFICATION
    // ==========================================

    @Override
    public boolean deleteNotification(
            Long notificationId,
            String userId) {

        try {
            int rowsAffected = jdbcTemplate.update(
                    deleteNotificationQuery,
                    notificationId,
                    userId
            );
            return rowsAffected > 0;
        } catch (Exception e) {
            return false;
        }
    }
}
