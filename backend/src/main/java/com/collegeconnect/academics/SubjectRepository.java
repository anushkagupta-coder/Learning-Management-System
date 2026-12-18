package com.collegeconnect.academics;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SubjectRepository extends JpaRepository<Subject, Long> {
    Optional<Subject> findByCodeIgnoreCase(String code);

    @Query("""
            SELECT s FROM Subject s
            JOIN FETCH s.department
            JOIN FETCH s.semester
            WHERE (:departmentId IS NULL OR s.department.id = :departmentId)
              AND (:semesterId IS NULL OR s.semester.id = :semesterId)
            ORDER BY s.semester.number ASC, s.name ASC
            """)
    List<Subject> findFiltered(@Param("departmentId") Long departmentId, @Param("semesterId") Long semesterId);
}
