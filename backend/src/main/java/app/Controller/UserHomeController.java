package app.Controller;


import org.springframework.beans.factory.annotation.Autowired;


import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;



import app.dto.HomeResponse;

import app.Service.impl.UserHomeServiceImpl;




@CrossOrigin(origins = "http://localhost:5173")
@RestController
@RequestMapping("/api/user")
public class UserHomeController {

    @Autowired
    private UserHomeServiceImpl userService;


    @GetMapping("/home")
    public ResponseEntity<?> getHomeEvents(

            @RequestParam(required = false) String userId,

            @RequestParam(required = false) Double latitude,

            @RequestParam(required = false) Double longitude,

            @RequestParam(required = false, defaultValue = "Chennai") String location,

            @RequestParam(defaultValue = "10") double radius) {

        HomeResponse response = userService.getHomeEvents(
                userId,
                latitude,
                longitude,
                location,
                radius
        );

        return ResponseEntity.ok(response);
    }


}
   
   