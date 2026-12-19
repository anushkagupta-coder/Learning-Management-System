package com.collegeconnect.news;

import com.collegeconnect.auth.CustomUserDetails;
import com.collegeconnect.news.NewsService.ImagePayload;
import com.collegeconnect.news.NewsService.NewsArticleDto;
import java.util.List;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/news")
public class NewsController {

    private final NewsService newsService;

    public NewsController(NewsService newsService) {
        this.newsService = newsService;
    }

    @GetMapping
    public List<NewsArticleDto> listNews(
            @AuthenticationPrincipal CustomUserDetails user,
            @RequestParam(required = false) NewsCategory category,
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "false") boolean bookmarkedOnly) {
        return newsService.listPublished(user.getId(), category, departmentId, q, bookmarkedOnly);
    }

    @GetMapping("/{id}/image")
    public ResponseEntity<Resource> getImage(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long id) {
        boolean isAdmin = user.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
        ImagePayload payload = newsService.loadImage(id, isAdmin);
        MediaType mediaType = payload.contentType() != null
                ? MediaType.parseMediaType(payload.contentType())
                : MediaType.IMAGE_PNG;
        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.inline().filename(payload.filename()).build().toString())
                .body(payload.resource());
    }

    @PostMapping("/{id}/bookmark")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void bookmark(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long id) {
        newsService.bookmarkArticle(user.getId(), id);
    }

    @DeleteMapping("/{id}/bookmark")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unbookmark(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long id) {
        newsService.unbookmarkArticle(user.getId(), id);
    }
}
