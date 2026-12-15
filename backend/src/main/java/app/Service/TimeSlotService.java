package app.Service;

import java.util.List;

import app.dto.TimeSlotRequestDto;
import app.dto.TimeSlotResponseDto;

public interface TimeSlotService {

    List<TimeSlotResponseDto> getAllTimeSlots();

    TimeSlotResponseDto getTimeSlotById(Long id);

    List<TimeSlotResponseDto> getTimeSlotsByVenueId(Long venueId);

    TimeSlotResponseDto createTimeSlot(TimeSlotRequestDto request);

    TimeSlotResponseDto updateTimeSlot(Long id, TimeSlotRequestDto request);

    void deleteTimeSlot(Long id);
}