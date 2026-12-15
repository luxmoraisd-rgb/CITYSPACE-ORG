
package app.util;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import app.entity.Event;

@Component
public class RecommendedEvents {

    @Autowired
    private GetNearByEvents getNearEvents;

    public List<Event> getRecommendedEvents(
            String userId,
            Double latitude,
            Double longitude,
            String location,
            double radius) {

        List<Event> nearbyEvents =
                getNearEvents.getNearbyEvents(
                        userId,
                        latitude,
                        longitude,
                        location,
                        radius
                );

        Map<String, Event> topEventsByCategory =
                new LinkedHashMap<>();

        LocalDate today = LocalDate.now();

        for (Event event : nearbyEvents) {

            // Only include events scheduled for today/later or recurring schedules
            if (event.getEventDate() == null
                    || event.getEventDate().isBlank()) {
                continue;
            }

            String rawDate = event.getEventDate().trim();
            try {
                LocalDate eventDate = LocalDate.parse(rawDate);
                if (eventDate.isBefore(today)) {
                    continue;
                }
            } catch (DateTimeParseException e) {
                String lower = rawDate.toLowerCase(Locale.ROOT);
                boolean recurring = lower.contains("everyday")
                        || lower.contains("daily")
                        || lower.contains("weekend")
                        || lower.contains("this week")
                        || lower.contains("every ")
                        || lower.contains("sat")
                        || lower.contains("sun")
                        || lower.contains("fri");
                if (!recurring) {
                    continue;
                }
            }

            String categoryId = event.getCategoryId();

            if (categoryId == null || categoryId.isBlank()) {
                continue;
            }

            Event currentTopEvent =
                    topEventsByCategory.get(categoryId);

            long currentVisits =
                    currentTopEvent == null
                            || currentTopEvent.getMostVisited() == null
                            ? 0L
                            : currentTopEvent.getMostVisited();

            long eventVisits =
                    event.getMostVisited() == null
                            ? 0L
                            : event.getMostVisited();

            if (currentTopEvent == null
                    || eventVisits > currentVisits) {

                topEventsByCategory.put(categoryId, event);
            }
        }

        return new ArrayList<>(topEventsByCategory.values());
    }
}
