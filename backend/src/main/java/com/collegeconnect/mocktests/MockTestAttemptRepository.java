package com.collegeconnect.mocktests;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MockTestAttemptRepository extends JpaRepository<MockTestAttempt, Long> {

    @Query("SELECT a FROM MockTestAttempt a JOIN FETCH a.mockTest WHERE a.student.id = :studentId ORDER BY a.startedAt DESC")
    List<MockTestAttempt> findByStudentIdWithTest(@Param("studentId") Long studentId);

    Optional<MockTestAttempt> findFirstByStudentIdAndMockTestIdAndStatusOrderByStartedAtDesc(
            Long studentId, Long mockTestId, AttemptStatus status);

    List<MockTestAttempt> findByMockTestIdAndStatus(Long mockTestId, AttemptStatus status);

    List<MockTestAttempt> findByMockTestId(Long mockTestId);
}
