
package app.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;

import app.dto.UserPreferencesRequest;
import app.dto.UserPreferencesResponse;
import app.service.UserPreferencesService;

@RestController
@RequestMapping("/api/user-settings/preferences")
@CrossOrigin(origins = "http://localhost:5173")
public class UserPreferencesController {

    private final UserPreferencesService preferencesService;

    public UserPreferencesController(
            UserPreferencesService preferencesService) {
        this.preferencesService = preferencesService;
    }

    @GetMapping("/{userId}")
    public ResponseEntity<UserPreferencesResponse> getPreferences(
            @PathVariable String userId,
            @RequestAttribute("authId") Long authenticatedUserId) {

        validateUser(userId, authenticatedUserId);
        return ResponseEntity.ok(
                preferencesService.getPreferences(userId)
        );
    }

    @PutMapping("/{userId}")
    public ResponseEntity<UserPreferencesResponse> updatePreferences(
            @PathVariable String userId,
            @RequestAttribute("authId") Long authenticatedUserId,
            @Valid @RequestBody UserPreferencesRequest request) {

        validateUser(userId, authenticatedUserId);
        return ResponseEntity.ok(
                preferencesService.updatePreferences(userId, request)
        );
    }

    private void validateUser(String userId, Long authenticatedUserId) {
        if (authenticatedUserId == null
                || !authenticatedUserId.toString().equals(userId)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You can only access your own preferences"
            );
        }
    }
}
