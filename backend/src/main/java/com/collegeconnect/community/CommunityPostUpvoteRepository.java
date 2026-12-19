package com.collegeconnect.community;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CommunityPostUpvoteRepository extends JpaRepository<CommunityPostUpvote, Long> {
    List<CommunityPostUpvote> findByUserId(Long userId);
    Optional<CommunityPostUpvote> findByUserIdAndPostId(Long userId, Long postId);
    void deleteByPostId(Long postId);
}
