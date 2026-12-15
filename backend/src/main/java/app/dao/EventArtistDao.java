
package app.dao;

import java.util.List;
import app.entity.EventArtist;

public interface EventArtistDao {

    List<EventArtist> getAll();

    List<EventArtist> getByEventId(String eventId);

    EventArtist getById(Long id);

    String create(EventArtist artist);

    String update(Long id, EventArtist artist);

    String delete(Long id);
}
