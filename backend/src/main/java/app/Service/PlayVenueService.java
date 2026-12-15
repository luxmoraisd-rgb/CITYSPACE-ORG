
package app.Service;

import java.util.List;

import app.entity.PlayVenue;

public interface PlayVenueService {

    List<PlayVenue> getAll();

    PlayVenue getById(String id);

    PlayVenue save(PlayVenue playVenue);

    PlayVenue update(String id, PlayVenue playVenue);

    boolean delete(String id);
}
