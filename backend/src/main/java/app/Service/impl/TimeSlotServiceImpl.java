package app.Service.impl;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import app.dao.TimeSlotDao;
import app.dto.TimeSlotRequestDto;
import app.dto.TimeSlotResponseDto;
import app.Service.TimeSlotService;

@Service
@Transactional
public class TimeSlotServiceImpl implements TimeSlotService {

    private final TimeSlotDao timeSlotDao;

    public TimeSlotServiceImpl(TimeSlotDao timeSlotDao) {
        this.timeSlotDao = timeSlotDao;
    }

    @Override
    @Transactional(readOnly = true)
    public List<TimeSlotResponseDto> getAllTimeSlots() {
        return timeSlotDao.getAllTimeSlots();
    }

    @Override
    @Transactional(readOnly = true)
    public TimeSlotResponseDto getTimeSlotById(Long id) {
        return timeSlotDao.getTimeSlotById(id);
    }

    @Override
    @Transactional(readOnly = true)
    public List<TimeSlotResponseDto> getTimeSlotsByVenueId(Long venueId) {
        return timeSlotDao.getTimeSlotsByVenueId(venueId);
    }

    @Override
    public TimeSlotResponseDto createTimeSlot(TimeSlotRequestDto request) {
        return timeSlotDao.createTimeSlot(request);
    }

    @Override
    public TimeSlotResponseDto updateTimeSlot(
            Long id, TimeSlotRequestDto request) {
        return timeSlotDao.updateTimeSlot(id, request);
    }

    @Override
    public void deleteTimeSlot(Long id) {
        timeSlotDao.deleteTimeSlot(id);
    }
}