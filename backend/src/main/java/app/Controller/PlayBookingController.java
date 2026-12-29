
package app.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import app.dto.PlayBookingRequest;
import app.dto.PlayBookingResponse;
import app.dto.PlayBookingAvailabilityResponse;
import app.service.PlayBookingService;

@RestController
@RequestMapping("/api/play/bookings")
@CrossOrigin(origins = "http://localhost:5173")
public class PlayBookingController {

    private final PlayBookingService playBookingService;

    public PlayBookingController(PlayBookingService playBookingService) {
        this.playBookingService = playBookingService;
    }

    // CREATE PLAY BOOKING
    @PostMapping
    public ResponseEntity<PlayBookingResponse> createBooking(
            @RequestBody PlayBookingRequest request) {

        PlayBookingResponse response =
            playBookingService.createBooking(request);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // GET BOOKING BY ID
    @GetMapping("/{bookingId}")
    public ResponseEntity<PlayBookingResponse> getBookingById(
            @PathVariable String bookingId) {

        return ResponseEntity.ok(
            playBookingService.getBookingById(bookingId)
        );
    }

    // GET BOOKINGS BY USER ID
    @GetMapping("/user/{userId}")
    public ResponseEntity<List<PlayBookingResponse>> getBookingsByUserId(
            @PathVariable String userId) {

        return ResponseEntity.ok(
            playBookingService.getBookingsByUserId(userId)
        );
    }

    // GET BOOKINGS BY VENDOR ID
    @GetMapping("/vendor/{vendorId}")
    public ResponseEntity<List<Map<String, Object>>> getBookingsByVendorId(
            @PathVariable String vendorId) {

        return ResponseEntity.ok(
            playBookingService.getBookingsByVendorId(vendorId)
        );
    }

    @GetMapping("/vendor/{vendorId}/availability")
    public ResponseEntity<List<PlayBookingAvailabilityResponse>> getBookingAvailabilityByVendorId(
            @PathVariable String vendorId) {

        return ResponseEntity.ok(
            playBookingService.getBookingAvailabilityByVendorId(vendorId)
        );
    }

    // CANCEL PLAY BOOKING
    @PatchMapping("/{bookingId}/cancel")
    public ResponseEntity<PlayBookingResponse> cancelBooking(
            @PathVariable String bookingId) {

        return ResponseEntity.ok(
            playBookingService.cancelBooking(bookingId)
        );
    }
}
