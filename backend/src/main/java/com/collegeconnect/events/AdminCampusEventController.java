package com.collegeconnect.events;

import com.collegeconnect.auth.CustomUserDetails;
import com.collegeconnect.events.CampusEventService.CampusEventDto;
import com.collegeconnect.events.CampusEventService.CampusEventRequest;
import com.collegeconnect.events.CampusEventService.EventAttendeeDto;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/events")
@PreAuthorize("hasRole('ADMIN')")
public class AdminCampusEventController {

    private final CampusEventService eventService;

    public AdminCampusEventController(CampusEventService eventService) {
        this.eventService = eventService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CampusEventDto create(
            @Valid @RequestBody CampusEventRequest request,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return eventService.create(request, admin);
    }

    @PutMapping("/{id}")
    public CampusEventDto update(
            @PathVariable Long id,
            @Valid @RequestBody CampusEventRequest request,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return eventService.update(id, request, admin);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails admin) {
        eventService.delete(id, admin);
    }

    @GetMapping("/{id}/registrations")
    public List<EventAttendeeDto> listRegistrations(@PathVariable Long id) {
        return eventService.listRegistrationsForAdmin(id);
    }
}
