package app.Controller;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import app.Service.BookingConfirmationService;

@RestController
@RequestMapping("/api/booking-confirmations")
@CrossOrigin(origins = {"http://localhost:5173"})
public class BookingConfirmationController {

    private final BookingConfirmationService confirmationService;

    public BookingConfirmationController(
            BookingConfirmationService confirmationService) {
        this.confirmationService = confirmationService;
    }

    @GetMapping("/{bookingId}")
    public ResponseEntity<Map<String, Object>> confirmBooking(
            @PathVariable String bookingId) {

        try {
            Map<String, Object> response =
                    confirmationService.confirmBooking(bookingId);

            return ResponseEntity.ok(response);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", e.getMessage()));

        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("error", e.getMessage()));
        }
    }
}