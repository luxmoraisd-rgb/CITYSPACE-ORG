package app.service.impl;

import java.util.List;

import org.springframework.stereotype.Service;

import app.service.EventSlotService;
import app.dao.EventSlotDao;
import app.entity.EventSlot;

@Service
public class EventSlotServiceimpl implements EventSlotService {

    private final EventSlotDao eventSlotDao;

    public EventSlotServiceimpl(EventSlotDao eventSlotDao) {
        this.eventSlotDao = eventSlotDao;
    }

    @Override
    public List<EventSlot> getByEventAndDate(
            String eventId, String date) {

        return eventSlotDao.getByEventAndDate(eventId, date);
    }

    @Override
    public EventSlot create(String eventId, EventSlot slot) {

        return eventSlotDao.create(eventId, slot);
    }

    @Override
    public EventSlot updateAvailability(
            String eventId,
            String slotId,
            Integer availableCapacity,
            String status) {

        return eventSlotDao.updateAvailability(
                eventId,
                slotId,
                availableCapacity,
                status
        );
    }
}

