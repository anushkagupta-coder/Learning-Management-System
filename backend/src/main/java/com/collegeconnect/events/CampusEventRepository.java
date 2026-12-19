package com.collegeconnect.events;

import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CampusEventRepository extends JpaRepository<CampusEvent, Long> {

    @Query("""
            SELECT e FROM CampusEvent e
            LEFT JOIN FETCH e.department d
            WHERE (:category IS NULL OR e.category = :category)
              AND (:departmentId IS NULL OR d IS NULL OR d.id = :departmentId)
              AND (:minDate IS NULL OR e.eventDate >= :minDate)
              AND (:search IS NULL OR LOWER(e.title) LIKE :search OR LOWER(e.organizer) LIKE :search OR LOWER(e.description) LIKE :search)
            ORDER BY e.featured DESC, e.eventDate ASC, e.startTime ASC NULLS LAST
            """)
    List<CampusEvent> searchEvents(
            @Param("category") CampusEventCategory category,
            @Param("departmentId") Long departmentId,
            @Param("minDate") LocalDate minDate,
            @Param("search") String search);
}
