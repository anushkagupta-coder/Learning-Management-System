package com.collegeconnect.events;

import com.collegeconnect.academics.Department;
import com.collegeconnect.academics.DepartmentRepository;
import com.collegeconnect.auth.CustomUserDetails;
import com.collegeconnect.auth.UserRepository;
import com.collegeconnect.common.audit.AuditLogService;
import com.collegeconnect.common.exception.ApiException;
import com.collegeconnect.common.exception.ResourceNotFoundException;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CampusEventService {

    public record CampusEventDto(
            Long id,
            String title,
            CampusEventCategory category,
            String organizer,
            String description,
            String venue,
            LocalDate eventDate,
            LocalTime startTime,
            LocalTime endTime,
            LocalDate registrationDeadline,
            Integer maxSeats,
            long registeredCount,
            Integer seatsRemaining,
            String externalRegistrationUrl,
            Long departmentId,
            String departmentName,
            boolean featured,
            boolean cancelled,
            boolean registeredByMe,
            boolean registrationOpen,
            Instant createdAt
    ) {}

    public record EventAttendeeDto(
            Long registrationId,
            Long studentId,
            String studentName,
            String studentEmail,
            String note,
            Instant registeredAt
    ) {}

    public record CampusEventRequest(
            @NotBlank @Size(min = 3, max = 180) String title,
            @NotNull CampusEventCategory category,
            @NotBlank @Size(min = 2, max = 140) String organizer,
            @NotBlank @Size(min = 5, max = 2500) String description,
            @NotBlank @Size(min = 2, max = 160) String venue,
            @NotNull LocalDate eventDate,
            LocalTime startTime,
            LocalTime endTime,
            LocalDate registrationDeadline,
            @Min(1) @Max(5000) Integer maxSeats,
            @Size(max = 500) String externalRegistrationUrl,
            Long departmentId,
            Boolean featured,
            Boolean cancelled
    ) {}

    public record RegisterEventRequest(@Size(max = 300) String note) {}

    private final CampusEventRepository eventRepository;
    private final EventRegistrationRepository registrationRepository;
    private final DepartmentRepository departmentRepository;
    private final UserRepository userRepository;
    private final AuditLogService auditLogService;

    public CampusEventService(
            CampusEventRepository eventRepository,
            EventRegistrationRepository registrationRepository,
            DepartmentRepository departmentRepository,
            UserRepository userRepository,
            AuditLogService auditLogService) {
        this.eventRepository = eventRepository;
        this.registrationRepository = registrationRepository;
        this.departmentRepository = departmentRepository;
        this.userRepository = userRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public List<CampusEventDto> listEvents(
            Long userId,
            CampusEventCategory category,
            Long departmentId,
            boolean upcomingOnly,
            boolean myRegisteredOnly,
            String q) {
        LocalDate minDate = upcomingOnly ? LocalDate.now() : null;
        String searchPattern = (q != null && !q.isBlank()) ? "%" + q.trim().toLowerCase() + "%" : null;

        Set<Long> myEventIds = registrationRepository.findByStudentId(userId).stream()
                .map(r -> r.getEvent().getId())
                .collect(Collectors.toSet());

        return eventRepository.searchEvents(category, departmentId, minDate, searchPattern).stream()
                .filter(e -> !myRegisteredOnly || myEventIds.contains(e.getId()))
                .map(e -> toDto(e, myEventIds.contains(e.getId())))
                .toList();
    }

    @Transactional
    public CampusEventDto register(Long userId, Long eventId, RegisterEventRequest req) {
        CampusEvent event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Campus event not found"));

        if (event.isCancelled()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "This event has been cancelled.");
        }
        LocalDate today = LocalDate.now();
        if (event.getEventDate().isBefore(today)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "This event has already taken place.");
        }
        if (event.getRegistrationDeadline() != null && today.isAfter(event.getRegistrationDeadline())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Registration deadline for this event has passed.");
        }

        if (registrationRepository.findByEventIdAndStudentId(eventId, userId).isPresent()) {
            return toDto(event, true);
        }

        long currentCount = registrationRepository.countByEventId(eventId);
        if (event.getMaxSeats() != null && currentCount >= event.getMaxSeats()) {
            throw new ApiException(HttpStatus.CONFLICT, "Sorry, all seats for this event are full.");
        }

        EventRegistration reg = new EventRegistration();
        reg.setEvent(event);
        reg.setStudent(userRepository.getReferenceById(userId));
        reg.setNote(req != null && req.note() != null && !req.note().isBlank() ? req.note().trim() : null);
        registrationRepository.save(reg);

        return toDto(event, true);
    }

    @Transactional
    public CampusEventDto unregister(Long userId, Long eventId) {
        CampusEvent event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Campus event not found"));
        registrationRepository.deleteByEventIdAndStudentId(eventId, userId);
        return toDto(event, false);
    }

    // --- Admin CRUD & Roster ---

    @Transactional
    public CampusEventDto create(CampusEventRequest req, CustomUserDetails admin) {
        CampusEvent event = new CampusEvent();
        applyRequest(event, req, admin.getId());
        event = eventRepository.save(event);

        auditLogService.record(admin.getId(), admin.getUsername(), "CAMPUS_EVENT_CREATED", "CampusEvent",
                String.valueOf(event.getId()), "Created campus event: " + event.getTitle());
        return toDto(event, false);
    }

    @Transactional
    public CampusEventDto update(Long id, CampusEventRequest req, CustomUserDetails admin) {
        CampusEvent event = eventRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Campus event not found"));
        applyRequest(event, req, null);
        event = eventRepository.save(event);

        auditLogService.record(admin.getId(), admin.getUsername(), "CAMPUS_EVENT_UPDATED", "CampusEvent",
                String.valueOf(event.getId()), "Updated campus event: " + event.getTitle());
        return toDto(event, false);
    }

    @Transactional
    public void delete(Long id, CustomUserDetails admin) {
        CampusEvent event = eventRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Campus event not found"));
        String title = event.getTitle();
        registrationRepository.deleteByEventId(id);
        eventRepository.delete(event);

        auditLogService.record(admin.getId(), admin.getUsername(), "CAMPUS_EVENT_DELETED", "CampusEvent",
                String.valueOf(id), "Deleted campus event: " + title);
    }

    @Transactional(readOnly = true)
    public List<EventAttendeeDto> listRegistrationsForAdmin(Long eventId) {
        if (!eventRepository.existsById(eventId)) {
            throw new ResourceNotFoundException("Campus event not found");
        }
        return registrationRepository.findByEventIdWithStudent(eventId).stream()
                .map(r -> new EventAttendeeDto(
                        r.getId(),
                        r.getStudent().getId(),
                        r.getStudent().getFullName(),
                        r.getStudent().getEmail(),
                        r.getNote(),
                        r.getRegisteredAt()))
                .toList();
    }

    private void applyRequest(CampusEvent e, CampusEventRequest req, Long creatorId) {
        if (req.startTime() != null && req.endTime() != null && !req.endTime().isAfter(req.startTime())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "End time must be after start time.");
        }
        e.setTitle(req.title().trim());
        e.setCategory(req.category());
        e.setOrganizer(req.organizer().trim());
        e.setDescription(req.description().trim());
        e.setVenue(req.venue().trim());
        e.setEventDate(req.eventDate());
        e.setStartTime(req.startTime());
        e.setEndTime(req.endTime());
        e.setRegistrationDeadline(req.registrationDeadline());
        e.setMaxSeats(req.maxSeats());
        e.setExternalRegistrationUrl(req.externalRegistrationUrl() != null && !req.externalRegistrationUrl().isBlank()
                ? req.externalRegistrationUrl().trim()
                : null);
        e.setFeatured(Boolean.TRUE.equals(req.featured()));
        e.setCancelled(Boolean.TRUE.equals(req.cancelled()));

        if (req.departmentId() != null) {
            Department dept = departmentRepository.findById(req.departmentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Department not found"));
            e.setDepartment(dept);
        } else {
            e.setDepartment(null);
        }
        if (creatorId != null) {
            e.setCreatedBy(userRepository.getReferenceById(creatorId));
        }
    }

    private CampusEventDto toDto(CampusEvent e, boolean registeredByMe) {
        long count = registrationRepository.countByEventId(e.getId());
        Integer remaining = e.getMaxSeats() != null ? Math.max(0, (int) (e.getMaxSeats() - count)) : null;
        LocalDate today = LocalDate.now();
        boolean deadlineOk = e.getRegistrationDeadline() == null || !today.isAfter(e.getRegistrationDeadline());
        boolean seatsOk = remaining == null || remaining > 0;
        boolean open = !e.isCancelled() && !e.getEventDate().isBefore(today) && deadlineOk && seatsOk;

        return new CampusEventDto(
                e.getId(),
                e.getTitle(),
                e.getCategory(),
                e.getOrganizer(),
                e.getDescription(),
                e.getVenue(),
                e.getEventDate(),
                e.getStartTime(),
                e.getEndTime(),
                e.getRegistrationDeadline(),
                e.getMaxSeats(),
                count,
                remaining,
                e.getExternalRegistrationUrl(),
                e.getDepartment() != null ? e.getDepartment().getId() : null,
                e.getDepartment() != null ? e.getDepartment().getName() : null,
                e.isFeatured(),
                e.isCancelled(),
                registeredByMe,
                open,
                e.getCreatedAt()
        );
    }
}
