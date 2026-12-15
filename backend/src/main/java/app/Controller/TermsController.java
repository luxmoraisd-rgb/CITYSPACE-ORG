
package app.controller;

import java.util.HashMap;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import app.service.TermsService;

@RestController
@RequestMapping("/api/user-settings")
@CrossOrigin(origins = "http://localhost:5173")
public class TermsController {

    private final TermsService termsService;

    public TermsController(TermsService termsService) {
        this.termsService = termsService;
    }

    // GET Terms & Conditions
    @GetMapping("/terms")
    public ResponseEntity<Map<String, Object>> getTermsAndConditions() {

        Map<String, Object> response = new HashMap<>();

        response.put("message", "Terms and Conditions retrieved successfully");
        response.put("terms", termsService.getTermsAndConditions());

        return ResponseEntity.ok(response);
    }
}
