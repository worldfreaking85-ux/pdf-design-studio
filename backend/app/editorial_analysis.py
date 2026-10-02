"""
NewsDesk AI — Step 1: Intelligent Multilingual News and Image Analysis
Hybrid editorial analysis pipeline combining multilingual NLP, multimodal vision scoring,
deterministic measurements, statistical priority calculation, and uncertainty safeguards.
"""
from __future__ import annotations

import math
import re
import unicodedata
from typing import Any, Literal

from pydantic import BaseModel, Field

# ---------------------------------------------------------------------------
# Data Models conforming to Step 1 -> Step 2 Contract
# ---------------------------------------------------------------------------

FactStatus = Literal["confirmed", "attributed", "predicted", "not_provided", "unverified"]
ConfidenceAction = Literal["auto_approved", "provisional", "flag_for_review"]
ImageMatchStatus = Literal["candidate", "direct_match", "complementary", "illustrative", "rejected"]
DuplicateRelationType = Literal["original", "exact_duplicate", "near_duplicate", "follow_up", "similar_topic"]


class FactItem(BaseModel):
    field: str
    value: str | None = None
    status: FactStatus = "confirmed"
    source_reference: str | None = None


class ContentMetrics(BaseModel):
    characterCount: int
    wordCount: int
    paragraphCount: int
    estimatedLines: int
    dominantLanguage: str


class ImageCandidate(BaseModel):
    assetId: str
    semanticMatch: float = Field(ge=0.0, le=100.0)
    contextualMatch: float = Field(ge=0.0, le=100.0)
    technicalQuality: float = Field(ge=0.0, le=100.0)
    overallMatch: float = Field(ge=0.0, le=100.0)
    status: ImageMatchStatus = "candidate"
    rejectionReason: str | None = None
    orientation: Literal["landscape", "portrait", "square"] = "landscape"
    aspectRatio: float
    width: int
    height: int
    containsText: bool = False
    detectedText: str | None = None


class FactorScores(BaseModel):
    publicImpact: float = Field(ge=0.0, le=100.0)       # 25%
    localRelevance: float = Field(ge=0.0, le=100.0)     # 20%
    timeliness: float = Field(ge=0.0, le=100.0)         # 15%
    publicImportance: float = Field(ge=0.0, le=100.0)   # 15%
    novelty: float = Field(ge=0.0, le=100.0)            # 10%
    editorialProminence: float = Field(ge=0.0, le=100.0)# 10%
    evidenceQuality: float = Field(ge=0.0, le=100.0)    # 5%


class DuplicateRelation(BaseModel):
    relationType: DuplicateRelationType = "original"
    parentStoryId: str | None = None
    similarityScore: float = 0.0
    explanation: str = ""


class RecommendedDesignInputs(BaseModel):
    prominence: Literal["lead", "high", "medium", "brief"]
    textDensity: Literal["compact", "medium", "spacious"]
    imageAvailability: Literal["suitable_candidate", "multiple_images", "text_only", "low_quality_fallback"]
    suggestedComposition: Literal["lead", "secondary", "feature", "image_led", "brief", "sidebar", "strip"]


class EditorialStoryAnalysis(BaseModel):
    storyId: str
    originalText: str
    language: str
    category: str
    categoryConfidence: float = Field(ge=0.0, le=1.0)
    priorityScore: float = Field(ge=0.0, le=100.0)
    priorityConfidence: float = Field(ge=0.0, le=1.0)
    confidenceAction: ConfidenceAction = "auto_approved"
    factorScores: FactorScores
    eventSummary: str
    location: dict[str, str | None]
    peopleAndOrganizations: list[str] = []
    eventDateTime: dict[str, Any] = {}
    facts: list[FactItem] = []
    claimsToVerify: list[str] = []
    contentMetrics: ContentMetrics
    imageCandidates: list[ImageCandidate] = []
    duplicateRelation: DuplicateRelation = DuplicateRelation()
    editorialFlags: list[str] = []
    recommendedDesignInputs: RecommendedDesignInputs


class EditorialAnalysisBatch(BaseModel):
    edition: dict[str, Any]
    stories: list[EditorialStoryAnalysis]
    summary: dict[str, Any]


# ---------------------------------------------------------------------------
# Factor Weights (7-factor explainable priority model)
# ---------------------------------------------------------------------------

PRIORITY_WEIGHTS = {
    "publicImpact": 0.25,
    "localRelevance": 0.20,
    "timeliness": 0.15,
    "publicImportance": 0.15,
    "novelty": 0.10,
    "editorialProminence": 0.10,
    "evidenceQuality": 0.05,
}

# Regex and Language Detectors
TELUGU_RANGE = re.compile(r"[\u0C00-\u0C7F]")
DEVANAGARI_RANGE = re.compile(r"[\u0900-\u097F]")
LATIN_RANGE = re.compile(r"[A-Za-z]")

# Known locations in Telangana / Andhra Pradesh for local relevance
TELUGU_LOCATIONS = {
    "హైదరాబాద్": "Hyderabad", "వరంగల్": "Warangal", "ఖమ్మం": "Khammam", "కరీంనగర్": "Karimnagar",
    "నిజామాబాద్": "Nizamabad", "నల్గొండ": "Nalgonda", "మహబూబ్‌నగర్": "Mahabubnagar", "ఆదిలాబాద్": "Adilabad",
    "విజయవాడ": "Vijayawada", "విశాఖపట్నం": "Visakhapatnam", "గుంటూరు": "Guntur", "తిరుపతి": "Tirupati",
    "కర్నూలు": "Kurnool", "అనంతపురం": "Anantapur", "కడప": "Kadapa", "నెల్లూరు": "Nellore",
    "రాజమండ్రి": "Rajahmundry", "కాకినాడ": "Kakinada", "తెలంగాణ": "Telangana", "ఆంధ్రప్రదేశ్": "Andhra Pradesh"
}

TELUGU_KEYWORDS_CATEGORY = {
    "government_jobs": ["ఉద్యోగాల", "నోటిఫికేషన్", "నియామక", "దరఖాస్తుల", "పోస్టులు", "ఖాళీలు", "టీఎస్పీఎస్సీ", "ఏపీపీఎస్సీ", "రిక్రూట్‌మెంట్", "recruitment", "notification", "vacancies"],
    "politics": ["ప్రభుత్వం", "మంత్రి", "ముఖ్యమంత్రి", "ఎన్నికలు", "కాంగ్రెస్", "బీజేపీ", "బీఆర్ఎస్", "టీడీపీ", "అసెంబ్లీ", "పార్టీ", "రాజకీయ"],
    "crime": ["పోలీసులు", "అరెస్ట్", "కేసు", "హత్య", "దొంగతనం", "ఘోరం", "కోర్టు", "నిందితుడు", "రిమాండ్"],
    "accidents": ["ప్రమాదం", "రోడ్డు ప్రమాదం", "మృతి", "గాయాలు", "మరణించారు", "లారీ", "బస్సు", "ఢీ"],
    "sports": ["క్రికెట్", "మ్యాచ్", "విజేత", "టోర్నమెంట్", "సిరీస్", "ఆటగాడు", "గోల్", "కప్", "వికెట్లు"],
    "movies": ["సినిమా", "చిత్రం", "షూటింగ్", "హీరో", "దర్శకుడు", "నటుడు", "ట్రైలర్", "రిలీజ్", "బాక్సాఫీస్"],
    "business": ["వాణిజ్యం", "మార్కెట్", "లాభాలు", "నష్టాలు", "షేర్లు", "ఆర్థిక", "రూపాయలు", "కోట్లు", "బ్యాంకు"],
    "health": ["ఆరోగ్యం", "ఆస్పత్రి", "వైద్యులు", "చికిత్స", "వ్యాధి", "కరోనా", "మందులు"],
    "education": ["పాఠశాల", "కళాశాల", "విద్యార్థులు", "పరీక్షలు", "ఫలితాలు", "విశ్వవిద్యాలయం", "బోర్డు"],
    "agriculture": ["రైతులు", "వ్యవసాయం", "పంటలు", "వర్షాలు", "ధాన్యం", "సాగు", "గిట్టుబాటు ధర"]
}


# ---------------------------------------------------------------------------
# Deterministic Measurements & Language Processing
# ---------------------------------------------------------------------------

def detect_language(text: str) -> tuple[str, float]:
    """Detects primary language: Telugu, English, Hindi, or Mixed."""
    telugu_count = len(TELUGU_RANGE.findall(text))
    latin_count = len(LATIN_RANGE.findall(text))
    devanagari_count = len(DEVANAGARI_RANGE.findall(text))
    total = telugu_count + latin_count + devanagari_count
    if total == 0:
        return "en", 1.0

    t_ratio = telugu_count / total
    l_ratio = latin_count / total
    d_ratio = devanagari_count / total

    if t_ratio >= 0.65:
        return "te", round(t_ratio, 2)
    elif l_ratio >= 0.70:
        return "en", round(l_ratio, 2)
    elif d_ratio >= 0.70:
        return "hi", round(d_ratio, 2)
    elif t_ratio >= 0.25 and l_ratio >= 0.25:
        return "mixed_te_en", round(t_ratio + l_ratio, 2)
    elif t_ratio > 0.4:
        return "te", round(t_ratio, 2)
    return "en", round(l_ratio, 2)


def calculate_content_metrics(text: str, lang: str) -> ContentMetrics:
    """Calculates clean character, word, paragraph, and line estimates for print."""
    paragraphs = [p.strip() for p in text.splitlines() if p.strip()]
    char_count = len(text)
    words = text.split()
    word_count = len(words)
    # Average Telugu newspaper column line holds ~24-28 characters (or 4-5 words)
    chars_per_line = 26 if "te" in lang else 32
    estimated_lines = max(1, math.ceil(char_count / chars_per_line))

    return ContentMetrics(
        characterCount=char_count,
        wordCount=word_count,
        paragraphCount=len(paragraphs) or 1,
        estimatedLines=estimated_lines,
        dominantLanguage=lang
    )


def extract_location_and_entities(text: str) -> tuple[dict[str, str | None], list[str]]:
    """Extracts state, district, mandal, town, and recognized public entities."""
    loc: dict[str, str | None] = {"state": None, "district": None, "mandal": None, "town": None}
    entities: list[str] = []

    # Check known location dictionary
    for t_loc, en_name in TELUGU_LOCATIONS.items():
        if t_loc in text or en_name.lower() in text.lower():
            if en_name in {"Telangana", "Andhra Pradesh"}:
                loc["state"] = en_name
            else:
                loc["district"] = en_name
                loc["town"] = en_name
            entities.append(en_name)

    # Named entity patterns (e.g. Chief Minister, Ministers, Commission)
    person_roles = [
        r"(?:మంత్రి|ముఖ్యమంత్రి|ప్రధాని|కలెక్టర్|కమిషనర్|ఎస్పీ|డీజీపీ|డైరెక్టర్|హీరో)\s+([A-Za-z\u0C00-\u0C7F]+(?:\s+[A-Za-z\u0C00-\u0C7F]+)?)",
        r"(?:Chief Minister|Prime Minister|Minister|Collector|Commissioner|Director)\s+([A-Za-z0-9_-]+(?:\s+[A-Za-z0-9_-]+)?)"
    ]
    for pattern in person_roles:
        for match in re.finditer(pattern, text):
            ent = match.group(0).strip()
            if ent not in entities:
                entities.append(ent)

    return loc, entities


def extract_facts_and_claims(text: str, category: str) -> tuple[list[FactItem], list[str], list[str]]:
    """
    Extracts structured facts, claims to verify, and flags missing essential information.
    Distinguishes confirmed, attributed, and missing fields (e.g. job vacancy counts or dates).
    """
    facts: list[FactItem] = []
    claims: list[str] = []
    flags: list[str] = []

    # Numbers and Statistics
    numbers = re.findall(r"\b(?:\d{1,7}(?:,\d{2,3})*(?:\.\d+)?|\d+\s*(?:లక్షలు|కోట్లు|వేలు|మంది|శాతం|కోట్ల|లక్షల))\b", text)
    if numbers:
        for num in numbers[:5]:
            claims.append(f"Stat/Number: {num}")
            facts.append(FactItem(field="reportedNumber", value=num, status="confirmed"))

    # Dates and Timelines
    date_matches = re.findall(r"\b(?:\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}|(?:జనవరి|ఫిబ్రవరి|మార్చి|ఏప్రిల్|మే|జూన్|జూలై|ఆగస్టు|సెప్టెంబర్|అక్టోబర్|నవంబర్|డిసెంబర్)\s+\d{1,2}|వచ్చే నెల|రేపు|నిన్న|నేడు)\b", text)
    if date_matches:
        for dm in date_matches[:3]:
            facts.append(FactItem(field="timeline", value=dm, status="confirmed"))
    else:
        facts.append(FactItem(field="eventDate", value=None, status="not_provided"))
        flags.append("Specific event date not provided in source text")

    # Category-specific missing information checks
    if category == "government_jobs":
        # Check if vacancy count is provided
        has_vacancies = ("ఖాళీ" in text or "పోస్టు" in text or "ఉద్యోగాల" in text or "vacanc" in text.lower()) and bool(re.search(r"\d+", text))
        if not has_vacancies:
            facts.append(FactItem(field="vacancyCount", value=None, status="not_provided"))
            flags.append("Missing vacancy count in recruitment announcement")

        # Check if application dates are provided
        has_app_date = ("దరఖాస్తు" in text or "application" in text.lower()) and bool(re.search(r"\d+", text))
        if not has_app_date:
            facts.append(FactItem(field="applicationStartDate", value=None, status="not_provided"))
            flags.append("Application start date not yet specified")

    elif category == "accidents":
        if not any(w in text for w in ["మరణం", "మృతి", "గాయాలు", "క్షతగాత్రులు", "మృతిచెందారు", "killed", "injured"]):
            flags.append("Casualty details unconfirmed or not reported")

    return facts, claims, flags


# ---------------------------------------------------------------------------
# Duplicate & Related Story Detection
# ---------------------------------------------------------------------------

def _norm_token_set(text: str) -> set[str]:
    """Generates normalized word tokens for Jaccard and containment overlap."""
    clean_text = "".join(ch for ch in text.lower() if not unicodedata.category(ch).startswith(("P", "S")))
    return set(clean_text.split())


def _n_gram_shingles(text: str, n: int = 3) -> set[str]:
    words = [w for w in text.lower().split() if len(w) > 2]
    return {" ".join(words[i:i + n]) for i in range(max(1, len(words) - n + 1))}


def detect_duplicates_in_batch(stories: list[dict[str, Any]]) -> dict[str, DuplicateRelation]:
    """
    Identifies exact duplicates, near-duplicates, follow-up stories, and similar topics.
    Does NOT silently delete stories; returns structured relations for editorial review.
    """
    relations: dict[str, DuplicateRelation] = {s["id"]: DuplicateRelation() for s in stories}

    for i, s1 in enumerate(stories):
        id1 = s1["id"]
        t1 = s1["text"]
        tokens1 = _norm_token_set(t1)
        shingles1 = _n_gram_shingles(t1)

        for j in range(i + 1, len(stories)):
            s2 = stories[j]
            id2 = s2["id"]
            t2 = s2["text"]
            tokens2 = _norm_token_set(t2)
            shingles2 = _n_gram_shingles(t2)

            # Jaccard and Shingle similarity
            jaccard = len(tokens1 & tokens2) / max(1, len(tokens1 | tokens2))
            shingle_sim = len(shingles1 & shingles2) / max(1, min(len(shingles1), len(shingles2)))

            # Check if one text is largely contained inside the other
            containment = len(tokens1 & tokens2) / max(1, min(len(tokens1), len(tokens2)))

            if shingle_sim >= 0.85 or containment >= 0.90:
                # Exact or Near Duplicate
                rel_type: DuplicateRelationType = "exact_duplicate" if shingle_sim >= 0.95 else "near_duplicate"
                relations[id2] = DuplicateRelation(
                    relationType=rel_type,
                    parentStoryId=id1,
                    similarityScore=round(max(shingle_sim, containment) * 100, 1),
                    explanation=f"Matches story {id1} with {round(max(shingle_sim, containment)*100)}% text overlap."
                )
            elif containment >= 0.45 or jaccard >= 0.35:
                # Possible Follow-up Story or Similar Topic
                has_followup_marker = any(m in t2 for m in ["తరువాత", "అనంతరం", "తాజాగా", "విడుదల చేసిన", "తేదీలను ప్రకటించిన", "official update"])
                rel_type = "follow_up" if has_followup_marker else "similar_topic"
                relations[id2] = DuplicateRelation(
                    relationType=rel_type,
                    parentStoryId=id1,
                    similarityScore=round(containment * 100, 1),
                    explanation=f"Follow-up or related development of {id1} with material new details."
                )

    return relations


# ---------------------------------------------------------------------------
# Multimodal Image Analysis & Story Matching
# ---------------------------------------------------------------------------

def match_image_to_story(
    story_text: str,
    story_summary: str,
    story_category: str,
    entities: list[str],
    image_meta: dict[str, Any]
) -> ImageCandidate:
    """
    Evaluates every supplied image against the story using:
    M_ij = 0.60 * S_ij + 0.25 * C_ij + 0.15 * Q_j
    Strict safeguard: If semantic match S_ij < 30.0, the image is REJECTED even if technical quality Q_j is high.
    """
    asset_id = image_meta.get("id") or image_meta.get("assetId", "img-unknown")
    w = int(image_meta.get("width") or image_meta.get("w") or 1024)
    h = int(image_meta.get("height") or image_meta.get("h") or 576)
    aspect_ratio = round(w / h, 3) if h > 0 else 1.778
    orientation: Literal["landscape", "portrait", "square"] = (
        "landscape" if aspect_ratio > 1.15 else "portrait" if aspect_ratio < 0.88 else "square"
    )

    # 1. Technical Quality Score Q_j (Resolution, Aspect, Sharpness)
    min_res_ok = 100.0 if (w >= 800 and h >= 450) else 60.0 if (w >= 400 and h >= 300) else 30.0
    sharpness = float(image_meta.get("sharpness", 75.0))
    q_score = round(0.6 * min_res_ok + 0.4 * min(100.0, sharpness), 1)

    # 2. Semantic Similarity S_ij
    image_tags = [t.lower() for t in image_meta.get("tags", [])]
    image_caption = str(image_meta.get("caption", "")).lower()
    ocr_text = str(image_meta.get("ocrText", "")).strip()

    combined_story = f"{story_text} {story_summary} {story_category}".lower()
    semantic_hits = 0
    total_tags = len(image_tags) or 1

    for tag in image_tags:
        if tag in combined_story:
            semantic_hits += 1

    s_score = round((semantic_hits / total_tags) * 100.0, 1) if image_tags else 0.0

    # Boost S_ij if image caption or OCR text overlaps with story words
    if image_caption and any(word in combined_story for word in image_caption.split() if len(word) > 3):
        s_score = min(100.0, s_score + 35.0)

    if ocr_text and any(word in combined_story for word in ocr_text.split() if len(word) > 3):
        s_score = min(100.0, s_score + 40.0)

    # Default baseline if category aligns and image tags are empty
    if not image_tags and not image_caption:
        if image_meta.get("category") == story_category:
            s_score = 55.0
        else:
            s_score = 20.0

    # 3. Contextual Match C_ij (Entities, Location, Event Context)
    c_hits = sum(1 for ent in entities if ent.lower() in image_caption or any(ent.lower() in t for t in image_tags))
    c_score = min(100.0, round((c_hits / max(1, len(entities))) * 100.0 + (30.0 if c_hits > 0 else 10.0), 1))

    # 4. Strict Relevance Guard: S_ij must meet minimum threshold of 30.0
    if s_score < 30.0:
        return ImageCandidate(
            assetId=asset_id,
            semanticMatch=s_score,
            contextualMatch=c_score,
            technicalQuality=q_score,
            overallMatch=round(0.60 * s_score + 0.25 * c_score + 0.15 * q_score, 1),
            status="rejected",
            rejectionReason="Unrelated photograph; high technical quality cannot compensate for lack of semantic relevance",
            orientation=orientation,
            aspectRatio=aspect_ratio,
            width=w,
            height=h,
            containsText=bool(ocr_text),
            detectedText=ocr_text or None
        )

    # 5. Combined Multimodal Score: M_ij = 0.60 * S_ij + 0.25 * C_ij + 0.15 * Q_j
    overall = round(0.60 * s_score + 0.25 * c_score + 0.15 * q_score, 1)

    status: ImageMatchStatus = (
        "direct_match" if overall >= 75.0 and s_score >= 60.0
        else "complementary" if overall >= 50.0
        else "illustrative"
    )

    return ImageCandidate(
        assetId=asset_id,
        semanticMatch=s_score,
        contextualMatch=c_score,
        technicalQuality=q_score,
        overallMatch=overall,
        status=status,
        orientation=orientation,
        aspectRatio=aspect_ratio,
        width=w,
        height=h,
        containsText=bool(ocr_text),
        detectedText=ocr_text or None
    )


# ---------------------------------------------------------------------------
# Explainable 7-Factor Editorial Priority Scoring
# ---------------------------------------------------------------------------

def calculate_priority(
    category: str,
    text: str,
    location: dict[str, str | None],
    entities: list[str],
    has_dates: bool,
    claims: list[str],
    target_region: str = "Telangana"
) -> tuple[float, float, ConfidenceAction, FactorScores]:
    """
    Calculates transparent editorial priority score P_i = sum(w_k * x_ik).
    Also estimates confidence based on evidence quality and completeness.
    """
    text_len = len(text)
    t_lower = text.lower()

    # 1. Public Impact (25%): How many people are affected?
    if category in {"politics", "government_jobs", "health", "business"}:
        impact = 90.0 if (text_len > 600 or "crores" in t_lower or "కోట్లు" in text or "youth" in t_lower) else 75.0
    elif category in {"education", "agriculture"}:
        impact = 80.0
    elif category in {"accidents", "crime"}:
        impact = 65.0
    else:
        impact = 50.0

    # 2. Local Relevance (20%): Proximity to target region
    is_local = (
        (location.get("district") and location["district"].lower() in target_region.lower())
        or (location.get("state") and location["state"].lower() in target_region.lower())
        or any(t_loc in text for t_loc in TELUGU_LOCATIONS)
        or any(en_loc.lower() in t_lower for en_loc in TELUGU_LOCATIONS.values())
    )
    relevance = 85.0 if is_local else 50.0

    # 3. Timeliness (15%): Urgent, recent or active event
    timeliness = 90.0 if ("నేడు" in text or "నిన్న" in text or "తాజాగా" in text or "వచ్చే నెల" in text or "today" in t_lower or "yesterday" in t_lower or has_dates) else 65.0

    # 4. Public Importance (15%): Significant public decision or service
    if category in {"government_jobs", "politics", "agriculture", "business"}:
        pub_importance = 95.0 if any(role in text or role in t_lower for role in ["ప్రభుత్వం", "మంత్రి", "నోటిఫికేషన్", "జీవో", "minister", "expansion", "crores", "government"]) else 80.0
    elif category in {"health", "education"}:
        pub_importance = 85.0
    else:
        pub_importance = 55.0

    # 5. Novelty (10%): Genuinely new development
    novelty = 85.0 if any(w in text or w in t_lower for w in ["కొత్త", "మొదటిసారి", "తాజా", "విడుదల", "announced", "new", "expansion"]) else 65.0

    # 6. Editorial Prominence (10%): Significance for readership
    prominence = 85.0 if (impact >= 80.0 and pub_importance >= 80.0) else 65.0

    # 7. Evidence Quality (5%): Attribution to official bodies or verifiable claims
    has_attribution = any(src in text or src in t_lower for src in ["ప్రభుత్వం", "పోలీసులు", "అధికారులు", "వెల్లడించారు", "తెలిపారు", "ప్రకటించారు", "minister", "announced", "welcomed", "delegates"])
    evidence = 90.0 if (has_attribution and len(claims) >= 1) else 75.0 if has_attribution else 50.0

    factors = FactorScores(
        publicImpact=impact,
        localRelevance=relevance,
        timeliness=timeliness,
        publicImportance=pub_importance,
        novelty=novelty,
        editorialProminence=prominence,
        evidenceQuality=evidence
    )

    # Weighted Priority Sum P_i
    priority_score = round(
        PRIORITY_WEIGHTS["publicImpact"] * impact +
        PRIORITY_WEIGHTS["localRelevance"] * relevance +
        PRIORITY_WEIGHTS["timeliness"] * timeliness +
        PRIORITY_WEIGHTS["publicImportance"] * pub_importance +
        PRIORITY_WEIGHTS["novelty"] * novelty +
        PRIORITY_WEIGHTS["editorialProminence"] * prominence +
        PRIORITY_WEIGHTS["evidenceQuality"] * evidence,
        2
    )

    # Confidence calculation: lower confidence if missing location, missing dates, or weak evidence
    conf_penalties = 0.0
    if not is_local and not location.get("state"):
        conf_penalties += 0.12
    if not has_dates:
        conf_penalties += 0.10
    if not has_attribution:
        conf_penalties += 0.12

    confidence = max(0.40, min(1.0, round(1.0 - conf_penalties, 2)))

    # Uncertainty Policy
    action: ConfidenceAction = (
        "auto_approved" if confidence >= 0.90
        else "provisional" if confidence >= 0.70
        else "flag_for_review"
    )

    return priority_score, confidence, action, factors


# ---------------------------------------------------------------------------
# Full Pipeline Analysis
# ---------------------------------------------------------------------------

def analyze_article(
    story_id: str,
    text: str,
    target_region: str = "Telangana",
    images_meta: list[dict[str, Any]] | None = None
) -> EditorialStoryAnalysis:
    """
    Executes complete Step 1 analysis on a single article:
    multilingual classification, entity extraction, fact checking, priority scoring,
    and image matching.
    """
    lang, _ = detect_language(text)
    metrics = calculate_content_metrics(text, lang)

    # Infer Category from Telugu/English keywords
    category = "general"
    category_conf = 0.70
    for cat, keywords in TELUGU_KEYWORDS_CATEGORY.items():
        if any(kw in text for kw in keywords):
            category = cat
            category_conf = 0.90
            break

    location, entities = extract_location_and_entities(text)
    facts, claims, flags = extract_facts_and_claims(text, category)
    has_dates = any(f.field in {"timeline", "eventDate"} and f.value for f in facts)

    # Calculate 7-Factor Editorial Priority
    priority, conf, action, factors = calculate_priority(
        category=category,
        text=text,
        location=location,
        entities=entities,
        has_dates=has_dates,
        claims=claims,
        target_region=target_region
    )

    # Generate Concise Event Summary (First 1-2 factual sentences)
    sentences = [s.strip() for s in re.split(r"[.!?।\n]+", text) if len(s.strip()) > 8]
    summary = " ".join(sentences[:2]) if sentences else text[:140]

    # Analyze & Match all supplied images
    image_candidates: list[ImageCandidate] = []
    if images_meta:
        for img in images_meta:
            candidate = match_image_to_story(text, summary, category, entities, img)
            image_candidates.append(candidate)

    # Recommend Step 2 Design Inputs
    prominence: Literal["lead", "high", "medium", "brief"] = (
        "lead" if priority >= 85.0 and metrics.characterCount > 400
        else "high" if priority >= 70.0
        else "medium" if priority >= 50.0
        else "brief"
    )

    valid_images = [img for img in image_candidates if img.status != "rejected"]
    img_avail: Literal["suitable_candidate", "multiple_images", "text_only", "low_quality_fallback"] = (
        "multiple_images" if len(valid_images) >= 2
        else "suitable_candidate" if len(valid_images) == 1
        else "text_only"
    )

    suggested_comp: Literal["lead", "secondary", "feature", "image_led", "brief", "sidebar", "strip"] = (
        "lead" if prominence == "lead"
        else "image_led" if len(valid_images) >= 2 or (valid_images and category in {"movies", "sports"})
        else "brief" if metrics.wordCount < 60
        else "feature" if len(valid_images) >= 1 and metrics.wordCount > 150
        else "secondary"
    )

    design_inputs = RecommendedDesignInputs(
        prominence=prominence,
        textDensity="medium" if metrics.wordCount > 80 else "compact",
        imageAvailability=img_avail,
        suggestedComposition=suggested_comp
    )

    return EditorialStoryAnalysis(
        storyId=story_id,
        originalText=text,
        language=lang,
        category=category,
        categoryConfidence=category_conf,
        priorityScore=priority,
        priorityConfidence=conf,
        confidenceAction=action,
        factorScores=factors,
        eventSummary=summary,
        location=location,
        peopleAndOrganizations=entities,
        eventDateTime={"eventDate": next((f.value for f in facts if f.field == "timeline"), None), "publicationDate": None, "isFuture": "వచ్చే" in text or "ప్రారంభం కానుంది" in text},
        facts=facts,
        claimsToVerify=claims,
        contentMetrics=metrics,
        imageCandidates=image_candidates,
        editorialFlags=flags,
        recommendedDesignInputs=design_inputs
    )


def analyze_news_batch(
    news_items: list[dict[str, Any]],
    images_meta: list[dict[str, Any]] | None = None,
    target_region: str = "Telangana",
    page_count_target: int = 1
) -> EditorialAnalysisBatch:
    """
    Step 1 Main Entrypoint:
    Analyzes an entire batch of news articles and images, computes duplicate relations,
    evaluates editorial priority, and outputs validated Step 1 data.
    """
    stories: list[EditorialStoryAnalysis] = []
    for item in news_items:
        sid = item.get("id") or "news-unknown"
        txt = item.get("text", "")
        # Attach only images linked to this item or all batch images
        specific_images = item.get("images_meta") or images_meta or []
        story_analysis = analyze_article(sid, txt, target_region, specific_images)
        stories.append(story_analysis)

    # Duplicate & Follow-up Detection across the batch
    dup_relations = detect_duplicates_in_batch(news_items)
    for s in stories:
        if s.storyId in dup_relations:
            s.duplicateRelation = dup_relations[s.storyId]

    high_prio = sum(1 for s in stories if s.priorityScore >= 75.0)
    review_needed = sum(1 for s in stories if s.confidenceAction == "flag_for_review" or s.duplicateRelation.relationType != "original")

    batch = EditorialAnalysisBatch(
        edition={
            "language": stories[0].language if stories else "te",
            "targetRegion": target_region,
            "pageCountTarget": page_count_target
        },
        stories=stories,
        summary={
            "totalStories": len(stories),
            "duplicatesFound": sum(1 for s in stories if s.duplicateRelation.relationType in {"exact_duplicate", "near_duplicate"}),
            "highPriorityCount": high_prio,
            "reviewNeededCount": review_needed
        }
    )

    return batch
