package app.mapper;

import java.sql.ResultSet;
import java.sql.SQLException;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import app.entity.Offer;

@Component
public class OfferRowMapper implements RowMapper<Offer> {

    @Override
    public Offer mapRow(ResultSet rs, int rowNum) throws SQLException {

        Offer offer = new Offer();

        offer.setOfferId(rs.getString("offer_id"));
        offer.setId(rs.getString("id"));
        offer.setOfferTitle(rs.getString("offer_title"));
        offer.setOfferDescription(rs.getString("offer_description"));

        // Offer dates
        offer.setStartDate(
                rs.getDate("start_date") != null
                        ? rs.getDate("start_date").toLocalDate()
                        : null
        );

        offer.setEndDate(
                rs.getDate("end_date") != null
                        ? rs.getDate("end_date").toLocalDate()
                        : null
        );

        // Offer times
        offer.setStartTime(
                rs.getTime("start_time") != null
                        ? rs.getTime("start_time").toLocalTime()
                        : null
        );

        offer.setEndTime(
                rs.getTime("end_time") != null
                        ? rs.getTime("end_time").toLocalTime()
                        : null
        );

        offer.setValidAllDay(
                rs.getObject("valid_all_day", Boolean.class)
        );

        offer.setSlotsLeft(
                rs.getObject("slots_left", Integer.class)
        );

        offer.setBookingRequired(
                rs.getObject("booking_required", Boolean.class)
        );

        offer.setStatus(rs.getString("status"));

        offer.setCreatedAt(
                rs.getTimestamp("created_at") != null
                        ? rs.getTimestamp("created_at").toLocalDateTime()
                        : null
        );

        offer.setCreatedBy(rs.getString("created_by"));

        offer.setUpdatedAt(
                rs.getTimestamp("updated_at") != null
                        ? rs.getTimestamp("updated_at").toLocalDateTime()
                        : null
        );

        offer.setUpdatedBy(rs.getString("updated_by"));

        return offer;
    }
}
