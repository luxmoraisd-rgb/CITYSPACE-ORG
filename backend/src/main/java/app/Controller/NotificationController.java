
package app.controller;

import java.util.Collections;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import app.dto.response.NotificationListResponse;
import app.service.NotificationService;

@RestController
@RequestMapping("/api/user/notifications")
public class NotificationController {

    // ==========================================
    // NOTIFICATION SERVICE
    // ==========================================

    @Autowired
    private NotificationService notificationService;

    private String resolveUserId(Authentication authentication, String explicitUserId) {
        if (explicitUserId != null && !explicitUserId.trim().isEmpty()) {
            return explicitUserId.trim();
        }
        if (authentication != null && authentication.isAuthenticated()) {
            String name = authentication.getName();
            if (name != null && !name.isBlank() && !"anonymousUser".equalsIgnoreCase(name)) {
                return name.trim();
            }
        }
        return null;
    }

    // ==========================================
    // GET ALL NOTIFICATIONS
    // ==========================================

    @GetMapping
    public ResponseEntity<?> getNotifications(
            Authentication authentication,
            @RequestParam(required = false) String userId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        String resolvedId = resolveUserId(authentication, userId);
        if (resolvedId == null) {
            return ResponseEntity.ok(
                new NotificationListResponse(Collections.emptyList(), page, size, 0L, 0, 0L)
            );
        }

        try {
            NotificationListResponse response =
                    notificationService.getNotifications(
                            resolvedId, page, size);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.ok(
                new NotificationListResponse(Collections.emptyList(), page, size, 0L, 0, 0L)
            );
        }
    }

    // ==========================================
    // GET UNREAD NOTIFICATION COUNT
    // ==========================================

    @GetMapping("/unread-count")
    public ResponseEntity<?> getUnreadCount(
            Authentication authentication,
            @RequestParam(required = false) String userId) {

        String resolvedId = resolveUserId(authentication, userId);
        if (resolvedId == null) {
            return ResponseEntity.ok(0L);
        }

        try {
            return ResponseEntity.ok(
                    notificationService.getUnreadCount(resolvedId));
        } catch (Exception e) {
            return ResponseEntity.ok(0L);
        }
    }

    // ==========================================
    // MARK INDIVIDUAL NOTIFICATION AS READ
    // ==========================================

    @PutMapping("/{id}/read")
    public ResponseEntity<?> markAsRead(
            @PathVariable Long id,
            Authentication authentication,
            @RequestParam(required = false) String userId) {

        String resolvedId = resolveUserId(authentication, userId);
        if (resolvedId == null) {
            return ResponseEntity.ok("Ignored");
        }

        boolean updated =
                notificationService.markAsRead(id, resolvedId);

        if (!updated) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body("Notification not found or already read");
        }

        return ResponseEntity.ok(
                "Notification marked as read successfully");
    }

    // ==========================================
    // MARK ALL NOTIFICATIONS AS READ
    // ==========================================

    @PutMapping("/read-all")
    public ResponseEntity<?> markAllAsRead(
            Authentication authentication,
            @RequestParam(required = false) String userId) {

        String resolvedId = resolveUserId(authentication, userId);
        if (resolvedId == null) {
            return ResponseEntity.ok("Notifications marked as read. Updated: 0");
        }

        int updated =
                notificationService.markAllAsRead(resolvedId);

        return ResponseEntity.ok(
                "Notifications marked as read. Updated: " + updated);
    }

    // ==========================================
    // DELETE NOTIFICATION
    // ==========================================

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteNotification(
            @PathVariable Long id,
            Authentication authentication,
            @RequestParam(required = false) String userId) {

        String resolvedId = resolveUserId(authentication, userId);
        if (resolvedId == null) {
            return ResponseEntity.ok("Ignored");
        }

        boolean deleted =
                notificationService.deleteNotification(id, resolvedId);

        if (!deleted) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body("Notification not found");
        }

        return ResponseEntity.ok(
                "Notification deleted successfully");
    }
}
