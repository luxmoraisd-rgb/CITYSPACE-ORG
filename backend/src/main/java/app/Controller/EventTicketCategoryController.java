package app.Controller;

import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/events/{eventId}/ticket-categories")
public class EventTicketCategoryController {

    private final JdbcTemplate jdbcTemplate;

    public EventTicketCategoryController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping
    public List<Map<String, Object>> getTicketCategories(@PathVariable String eventId) {
        return jdbcTemplate.queryForList(
            "SELECT ticket_category_id AS ticketCategoryId, event_id AS eventId, tier, price, capacity, available_capacity AS availableCapacity, persons_per_ticket AS personsPerTicket, perks, status "
                + "FROM event_ticket_category WHERE event_id = ? AND COALESCE(status, 'ACTIVE') <> 'DELETED' ORDER BY created_at ASC",
            eventId
        );
    }
}
