package com.collegeconnect.placements;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StudentPathEnrollmentRepository extends JpaRepository<StudentPathEnrollment, Long> {
    List<StudentPathEnrollment> findByStudentId(Long studentId);
    Optional<StudentPathEnrollment> findByStudentIdAndCareerPathId(Long studentId, Long careerPathId);
    boolean existsByStudentIdAndCareerPathId(Long studentId, Long careerPathId);
    void deleteByCareerPathId(Long careerPathId);
}
