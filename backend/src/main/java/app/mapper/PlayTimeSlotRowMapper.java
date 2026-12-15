package app.mapper;

import java.sql.ResultSet;
import java.sql.SQLException;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import app.entity.PlayTimeSlot;

@Component
public class PlayTimeSlotRowMapper implements RowMapper<PlayTimeSlot> {

    @Override
    public PlayTimeSlot mapRow(ResultSet rs, int rowNum) throws SQLException {
        PlayTimeSlot timeSlot = new PlayTimeSlot();

        timeSlot.setId(rs.getLong("id"));
        timeSlot.setVenueId(rs.getLong("venue_id"));

        java.sql.Date sqlDate = rs.getDate("date");
        if (sqlDate != null) {
            timeSlot.setDate(sqlDate.toLocalDate());
        }

        timeSlot.setSlotTiming(rs.getString("slot_timing"));
        timeSlot.setAvailability(rs.getBoolean("availability"));
        timeSlot.setPrice(rs.getBigDecimal("price"));

        return timeSlot;
    }
}

