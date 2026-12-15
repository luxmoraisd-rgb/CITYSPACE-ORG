package app.Controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import app.Service.EventBookingService;
import app.entity.EventBooking;

@RestController
@RequestMapping("/api/events/booking")
public class EventBookingController {
    private final EventBookingService bookingService;

    public EventBookingController(EventBookingService bookingService) {
        this.bookingService = bookingService;
    }

    @GetMapping("/user/{userId}")
    public List<EventBooking> getByUser(@PathVariable String userId) {
        return bookingService.getByUser(userId);
    }

    @GetMapping("/{bookingId}")
    public ResponseEntity<?> getById(@PathVariable String bookingId) {
        EventBooking booking = bookingService.getById(bookingId);
        if (booking == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "Event booking not found: " + bookingId));
        }
        return ResponseEntity.ok(booking);
    }

    @GetMapping
    public List<EventBooking> getAll() {
        return bookingService.getAll();
    }

    @GetMapping("/vendor/{vendorId}")
    public List<EventBooking> getByVendor(@PathVariable String vendorId) {
        return bookingService.getByVendor(vendorId);
    }

    @GetMapping("/event/{eventId}")
    public List<EventBooking> getByEvent(@PathVariable String eventId) {
        return bookingService.getByEvent(eventId);
    }

    @GetMapping("/status/{status}")
    public List<EventBooking> getByStatus(@PathVariable String status) {
        return bookingService.getByStatus(status);
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody EventBooking booking) {
        try {
            return ResponseEntity.ok(bookingService.create(booking));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/{bookingId}/cancel")
    public ResponseEntity<?> cancel(@PathVariable String bookingId) {
        try {
            String result = bookingService.cancel(bookingId);
            return ResponseEntity.ok(Map.of(
                    "bookingId", bookingId,
                    "status", "CANCELLED",
                    "message", result
            ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", e.getMessage()));
        }
    }

    @PatchMapping("/{bookingId}/cancel")
    public ResponseEntity<?> cancelPatch(@PathVariable String bookingId) {
        return cancel(bookingId);
    }
}
