package app.Controller;

import java.util.Collections;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/events/{eventId}/guidelines")
public class EventGuidelinesController {

    private final JdbcTemplate jdbcTemplate;

    public EventGuidelinesController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping
    public Map<String, Object> getGuidelines(@PathVariable String eventId) {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
            "SELECT guideline_id AS guidelineId, event_id AS eventId, inclusions, guidelines, "
                + "cancellation_policy AS cancellationPolicy, faqs "
                + "FROM event_guidelines WHERE event_id = ? LIMIT 1",
            eventId
        );
        return rows.isEmpty() ? Collections.emptyMap() : rows.get(0);
    }
}
