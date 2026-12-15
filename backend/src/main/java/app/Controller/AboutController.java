
package app.controller;

import java.util.HashMap;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import app.service.AboutService;

@RestController
@RequestMapping("/api/user-settings")
@CrossOrigin(origins = "http://localhost:5173")
public class AboutController {

    private final AboutService aboutService;

    public AboutController(AboutService aboutService) {
        this.aboutService = aboutService;
    }

    // GET About CitySpace
    @GetMapping("/about")
    public ResponseEntity<Map<String, Object>> getAboutDetails() {

        Map<String, Object> response = new HashMap<>();

        response.put("message", "About details retrieved successfully");
        response.put("about", aboutService.getAboutDetails());

        return ResponseEntity.ok(response);
    }
}
