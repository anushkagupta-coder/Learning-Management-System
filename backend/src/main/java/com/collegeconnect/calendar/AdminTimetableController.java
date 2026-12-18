package com.collegeconnect.calendar;

import com.collegeconnect.auth.CustomUserDetails;
import com.collegeconnect.calendar.TimetableService.TimetableEntryDto;
import com.collegeconnect.calendar.TimetableService.TimetableEntryRequest;
import com.collegeconnect.calendar.TimetableService.TimetableStatusRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/timetable")
@PreAuthorize("hasRole('ADMIN')")
public class AdminTimetableController {

    private final TimetableService timetableService;

    public AdminTimetableController(TimetableService timetableService) {
        this.timetableService = timetableService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TimetableEntryDto createEntry(
            @Valid @RequestBody TimetableEntryRequest request,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return timetableService.createEntry(request, admin);
    }

    @PutMapping("/{id}")
    public TimetableEntryDto updateEntry(
            @PathVariable Long id,
            @Valid @RequestBody TimetableEntryRequest request,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return timetableService.updateEntry(id, request, admin);
    }

    @PatchMapping("/{id}/status")
    public TimetableEntryDto updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody TimetableStatusRequest request,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return timetableService.updateStatus(id, request, admin);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteEntry(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails admin) {
        timetableService.deleteEntry(id, admin);
    }
}
