package app.dao;

import java.util.List;

import app.dto.TimeSlotRequestDto;
import app.dto.TimeSlotResponseDto;
import app.entity.PlayTimeSlot;

public interface TimeSlotDao {

    List<TimeSlotResponseDto> getAllTimeSlots();

    TimeSlotResponseDto getTimeSlotById(Long id);

    List<TimeSlotResponseDto> getTimeSlotsByVenueId(Long venueId);

    TimeSlotResponseDto createTimeSlot(TimeSlotRequestDto request);

    TimeSlotResponseDto updateTimeSlot(Long id, TimeSlotRequestDto request);

    void deleteTimeSlot(Long id);

	int update(PlayTimeSlot timeSlot);

	int delete(Long id);

	int save(PlayTimeSlot timeSlot);

	List<PlayTimeSlot> getByVenueId(Long venueId);

	PlayTimeSlot getById(Long id);

	List<PlayTimeSlot> getAll();
}