package com.collegeconnect.calendar;

import com.collegeconnect.auth.CustomUserDetails;
import com.collegeconnect.calendar.TimetableService.TimetableEntryDto;
import java.time.DayOfWeek;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/timetable")
public class TimetableController {

    private final TimetableService timetableService;

    public TimetableController(TimetableService timetableService) {
        this.timetableService = timetableService;
    }

    @GetMapping
    public List<TimetableEntryDto> listSchedule(
            @AuthenticationPrincipal CustomUserDetails user,
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) Long semesterId,
            @RequestParam(required = false) DayOfWeek dayOfWeek,
            @RequestParam(defaultValue = "true") boolean useStudentDefaults) {
        return timetableService.listSchedule(
                user.getId(), departmentId, semesterId, dayOfWeek, useStudentDefaults);
    }

    @GetMapping("/my-today")
    public List<TimetableEntryDto> myToday(@AuthenticationPrincipal CustomUserDetails user) {
        return timetableService.getMyTodaySchedule(user.getId());
    }
}
