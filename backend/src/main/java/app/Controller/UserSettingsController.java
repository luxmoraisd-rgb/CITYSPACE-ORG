package app.controller;

import app.dto.UserSettingsRequest;
import app.dto.UserSettingsResponse;
import app.service.UserSettingsService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/user-settings")
@CrossOrigin(origins = "http://localhost:5173")
public class UserSettingsController {

    private final UserSettingsService userSettingsService;

    public UserSettingsController(UserSettingsService userSettingsService) {
        this.userSettingsService = userSettingsService;
    }

    @GetMapping("/profile/{userId}")
    public ResponseEntity<?> getProfile(@PathVariable String userId) {

        try {
            UserSettingsResponse response =
                    userSettingsService.getProfile(userId);

            return ResponseEntity.ok(response);

        } catch (RuntimeException exception) {

            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", exception.getMessage()));
        }
    }

    @PutMapping("/profile/{userId}")
    public ResponseEntity<?> updateProfile(
            @PathVariable String userId,
            @RequestBody UserSettingsRequest request) {

        try {
            UserSettingsResponse response =
                    userSettingsService.updateProfile(userId, request);

            return ResponseEntity.ok(
                    Map.of(
                            "message", "Profile updated successfully",
                            "data", response
                    )
            );

        } catch (IllegalArgumentException exception) {

            return ResponseEntity.badRequest()
                    .body(Map.of("message", exception.getMessage()));

        } catch (RuntimeException exception) {

            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", exception.getMessage()));
        }
    }
}