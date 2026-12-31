package app.controller;

import java.util.Map;
import org.springframework.web.bind.annotation.*;

import app.service.EventService;

@RestController
@RequestMapping("/api/events/{eventId}/guidelines")
public class EventGuidelinesController {

    private final EventService eventService;

    public EventGuidelinesController(EventService eventService) {
        this.eventService = eventService;
    }

    @GetMapping
    public Map<String, Object> getGuidelines(@PathVariable String eventId) {
        return eventService.getEventGuidelines(eventId);
    }
}
