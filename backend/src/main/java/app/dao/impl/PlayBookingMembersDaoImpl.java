
package app.dao.impl;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import app.dao.PlayBookingMembersDao;
import app.dto.PlayBookingMembersRequestDto;
import app.entity.PlayBookingMembers;

@Repository
public class PlayBookingMembersDaoImpl implements PlayBookingMembersDao {

    private final JdbcTemplate jdbcTemplate;

    @Value("${bookingMembers.getAll}")
    private String getAllQuery;

    @Value("${bookingMembers.getById}")
    private String getByIdQuery;

    @Value("${bookingMembers.getByBookingId}")
    private String getByBookingIdQuery;

    @Value("${bookingMembers.save}")
    private String saveQuery;

    @Value("${bookingMembers.update}")
    private String updateQuery;

    @Value("${bookingMembers.delete}")
    private String deleteQuery;

    public PlayBookingMembersDaoImpl(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    // Map ResultSet to Entity
    private PlayBookingMembers mapRow(java.sql.ResultSet rs)
            throws java.sql.SQLException {

        PlayBookingMembers member = new PlayBookingMembers();

        member.setId(rs.getLong("id"));
        member.setBookingId(rs.getLong("booking_id"));
        member.setNumberOfPlayers(rs.getInt("number_of_players"));

        return member;
    }

    // Get all booking members
    @Override
    public List<PlayBookingMembers> getAllBookingMembers() {

        return jdbcTemplate.query(getAllQuery,
                (rs, rowNum) -> mapRow(rs));
    }

    // Get booking member by ID
    @Override
    public PlayBookingMembers getBookingMembersById(Long id) {

        List<PlayBookingMembers> members = jdbcTemplate.query(
                getByIdQuery,
                (rs, rowNum) -> mapRow(rs),
                id
        );

        return members.isEmpty() ? null : members.get(0);
    }

    // Get booking members by booking ID
    @Override
    public List<PlayBookingMembers> getBookingMembersByBookingId(
            Long bookingId) {

        return jdbcTemplate.query(
                getByBookingIdQuery,
                (rs, rowNum) -> mapRow(rs),
                bookingId
        );
    }

    // Create booking member
    @Override
    public int save(PlayBookingMembersRequestDto request) {

        KeyHolder keyHolder = new GeneratedKeyHolder();

        jdbcTemplate.update(connection -> {

            PreparedStatement ps = connection.prepareStatement(
                    saveQuery,
                    Statement.RETURN_GENERATED_KEYS
            );

            ps.setLong(1, request.getBookingId());
            ps.setInt(2, request.getNumberOfPlayers());

            return ps;

        }, keyHolder);

        Number generatedId = keyHolder.getKey();

        if (generatedId == null) {
            throw new IllegalStateException(
                    "Failed to generate booking member ID"
            );
        }

        return generatedId.intValue();
    }

    // Update booking member
    @Override
    public int update(Long id, PlayBookingMembersRequestDto request) {

        return jdbcTemplate.update(
                updateQuery,
                request.getBookingId(),
                request.getNumberOfPlayers(),
                id
        );
    }

    // Delete booking member
    @Override
    public int delete(Long id) {

        return jdbcTemplate.update(deleteQuery, id);
    }
}
