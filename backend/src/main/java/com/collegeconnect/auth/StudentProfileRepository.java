package com.collegeconnect.auth;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface StudentProfileRepository extends JpaRepository<StudentProfile, Long> {
    boolean existsByRollNumberIgnoreCase(String rollNumber);
    Optional<StudentProfile> findByRollNumberIgnoreCase(String rollNumber);

    @Query("""
            SELECT sp FROM StudentProfile sp
            LEFT JOIN FETCH sp.department
            LEFT JOIN FETCH sp.branch
            LEFT JOIN FETCH sp.semester
            WHERE sp.user.id = :userId
            """)
    Optional<StudentProfile> findDetailedByUserId(@Param("userId") Long userId);

    @Query("""
            SELECT sp FROM StudentProfile sp
            JOIN FETCH sp.user u
            LEFT JOIN FETCH sp.department
            LEFT JOIN FETCH sp.semester
            ORDER BY u.fullName ASC
            """)
    List<StudentProfile> findAllDetailed();
}
