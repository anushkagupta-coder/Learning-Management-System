package com.collegeconnect.notes;

import com.collegeconnect.notes.PdfTextExtractor.PageText;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Component
public class NotesAiEngine {

    private static final Logger log = LoggerFactory.getLogger(NotesAiEngine.class);
    private static final Set<String> STOP_WORDS = Set.of(
            "the", "and", "for", "with", "that", "this", "from", "are", "was", "were", "have", "has",
            "into", "your", "about", "what", "when", "where", "which", "while", "will", "would", "could",
            "should", "there", "their", "they", "them", "then", "than", "also", "such", "more", "some",
            "only", "very", "can", "not", "but", "all", "any", "each", "used", "using", "between");

    private final ObjectMapper objectMapper;
    private final String geminiApiKey;
    private final String geminiModel;
    private final HttpClient httpClient;

    public NotesAiEngine(
            ObjectMapper objectMapper,
            @Value("${app.ai.gemini-api-key:}") String geminiApiKey,
            @Value("${app.ai.gemini-model:gemini-2.5-flash}") String geminiModel) {
        this.objectMapper = objectMapper;
        this.geminiApiKey = geminiApiKey;
        this.geminiModel = geminiModel;
        this.httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    }

    public String generateJson(
            StudyNote note,
            List<PageText> pages,
            AiJobType jobType,
            String promptOrQuestion,
            String difficulty) {

        if (geminiApiKey != null && !geminiApiKey.isBlank()) {
            try {
                String geminiResult = callGemini(note, pages, jobType, promptOrQuestion, difficulty);
                if (geminiResult != null && !geminiResult.isBlank()) {
                    return geminiResult;
                }
            } catch (Exception ex) {
                log.warn("Gemini API call failed; falling back to local grounded analyzer: {}", ex.getMessage());
            }
        }

        Map<String, Object> fallback = generateGroundedFallback(note, pages, jobType, promptOrQuestion, difficulty);
        return objectMapper.writeValueAsString(fallback);
    }

    private String callGemini(
            StudyNote note,
            List<PageText> pages,
            AiJobType jobType,
            String promptOrQuestion,
            String difficulty) throws Exception {

        StringBuilder docContext = new StringBuilder();
        for (PageText p : pages) {
            if (!p.text().isBlank()) {
                docContext.append("[Page ").append(p.pageNumber()).append("] ").append(p.text()).append("\n");
            }
            if (docContext.length() > 24000) {
                break;
            }
        }

        String instruction = switch (jobType) {
            case SUMMARY -> """
                    Return ONLY valid JSON:
                    {"conciseSummary":"...","chapterSummaries":[{"chapterTitle":"...","pageRange":"Page 1","summary":"..."}],"keyConcepts":["..."]}
                    """;
            case QUIZ -> String.format("""
                    Difficulty: %s. Return ONLY valid JSON:
                    {"difficulty":"%s","mcqs":[{"question":"...","options":["A","B","C","D"],"correctAnswer":"A","explanation":"...","pageRef":1}],"trueFalse":[{"statement":"...","answer":true,"explanation":"...","pageRef":1}],"shortAnswer":[{"question":"...","sampleAnswer":"...","pageRef":1}]}
                    """, difficulty, difficulty);
            case ASK_NOTES -> String.format("""
                    Answer the student question grounded ONLY in the notes, citing page numbers. Question: "%s"
                    Return ONLY valid JSON:
                    {"question":"%s","answer":"...","groundedCitations":[{"page":1,"excerpt":"..."}]}
                    """, promptOrQuestion, promptOrQuestion);
            case FLASHCARDS -> """
                    Return ONLY valid JSON:
                    {"flashcards":[{"front":"...","back":"...","pageRef":1}]}
                    """;
            case IMPORTANT_QUESTIONS -> """
                    Return ONLY valid JSON:
                    {"topics":[{"topic":"...","questions":[{"question":"...","marksHint":"5 Marks","keyPoints":"...","pageRef":1}]}]}
                    """;
        };

        String fullPrompt = "Subject: " + note.getSubject().getName()
                + " | Topic: " + note.getTopicName()
                + " | Title: " + note.getTitle() + "\n\n"
                + instruction + "\n\nNOTES CONTENT:\n" + docContext;

        Map<String, Object> body = Map.of(
                "contents", List.of(Map.of("parts", List.of(Map.of("text", fullPrompt)))),
                "generationConfig", Map.of("responseMimeType", "application/json")
        );

        String url = "https://generativelanguage.googleapis.com/v1beta/models/"
                + geminiModel + ":generateContent?key=" + geminiApiKey.trim();

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .timeout(Duration.ofSeconds(30))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(body)))
                .build();

        HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            throw new IllegalStateException("HTTP " + response.statusCode());
        }

        JsonNode root = objectMapper.readTree(response.body());
        String text = root.path("candidates").path(0).path("content").path("parts").path(0).path("text").asText("");
        if (text.isBlank()) {
            return null;
        }
        // Validate JSON
        objectMapper.readTree(text);
        return text;
    }

    private Map<String, Object> generateGroundedFallback(
            StudyNote note,
            List<PageText> pages,
            AiJobType jobType,
            String promptOrQuestion,
            String difficulty) {

        List<SentenceRef> sentences = collectSentences(note, pages);
        List<String> concepts = extractTopKeywords(note, sentences);

        return switch (jobType) {
            case SUMMARY -> buildSummaryFallback(note, pages, sentences, concepts);
            case QUIZ -> buildQuizFallback(note, sentences, concepts, difficulty);
            case ASK_NOTES -> buildAskNotesFallback(note, sentences, promptOrQuestion);
            case FLASHCARDS -> buildFlashcardsFallback(note, sentences, concepts);
            case IMPORTANT_QUESTIONS -> buildImportantQuestionsFallback(note, sentences, concepts);
        };
    }

    private record SentenceRef(int page, String text) {}

    private List<SentenceRef> collectSentences(StudyNote note, List<PageText> pages) {
        List<SentenceRef> list = new ArrayList<>();
        for (PageText p : pages) {
            if (p.text().isBlank()) continue;
            for (String s : p.text().split("(?<=[.!?])\\s+|\\n+")) {
                String clean = s.trim();
                if (clean.length() >= 12) {
                    list.add(new SentenceRef(p.pageNumber(), clean));
                }
            }
        }
        if (list.isEmpty()) {
            String fallbackText = note.getDescription() != null && !note.getDescription().isBlank()
                    ? note.getDescription()
                    : note.getTitle() + " covers " + note.getTopicName() + " for " + note.getSubject().getName() + ".";
            list.add(new SentenceRef(1, fallbackText));
        }
        return list;
    }

    private List<String> extractTopKeywords(StudyNote note, List<SentenceRef> sentences) {
        Map<String, Integer> freq = new HashMap<>();
        for (SentenceRef sr : sentences) {
            for (String token : sr.text().toLowerCase(Locale.ROOT).split("[^a-z0-9]+")) {
                if (token.length() >= 4 && !STOP_WORDS.contains(token)) {
                    freq.merge(token, 1, Integer::sum);
                }
            }
        }
        List<String> top = freq.entrySet().stream()
                .sorted(Map.Entry.<String, Integer>comparingByValue().reversed())
                .limit(6)
                .map(e -> capitalize(e.getKey()))
                .collect(Collectors.toCollection(ArrayList::new));
        if (top.isEmpty()) {
            top.add(note.getTopicName());
            top.add(note.getSubject().getName());
        }
        return top;
    }

    private Map<String, Object> buildSummaryFallback(
            StudyNote note,
            List<PageText> pages,
            List<SentenceRef> sentences,
            List<String> concepts) {

        String concise = sentences.stream().limit(3).map(SentenceRef::text).collect(Collectors.joining(" "));
        List<Map<String, Object>> chapters = new ArrayList<>();
        int pageCount = Math.max(1, pages.size());
        for (int i = 0; i < Math.min(pageCount, 4); i++) {
            int pageNum = i + 1;
            String pageSummary = sentences.stream()
                    .filter(s -> s.page() == pageNum)
                    .limit(2)
                    .map(SentenceRef::text)
                    .collect(Collectors.joining(" "));
            if (pageSummary.isBlank()) {
                pageSummary = "Section covering " + note.getTopicName() + " concepts.";
            }
            Map<String, Object> ch = new LinkedHashMap<>();
            ch.put("chapterTitle", "Section " + pageNum + " — " + note.getTopicName());
            ch.put("pageRange", "Page " + pageNum);
            ch.put("summary", pageSummary);
            chapters.add(ch);
        }

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("conciseSummary", concise);
        res.put("chapterSummaries", chapters);
        res.put("keyConcepts", concepts);
        return res;
    }

    private Map<String, Object> buildQuizFallback(
            StudyNote note,
            List<SentenceRef> sentences,
            List<String> concepts,
            String difficulty) {

        String diff = difficulty != null ? difficulty.toUpperCase(Locale.ROOT) : "MEDIUM";
        List<Map<String, Object>> mcqs = new ArrayList<>();
        List<Map<String, Object>> trueFalse = new ArrayList<>();
        List<Map<String, Object>> shortAnswer = new ArrayList<>();

        for (int i = 0; i < Math.min(3, Math.max(1, concepts.size())); i++) {
            String concept = concepts.get(i % concepts.size());
            SentenceRef ref = sentences.get(i % sentences.size());
            String distractor1 = concepts.get((i + 1) % concepts.size());
            String distractor2 = "Unrelated Graphics Pipeline";
            String distractor3 = "Deprecated Legacy Protocol";
            List<String> options = List.of(concept, distractor1.equals(concept) ? note.getTopicName() : distractor1, distractor2, distractor3);

            Map<String, Object> q = new LinkedHashMap<>();
            q.put("question", String.format("[%s] Which key concept from %s is highlighted on page %d: \"%s\"?",
                    diff, note.getTopicName(), ref.page(), truncate(ref.text(), 110)));
            q.put("options", options);
            q.put("correctAnswer", concept);
            q.put("explanation", "Grounded on Page " + ref.page() + ": " + truncate(ref.text(), 140));
            q.put("pageRef", ref.page());
            mcqs.add(q);
        }

        SentenceRef first = sentences.get(0);
        Map<String, Object> tf = new LinkedHashMap<>();
        tf.put("statement", "The notes on " + note.getTopicName() + " state: " + truncate(first.text(), 120));
        tf.put("answer", true);
        tf.put("explanation", "Directly verified from Page " + first.page() + " of " + note.getTitle() + ".");
        tf.put("pageRef", first.page());
        trueFalse.add(tf);

        Map<String, Object> sa = new LinkedHashMap<>();
        sa.put("question", "Summarize the core idea of " + note.getTopicName() + " explained on Page " + first.page() + ".");
        sa.put("sampleAnswer", truncate(first.text(), 220));
        sa.put("pageRef", first.page());
        shortAnswer.add(sa);

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("difficulty", diff);
        res.put("mcqs", mcqs);
        res.put("trueFalse", trueFalse);
        res.put("shortAnswer", shortAnswer);
        return res;
    }

    private Map<String, Object> buildAskNotesFallback(
            StudyNote note,
            List<SentenceRef> sentences,
            String question) {

        String q = question != null ? question.trim() : "What is covered in these notes?";
        Set<String> queryTerms = Arrays.stream(q.toLowerCase(Locale.ROOT).split("[^a-z0-9]+"))
                .filter(t -> t.length() >= 3 && !STOP_WORDS.contains(t))
                .collect(Collectors.toCollection(LinkedHashSet::new));

        List<SentenceRef> ranked = sentences.stream()
                .sorted(Comparator.<SentenceRef>comparingInt(s -> scoreMatch(s.text(), queryTerms)).reversed())
                .limit(3)
                .toList();

        String answer = ranked.stream().map(SentenceRef::text).collect(Collectors.joining(" "));
        List<Map<String, Object>> citations = ranked.stream().map(r -> {
            Map<String, Object> c = new LinkedHashMap<>();
            c.put("page", r.page());
            c.put("excerpt", truncate(r.text(), 180));
            return c;
        }).toList();

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("question", q);
        res.put("answer", "Based on " + note.getTitle() + ": " + answer);
        res.put("groundedCitations", citations);
        return res;
    }

    private Map<String, Object> buildFlashcardsFallback(
            StudyNote note,
            List<SentenceRef> sentences,
            List<String> concepts) {

        List<Map<String, Object>> cards = new ArrayList<>();
        int count = Math.max(2, Math.min(5, Math.max(concepts.size(), sentences.size())));
        for (int i = 0; i < count; i++) {
            String concept = concepts.get(i % concepts.size());
            SentenceRef ref = sentences.get(i % sentences.size());
            Map<String, Object> card = new LinkedHashMap<>();
            card.put("front", "Explain " + concept + " in " + note.getTopicName());
            card.put("back", truncate(ref.text(), 220));
            card.put("pageRef", ref.page());
            cards.add(card);
        }
        return Map.of("flashcards", cards);
    }

    private Map<String, Object> buildImportantQuestionsFallback(
            StudyNote note,
            List<SentenceRef> sentences,
            List<String> concepts) {

        List<Map<String, Object>> questions = new ArrayList<>();
        for (int i = 0; i < Math.min(4, Math.max(1, concepts.size())); i++) {
            String concept = concepts.get(i % concepts.size());
            SentenceRef ref = sentences.get(i % sentences.size());
            Map<String, Object> q = new LinkedHashMap<>();
            q.put("question", "Discuss the role and working of " + concept + " in " + note.getTopicName() + ".");
            q.put("marksHint", i == 0 ? "10 Marks" : "5 Marks");
            q.put("keyPoints", truncate(ref.text(), 180));
            q.put("pageRef", ref.page());
            questions.add(q);
        }

        Map<String, Object> topicGroup = new LinkedHashMap<>();
        topicGroup.put("topic", note.getTopicName());
        topicGroup.put("questions", questions);
        return Map.of("topics", List.of(topicGroup));
    }

    private int scoreMatch(String text, Set<String> terms) {
        String lower = text.toLowerCase(Locale.ROOT);
        int score = 0;
        for (String term : terms) {
            if (lower.contains(term)) {
                score++;
            }
        }
        return score;
    }

    private String truncate(String s, int max) {
        return s.length() <= max ? s : s.substring(0, max - 3) + "...";
    }

    private String capitalize(String s) {
        if (s.isEmpty()) return s;
        return Character.toUpperCase(s.charAt(0)) + s.substring(1);
    }
}
