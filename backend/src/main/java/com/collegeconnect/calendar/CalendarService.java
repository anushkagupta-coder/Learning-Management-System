package com.collegeconnect.calendar;

import com.collegeconnect.academics.Department;
import com.collegeconnect.academics.DepartmentRepository;
import com.collegeconnect.academics.Semester;
import com.collegeconnect.academics.SemesterRepository;
import com.collegeconnect.auth.CustomUserDetails;
import com.collegeconnect.auth.StudentProfile;
import com.collegeconnect.auth.StudentProfileRepository;
import com.collegeconnect.auth.User;
import com.collegeconnect.auth.UserRepository;
import com.collegeconnect.common.audit.AuditLogService;
import com.collegeconnect.common.exception.ApiException;
import com.collegeconnect.common.exception.ResourceNotFoundException;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CalendarService {

    public record CalendarEventDto(
            Long id,
            String title,
            String description,
            CalendarEventType eventType,
            LocalDate eventDate,
            LocalTime startTime,
            LocalTime endTime,
            String location,
            Long departmentId,
            String departmentCode,
            Long semesterId,
            Integer semesterNumber,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record CalendarEventRequest(
            @NotBlank @Size(min = 3, max = 180) String title,
            @Size(max = 1000) String description,
            @NotNull CalendarEventType eventType,
            @NotNull LocalDate eventDate,
            LocalTime startTime,
            LocalTime endTime,
            @Size(max = 160) String location,
            Long departmentId,
            Long semesterId
    ) {}

    private final CalendarEventRepository eventRepository;
    private final DepartmentRepository departmentRepository;
    private final SemesterRepository semesterRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final UserRepository userRepository;
    private final AuditLogService auditLogService;

    public CalendarService(
            CalendarEventRepository eventRepository,
            DepartmentRepository departmentRepository,
            SemesterRepository semesterRepository,
            StudentProfileRepository studentProfileRepository,
            UserRepository userRepository,
            AuditLogService auditLogService) {
        this.eventRepository = eventRepository;
        this.departmentRepository = departmentRepository;
        this.semesterRepository = semesterRepository;
        this.studentProfileRepository = studentProfileRepository;
        this.userRepository = userRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public List<CalendarEventDto> listEvents(
            LocalDate from,
            LocalDate to,
            CalendarEventType eventType,
            Long departmentId,
            Long semesterId) {

        Specification<CalendarEvent> spec = (root, query, cb) -> {
            if (query != null && !Long.class.equals(query.getResultType())) {
                root.fetch("department", JoinType.LEFT);
                root.fetch("semester", JoinType.LEFT);
            }
            List<Predicate> predicates = new ArrayList<>();
            if (from != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("eventDate"), from));
            }
            if (to != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("eventDate"), to));
            }
            if (eventType != null) {
                predicates.add(cb.equal(root.get("eventType"), eventType));
            }
            if (departmentId != null) {
                predicates.add(cb.or(
                        cb.isNull(root.get("department")),
                        cb.equal(root.get("department").get("id"), departmentId)
                ));
            }
            if (semesterId != null) {
                predicates.add(cb.or(
                        cb.isNull(root.get("semester")),
                        cb.equal(root.get("semester").get("id"), semesterId)
                ));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Sort sort = Sort.by(Sort.Order.asc("eventDate"), Sort.Order.asc("startTime"));
        return eventRepository.findAll(spec, sort).stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public List<CalendarEventDto> getReminders(Long userId, int daysAhead) {
        int safeDays = Math.min(Math.max(daysAhead, 1), 60);
        LocalDate today = LocalDate.now();
        LocalDate end = today.plusDays(safeDays);

        StudentProfile sp = studentProfileRepository.findDetailedByUserId(userId).orElse(null);
        Long deptId = sp != null && sp.getDepartment() != null ? sp.getDepartment().getId() : null;
        Long semId = sp != null && sp.getSemester() != null ? sp.getSemester().getId() : null;

        return listEvents(today, end, null, deptId, semId);
    }

    @Transactional
    public CalendarEventDto createEvent(CalendarEventRequest req, CustomUserDetails admin) {
        validateTimes(req.startTime(), req.endTime());
        User creator = userRepository.findById(admin.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Admin user not found"));

        CalendarEvent event = new CalendarEvent();
        applyRequest(event, req);
        event.setCreatedBy(creator);
        event = eventRepository.save(event);

        auditLogService.record(
                admin.getId(),
                admin.getUsername(),
                "CALENDAR_EVENT_CREATED",
                "CalendarEvent",
                String.valueOf(event.getId()),
                "Published " + event.getEventType() + " event '" + event.getTitle() + "' on " + event.getEventDate());

        return toDto(event);
    }

    @Transactional
    public CalendarEventDto updateEvent(Long id, CalendarEventRequest req, CustomUserDetails admin) {
        validateTimes(req.startTime(), req.endTime());
        CalendarEvent event = eventRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Calendar event not found"));

        applyRequest(event, req);
        event = eventRepository.save(event);

        auditLogService.record(
                admin.getId(),
                admin.getUsername(),
                "CALENDAR_EVENT_UPDATED",
                "CalendarEvent",
                String.valueOf(event.getId()),
                "Updated calendar event '" + event.getTitle() + "'");

        return toDto(event);
    }

    @Transactional
    public void deleteEvent(Long id, CustomUserDetails admin) {
        CalendarEvent event = eventRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Calendar event not found"));
        String title = event.getTitle();
        eventRepository.delete(event);

        auditLogService.record(
                admin.getId(),
                admin.getUsername(),
                "CALENDAR_EVENT_DELETED",
                "CalendarEvent",
                String.valueOf(id),
                "Deleted calendar event '" + title + "'");
    }

    private void validateTimes(LocalTime start, LocalTime end) {
        if (start != null && end != null && !end.isAfter(start)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "End time must be after start time");
        }
    }

    private void applyRequest(CalendarEvent event, CalendarEventRequest req) {
        Department dept = req.departmentId() != null
                ? departmentRepository.findById(req.departmentId())
                        .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Department not found"))
                : null;
        Semester sem = req.semesterId() != null
                ? semesterRepository.findById(req.semesterId())
                        .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Semester not found"))
                : null;

        event.setTitle(req.title().trim());
        event.setDescription(req.description() != null ? req.description().trim() : null);
        event.setEventType(req.eventType());
        event.setEventDate(req.eventDate());
        event.setStartTime(req.startTime());
        event.setEndTime(req.endTime());
        event.setLocation(req.location() != null ? req.location().trim() : null);
        event.setDepartment(dept);
        event.setSemester(sem);
    }

    private CalendarEventDto toDto(CalendarEvent e) {
        return new CalendarEventDto(
                e.getId(),
                e.getTitle(),
                e.getDescription(),
                e.getEventType(),
                e.getEventDate(),
                e.getStartTime(),
                e.getEndTime(),
                e.getLocation(),
                e.getDepartment() != null ? e.getDepartment().getId() : null,
                e.getDepartment() != null ? e.getDepartment().getCode() : null,
                e.getSemester() != null ? e.getSemester().getId() : null,
                e.getSemester() != null ? e.getSemester().getNumber() : null,
                e.getCreatedAt(),
                e.getUpdatedAt()
        );
    }
}
