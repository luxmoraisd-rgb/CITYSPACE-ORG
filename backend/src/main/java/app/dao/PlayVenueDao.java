
package app.dao;

import java.util.List;

import app.entity.PlayVenue;

public interface PlayVenueDao {

    List<PlayVenue> getAll();

    PlayVenue getById(String id);

    int save(PlayVenue playVenue);

    int update(PlayVenue playVenue);

    int delete(String id);
}
