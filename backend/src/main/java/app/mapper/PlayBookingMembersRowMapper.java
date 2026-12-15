package app.mapper;

import java.sql.ResultSet;
import java.sql.SQLException;

import org.springframework.jdbc.core.RowMapper;

import app.entity.PlayBookingMembers;

public class PlayBookingMembersRowMapper implements RowMapper<PlayBookingMembers> {

    @Override
    public PlayBookingMembers mapRow(ResultSet rs, int rowNum) throws SQLException {

        PlayBookingMembers bookingMember = new PlayBookingMembers();

        bookingMember.setId(rs.getLong("id"));
        bookingMember.setBookingId(rs.getLong("booking_id"));
        bookingMember.setNumberOfPlayers(rs.getInt("number_of_players"));

        return bookingMember;
    }
}