package app.Service;

import java.util.List;

import app.dto.PlayEventRequestDto;
import app.dto.PlayEventResponseDto;

public interface PlayEventService {

    List<PlayEventResponseDto> getAllEvents();

    PlayEventResponseDto getEventById(String id);

    PlayEventResponseDto createEvent(PlayEventRequestDto request);

    PlayEventResponseDto updateEvent(String id, PlayEventRequestDto request);

    void deleteEvent(String id);
}