package com.collegeconnect.calendar;

import com.collegeconnect.auth.CustomUserDetails;
import com.collegeconnect.calendar.CalendarService.CalendarEventDto;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/calendar")
public class CalendarController {

    private final CalendarService calendarService;

    public CalendarController(CalendarService calendarService) {
        this.calendarService = calendarService;
    }

    @GetMapping("/events")
    public List<CalendarEventDto> listEvents(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) CalendarEventType eventType,
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) Long semesterId) {
        return calendarService.listEvents(from, to, eventType, departmentId, semesterId);
    }

    @GetMapping("/reminders")
    public List<CalendarEventDto> getReminders(
            @AuthenticationPrincipal CustomUserDetails user,
            @RequestParam(defaultValue = "7") int days) {
        return calendarService.getReminders(user.getId(), days);
    }
}
