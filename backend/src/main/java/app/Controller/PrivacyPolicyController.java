
package app.controller;

import java.util.HashMap;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import app.service.PrivacyPolicyService;

@RestController
@RequestMapping("/api/user-settings")
@CrossOrigin(origins = "http://localhost:5173")
public class PrivacyPolicyController {

    private final PrivacyPolicyService privacyPolicyService;

    public PrivacyPolicyController(
            PrivacyPolicyService privacyPolicyService) {

        this.privacyPolicyService = privacyPolicyService;
    }

    // GET Privacy Policy
    @GetMapping("/privacy-policy")
    public ResponseEntity<Map<String, Object>> getPrivacyPolicy() {

        Map<String, Object> response = new HashMap<>();

        response.put("message", "Privacy Policy retrieved successfully");
        response.put("privacyPolicy",
                privacyPolicyService.getPrivacyPolicy());

        return ResponseEntity.ok(response);
    }
}
