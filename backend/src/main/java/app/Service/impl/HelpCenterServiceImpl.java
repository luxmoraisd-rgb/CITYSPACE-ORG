
package app.service.impl;

import java.util.Arrays;
import java.util.List;

import org.springframework.stereotype.Service;

import app.dao.UserDao;
import app.dto.HelpCenterResponse;
import app.dto.ContactSupportRequest;
import app.dto.SupportRequestResponse;
import app.service.HelpCenterService;

@Service
public class HelpCenterServiceImpl implements HelpCenterService {

    private final UserDao userDao;

    public HelpCenterServiceImpl(UserDao userDao) {
        this.userDao = userDao;
    }

    // GET FAQs
    @Override
    public List<HelpCenterResponse> getAllFAQs() {

        return Arrays.asList(
            new HelpCenterResponse(
                1,
                "How can I book a sports venue?",
                "Select a venue, choose your preferred date and time slot, and confirm your booking."
            ),
            new HelpCenterResponse(
                2,
                "How can I cancel my booking?",
                "Go to My Bookings, select your booking and choose Cancel."
            ),
            new HelpCenterResponse(
                3,
                "How can I contact support?",
                "Submit your query through the Contact Support section."
            ),
            new HelpCenterResponse(
                4,
                "How can I update my profile?",
                "Go to Settings and select Profile to update your details."
            ),
            new HelpCenterResponse(
                5,
                "How can I check my booking status?",
                "Open My Bookings to view your booking status."
            )
        );
    }

    // POST Contact Support
    @Override
    public String submitSupportRequest(ContactSupportRequest request) {

        int rows = userDao.submitSupportRequest(request);

        if (rows > 0) {
            return "Support request submitted successfully";
        }

        throw new RuntimeException("Unable to submit support request");
    }

    // GET User Support Requests
    @Override
    public List<SupportRequestResponse> getUserSupportRequests(String userId) {

        return userDao.getUserSupportRequests(userId);
    }
}
