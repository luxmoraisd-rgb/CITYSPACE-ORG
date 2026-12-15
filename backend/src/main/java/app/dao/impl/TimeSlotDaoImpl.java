package app.dao.impl;

import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import app.dao.TimeSlotDao;
import app.dto.TimeSlotRequestDto;
import app.dto.TimeSlotResponseDto;
import app.entity.PlayTimeSlot;
import app.mapper.PlayTimeSlotRowMapper;

@Repository
public class TimeSlotDaoImpl implements TimeSlotDao {

    private final JdbcTemplate jdbcTemplate;

    @Value("${timeSlot.getAll}")
    private String getAllQuery;

    @Value("${timeSlot.getById}")
    private String getByIdQuery;

    @Value("${timeSlot.getByVenueId}")
    private String getByVenueIdQuery;

    @Value("${timeSlot.save}")
    private String saveQuery;

    @Value("${timeSlot.update}")
    private String updateQuery;

    @Value("${timeSlot.delete}")
    private String deleteQuery;

    public TimeSlotDaoImpl(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    // Get all time slots
    @Override
    public List<PlayTimeSlot> getAll() {

        return jdbcTemplate.query(
                getAllQuery,
                new PlayTimeSlotRowMapper()
        );
    }

    // Get time slot by ID
    @Override
    public PlayTimeSlot getById(Long id) {

        List<PlayTimeSlot> timeSlots = jdbcTemplate.query(
                getByIdQuery,
                new PlayTimeSlotRowMapper(),
                id
        );

        return timeSlots.isEmpty() ? null : timeSlots.get(0);
    }

    // Get time slots by venue ID
    @Override
    public List<PlayTimeSlot> getByVenueId(Long venueId) {

        return jdbcTemplate.query(
                getByVenueIdQuery,
                new PlayTimeSlotRowMapper(),
                venueId
        );
    }

    // Save time slot
    @Override
    public int save(PlayTimeSlot timeSlot) {

        return jdbcTemplate.update(
                saveQuery,
                timeSlot.getVenueId(),
                timeSlot.getDate(),
                timeSlot.getSlotTiming(),
                timeSlot.getAvailability(),
                timeSlot.getPrice()
        );
    }

    // Update time slot
    @Override
    public int update(PlayTimeSlot timeSlot) {

        return jdbcTemplate.update(
                updateQuery,
                timeSlot.getVenueId(),
                timeSlot.getDate(),
                timeSlot.getSlotTiming(),
                timeSlot.getAvailability(),
                timeSlot.getPrice(),
                timeSlot.getId()
        );
    }

    // Delete time slot
    @Override
    public int delete(Long id) {

        return jdbcTemplate.update(deleteQuery, id);
    }

	@Override
	public List<TimeSlotResponseDto> getAllTimeSlots() {
		// TODO Auto-generated method stub
		return null;
	}

	@Override
	public TimeSlotResponseDto getTimeSlotById(Long id) {
		// TODO Auto-generated method stub
		return null;
	}

	@Override
	public List<TimeSlotResponseDto> getTimeSlotsByVenueId(Long venueId) {
		// TODO Auto-generated method stub
		return null;
	}

	@Override
	public TimeSlotResponseDto createTimeSlot(TimeSlotRequestDto request) {
		// TODO Auto-generated method stub
		return null;
	}

	@Override
	public TimeSlotResponseDto updateTimeSlot(Long id, TimeSlotRequestDto request) {
		// TODO Auto-generated method stub
		return null;
	}

	@Override
	public void deleteTimeSlot(Long id) {
		// TODO Auto-generated method stub
		
	}
}