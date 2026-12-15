package app.dao.impl;

import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import app.dao.PlayEventDao;
import app.dto.PlayEventRequestDto;
import app.dto.PlayEventResponseDto;
import app.mapper.PlayEventRowMapper;

@Repository
public class PlayEventDaoImpl implements PlayEventDao {

    private final JdbcTemplate jdbcTemplate;
    private final PlayEventRowMapper rowMapper;

    @Value("${event.getAll}")
    private String getAllQuery;

    @Value("${event.getById}")
    private String getByIdQuery;

    @Value("${event.create}")
    private String createQuery;

    @Value("${event.update}")
    private String updateQuery;

    @Value("${event.delete}")
    private String deleteQuery;

    public PlayEventDaoImpl(
            JdbcTemplate jdbcTemplate,
            PlayEventRowMapper rowMapper) {
        this.jdbcTemplate = jdbcTemplate;
        this.rowMapper = rowMapper;
    }

    @Override
    public List<PlayEventResponseDto> getAllEvents() {
        return jdbcTemplate.query(getAllQuery, rowMapper);
    }

    @Override
    public PlayEventResponseDto getEventById(String id) {
        return jdbcTemplate.queryForObject(
            getByIdQuery, rowMapper, id
        );
    }

    @Override
    public PlayEventResponseDto createEvent(
            String id, PlayEventRequestDto request) {

        jdbcTemplate.update(
            createQuery,
            id,
            request.getCategoryId(),
            request.getCategoryName(),
            request.getEventName(),
            request.getEventLocation(),
            request.getEventDate(),
            request.getEventImage(),
            request.getEventTime(),
            request.getPrice(),
            request.getLatitude(),
            request.getLongitude(),
            request.getEventDescription(),
            request.getStatus() == null ? "ACTIVE" : request.getStatus(),
            request.getCreatedBy(),
            request.getPlayVenueId()
        );

        return getEventById(id);
    }

    @Override
    public PlayEventResponseDto updateEvent(
            String id, PlayEventRequestDto request) {

        jdbcTemplate.update(
            updateQuery,
            request.getCategoryId(),
            request.getCategoryName(),
            request.getEventName(),
            request.getEventLocation(),
            request.getEventDate(),
            request.getEventImage(),
            request.getEventTime(),
            request.getPrice(),
            request.getLatitude(),
            request.getLongitude(),
            request.getEventDescription(),
            request.getStatus(),
            request.getUpdatedBy(),
            request.getPlayVenueId(),
            id
        );

        return getEventById(id);
    }

    @Override
    public void deleteEvent(String id) {
        jdbcTemplate.update(deleteQuery, id);
    }
}