import pytest
from app.editorial_analysis import (
    analyze_article,
    analyze_news_batch,
    calculate_content_metrics,
    detect_duplicates_in_batch,
    detect_language,
    match_image_to_story,
    calculate_priority,
    EditorialStoryAnalysis,
    EditorialAnalysisBatch,
)


def test_acceptance_01_telugu_complete_facts():
    """1. Telugu article with complete facts (government recruitment)."""
    text = (
        "హైదరాబాద్: రాష్ట్ర ప్రభుత్వం నిరుద్యోగులకు తీపి కబురు అందించింది. "
        "మొత్తం 15,000 ఉద్యోగాల భర్తీకి కొత్త నోటిఫికేషన్ విడుదల చేసింది. "
        "వచ్చే నెల 10 నుంచి దరఖాస్తుల స్వీకరణ ప్రారంభం కానుంది. "
        "ముఖ్యమంత్రి రేవంత్ రెడ్డి సచివాలయంలో ఈ మేరకు నిర్ణయం తీసుకున్నారు."
    )
    analysis = analyze_article("story-01", text, target_region="Telangana")

    assert analysis.language == "te"
    assert analysis.category == "government_jobs"
    assert analysis.location["state"] == "Telangana" or analysis.location["district"] == "Hyderabad"
    assert any("15,000" in c for c in analysis.claimsToVerify)
    assert analysis.priorityScore >= 80.0
    assert analysis.priorityConfidence >= 0.85
    assert analysis.recommendedDesignInputs.prominence in {"lead", "high"}


def test_acceptance_02_english_article():
    """2. English article (technology investment)."""
    text = (
        "Hyderabad: Tech giant Microsoft announced a major expansion in Telangana today, "
        "investing 15000 crores to set up three new data centers. "
        "Minister KTR welcomed the delegates and emphasized employment opportunities for 25000 youth."
    )
    analysis = analyze_article("story-02", text, target_region="Telangana")

    assert analysis.language == "en"
    assert analysis.location["district"] == "Hyderabad"
    assert any("Minister" in ent for ent in analysis.peopleAndOrganizations)
    assert analysis.contentMetrics.dominantLanguage == "en"
    assert analysis.priorityScore >= 70.0


def test_acceptance_03_mixed_telugu_english_article():
    """3. Mixed Telugu-English article."""
    text = (
        "వరంగల్ లో కొత్త IT Hub ను ప్రారంభించిన IT Minister. "
        "స్థానిక యువతకు Global MNCs లో సాఫ్ట్‌వేర్ ఉద్యోగాలు లభిస్తాయని వెల్లడించారు. "
        "మొత్తం 5000 మందికి direct employment లభించనుంది."
    )
    analysis = analyze_article("story-03", text, target_region="Telangana")

    assert "te" in analysis.language or "mixed" in analysis.language
    assert analysis.location["district"] == "Warangal"
    assert any("5000" in c for c in analysis.claimsToVerify)


def test_acceptance_04_ambiguous_dates_and_locations():
    """4. Article containing ambiguous dates or locations (flags uncertainty)."""
    text = (
        "ఒక గ్రామంలో గుర్తుతెలియని వ్యక్తులు సమావేశమయ్యారు. "
        "రాబోయే రోజుల్లో ఏం జరుగుతుందో చూడాలి."
    )
    analysis = analyze_article("story-04", text)

    assert analysis.location["district"] is None
    assert any(f.status == "not_provided" for f in analysis.facts)
    # Confidence should be low due to lack of location, timeline, and attribution
    assert analysis.priorityConfidence < 0.80
    assert analysis.confidenceAction in {"provisional", "flag_for_review"}


def test_acceptance_05_duplicate_stories_from_different_sources():
    """5. Duplicate stories from different sources."""
    text1 = (
        "ఖమ్మం జిల్లాలో భారీ వర్షాలు కురిశాయి. గోదావరి నది నీటిమట్టం 45 అడుగులకు చేరింది. "
        "ముంపు ప్రాంతాల ప్రజలను పునరావాస కేంద్రాలకు తరలించారు."
    )
    text2 = (
        "ఖమ్మం జిల్లాలో భారీ వర్షాలు కురిశాయి. గోదావరి నది నీటిమట్టం 45 అడుగులకు చేరింది. "
        "ముంపు ప్రాంతాల ప్రజలను అధికార యంత్రాంగం పునరావాస కేంద్రాలకు తరలించారు."
    )
    items = [{"id": "s1", "text": text1}, {"id": "s2", "text": text2}]
    batch = analyze_news_batch(items)

    s2 = next(s for s in batch.stories if s.storyId == "s2")
    assert s2.duplicateRelation.relationType in {"exact_duplicate", "near_duplicate"}
    assert s2.duplicateRelation.parentStoryId == "s1"
    assert s2.duplicateRelation.similarityScore >= 80.0


def test_acceptance_06_followup_story_with_new_information():
    """6. Follow-up story with new information."""
    text1 = "పోలీసులు అనుమానితుడిని విచారిస్తున్నారు."
    text2 = "తాజాగా పోలీసులు అనుమానితుడిని విచారించిన అనంతరం అరెస్ట్ చేసి కోర్టులో హాజరుపరిచారు."

    items = [{"id": "s1", "text": text1}, {"id": "s2", "text": text2}]
    batch = analyze_news_batch(items)

    s2 = next(s for s in batch.stories if s.storyId == "s2")
    assert s2.duplicateRelation.relationType == "follow_up"
    assert s2.duplicateRelation.parentStoryId == "s1"


def test_acceptance_07_correctly_matched_image():
    """7. Correctly matched image (high semantic, contextual, and technical quality)."""
    text = "భారత్-ఆస్ట్రేలియా క్రికెట్ మ్యాచ్ లో రోహిత్ శర్మ సెంచరీ సాధించి జట్టును విజయతీరాలకు చేర్చాడు."
    img_meta = {
        "id": "img-rohit",
        "w": 1200,
        "h": 675,
        "tags": ["క్రికెట్", "రోహిత్", "మ్యాచ్"],
        "caption": "సెంచరీ సంబరాల్లో రోహిత్ శర్మ",
        "sharpness": 88.0
    }
    candidate = match_image_to_story(text, "రోహిత్ శర్మ సెంచరీ", "sports", ["రోహిత్ శర్మ"], img_meta)

    assert candidate.status in {"direct_match", "candidate"}
    assert candidate.semanticMatch >= 60.0
    assert candidate.overallMatch >= 70.0
    assert candidate.orientation == "landscape"


def test_acceptance_08_high_quality_but_unrelated_image():
    """
    8. High-quality but unrelated image:
    Must be REJECTED because S_ij < 30.0, despite technical quality Q_j being high.
    """
    text = "విజయవాడలో వ్యవసాయ రంగంపై శాస్త్రవేత్తల సదస్సు జరిగింది. వరి పంట దిగుబడులపై చర్చించారు."
    unrelated_img = {
        "id": "img-sports-hd",
        "w": 1920,
        "h": 1080,
        "tags": ["ఫుట్‌బాల్", "గోల్", "స్టేడియం"],
        "caption": "వరల్డ్ కప్ మ్యాచ్ ఫైనల్",
        "sharpness": 95.0
    }
    candidate = match_image_to_story(text, "వ్యవసాయ సదస్సు", "agriculture", ["విజయవాడ"], unrelated_img)

    assert candidate.status == "rejected"
    assert "Unrelated photograph" in (candidate.rejectionReason or "")
    assert candidate.semanticMatch < 30.0


def test_acceptance_09_missing_image():
    """9. Missing image: marks story as text-only rather than inventing an image."""
    text = "శాసనసభ సమావేశాలు రేపటికి వాయిదా పడ్డాయి."
    analysis = analyze_article("story-09", text, images_meta=[])

    assert len(analysis.imageCandidates) == 0
    assert analysis.recommendedDesignInputs.imageAvailability == "text_only"


def test_acceptance_10_image_containing_relevant_text():
    """10. Image containing relevant text / OCR."""
    text = "ఎన్టీఆర్ పాత ఇంటర్వ్యూ క్లిప్ సోషల్ మీడియాలో వైరల్ అయింది."
    img_with_text = {
        "id": "img-ntr-text",
        "w": 1024,
        "h": 576,
        "tags": ["ఎన్టీఆర్"],
        "caption": "ఇంటర్వ్యూ",
        "ocrText": "ఆ సినిమా చేయలేకపోయా అని బాధపడ్డా ఎన్టీఆర్",
        "sharpness": 80.0
    }
    candidate = match_image_to_story(text, "ఎన్టీఆర్ ఇంటర్వ్యూ", "movies", ["ఎన్టీఆర్"], img_with_text)

    assert candidate.containsText is True
    assert candidate.detectedText is not None
    assert candidate.status != "rejected"
    assert candidate.semanticMatch >= 50.0


def test_acceptance_11_long_article_multiparagraph():
    """11. Long article with multiple paragraphs."""
    paragraphs = [
        "తెలంగాణ రాష్ట్ర వ్యాప్తంగా నూతన విద్యా విధానం అమలులోకి రానుంది.",
        "ఈ మేరకు విద్యాశాఖ ఉన్నతాధికారులతో సచివాలయంలో సమీక్ష నిర్వహించారు. పాఠశాలల్లో మౌలిక వసతుల కల్పనపై సమగ్ర నివేదిక కోరారు.",
        "రాష్ట్రంలోని ప్రభుత్వ పాఠశాలలను బలోపేతం చేసేందుకు ప్రత్యేక నిధులు కేటాయించనున్నట్లు అధికారులు తెలిపారు.",
        "డిజిటల్ క్లాస్‌రూమ్‌ల ఏర్పాటుతో పాటు ఉపాధ్యాయుల ఖాళీలను త్వరలోనే భర్తీ చేయనున్నారు."
    ]
    text = "\n\n".join(paragraphs)
    analysis = analyze_article("story-11", text)

    assert analysis.contentMetrics.paragraphCount == 4
    assert analysis.contentMetrics.wordCount > 40
    assert analysis.contentMetrics.estimatedLines > 10


def test_acceptance_12_incomplete_or_invalid_input_graceful_handling():
    """12. Incomplete or invalid input: deterministic safeguards prevent crashes."""
    empty_text = "   \n  "
    analysis = analyze_article("story-empty", empty_text)

    assert analysis.storyId == "story-empty"
    assert analysis.contentMetrics.characterCount >= 0
    assert analysis.priorityScore >= 0.0
    assert analysis.confidenceAction in {"auto_approved", "provisional", "flag_for_review"}


def test_headline_anti_repetition_filter():
    """Verify headline cleaning removes redundant repetition between kicker and main headline."""
    from app.agents.editor import _clean_headline

    # Case 1: Heavy repetitive phrasing between lead-in and main
    repeated_dots = "ఆసియా పారా గేమ్స్‌లో స్వర్ణం.. ఆసియా పారా గేమ్స్‌లో స్వర్ణం సాధించిన దీప్తి జీవాంజీ"
    cleaned_dots = _clean_headline(repeated_dots)
    assert cleaned_dots == "ఆసియా పారా గేమ్స్‌లో స్వర్ణం సాధించిన దీప్తి జీవాంజీ"

    # Case 2: Heavy repetitive phrasing with colon
    repeated_colon = "తెలంగాణ పథకాలు: తెలంగాణ పథకాల అమలుపై ప్రభుత్వం కీలక నిర్ణయం"
    cleaned_colon = _clean_headline(repeated_colon)
    assert cleaned_colon == "తెలంగాణ పథకాల అమలుపై ప్రభుత్వం కీలక నిర్ణయం"

    # Case 3: Legitimate non-repetitive kicker + headline preserved
    valid_kicker = "ఆసియా పారా గేమ్స్: దీప్తికి స్వర్ణం"
    assert _clean_headline(valid_kicker) == valid_kicker

    # Case 4: Rhetorical ellipsis without repetition preserved
    rhetorical = "రష్యా ల్యాబ్ నుంచి ప్లేగు బ్యాక్టీరియా.. లీక్!"
    assert _clean_headline(rhetorical) == rhetorical
