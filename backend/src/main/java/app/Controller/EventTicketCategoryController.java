package app.controller;

import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.*;

import app.service.EventService;

@RestController
@RequestMapping("/api/events/{eventId}/ticket-categories")
public class EventTicketCategoryController {

    private final EventService eventService;

    public EventTicketCategoryController(EventService eventService) {
        this.eventService = eventService;
    }

    @GetMapping
    public List<Map<String, Object>> getTicketCategories(@PathVariable String eventId) {
        return eventService.getEventTicketCategories(eventId);
    }
}
