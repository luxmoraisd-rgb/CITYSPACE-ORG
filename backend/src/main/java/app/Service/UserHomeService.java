package app.Service;


import app.dto.HomeResponse;




public interface UserHomeService {
	
	HomeResponse getHomeEvents(
	        String userId,
	        Double latitude,
	        Double longitude,
	        String location,
	        double radius
	);


    

    
   
}
