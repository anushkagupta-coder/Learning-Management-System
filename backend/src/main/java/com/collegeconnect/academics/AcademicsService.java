package com.collegeconnect.academics;

import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AcademicsService {

    public record DepartmentDto(Long id, String code, String name, String description) {}
    public record BranchDto(Long id, String code, String name, Long departmentId) {}
    public record SemesterDto(Long id, Integer number, String label) {}
    public record SubjectDto(Long id, String code, String name, Long departmentId, String departmentCode,
                             Long semesterId, Integer semesterNumber, Integer credits) {}
    public record AcademicYearDto(Long id, String yearLabel, Integer startYear, Integer endYear) {}
    public record AcademicCatalogDto(
            List<DepartmentDto> departments,
            List<BranchDto> branches,
            List<SemesterDto> semesters,
            List<SubjectDto> subjects,
            List<AcademicYearDto> academicYears
    ) {}

    private final DepartmentRepository departmentRepository;
    private final BranchRepository branchRepository;
    private final SemesterRepository semesterRepository;
    private final SubjectRepository subjectRepository;
    private final AcademicYearRepository academicYearRepository;

    public AcademicsService(
            DepartmentRepository departmentRepository,
            BranchRepository branchRepository,
            SemesterRepository semesterRepository,
            SubjectRepository subjectRepository,
            AcademicYearRepository academicYearRepository) {
        this.departmentRepository = departmentRepository;
        this.branchRepository = branchRepository;
        this.semesterRepository = semesterRepository;
        this.subjectRepository = subjectRepository;
        this.academicYearRepository = academicYearRepository;
    }

    @Transactional(readOnly = true)
    public AcademicCatalogDto getCatalog(Long departmentId, Long semesterId) {
        List<DepartmentDto> departments = departmentRepository.findAll().stream()
                .map(d -> new DepartmentDto(d.getId(), d.getCode(), d.getName(), d.getDescription()))
                .toList();
        List<BranchDto> branches = branchRepository.findAll().stream()
                .map(b -> new BranchDto(b.getId(), b.getCode(), b.getName(), b.getDepartment().getId()))
                .toList();
        List<SemesterDto> semesters = semesterRepository.findAllByOrderByNumberAsc().stream()
                .map(s -> new SemesterDto(s.getId(), s.getNumber(), s.getLabel()))
                .toList();
        List<SubjectDto> subjects = subjectRepository.findFiltered(departmentId, semesterId).stream()
                .map(sub -> new SubjectDto(
                        sub.getId(),
                        sub.getCode(),
                        sub.getName(),
                        sub.getDepartment().getId(),
                        sub.getDepartment().getCode(),
                        sub.getSemester().getId(),
                        sub.getSemester().getNumber(),
                        sub.getCredits()))
                .toList();
        List<AcademicYearDto> years = academicYearRepository.findAllByOrderByStartYearDesc().stream()
                .map(y -> new AcademicYearDto(y.getId(), y.getYearLabel(), y.getStartYear(), y.getEndYear()))
                .toList();
        return new AcademicCatalogDto(departments, branches, semesters, subjects, years);
    }
}
