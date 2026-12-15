
package app.mapper;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.time.format.TextStyle;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.springframework.stereotype.Component;

import app.dto.CategoryItemResponse;
import app.dto.EventResponse;
import app.entity.Event;
import app.util.LocationUtil;

@Component
public class EventResponseMapper {

    private String resolveDayName(String rawDate) {
        if (rawDate == null || rawDate.trim().isEmpty()) {
            return "";
        }
        try {
            LocalDate date = LocalDate.parse(rawDate.trim());
            return date.getDayOfWeek().getDisplayName(TextStyle.FULL, Locale.ENGLISH);
        } catch (DateTimeParseException e) {
            return rawDate.contains(",") ? rawDate.split(",")[0].trim() : "";
        }
    }

    public List<EventResponse> eventResponse(
            List<Event> events,
            Map<String, Double> averageRatings) {

        return events.stream()
                .map(event -> new EventResponse(
                		event.getId(),
                        event.getEventName(),
                        LocationUtil.getLocality(
                                event.getEventLocation()
                        ),
                        averageRatings.getOrDefault(
                                event.getId(), 0.0
                        ),
                        event.getEventPrice(),
                        event.getEventImages(),
                        event.getEventDate(),
                        resolveDayName(event.getEventDate()),
                        event.getEventTime(),
                        event.getCategoryName()
                ))
                .toList();
    }

    public List<CategoryItemResponse> categoryItemResponse(
            List<Event> events,
            Map<String, Double> averageRatings) {

        return events.stream()
                .map(event -> {
                        CategoryItemResponse item = new CategoryItemResponse(
                        		event.getId(),
                                event.getEventName(),
                                LocationUtil.getLocality(
                                        event.getEventLocation()
                                ),
                                event.getEventImages(),
                                averageRatings.getOrDefault(
                                        event.getId(), 0.0
                                ),
                                event.getEventPrice(),
                                event.getEventTime(),
                                event.getEventDescription(),
                                event.getEventDate(),
                                resolveDayName(event.getEventDate())
                        );
                        item.setShortDescription(event.getShortDescription());
                        return item;
                })
                .toList();
    }
}

