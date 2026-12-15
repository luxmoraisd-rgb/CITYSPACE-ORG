
package app.dao;

import java.util.List;
import app.entity.EventSlot;

public interface EventSlotDao {

    List<EventSlot> getByEventAndDate(String eventId, String date);

    EventSlot create(String eventId, EventSlot slot);

    EventSlot updateAvailability(
            String eventId,
            String slotId,
            Integer availableCapacity,
            String status
    );
}

