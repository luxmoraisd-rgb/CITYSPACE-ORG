package app.dto;

public class HelpCenterResponse {

    private Integer id;
    private String question;
    private String answer;

    public HelpCenterResponse(Integer id, String question, String answer) {
        this.id = id;
        this.question = question;
        this.answer = answer;
    }

    public Integer getId() {
        return id;
    }

    public String getQuestion() {
        return question;
    }

    public String getAnswer() {
        return answer;
    }
}