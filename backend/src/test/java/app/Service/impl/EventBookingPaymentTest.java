package app.Service.impl;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.ResultSetMetaData;
import java.sql.Timestamp;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;

import app.dao.EventBookingDao;
import app.entity.Event;
import app.entity.EventBooking;

class EventBookingPaymentTest {

    private EventBookingDao bookingDao;
    private Object bookingService;

    @BeforeEach
    void setUp() throws Exception {
        bookingDao = mock(EventBookingDao.class);
        bookingService = Class.forName("app.Service.impl.EventBookingServiceimpl")
                .getConstructor(EventBookingDao.class)
                .newInstance(bookingDao);
    }

    private EventBooking invokeCreate(EventBooking booking) throws Exception {
        Method method = bookingService.getClass().getMethod("create", EventBooking.class);
        try {
            return (EventBooking) method.invoke(bookingService, booking);
        } catch (java.lang.reflect.InvocationTargetException ex) {
            if (ex.getCause() instanceof RuntimeException runtimeEx) {
                throw runtimeEx;
            }
            throw ex;
        }
    }

    private EventBooking bookingWithAttendee(String name, String email, String phone) {
        EventBooking request = new EventBooking();
        request.setUserId("USR-4");
        request.setEventId("EVT-104");
        request.setAttendeeName(name);
        request.setAttendeeEmail(email);
        request.setAttendeePhone(phone);
        return request;
    }

    private String invokeCancel(String bookingId) throws Exception {
        Method method = bookingService.getClass().getMethod("cancel", String.class);
        try {
            return (String) method.invoke(bookingService, bookingId);
        } catch (java.lang.reflect.InvocationTargetException ex) {
            if (ex.getCause() instanceof RuntimeException runtimeEx) {
                throw runtimeEx;
            }
            throw ex;
        }
    }

    @Test
    void onlinePaymentCreatesPendingBookingResolvesVendorAndReservesCapacity() throws Exception {
        Event event = new Event();
        event.setId("EVT-101");
        event.setVendorId("VND-REAL-77");
        event.setEventName("AR Rahman Live");
        event.setEventDate("2026-12-20");
        event.setEventStatus("ACTIVE");

        when(bookingDao.findEventById("EVT-101")).thenReturn(event);
        when(bookingDao.existsTicketCategory("TC-VIP", "EVT-101")).thenReturn(true);
        when(bookingDao.reserveTicketCategoryCapacity("TC-VIP", "EVT-101", 2)).thenReturn(true);
        when(bookingDao.existsEventSlot("SLOT-1", "EVT-101")).thenReturn(true);
        when(bookingDao.reserveSlotCapacity("SLOT-1", "EVT-101", 2)).thenReturn(true);
        when(bookingDao.create(any(EventBooking.class))).thenAnswer(inv -> {
            EventBooking arg = inv.getArgument(0);
            arg.setBookingId("EVTBK-1234ABCD");
            return "EVTBK-1234ABCD";
        });
        when(bookingDao.getById("EVTBK-1234ABCD")).thenAnswer(inv -> {
            EventBooking saved = new EventBooking();
            saved.setBookingId("EVTBK-1234ABCD");
            saved.setUserId("USR-1");
            saved.setVendorId("VND-REAL-77");
            saved.setEventId("EVT-101");
            saved.setBookingDate("2026-12-11");
            saved.setStatus("PENDING");
            saved.setAmount(new BigDecimal("2180"));
            return saved;
        });

        EventBooking request = new EventBooking();
        request.setUserId("USR-1");
        request.setEventId("EVT-101");
        request.setVendorId("VND001");
        request.setBookingDate("Fri, Dec 11, 2026");
        request.setAttendeeName("Attendee");
        request.setAttendeeEmail("attendee@example.com");
        request.setAttendeePhone("9876543210");
        request.setSlotId("SLOT-1");
        request.setTicketCategoryId("TC-VIP");
        request.setNumberOfTickets(2);
        request.setAmount(new BigDecimal("2180"));
        request.setPaymentMethod("UPI");

        EventBooking result = invokeCreate(request);

        assertEquals("VND-REAL-77", request.getVendorId());
        assertEquals("2026-12-11", request.getBookingDate());
        assertEquals("PENDING", request.getStatus());
        assertEquals("EVTBK-1234ABCD", result.getBookingId());
        assertEquals("VND-REAL-77", result.getVendorId());

        verify(bookingDao).reserveTicketCategoryCapacity("TC-VIP", "EVT-101", 2);
        verify(bookingDao).reserveSlotCapacity("SLOT-1", "EVT-101", 2);
        verify(bookingDao).create(request);
        verify(bookingDao, never()).getById("EVTBK-1234ABCD");
    }

    @Test
    void payAtVenueConfirmsBookingImmediately() throws Exception {
        Event event = new Event();
        event.setId("EVT-102");
        event.setVendorId("VND-22");
        event.setEventDate("2026-12-25");
        event.setEventStatus("ACTIVE");

        when(bookingDao.findEventById("EVT-102")).thenReturn(event);
        when(bookingDao.create(any(EventBooking.class))).thenReturn("EVTBK-VENUE99");
        when(bookingDao.getById("EVTBK-VENUE99")).thenReturn(null);

        EventBooking request = new EventBooking();
        request.setUserId("USR-2");
        request.setEventId("EVT-102");
        request.setAttendeeName("Attendee");
        request.setAttendeeEmail("attendee@example.com");
        request.setAttendeePhone("9876543210");
        request.setNumberOfTickets(3);
        request.setAmount(new BigDecimal("1500"));
        request.setPaymentMethod("Pay at Venue");

        EventBooking result = invokeCreate(request);

        assertEquals("PAY_AT_VENUE", request.getPaymentMethod());
        assertEquals("CONFIRMED", request.getStatus());
        assertEquals("2026-12-25", request.getBookingDate());
        assertEquals("EVTBK-VENUE99", result.getBookingId());
        verify(bookingDao, never()).getById("EVTBK-VENUE99");
    }

    @Test
    void insufficientTicketCapacityThrowsIllegalStateAndSkipsInsert() {
        Event event = new Event();
        event.setId("EVT-103");
        event.setVendorId("VND-33");
        event.setEventStatus("ACTIVE");

        when(bookingDao.findEventById("EVT-103")).thenReturn(event);
        when(bookingDao.existsTicketCategory("TC-LOW", "EVT-103")).thenReturn(true);
        when(bookingDao.reserveTicketCategoryCapacity("TC-LOW", "EVT-103", 4)).thenReturn(false);

        EventBooking request = new EventBooking();
        request.setUserId("USR-3");
        request.setEventId("EVT-103");
        request.setAttendeeName("Attendee");
        request.setAttendeeEmail("attendee@example.com");
        request.setAttendeePhone("9876543210");
        request.setTicketCategoryId("TC-LOW");
        request.setNumberOfTickets(4);
        request.setAmount(new BigDecimal("2000"));
        request.setPaymentMethod("CARD");

        assertThrows(IllegalStateException.class, () -> invokeCreate(request));
        verify(bookingDao, never()).create(any(EventBooking.class));
    }

    @Test
    void missingOrInvalidAttendeeDetailsPreventBookingCreation() throws Exception {
        List<EventBooking> invalidRequests = List.of(
                bookingWithAttendee("", "attendee@example.com", "9876543210"),
                bookingWithAttendee("Attendee", "", "9876543210"),
                bookingWithAttendee("Attendee", "attendee@example.com", ""),
                bookingWithAttendee("Attendee", "invalid-email", "9876543210"),
                bookingWithAttendee("Attendee", "attendee@example.com", "1234567890"));

        for (EventBooking request : invalidRequests) {
            assertThrows(IllegalArgumentException.class, () -> invokeCreate(request));
        }

        verify(bookingDao, never()).create(any(EventBooking.class));
        verify(bookingDao, never()).findEventById(anyString());
    }

    @Test
    void cancelBookingReleasesReservedTicketCategoryAndSlotCapacity() throws Exception {
        EventBooking existing = new EventBooking();
        existing.setBookingId("EVTBK-777");
        existing.setEventId("EVT-101");
        existing.setTicketCategoryId("TC-VIP");
        existing.setSlotId("SLOT-1");
        existing.setNumberOfTickets(2);
        existing.setStatus("PENDING");

        when(bookingDao.getById("EVTBK-777")).thenReturn(existing);
        when(bookingDao.cancel("EVTBK-777")).thenReturn("EVTBK-777");
        when(bookingDao.existsTicketCategory("TC-VIP", "EVT-101")).thenReturn(true);
        when(bookingDao.existsEventSlot("SLOT-1", "EVT-101")).thenReturn(true);

        String cancelledId = invokeCancel("EVTBK-777");

        assertEquals("EVTBK-777", cancelledId);
        verify(bookingDao).cancel("EVTBK-777");
        verify(bookingDao).releaseTicketCategoryCapacity("TC-VIP", "EVT-101", 2);
        verify(bookingDao).releaseSlotCapacity("SLOT-1", "EVT-101", 2);
    }

    @Test
    @SuppressWarnings("unchecked")
    void daoInsertsCanonicalColumnsAndMapsJoinedEventDashboardFields() throws Exception {
        JdbcTemplate jdbcTemplate = mock(JdbcTemplate.class);
        Object daoImpl = Class.forName("app.dao.impl.EventBookingDaoimpl")
                .getConstructor(JdbcTemplate.class)
                .newInstance(jdbcTemplate);

        Field createField = daoImpl.getClass().getDeclaredField("createQuery");
        createField.setAccessible(true);
        createField.set(daoImpl, "INSERT INTO booking ...");

        Field byVendorField = daoImpl.getClass().getDeclaredField("getByVendorQuery");
        byVendorField.setAccessible(true);
        byVendorField.set(daoImpl, "SELECT b.*, ...");

        EventBooking booking = new EventBooking();
        booking.setUserId("USR-9");
        booking.setEventId("EVT-9");
        booking.setVendorId("VND-9");
        booking.setBookingDate("2026-12-30");
        booking.setSlotId("SLOT-9");
        booking.setTicketCategoryId("TC-9");
        booking.setNumberOfTickets(2);
        booking.setStatus("PENDING");
        booking.setAmount(new BigDecimal("1998"));
        booking.setAttendeeName("Arun");
        booking.setAttendeeEmail("arun@example.com");
        booking.setAttendeePhone("9876543210");
        booking.setPaymentMethod("UPI");

        Method createMethod = daoImpl.getClass().getMethod("create", EventBooking.class);
        String createdId = (String) createMethod.invoke(daoImpl, booking);
        assertTrue(createdId.startsWith("EVTBK-"));

        verify(jdbcTemplate).update(
                eq("INSERT INTO booking ..."),
                eq(createdId),
                eq("USR-9"),
                eq("EVT-9"),
                eq("VND-9"),
                eq("2026-12-30"),
                eq("SLOT-9"),
                eq("TC-9"),
                eq(2),
                eq("PENDING"),
                eq(new BigDecimal("1998")),
                eq("Arun"),
                eq("arun@example.com"),
                eq("9876543210"),
                any(),
                any(),
                eq("UPI"),
                any(),
                any(),
                eq("USR-9"),
                eq("USR-9")
        );

        Field mapperField = daoImpl.getClass().getDeclaredField("mapper");
        mapperField.setAccessible(true);
        RowMapper<EventBooking> mapper = (RowMapper<EventBooking>) mapperField.get(daoImpl);

        ResultSet rs = mock(ResultSet.class);
        ResultSetMetaData meta = mock(ResultSetMetaData.class);
        when(rs.getMetaData()).thenReturn(meta);
        List<String> cols = List.of(
                "booking_id", "user_id", "resolved_vendor_id", "id", "booking_date",
                "slot_id", "slot_time", "ticket_category_id", "ticket_tier",
                "number_of_guests", "total_amount", "booking_status",
                "attendee_name", "attendee_email", "attendee_phone",
                "payment_method", "payment_status", "razorpay_payment_id",
                "event_name", "category_name", "event_location", "event_images", "created_at"
        );
        when(meta.getColumnCount()).thenReturn(cols.size());
        for (int i = 0; i < cols.size(); i++) {
            when(meta.getColumnLabel(i + 1)).thenReturn(cols.get(i));
            when(meta.getColumnName(i + 1)).thenReturn(cols.get(i));
        }

        when(rs.getString("booking_id")).thenReturn("EVTBK-DASH-1");
        when(rs.getString("user_id")).thenReturn("USR-9");
        when(rs.getString("resolved_vendor_id")).thenReturn("VND-9");
        when(rs.getString("id")).thenReturn("EVT-9");
        when(rs.getString("booking_date")).thenReturn("2026-12-30");
        when(rs.getString("slot_id")).thenReturn("SLOT-9");
        when(rs.getString("slot_time")).thenReturn("19:00:00");
        when(rs.getString("ticket_category_id")).thenReturn("TC-9");
        when(rs.getString("ticket_tier")).thenReturn("VIP Front Row");
        when(rs.getObject("number_of_guests")).thenReturn(2);
        when(rs.getBigDecimal("total_amount")).thenReturn(new BigDecimal("1998"));
        when(rs.getString("booking_status")).thenReturn("CONFIRMED");
        when(rs.getString("attendee_name")).thenReturn("Arun");
        when(rs.getString("attendee_email")).thenReturn("arun@example.com");
        when(rs.getString("attendee_phone")).thenReturn("9876543210");
        when(rs.getString("payment_method")).thenReturn("UPI");
        when(rs.getString("payment_status")).thenReturn("SUCCESS");
        when(rs.getString("razorpay_payment_id")).thenReturn("pay_RzpTest99");
        when(rs.getString("event_name")).thenReturn("Mega Concert");
        when(rs.getString("category_name")).thenReturn("Music");
        when(rs.getString("event_location")).thenReturn("Chennai");
        when(rs.getString("event_images")).thenReturn("[\"img.jpg\"]");
        when(rs.getTimestamp("created_at")).thenReturn(Timestamp.valueOf("2026-12-08 12:00:00"));

        EventBooking mapped = mapper.mapRow(rs, 0);
        assertNotNull(mapped);
        assertEquals("EVTBK-DASH-1", mapped.getBookingId());
        assertEquals("EVT-9", mapped.getEventId());
        assertEquals("VND-9", mapped.getVendorId());
        assertEquals("VIP Front Row", mapped.getTicketTier());
        assertEquals(2, mapped.getNumberOfTickets());
        assertEquals(new BigDecimal("1998"), mapped.getAmount());
        assertEquals("CONFIRMED", mapped.getStatus());
        assertEquals("SUCCESS", mapped.getPaymentStatus());
        assertEquals("pay_RzpTest99", mapped.getRazorpayPaymentId());
        assertEquals("Mega Concert", mapped.getEventName());
    }

    @Test
    @SuppressWarnings("unchecked")
    void controllerMapsValidationConflictAndVendorBookings() throws Exception {
        Class<?> serviceIface = Class.forName("app.Service.EventBookingService");
        Object mockService = mock(serviceIface);
        Object controller = Class.forName("app.Controller.EventBookingController")
                .getConstructor(serviceIface)
                .newInstance(mockService);

        EventBooking req = new EventBooking();
        Method createMethod = controller.getClass().getMethod("create", EventBooking.class);
        Method getByVendorMethod = controller.getClass().getMethod("getByVendor", String.class);

        when(serviceIface.getMethod("create", EventBooking.class).invoke(mockService, req))
                .thenThrow(new IllegalStateException("Sold out"));
        ResponseEntity<?> conflictRes = (ResponseEntity<?>) createMethod.invoke(controller, req);
        assertEquals(HttpStatus.CONFLICT, conflictRes.getStatusCode());
        assertEquals(Map.of("message", "Sold out"), conflictRes.getBody());

        EventBooking vendorRow = new EventBooking();
        vendorRow.setBookingId("EVTBK-500");
        vendorRow.setStatus("CONFIRMED");
        when(serviceIface.getMethod("getByVendor", String.class).invoke(mockService, "VND-9"))
                .thenReturn(List.of(vendorRow));

        List<EventBooking> vendorList = (List<EventBooking>) getByVendorMethod.invoke(controller, "VND-9");
        assertEquals(1, vendorList.size());
        assertEquals("EVTBK-500", vendorList.get(0).getBookingId());
    }
}
