package app.util;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Locale;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import app.entity.Event;
import app.mapper.EventRowMapper;

@Component
public class CommonEventUtil {

    private static final DateTimeFormatter[] EXTRA_DATE_FORMATTERS = new DateTimeFormatter[] {
        DateTimeFormatter.ofPattern("EEE, d MMM, yyyy", Locale.ENGLISH),
        DateTimeFormatter.ofPattern("EEE, d MMM yyyy", Locale.ENGLISH),
        DateTimeFormatter.ofPattern("d MMM, yyyy", Locale.ENGLISH),
        DateTimeFormatter.ofPattern("d MMM yyyy", Locale.ENGLISH)
    };

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private EventRowMapper eventRowMapper;

    @Value("${event.getActiveEvents}")
    private String getActiveEventsQuery;

    @Value("${event.getRatings}")
    private String getRatingsQuery;

    @Value("${event.incrementClickCount}")
    private String incrementClickCountQuery;

    public static boolean isPresentOrFutureDate(String rawDate) {
        if (rawDate == null || rawDate.trim().isEmpty()) {
            return true;
        }
        String trimmed = rawDate.trim();
        LocalDate today = LocalDate.now();
        try {
            return !LocalDate.parse(trimmed).isBefore(today);
        } catch (DateTimeParseException ignored) {
            // Try common display date patterns before treating text as non-dated/recurring
        }
        for (DateTimeFormatter formatter : EXTRA_DATE_FORMATTERS) {
            try {
                LocalDate parsed = LocalDate.parse(trimmed, formatter);
                return !parsed.isBefore(today);
            } catch (DateTimeParseException ignored) {
            }
        }
        return true;
    }

    public static boolean isPermanentOrFuture(Event event) {
        if (event == null) return false;
        String cat = event.getCategoryName();
        if (cat != null) {
            String c = cat.trim();
            if (c.equalsIgnoreCase("Dining") || c.equalsIgnoreCase("Stores") || c.equalsIgnoreCase("Store") || c.equalsIgnoreCase("Play") || c.equalsIgnoreCase("Activity") || c.equalsIgnoreCase("Activities")) {
                return true;
            }
        }
        return isPresentOrFutureDate(event.getEventDate());
    }

    public List<Event> getActiveEvents() {

        List<Event> activeEvents = jdbcTemplate.query(
                getActiveEventsQuery,
                eventRowMapper
        );
        return activeEvents.stream()
                .filter(CommonEventUtil::isPermanentOrFuture)
                .toList();
    }

    public void incrementClickCount(String eventId) {

        jdbcTemplate.update(
                incrementClickCountQuery,
                eventId
        );
    }

    public List<Double> getRatingsByEventId(String eventId) {

        return jdbcTemplate.query(
                getRatingsQuery,
                (rs, rowNum) ->
                        rs.getObject("rating", Double.class),
                eventId
        );
    }
}