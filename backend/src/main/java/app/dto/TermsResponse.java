
package app.dto;

public class TermsResponse {

    private String title;
    private String content;
    private String lastUpdated;

    public TermsResponse() {
    }

    public TermsResponse(String title, String content, String lastUpdated) {
        this.title = title;
        this.content = content;
        this.lastUpdated = lastUpdated;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getContent() {
        return content;
    }

    public void setContent(String content) {
        this.content = content;
    }

    public String getLastUpdated() {
        return lastUpdated;
    }

    public void setLastUpdated(String lastUpdated) {
        this.lastUpdated = lastUpdated;
    }
}
