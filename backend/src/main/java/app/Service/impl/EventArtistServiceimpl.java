
package app.Service.impl;

import app.Service.EventArtistService;

import java.util.List;

import org.springframework.stereotype.Service;

import app.dao.EventArtistDao;
import app.entity.EventArtist;

@Service
public class EventArtistServiceimpl implements EventArtistService {

    private final EventArtistDao eventArtistDao;

    public EventArtistServiceimpl(EventArtistDao eventArtistDao) {
        this.eventArtistDao = eventArtistDao;
    }

    @Override
    public List<EventArtist> getAll() {
        return eventArtistDao.getAll();
    }

    @Override
    public List<EventArtist> getByEventId(String eventId) {
        return eventArtistDao.getByEventId(eventId);
    }

    @Override
    public EventArtist getById(Long id) {
        return eventArtistDao.getById(id);
    }

    @Override
    public String create(EventArtist artist) {
        return eventArtistDao.create(artist);
    }

    @Override
    public String update(Long id, EventArtist artist) {
        return eventArtistDao.update(id, artist);
    }

    @Override
    public String delete(Long id) {
        return eventArtistDao.delete(id);
    }
}
