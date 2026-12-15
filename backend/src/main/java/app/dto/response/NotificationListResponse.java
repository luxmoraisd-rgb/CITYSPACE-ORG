package app.dto.response;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class NotificationListResponse {

    private List<NotificationResponse> notifications;

    private Integer currentPage;

    private Integer pageSize;

    private Long totalNotifications;

    private Integer totalPages;

    private Long unreadCount;

}