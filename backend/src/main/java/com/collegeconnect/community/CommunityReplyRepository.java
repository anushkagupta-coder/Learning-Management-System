package com.collegeconnect.community;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CommunityReplyRepository extends JpaRepository<CommunityReply, Long> {

    @Query("SELECT r FROM CommunityReply r JOIN FETCH r.author WHERE r.post.id = :postId ORDER BY r.accepted DESC, r.upvoteCount DESC, r.createdAt ASC")
    List<CommunityReply> findDetailedByPostId(@Param("postId") Long postId);
}
