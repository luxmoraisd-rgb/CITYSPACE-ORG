
package app.dao.impl;

import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import app.dao.DeliveryDetailsDao;
import app.dto.DeliveryDetailsRequest;
import app.dto.DeliveryDetailsResponse;

@Repository
public class DeliveryDetailsDaoImpl implements DeliveryDetailsDao {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    // SQL Queries
    @Value("${store.saveDeliveryDetails}")
    private String saveDeliveryDetailsQuery;

    @Value("${store.checkBookingOwnership}")
    private String checkBookingOwnershipQuery;


    // ==========================================
    // CHECK BOOKING OWNERSHIP
    // ==========================================

    @Override
    public boolean isBookingOwnedByUser(
            String bookingId,
            String userId) {

        Integer count = jdbcTemplate.queryForObject(
                checkBookingOwnershipQuery,
                Integer.class,
                bookingId,
                userId
        );

        return count != null && count > 0;
    }


    // ==========================================
    // SAVE DELIVERY DETAILS
    // ==========================================

    @Override
    public DeliveryDetailsResponse saveDeliveryDetails(
            DeliveryDetailsRequest request,
            String userId) {

        String deliveryId =
                "DEL-" +
                UUID.randomUUID()
                        .toString()
                        .substring(0, 8)
                        .toUpperCase();

        jdbcTemplate.update(
                saveDeliveryDetailsQuery,
                deliveryId,
                request.getBookingId(),
                request.getRecipientName(),
                request.getPhoneNumber(),
                request.getAddress(),
                request.getCity(),
                request.getState(),
                request.getPincode(),
                "PENDING",
                userId
        );

        DeliveryDetailsResponse response =
                new DeliveryDetailsResponse();

        response.setRecipientName(request.getRecipientName());
        response.setPhoneNumber(request.getPhoneNumber());
        response.setAddress(request.getAddress());
        response.setCity(request.getCity());
        response.setState(request.getState());
        response.setPincode(request.getPincode());
        response.setDeliveryStatus("PENDING");

        return response;
    }

}
