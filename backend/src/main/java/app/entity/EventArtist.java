
package app.entity;

public class EventArtist {

    private Long id;
    private String eventId;
    private String artistName;
    private String artistBio;
    private String artistImage;
    private String highlights;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getEventId() { return eventId; }
    public void setEventId(String eventId) { this.eventId = eventId; }

    public String getArtistName() { return artistName; }
    public void setArtistName(String artistName) {
        this.artistName = artistName;
    }

    public String getArtistBio() { return artistBio; }
    public void setArtistBio(String artistBio) {
        this.artistBio = artistBio;
    }

    public String getArtistImage() { return artistImage; }
    public void setArtistImage(String artistImage) {
        this.artistImage = artistImage;
    }

    public String getHighlights() { return highlights; }
    public void setHighlights(String highlights) {
        this.highlights = highlights;
    }
}
