package com.collegeconnect.community;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface CommunityRestrictionRepository extends JpaRepository<CommunityRestriction, Long> {
    Optional<CommunityRestriction> findByUserIdAndActiveTrue(Long userId);
    Optional<CommunityRestriction> findByUserId(Long userId);

    @Query("SELECT r FROM CommunityRestriction r JOIN FETCH r.user WHERE r.active = true ORDER BY r.restrictedAt DESC")
    List<CommunityRestriction> findAllActiveWithUser();
}
