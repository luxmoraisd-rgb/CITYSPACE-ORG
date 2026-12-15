package app.dto.response;

import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class NotificationResponse {

    private Long notificationId;

    private String title;

    private String message;

    private String notificationType;

    private Boolean isRead;

    private String referenceId;

    private LocalDateTime createdAt;
}