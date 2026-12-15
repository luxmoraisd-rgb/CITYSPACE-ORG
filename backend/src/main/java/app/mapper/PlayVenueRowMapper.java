
package app.mapper;

import java.sql.ResultSet;
import java.sql.SQLException;

import org.springframework.jdbc.core.RowMapper;

import app.entity.PlayVenue;

public class PlayVenueRowMapper implements RowMapper<PlayVenue> {

    @Override
    public PlayVenue mapRow(ResultSet rs, int rowNum) throws SQLException {

        PlayVenue playVenue = new PlayVenue();

        playVenue.setId(rs.getString("id"));
        playVenue.setName(rs.getString("name"));
        playVenue.setSportName(rs.getString("category"));
        playVenue.setVenueName(rs.getString("venue"));
        playVenue.setLocation(rs.getString("location"));
        playVenue.setDescription(rs.getString("description"));
        playVenue.setCourtDetails(rs.getString("court_details"));
        playVenue.setStartingPrice(rs.getBigDecimal("starting_price"));
        playVenue.setRating(rs.getBigDecimal("rating"));
        playVenue.setReviewCount(rs.getInt("review_count"));
        playVenue.setImageUrl(rs.getString("image_url"));
        playVenue.setImage(rs.getString("image"));
        playVenue.setNextSlot(rs.getString("next_slot"));
        playVenue.setEventId(rs.getString("event_id"));

        return playVenue;
    }
}
