
package app.util;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Component;

import app.entity.Event;

@Component
public class OverallEvents {

    public List<Event> mixEvents(List<Event> events) {

        if (events == null || events.isEmpty()) {
            return new ArrayList<>();
        }

        // Group events category-wise while preserving original order
        Map<String, List<Event>> categoryMap = new LinkedHashMap<>();

        for (Event event : events) {

            String categoryKey;

            if (event.getCategoryId() != null
                    && !event.getCategoryId().isBlank()) {

                categoryKey = "ID:" + event.getCategoryId();

            } else if (event.getCategoryName() != null
                    && !event.getCategoryName().isBlank()) {

                categoryKey = "NAME:" + event.getCategoryName();

            } else {
                categoryKey = "UNCATEGORIZED";
            }

            categoryMap
                    .computeIfAbsent(categoryKey, key -> new ArrayList<>())
                    .add(event);
        }

        // Mix events using round-robin approach
        List<Event> mixedEvents = new ArrayList<>();

        int index = 0;

        while (true) {

            boolean eventAdded = false;

            for (List<Event> categoryEvents : categoryMap.values()) {

                if (index < categoryEvents.size()) {

                    mixedEvents.add(categoryEvents.get(index));
                    eventAdded = true;
                }
            }

            if (!eventAdded) {
                break;
            }

            index++;
        }

        return mixedEvents;
    }
}

