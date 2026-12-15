package app.dao.impl;

import java.util.List;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import app.dao.EventSlotDao;
import app.entity.EventSlot;
import app.mapper.EventSlotRowMapper;

@Repository
public class EventSlotDaoimpl implements EventSlotDao{
	 @Autowired
	    private JdbcTemplate jdbcTemplate;
	 
	 @Autowired
	 private EventSlotRowMapper mapper;

	    @Value("${event.slot.getByEventAndDate}")
	    private String getByEventAndDateQuery;

	    @Value("${event.slot.insert}")
	    private String insertQuery;

	    @Value("${event.slot.getBySlotId}")
	    private String getBySlotIdQuery;

	    @Value("${event.slot.updateAvailability}")
	    private String updateAvailabilityQuery;

	    @Value("${event.slot.getByEventAndSlotId}")
	    private String getByEventAndSlotIdQuery;

	    

	    @Override
	    public List<EventSlot> getByEventAndDate(String eventId, String date) {

	        return jdbcTemplate.query(
	                getByEventAndDateQuery,
	                mapper,
	                eventId,
	                date,
	                date
	        );
	    }

	    @Override
	    public EventSlot create(String eventId, EventSlot slot) {

	        String slotId = slot.getSlotId();

	        if (slotId == null || slotId.isBlank()) {
	            slotId = "SLOT-" +
	                    UUID.randomUUID().toString()
	                            .substring(0, 8).toUpperCase();
	        }

	        Integer total = slot.getTotalCapacity() == null
	                ? 0 : slot.getTotalCapacity();

	        Integer available = slot.getAvailableCapacity() == null
	                ? total : slot.getAvailableCapacity();

	        String status = slot.getStatus() == null
	                ? "AVAILABLE" : slot.getStatus();

	        jdbcTemplate.update(
	                insertQuery,
	                slotId,
	                eventId,
	                slot.getSlotDate(),
	                slot.getSlotTime(),
	                total,
	                available,
	                status
	        );

	        List<EventSlot> rows = jdbcTemplate.query(
	                getBySlotIdQuery,
	                mapper,
	                slotId
	        );

	        return rows.isEmpty() ? null : rows.get(0);
	    }

	    @Override
	    public EventSlot updateAvailability(
	            String eventId,
	            String slotId,
	            Integer availableCapacity,
	            String status) {

	        jdbcTemplate.update(
	                updateAvailabilityQuery,
	                availableCapacity,
	                status == null ? "AVAILABLE" : status,
	                eventId,
	                slotId
	        );

	        List<EventSlot> rows = jdbcTemplate.query(
	                getByEventAndSlotIdQuery,
	                mapper,
	                eventId,
	                slotId
	        );

	        return rows.isEmpty() ? null : rows.get(0);
	    }
}
