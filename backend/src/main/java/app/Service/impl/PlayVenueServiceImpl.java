
package app.Service.impl;

import java.util.List;

import org.springframework.stereotype.Service;

import app.dao.PlayVenueDao;
import app.entity.PlayVenue;
import app.Service.PlayVenueService;

@Service
public class PlayVenueServiceImpl implements PlayVenueService {

    private final PlayVenueDao playVenueDao;

    public PlayVenueServiceImpl(PlayVenueDao playVenueDao) {
        this.playVenueDao = playVenueDao;
    }

    @Override
    public List<PlayVenue> getAll() {
        return playVenueDao.getAll();
    }

    @Override
    public PlayVenue getById(String id) {
        return playVenueDao.getById(id);
    }

    @Override
    public PlayVenue save(PlayVenue playVenue) {

        if (playVenue.getId() == null || playVenue.getId().isBlank()) {
            throw new IllegalArgumentException("Play venue ID is required");
        }

        if (playVenue.getSportName() == null || playVenue.getSportName().isBlank()) {
            throw new IllegalArgumentException("Sport category is required");
        }

        if (playVenue.getVenueName() == null || playVenue.getVenueName().isBlank()) {
            throw new IllegalArgumentException("Venue name is required");
        }

        playVenueDao.save(playVenue);

        return playVenueDao.getById(playVenue.getId());
    }

    @Override
    public PlayVenue update(String id, PlayVenue playVenue) {

        PlayVenue existingVenue = playVenueDao.getById(id);

        if (existingVenue == null) {
            return null;
        }

        playVenue.setId(id);

        playVenueDao.update(playVenue);

        return playVenueDao.getById(id);
    }

    @Override
    public boolean delete(String id) {

        PlayVenue existingVenue = playVenueDao.getById(id);

        if (existingVenue == null) {
            return false;
        }

        return playVenueDao.delete(id) > 0;
    }
}
