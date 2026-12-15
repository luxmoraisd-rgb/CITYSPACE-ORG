
package app.entity;

import java.math.BigDecimal;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "play_venue")
public class PlayVenue {

    @Id
    @Column(name = "id", length = 36)
    private String id;

    @Column(name = "name", length = 200)
    private String name;

    @Column(name = "category", nullable = false, length = 100)
    private String sportName;

    @Column(name = "venue", nullable = false, length = 200)
    private String venueName;

    @Column(name = "location", length = 255)
    private String location;

    @Column(name = "description", length = 2000)
    private String description;

    @Column(name = "court_details", length = 500)
    private String courtDetails;

    @Column(name = "starting_price", precision = 10, scale = 2)
    private BigDecimal startingPrice;

    @Column(name = "rating", precision = 2, scale = 1)
    private BigDecimal rating;

    @Column(name = "review_count")
    private Integer reviewCount;

    @Column(name = "image_url", length = 1000)
    private String imageUrl;

    @Column(name = "image", length = 1000)
    private String image;

    @Column(name = "next_slot", length = 50)
    private String nextSlot;

    @Column(name = "event_id", length = 36)
    private String eventId;

    @Column(name = "vendor_id", length = 50)
    private String vendorId;

    @jakarta.persistence.Transient
    private String weeklyAvailability;

    public PlayVenue() {
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getSportName() { return sportName; }
    public void setSportName(String sportName) { this.sportName = sportName; }

    public String getVenueName() { return venueName; }
    public void setVenueName(String venueName) { this.venueName = venueName; }

    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getCourtDetails() { return courtDetails; }
    public void setCourtDetails(String courtDetails) { this.courtDetails = courtDetails; }

    public BigDecimal getStartingPrice() { return startingPrice; }
    public void setStartingPrice(BigDecimal startingPrice) { this.startingPrice = startingPrice; }

    public BigDecimal getRating() { return rating; }
    public void setRating(BigDecimal rating) { this.rating = rating; }

    public Integer getReviewCount() { return reviewCount; }
    public void setReviewCount(Integer reviewCount) { this.reviewCount = reviewCount; }

    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }

    public String getImage() { return image; }
    public void setImage(String image) { this.image = image; }

    public String getNextSlot() { return nextSlot; }
    public void setNextSlot(String nextSlot) { this.nextSlot = nextSlot; }

    public String getEventId() { return eventId; }
    public void setEventId(String eventId) { this.eventId = eventId; }

    public String getVendorId() { return vendorId; }
    public void setVendorId(String vendorId) { this.vendorId = vendorId; }

    public String getWeeklyAvailability() { return weeklyAvailability; }
    public void setWeeklyAvailability(String weeklyAvailability) { this.weeklyAvailability = weeklyAvailability; }
}
