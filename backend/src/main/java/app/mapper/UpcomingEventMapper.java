
package app.mapper;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.time.format.TextStyle;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.springframework.stereotype.Component;

import app.dto.UpcomingEventResponse;
import app.entity.Event;
import app.util.LocationUtil;

@Component
public class UpcomingEventMapper {

    public List<UpcomingEventResponse> eventResponseUpcomingEvents(
            List<Event> events,
            Map<String, Double> averageRatings) {

        return events.stream()
                .map(event -> {

                    String rawDate = event.getEventDate();
                    String day;
                    try {
                        LocalDate date = LocalDate.parse(rawDate.trim());
                        day = date.getDayOfWeek()
                                .getDisplayName(
                                        TextStyle.FULL,
                                        Locale.ENGLISH
                                );
                    } catch (DateTimeParseException | NullPointerException e) {
                        day = rawDate != null ? rawDate.split(",")[0].trim() : "";
                    }

                    return new UpcomingEventResponse(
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
                            day,
                            event.getEventDescription()
                    );
                })
                .toList();
    }
}

