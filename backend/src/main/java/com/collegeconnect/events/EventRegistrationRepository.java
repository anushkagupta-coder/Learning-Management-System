package com.collegeconnect.events;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EventRegistrationRepository extends JpaRepository<EventRegistration, Long> {

    List<EventRegistration> findByStudentId(Long studentId);
    Optional<EventRegistration> findByEventIdAndStudentId(Long eventId, Long studentId);
    long countByEventId(Long eventId);
    void deleteByEventIdAndStudentId(Long eventId, Long studentId);
    void deleteByEventId(Long eventId);

    @Query("SELECT r FROM EventRegistration r JOIN FETCH r.student WHERE r.event.id = :eventId ORDER BY r.registeredAt ASC")
    List<EventRegistration> findByEventIdWithStudent(@Param("eventId") Long eventId);
}
