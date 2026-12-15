package app.dto;

import java.math.BigDecimal;
import java.time.LocalTime;
import java.util.List;

public class ActivityDetailsResponseDto {

    // Audience details
    private String audience;
    private Integer minimumAge;
    private Integer maximumAge;

    // Activity timing
    private LocalTime startTime;
    private LocalTime endTime;

    // Event information
    private List<String> whatToExpect;
    private List<String> inclusions;

    // Venue details
    private String venueAddress;
    private BigDecimal latitude;
    private BigDecimal longitude;

    // Guidelines and FAQs
    private List<String> guidelines;
    private List<ActivityFaqDto> faqs;

    // Ticket details
    private List<ActivityTicketDto> ticketTypes;

    // Getters and Setters

    public String getAudience() {
        return audience;
    }

    public void setAudience(String audience) {
        this.audience = audience;
    }

    public Integer getMinimumAge() {
        return minimumAge;
    }

    public void setMinimumAge(Integer minimumAge) {
        this.minimumAge = minimumAge;
    }

    public Integer getMaximumAge() {
        return maximumAge;
    }

    public void setMaximumAge(Integer maximumAge) {
        this.maximumAge = maximumAge;
    }

    public LocalTime getStartTime() {
        return startTime;
    }

    public void setStartTime(LocalTime startTime) {
        this.startTime = startTime;
    }

    public LocalTime getEndTime() {
        return endTime;
    }

    public void setEndTime(LocalTime endTime) {
        this.endTime = endTime;
    }

    public List<String> getWhatToExpect() {
        return whatToExpect;
    }

    public void setWhatToExpect(List<String> whatToExpect) {
        this.whatToExpect = whatToExpect;
    }

    public List<String> getInclusions() {
        return inclusions;
    }

    public void setInclusions(List<String> inclusions) {
        this.inclusions = inclusions;
    }

    public String getVenueAddress() {
        return venueAddress;
    }

    public void setVenueAddress(String venueAddress) {
        this.venueAddress = venueAddress;
    }

    public BigDecimal getLatitude() {
        return latitude;
    }

    public void setLatitude(BigDecimal latitude) {
        this.latitude = latitude;
    }

    public BigDecimal getLongitude() {
        return longitude;
    }

    public void setLongitude(BigDecimal longitude) {
        this.longitude = longitude;
    }

    public List<String> getGuidelines() {
        return guidelines;
    }

    public void setGuidelines(List<String> guidelines) {
        this.guidelines = guidelines;
    }

    public List<ActivityFaqDto> getFaqs() {
        return faqs;
    }

    public void setFaqs(List<ActivityFaqDto> faqs) {
        this.faqs = faqs;
    }

    public List<ActivityTicketDto> getTicketTypes() {
        return ticketTypes;
    }

    public void setTicketTypes(List<ActivityTicketDto> ticketTypes) {
        this.ticketTypes = ticketTypes;
    }
}