
package app.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;

import app.dto.UserNotificationSettingsRequest;
import app.dto.UserNotificationSettingsResponse;
import app.service.UserNotificationSettingsService;

@RestController
@RequestMapping("/api/user-settings/notifications")
@CrossOrigin(origins = "http://localhost:5173")
public class UserNotificationSettingsController {

    private final UserNotificationSettingsService notificationService;

    public UserNotificationSettingsController(
            UserNotificationSettingsService notificationService) {
        this.notificationService = notificationService;
    }

    // GET notification settings
    @GetMapping("/{userId}")
    public ResponseEntity<UserNotificationSettingsResponse>
            getNotificationSettings(@PathVariable String userId) {

        return ResponseEntity.ok(
                notificationService.getNotificationSettings(userId)
        );
    }

    // UPDATE notification settings
    @PutMapping("/{userId}")
    public ResponseEntity<UserNotificationSettingsResponse>
            updateNotificationSettings(
                    @PathVariable String userId,
                    @Valid @RequestBody
                    UserNotificationSettingsRequest request) {

        return ResponseEntity.ok(
                notificationService.updateNotificationSettings(
                        userId, request)
        );
    }
}
