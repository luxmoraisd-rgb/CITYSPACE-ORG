
package app.service;

import java.util.List;

import app.dto.HelpCenterResponse;
import app.dto.ContactSupportRequest;
import app.dto.SupportRequestResponse;

public interface HelpCenterService {

    // GET FAQs
    List<HelpCenterResponse> getAllFAQs();

    // POST Contact Support
    String submitSupportRequest(ContactSupportRequest request);

    // GET User Support Requests
    List<SupportRequestResponse> getUserSupportRequests(String userId);
}
