package app.Controller;

import java.util.List;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import app.dto.TimeSlotRequestDto;
import app.dto.TimeSlotResponseDto;
import app.Service.TimeSlotService;

@RestController
@RequestMapping("/api/time-slots")
@CrossOrigin
public class TimeSlotController {

    private final TimeSlotService timeSlotService;

    public TimeSlotController(TimeSlotService timeSlotService) {
        this.timeSlotService = timeSlotService;
    }

    @GetMapping
    public ResponseEntity<List<TimeSlotResponseDto>> getAllTimeSlots() {
        return ResponseEntity.ok(timeSlotService.getAllTimeSlots());
    }

    @GetMapping("/{id}")
    public ResponseEntity<TimeSlotResponseDto> getTimeSlotById(
            @PathVariable Long id) {
        return ResponseEntity.ok(timeSlotService.getTimeSlotById(id));
    }

    @GetMapping("/venue/{venueId}")
    public ResponseEntity<List<TimeSlotResponseDto>> getTimeSlotsByVenueId(
            @PathVariable Long venueId) {
        return ResponseEntity.ok(
                timeSlotService.getTimeSlotsByVenueId(venueId));
    }

    @PostMapping
    public ResponseEntity<TimeSlotResponseDto> createTimeSlot(
            @Valid @RequestBody TimeSlotRequestDto request) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(timeSlotService.createTimeSlot(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<TimeSlotResponseDto> updateTimeSlot(
            @PathVariable Long id,
            @Valid @RequestBody TimeSlotRequestDto request) {

        return ResponseEntity.ok(
                timeSlotService.updateTimeSlot(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTimeSlot(
            @PathVariable Long id) {

        timeSlotService.deleteTimeSlot(id);
        return ResponseEntity.noContent().build();
    }
}