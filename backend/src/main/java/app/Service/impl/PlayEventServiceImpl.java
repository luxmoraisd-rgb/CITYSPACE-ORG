package app.service.impl;

import java.util.List;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import app.dao.PlayEventDao;
import app.dto.PlayEventRequestDto;
import app.dto.PlayEventResponseDto;
import app.service.PlayEventService;
import app.util.CommonEventUtil;

@Service
@Transactional
public class PlayEventServiceImpl implements PlayEventService {

    @Autowired
    private CommonEventUtil commonEventUtil;

    private final PlayEventDao eventDao;

    public PlayEventServiceImpl(PlayEventDao eventDao) {
        this.eventDao = eventDao;
    }

    @Override
    @Transactional(readOnly = true)
    public List<PlayEventResponseDto> getAllEvents() {
        return eventDao.getAllEvents();
    }

    @Override
    public PlayEventResponseDto getEventById(String id) {
        commonEventUtil.incrementClickCount(id);
        return eventDao.getEventById(id);
    }

    @Override
    public PlayEventResponseDto createEvent(PlayEventRequestDto request) {

        String id = (String) ("CSEV" +
            UUID.randomUUID().toString()
                .replace("-", "")
                .substring(0, 8)
                .toUpperCase());

        return eventDao.createEvent(id, request);
    }

    @Override
    public PlayEventResponseDto updateEvent(
            String id, PlayEventRequestDto request) {
        commonEventUtil.incrementClickCount(id);
        return eventDao.updateEvent(id, request);
    }

    @Override
    public void deleteEvent(String id) {
        eventDao.deleteEvent(id);
    }
}