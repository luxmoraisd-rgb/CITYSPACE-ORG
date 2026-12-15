package app.controller;

import java.util.List;
import org.springframework.web.bind.annotation.*;
import app.service.EventSlotService;
import app.entity.EventSlot;

@RestController
@RequestMapping("/api/events/{eventId}/slots")
public class EventSlotController {
    private final EventSlotService slotService;

    public EventSlotController(EventSlotService slotService) {
        this.slotService = slotService;
    }

    @GetMapping
    public List<EventSlot> getSlots(
            @PathVariable String eventId,
            @RequestParam(required = false) String date) {
        return slotService.getByEventAndDate(eventId, date);
    }

    @PostMapping
    public EventSlot createSlot(@PathVariable String eventId, @RequestBody EventSlot slot) {
        return slotService.create(eventId, slot);
    }

    @PutMapping("/{slotId}/availability")
    public EventSlot updateAvailability(
            @PathVariable String eventId,
            @PathVariable String slotId,
            @RequestParam(required = false) Integer availableCapacity,
            @RequestParam(required = false) String status) {
        return slotService.updateAvailability(eventId, slotId, availableCapacity, status);
    }
}
