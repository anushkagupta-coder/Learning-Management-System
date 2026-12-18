package com.collegeconnect.calendar;

import com.collegeconnect.academics.Department;
import com.collegeconnect.academics.DepartmentRepository;
import com.collegeconnect.academics.Semester;
import com.collegeconnect.academics.SemesterRepository;
import com.collegeconnect.academics.Subject;
import com.collegeconnect.academics.SubjectRepository;
import com.collegeconnect.auth.CustomUserDetails;
import com.collegeconnect.auth.StudentProfile;
import com.collegeconnect.auth.StudentProfileRepository;
import com.collegeconnect.common.audit.AuditLogService;
import com.collegeconnect.common.exception.ApiException;
import com.collegeconnect.common.exception.ResourceNotFoundException;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TimetableService {

    public record TimetableEntryDto(
            Long id,
            Long departmentId,
            String departmentCode,
            Long semesterId,
            Integer semesterNumber,
            Long subjectId,
            String subjectCode,
            String subjectName,
            DayOfWeek dayOfWeek,
            LocalTime startTime,
            LocalTime endTime,
            String facultyName,
            String classroom,
            TimetableClassStatus status,
            String statusNote,
            Instant updatedAt
    ) {}

    public record TimetableEntryRequest(
            @NotNull Long departmentId,
            @NotNull Long semesterId,
            @NotNull Long subjectId,
            @NotNull DayOfWeek dayOfWeek,
            @NotNull LocalTime startTime,
            @NotNull LocalTime endTime,
            @NotBlank @Size(max = 120) String facultyName,
            @NotBlank @Size(max = 80) String classroom,
            TimetableClassStatus status,
            @Size(max = 400) String statusNote
    ) {}

    public record TimetableStatusRequest(
            @NotNull TimetableClassStatus status,
            @Size(max = 400) String statusNote
    ) {}

    private final TimetableEntryRepository timetableRepository;
    private final DepartmentRepository departmentRepository;
    private final SemesterRepository semesterRepository;
    private final SubjectRepository subjectRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final AuditLogService auditLogService;

    public TimetableService(
            TimetableEntryRepository timetableRepository,
            DepartmentRepository departmentRepository,
            SemesterRepository semesterRepository,
            SubjectRepository subjectRepository,
            StudentProfileRepository studentProfileRepository,
            AuditLogService auditLogService) {
        this.timetableRepository = timetableRepository;
        this.departmentRepository = departmentRepository;
        this.semesterRepository = semesterRepository;
        this.subjectRepository = subjectRepository;
        this.studentProfileRepository = studentProfileRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public List<TimetableEntryDto> listSchedule(
            Long userId,
            Long departmentId,
            Long semesterId,
            DayOfWeek dayOfWeek,
            boolean useStudentDefaults) {

        Long effectiveDeptId = departmentId;
        Long effectiveSemId = semesterId;
        if (useStudentDefaults && effectiveDeptId == null && effectiveSemId == null) {
            StudentProfile sp = studentProfileRepository.findDetailedByUserId(userId).orElse(null);
            if (sp != null) {
                if (sp.getDepartment() != null) effectiveDeptId = sp.getDepartment().getId();
                if (sp.getSemester() != null) effectiveSemId = sp.getSemester().getId();
            }
        }

        final Long deptFilter = effectiveDeptId;
        final Long semFilter = effectiveSemId;

        Specification<TimetableEntry> spec = (root, query, cb) -> {
            if (query != null && !Long.class.equals(query.getResultType())) {
                root.fetch("department", JoinType.INNER);
                root.fetch("semester", JoinType.INNER);
                root.fetch("subject", JoinType.INNER);
            }
            List<Predicate> predicates = new ArrayList<>();
            if (deptFilter != null) {
                predicates.add(cb.equal(root.get("department").get("id"), deptFilter));
            }
            if (semFilter != null) {
                predicates.add(cb.equal(root.get("semester").get("id"), semFilter));
            }
            if (dayOfWeek != null) {
                predicates.add(cb.equal(root.get("dayOfWeek"), dayOfWeek));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        return timetableRepository.findAll(spec).stream()
                .sorted(Comparator.comparing((TimetableEntry e) -> e.getDayOfWeek().getValue())
                        .thenComparing(TimetableEntry::getStartTime))
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TimetableEntryDto> getMyTodaySchedule(Long userId) {
        StudentProfile sp = studentProfileRepository.findDetailedByUserId(userId).orElse(null);
        if (sp == null || sp.getDepartment() == null || sp.getSemester() == null) {
            return List.of();
        }
        return listSchedule(
                userId,
                sp.getDepartment().getId(),
                sp.getSemester().getId(),
                LocalDate.now().getDayOfWeek(),
                false);
    }

    @Transactional
    public TimetableEntryDto createEntry(TimetableEntryRequest req, CustomUserDetails admin) {
        validateTimeOrder(req.startTime(), req.endTime());
        TimetableEntry entry = new TimetableEntry();
        applyRequest(entry, req);
        entry = timetableRepository.save(entry);

        auditLogService.record(
                admin.getId(),
                admin.getUsername(),
                "TIMETABLE_ENTRY_CREATED",
                "TimetableEntry",
                String.valueOf(entry.getId()),
                "Added " + entry.getSubject().getCode() + " on " + entry.getDayOfWeek()
                        + " (" + entry.getStartTime() + "-" + entry.getEndTime() + ")");

        return toDto(entry);
    }

    @Transactional
    public TimetableEntryDto updateEntry(Long id, TimetableEntryRequest req, CustomUserDetails admin) {
        validateTimeOrder(req.startTime(), req.endTime());
        TimetableEntry entry = timetableRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Timetable entry not found"));
        applyRequest(entry, req);
        entry = timetableRepository.save(entry);

        auditLogService.record(
                admin.getId(),
                admin.getUsername(),
                "TIMETABLE_ENTRY_UPDATED",
                "TimetableEntry",
                String.valueOf(entry.getId()),
                "Updated timetable slot for " + entry.getSubject().getCode() + " (" + entry.getStatus() + ")");

        return toDto(entry);
    }

    @Transactional
    public TimetableEntryDto updateStatus(Long id, TimetableStatusRequest req, CustomUserDetails admin) {
        TimetableEntry entry = timetableRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Timetable entry not found"));
        entry.setStatus(req.status());
        entry.setStatusNote(req.statusNote() != null ? req.statusNote().trim() : null);
        entry = timetableRepository.save(entry);

        auditLogService.record(
                admin.getId(),
                admin.getUsername(),
                "TIMETABLE_STATUS_UPDATED",
                "TimetableEntry",
                String.valueOf(entry.getId()),
                "Marked " + entry.getSubject().getCode() + " as " + req.status());

        return toDto(entry);
    }

    @Transactional
    public void deleteEntry(Long id, CustomUserDetails admin) {
        TimetableEntry entry = timetableRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Timetable entry not found"));
        String code = entry.getSubject().getCode();
        timetableRepository.delete(entry);

        auditLogService.record(
                admin.getId(),
                admin.getUsername(),
                "TIMETABLE_ENTRY_DELETED",
                "TimetableEntry",
                String.valueOf(id),
                "Deleted timetable slot for " + code);
    }

    private void validateTimeOrder(LocalTime start, LocalTime end) {
        if (!end.isAfter(start)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Class end time must be after start time");
        }
    }

    private void applyRequest(TimetableEntry entry, TimetableEntryRequest req) {
        Department dept = departmentRepository.findById(req.departmentId())
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Department not found"));
        Semester sem = semesterRepository.findById(req.semesterId())
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Semester not found"));
        Subject sub = subjectRepository.findById(req.subjectId())
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Subject not found"));

        if (!sub.getDepartment().getId().equals(dept.getId())
                || !sub.getSemester().getId().equals(sem.getId())) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Selected subject does not belong to the chosen department and semester");
        }

        entry.setDepartment(dept);
        entry.setSemester(sem);
        entry.setSubject(sub);
        entry.setDayOfWeek(req.dayOfWeek());
        entry.setStartTime(req.startTime());
        entry.setEndTime(req.endTime());
        entry.setFacultyName(req.facultyName().trim());
        entry.setClassroom(req.classroom().trim());
        entry.setStatus(req.status() != null ? req.status() : TimetableClassStatus.SCHEDULED);
        entry.setStatusNote(req.statusNote() != null ? req.statusNote().trim() : null);
    }

    private TimetableEntryDto toDto(TimetableEntry e) {
        return new TimetableEntryDto(
                e.getId(),
                e.getDepartment().getId(),
                e.getDepartment().getCode(),
                e.getSemester().getId(),
                e.getSemester().getNumber(),
                e.getSubject().getId(),
                e.getSubject().getCode(),
                e.getSubject().getName(),
                e.getDayOfWeek(),
                e.getStartTime(),
                e.getEndTime(),
                e.getFacultyName(),
                e.getClassroom(),
                e.getStatus(),
                e.getStatusNote(),
                e.getUpdatedAt()
        );
    }
}
