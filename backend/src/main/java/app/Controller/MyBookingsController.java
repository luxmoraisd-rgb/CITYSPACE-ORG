package app.Controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import app.Service.MyBookingsService;
import app.Service.impl.MyBookingsServiceImpl.BookingNotFoundException;

@RestController
@RequestMapping("/api/my-bookings")
@CrossOrigin(origins = {"http://localhost:5173"})
public class MyBookingsController {

    private final MyBookingsService myBookingsService;

    public MyBookingsController(MyBookingsService myBookingsService) {
        this.myBookingsService = myBookingsService;
    }

    @GetMapping("/{userId}")
    public ResponseEntity<?> getMyBookings(
            @PathVariable String userId) {

        try {
            List<Map<String, Object>> bookings =
                    myBookingsService.getBookingsByUserId(userId);

            return ResponseEntity.ok(bookings);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/{userId}/{bookingId}")
    public ResponseEntity<?> getMyBookingById(
            @PathVariable String userId,
            @PathVariable String bookingId) {

        try {
            Map<String, Object> booking =
                    myBookingsService.getBookingByUserIdAndBookingId(
                            userId, bookingId);

            return ResponseEntity.ok(booking);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", e.getMessage()));

        } catch (BookingNotFoundException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", e.getMessage()));
        }
    }
}