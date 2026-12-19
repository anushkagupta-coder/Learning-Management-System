package com.collegeconnect.community;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CommunityReplyUpvoteRepository extends JpaRepository<CommunityReplyUpvote, Long> {
    List<CommunityReplyUpvote> findByUserId(Long userId);
    Optional<CommunityReplyUpvote> findByUserIdAndReplyId(Long userId, Long replyId);
    void deleteByReplyId(Long replyId);

    @Modifying
    @Query("DELETE FROM CommunityReplyUpvote u WHERE u.reply.post.id = :postId")
    void deleteByPostId(@Param("postId") Long postId);
}
