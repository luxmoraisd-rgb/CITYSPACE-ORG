
package app.mapper;

import java.sql.ResultSet;
import java.sql.SQLException;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import app.entity.EventSlot;

@Component
public class EventSlotRowMapper implements RowMapper<EventSlot> {

    @Override
    public EventSlot mapRow(ResultSet rs, int rowNum) throws SQLException {

        EventSlot slot = new EventSlot();

        slot.setSlotId(rs.getString("slot_id"));
        slot.setEventId(rs.getString("event_id"));
        slot.setSlotDate(rs.getString("slot_date"));
        slot.setSlotTime(rs.getString("slot_time"));
        slot.setTotalCapacity(
                rs.getObject("total_capacity", Integer.class));
        slot.setAvailableCapacity(
                rs.getObject("available_capacity", Integer.class));
        slot.setStatus(rs.getString("status"));

        return slot;
    }
}
