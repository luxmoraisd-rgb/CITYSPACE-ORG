package app.util;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import app.entity.Event;

@Component
public class GetUpcomingEvents {
	
	@Autowired
	private GetNearByEvents getNearByEvents;
	public List<Event> getUpcomingEvents(
	        String userId,
	        Double latitude,
	        Double longitude,
	        String location,
	        double radius) {

	    // Reuse existing location logic
	    List<Event> nearbyEvents =
	             getNearByEvents.getNearbyEvents(
	                    userId,
	                    latitude,
	                    longitude,
	                    location,
	                    radius
	            );

	    List<Event> upcomingEvents =
	            new ArrayList<>();

	    LocalDate today = LocalDate.now();
	    LocalDate oneMonthLater =
	            today.plusMonths(1);

	    for (Event event : nearbyEvents) {

	        if (event.getEventDate() == null || event.getEventDate().isBlank()) {
	            continue;
	        }

	        String rawDate = event.getEventDate().trim();
	        try {
	            LocalDate eventDate = LocalDate.parse(rawDate);
	            if (!eventDate.isBefore(today) && !eventDate.isAfter(oneMonthLater)) {
	                upcomingEvents.add(event);
	            }
	        } catch (DateTimeParseException e) {
	            String lower = rawDate.toLowerCase(Locale.ROOT);
	            if (lower.contains("everyday")
	                    || lower.contains("daily")
	                    || lower.contains("this week")
	                    || lower.contains("weekend")
	                    || lower.contains("every ")
	                    || lower.contains("monday")
	                    || lower.contains("tuesday")
	                    || lower.contains("wednesday")
	                    || lower.contains("thursday")
	                    || lower.contains("friday")
	                    || lower.contains("saturday")
	                    || lower.contains("sunday")) {
	                upcomingEvents.add(event);
	            }
	        }
	    }

	    return upcomingEvents;
	}
}
