package app.Controller;

import java.util.List;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import app.dto.PlayEventRequestDto;
import app.dto.PlayEventResponseDto;
import app.Service.PlayEventService;

@RestController
@RequestMapping("/api/play-events")
@CrossOrigin
public class PlayEventController {

    private final PlayEventService eventService;

    public PlayEventController(PlayEventService eventService) {
        this.eventService = eventService;
    }

    @GetMapping
    public ResponseEntity<List<PlayEventResponseDto>> getAllEvents() {
        return ResponseEntity.ok(eventService.getAllEvents());
    }

    @GetMapping("/{id}")
    public ResponseEntity<PlayEventResponseDto> getEventById(
            @PathVariable String id) {
        return ResponseEntity.ok(eventService.getEventById(id));
    }

    @PostMapping
    public ResponseEntity<PlayEventResponseDto> createEvent(
            @Valid @RequestBody PlayEventRequestDto request) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(eventService.createEvent(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<PlayEventResponseDto> updateEvent(
            @PathVariable String id,
            @Valid @RequestBody PlayEventRequestDto request) {

        return ResponseEntity.ok(
                eventService.updateEvent(id, request)
        );
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteEvent(
            @PathVariable String id) {

        eventService.deleteEvent(id);
        return ResponseEntity.noContent().build();
    }
}