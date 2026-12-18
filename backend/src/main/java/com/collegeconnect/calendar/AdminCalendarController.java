package com.collegeconnect.calendar;

import com.collegeconnect.auth.CustomUserDetails;
import com.collegeconnect.calendar.CalendarService.CalendarEventDto;
import com.collegeconnect.calendar.CalendarService.CalendarEventRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/calendar")
@PreAuthorize("hasRole('ADMIN')")
public class AdminCalendarController {

    private final CalendarService calendarService;

    public AdminCalendarController(CalendarService calendarService) {
        this.calendarService = calendarService;
    }

    @PostMapping("/events")
    @ResponseStatus(HttpStatus.CREATED)
    public CalendarEventDto createEvent(
            @Valid @RequestBody CalendarEventRequest request,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return calendarService.createEvent(request, admin);
    }

    @PutMapping("/events/{id}")
    public CalendarEventDto updateEvent(
            @PathVariable Long id,
            @Valid @RequestBody CalendarEventRequest request,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return calendarService.updateEvent(id, request, admin);
    }

    @DeleteMapping("/events/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteEvent(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails admin) {
        calendarService.deleteEvent(id, admin);
    }
}
