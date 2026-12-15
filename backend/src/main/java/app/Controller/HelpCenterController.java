
package app.controller;

import java.util.HashMap;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;

import app.dto.ContactSupportRequest;
import app.service.HelpCenterService;

@RestController
@RequestMapping("/api/help-support")
@CrossOrigin(origins = "http://localhost:5173")
public class HelpCenterController {

    private final HelpCenterService helpCenterService;

    public HelpCenterController(HelpCenterService helpCenterService) {
        this.helpCenterService = helpCenterService;
    }

    // GET FAQs
    @GetMapping("/faqs")
    public ResponseEntity<Map<String, Object>> getAllFAQs() {

        Map<String, Object> response = new HashMap<>();

        response.put("message", "FAQs retrieved successfully");
        response.put("faqs", helpCenterService.getAllFAQs());

        return ResponseEntity.ok(response);
    }

    // POST Contact Support
    @PostMapping("/contact")
    public ResponseEntity<Map<String, Object>> submitSupportRequest(
            @Valid @RequestBody ContactSupportRequest request) {

        Map<String, Object> response = new HashMap<>();

        String message = helpCenterService.submitSupportRequest(request);

        response.put("message", message);

        return ResponseEntity.ok(response);
    }

    // GET User Support Requests
    @GetMapping("/contact/{userId}")
    public ResponseEntity<Map<String, Object>> getUserSupportRequests(
            @PathVariable String userId) {

        Map<String, Object> response = new HashMap<>();

        response.put("message", "Support requests retrieved successfully");
        response.put("requests",
                helpCenterService.getUserSupportRequests(userId));

        return ResponseEntity.ok(response);
    }
}
