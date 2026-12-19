package com.collegeconnect.placements;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PlacementResourceBookmarkRepository extends JpaRepository<PlacementResourceBookmark, Long> {
    List<PlacementResourceBookmark> findByStudentId(Long studentId);
    Optional<PlacementResourceBookmark> findByStudentIdAndResourceId(Long studentId, Long resourceId);
    void deleteByStudentIdAndResourceId(Long studentId, Long resourceId);
    void deleteByResourceId(Long resourceId);
}
