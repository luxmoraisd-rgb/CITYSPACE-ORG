
package app.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import app.dto.UserBookingSettingsResponse;
import app.service.UserBookingSettingsService;

@RestController
@RequestMapping("/api/user-settings/bookings")
@CrossOrigin(origins = "http://localhost:5173")
public class UserBookingSettingsController {

    private final UserBookingSettingsService bookingService;

    public UserBookingSettingsController(
            UserBookingSettingsService bookingService) {
        this.bookingService = bookingService;
    }

    @GetMapping("/{userId}")
    public ResponseEntity<Map<String, Object>> getUserBookings(
            @PathVariable String userId) {

        List<UserBookingSettingsResponse> bookings =
                bookingService.getBookingsByUserId(userId);

        return ResponseEntity.ok(
                Map.of(
                        "message", "Bookings retrieved successfully",
                        "bookings", bookings
                )
        );
    }
}
