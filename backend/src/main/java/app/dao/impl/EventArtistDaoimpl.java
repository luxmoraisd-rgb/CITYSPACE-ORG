package app.dao.impl;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import app.dao.EventArtistDao;
import app.entity.EventArtist;

@Repository
public class EventArtistDaoimpl implements EventArtistDao {

    private final JdbcTemplate jdbcTemplate;

    public EventArtistDaoimpl(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Value("${eventArtists.getAll}")
    private String getAllQuery;

    @Value("${eventArtists.getByEventId}")
    private String getByEventIdQuery;

    @Value("${eventArtists.getById}")
    private String getByIdQuery;

    @Value("${eventArtists.create}")
    private String createQuery;

    @Value("${eventArtists.update}")
    private String updateQuery;

    @Value("${eventArtists.delete}")
    private String deleteQuery;

    private final RowMapper<EventArtist> rowMapper =
            new RowMapper<EventArtist>() {
        @Override
        public EventArtist mapRow(ResultSet rs, int rowNum)
                throws SQLException {

            EventArtist artist = new EventArtist();
            artist.setId(rs.getLong("id"));
            artist.setEventId(rs.getString("event_id"));
            artist.setArtistName(rs.getString("artist_name"));
            artist.setArtistBio(rs.getString("artist_bio"));
            artist.setArtistImage(rs.getString("artist_image"));
            artist.setHighlights(rs.getString("highlights"));

            return artist;
        }
    };

    @Override
    public List<EventArtist> getAll() {
        return jdbcTemplate.query(getAllQuery, rowMapper);
    }

    @Override
    public List<EventArtist> getByEventId(String eventId) {
        return jdbcTemplate.query(
                getByEventIdQuery, rowMapper, eventId);
    }

    @Override
    public EventArtist getById(Long id) {
        List<EventArtist> artists = jdbcTemplate.query(
                getByIdQuery, rowMapper, id);

        return artists.isEmpty() ? null : artists.get(0);
    }

    @Override
    public String create(EventArtist artist) {
        int result = jdbcTemplate.update(
                createQuery,
                artist.getEventId(),
                artist.getArtistName(),
                artist.getArtistBio(),
                artist.getArtistImage(),
                artist.getHighlights()
        );

        return result > 0
                ? "Artist added successfully"
                : "Artist creation failed";
    }

    @Override
    public String update(Long id, EventArtist artist) {
        int result = jdbcTemplate.update(
                updateQuery,
                artist.getArtistName(),
                artist.getArtistBio(),
                artist.getArtistImage(),
                artist.getHighlights(),
                id
        );

        return result > 0
                ? "Artist updated successfully"
                : "Artist not found";
    }

    @Override
    public String delete(Long id) {
        int result = jdbcTemplate.update(deleteQuery, id);

        return result > 0
                ? "Artist deleted successfully"
                : "Artist not found";
    }
}