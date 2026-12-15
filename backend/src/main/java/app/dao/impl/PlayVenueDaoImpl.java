
package app.dao.impl;

import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import app.dao.PlayVenueDao;
import app.entity.PlayVenue;

@Repository
public class PlayVenueDaoImpl implements PlayVenueDao {

    private final JdbcTemplate jdbcTemplate;

    @Value("${playVenue.getAll}")
    private String getAllQuery;

    @Value("${playVenue.getById}")
    private String getByIdQuery;

    @Value("${playVenue.save}")
    private String saveQuery;

    @Value("${playVenue.update}")
    private String updateQuery;

    @Value("${playVenue.delete}")
    private String deleteQuery;

    public PlayVenueDaoImpl(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public List<PlayVenue> getAll() {
        return jdbcTemplate.query(
            getAllQuery,
            new BeanPropertyRowMapper<>(PlayVenue.class)
        );
    }

    @Override
    public PlayVenue getById(String id) {
        List<PlayVenue> results = jdbcTemplate.query(
            getByIdQuery,
            new BeanPropertyRowMapper<>(PlayVenue.class),
            id
        );

        return results.isEmpty() ? null : results.get(0);
    }

    @Override
    public int save(PlayVenue playVenue) {
        return jdbcTemplate.update(
            saveQuery,
            playVenue.getId(),
            playVenue.getDescription(),
            playVenue.getLocation(),
            playVenue.getSportName(),
            playVenue.getVenueName(),
            playVenue.getCourtDetails(),
            playVenue.getImageUrl(),
            playVenue.getName(),
            playVenue.getNextSlot(),
            playVenue.getRating(),
            playVenue.getReviewCount(),
            playVenue.getStartingPrice(),
            playVenue.getEventId(),
            playVenue.getImage()
        );
    }

    @Override
    public int update(PlayVenue playVenue) {
        return jdbcTemplate.update(
            updateQuery,
            playVenue.getDescription(),
            playVenue.getLocation(),
            playVenue.getSportName(),
            playVenue.getVenueName(),
            playVenue.getCourtDetails(),
            playVenue.getImageUrl(),
            playVenue.getName(),
            playVenue.getNextSlot(),
            playVenue.getRating(),
            playVenue.getReviewCount(),
            playVenue.getStartingPrice(),
            playVenue.getEventId(),
            playVenue.getImage(),
            playVenue.getId()
        );
    }

    @Override
    public int delete(String id) {
        return jdbcTemplate.update(deleteQuery, id);
    }
}
