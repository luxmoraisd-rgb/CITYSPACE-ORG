package app.dto;

public class AboutDetailsResponse {

    private final String name;
    private final String version;
    private final String description;
    private final String team;
    private final String email;
    private final String website;

    public AboutDetailsResponse(
            String name,
            String version,
            String description,
            String team,
            String email,
            String website) {
        this.name = name;
        this.version = version;
        this.description = description;
        this.team = team;
        this.email = email;
        this.website = website;
    }

    public String getName() {
        return name;
    }

    public String getVersion() {
        return version;
    }

    public String getDescription() {
        return description;
    }

    public String getTeam() {
        return team;
    }

    public String getEmail() {
        return email;
    }

    public String getWebsite() {
        return website;
    }
}
