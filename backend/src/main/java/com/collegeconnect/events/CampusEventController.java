package com.collegeconnect.events;

import com.collegeconnect.auth.CustomUserDetails;
import com.collegeconnect.events.CampusEventService.CampusEventDto;
import com.collegeconnect.events.CampusEventService.RegisterEventRequest;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/events")
public class CampusEventController {

    private final CampusEventService eventService;

    public CampusEventController(CampusEventService eventService) {
        this.eventService = eventService;
    }

    @GetMapping
    public List<CampusEventDto> listEvents(
            @AuthenticationPrincipal CustomUserDetails user,
            @RequestParam(required = false) CampusEventCategory category,
            @RequestParam(required = false) Long departmentId,
            @RequestParam(defaultValue = "false") boolean upcomingOnly,
            @RequestParam(defaultValue = "false") boolean myRegisteredOnly,
            @RequestParam(required = false) String q) {
        return eventService.listEvents(user.getId(), category, departmentId, upcomingOnly, myRegisteredOnly, q);
    }

    @PostMapping("/{eventId}/register")
    public CampusEventDto register(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long eventId,
            @Valid @RequestBody(required = false) RegisterEventRequest request) {
        return eventService.register(user.getId(), eventId, request);
    }

    @DeleteMapping("/{eventId}/register")
    public CampusEventDto unregister(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long eventId) {
        return eventService.unregister(user.getId(), eventId);
    }
}
