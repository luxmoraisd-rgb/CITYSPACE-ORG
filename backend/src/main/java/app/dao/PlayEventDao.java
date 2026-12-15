package app.dao;

import java.util.List;

import app.dto.PlayEventRequestDto;
import app.dto.PlayEventResponseDto;

public interface PlayEventDao {

    List<PlayEventResponseDto> getAllEvents();

    PlayEventResponseDto getEventById(String id);

    PlayEventResponseDto createEvent(String id, PlayEventRequestDto request);

    PlayEventResponseDto updateEvent(String id, PlayEventRequestDto request);

    void deleteEvent(String id);
}