"""
Cleans news copied from websites before anything reads it:

  - website lines: "Updated on: Oct 06, 2026 | 10:43 AM", "Google News Badge", "Share", "Edited By: …"
  - bylines, tags and links to other articles (short English-only lines in a Telugu story)
  - the headline repeated inside the text, and sentences or paragraphs that appear twice
  - lines repeated across many news of one batch (the website's furniture) — these are
    remembered as "junk" examples and learned, so later news is cleaned of them too

and finds news pasted twice. The desktop app applies the same rules
(src/renderer/src/ai/cleanNews.ts); keep the two in step.
"""
import math
import re
import unicodedata

MAX_JUNK_CHARS = 80
REPEAT_SHARE = 0.2
REPEAT_MIN = 3
SAME_STORY = 0.8
# A story the AI called a repeat is dropped only if the texts also overlap this much.
SAME_STORY_AI = 0.5
TELUGU_STORY = 0.3
MAX_LATIN_WORDS = 12

_JUNK = [re.compile(p, re.I) for p in (
    r"^(last\s+)?(updated|published|posted)\b.*\d",
    r"^(edited|written|reported)\s+by\b",
    r"^[a-z]{3,9}\.?\s+\d{1,2},?\s+\d{4}\b",
    r"^\d{1,2}[:.]\d{2}\s*(am|pm)\b",
    r"^(google news( badge)?|follow us\b.*|share( this| on .*)?|advertisement|read more|also read|read also"
    r"|click here\b.*|subscribe\b.*|comments?)$",
    r"^tags?\s*:",
    r"^(ఇవి కూడా చదవండి|ఇది కూడా చదవండి|ఈ వార్తలు కూడా చదవండి|మరిన్ని వార్తలు|మరింత చదవండి|కూడా చదవండి)",
)]
# A website's English label before Telugu text, e.g. "PM Kisan: పీఎం కిసాన్…".
_LATIN_LABEL = re.compile(r"^[A-Za-z][A-Za-z0-9 .&'-]{1,40}:\s+(?=[\u0C00-\u0C7F])")
_EDGES = re.compile(r"^[\s|•·]+|[\s|]+$")
_SENTENCE_END = re.compile(r"(?<=[.!?।])\s+")
_TELUGU = re.compile(r"[\u0C00-\u0C7F]")
_LETTER = re.compile(r"[^\W\d_]")


def norm(text: str) -> str:
    """Letters and digits only, lower case — two lines are 'the same' when this matches."""
    return "".join(ch for ch in text.lower() if not unicodedata.category(ch).startswith(("P", "S", "Z")) and not ch.isspace())


def _telugu_share(text: str) -> float:
    letters = len(_LETTER.findall(text))
    return len(_TELUGU.findall(text)) / letters if letters else 0.0


def _lines(text: str) -> list[str]:
    return [line for raw in text.splitlines() if (line := _EDGES.sub("", raw))]


def batch_junk(texts: list[str]) -> set[str]:
    """Short lines found in many news of one batch: the website's own lines, not news."""
    need = max(REPEAT_MIN, math.ceil(REPEAT_SHARE * len(texts)))
    seen: dict[str, int] = {}
    for text in texts:
        for key in {norm(line) for line in _lines(text)[1:] if len(line) <= MAX_JUNK_CHARS}:
            if len(key) >= 2:
                seen[key] = seen.get(key, 0) + 1
    return {k for k, n in seen.items() if n >= need}


_ZWSP = re.compile(r"[\u200B\u00AD\uFEFF]")
_TELUGU_COMBINING = re.compile(r" +([\u0C01-\u0C03\u0C3E-\u0C4D\u0C55\u0C56])")
_VIRAMA_CONJUNCT1 = re.compile(r"([\u0C15-\u0C39])\s+్\s*([\u0C15-\u0C39])")
_VIRAMA_CONJUNCT2 = re.compile(r"([\u0C15-\u0C39]్)\s+([\u0C15-\u0C39])")
_AUX_VERBS = re.compile(r"([\u0C00-\u0C7F]+[చయవడరలటపకన])\s+(నున్నట్లు|నున్నారు|నున్నది|నున్నాయి|నున్నామని|నున్నట్లుగా|నుండగా|నుంది)(?=$|[\s.,!?:;])")
_PALGONNU = re.compile(r"పాల్గొ\s+(న్నారు|న్నట్లు|న్న|నారు|ని|ను|ంటారు|ననున్నారు|ననున్నట్లు)(?=$|[\s.,!?:;])")
_REFLEXIVE = re.compile(r"([\u0C00-\u0C7F]+[సుచుకుడు])\s+(కున్నారు|కున్నాయి|కున్నట్లు|కున్నాడు|కున్నామని|కున్నారని|కుంది|న్నారు)(?=$|[\s.,!?:;])")
_TELIYA = re.compile(r"తెలియ\s+(జేశారు|చేశారు|పరిచారు|జెప్పారు|పర్చారు)(?=$|[\s.,!?:;])")
_LONG_VOWEL_ENDING = re.compile(r"([\u0C00-\u0C7F]+[ాేో])\s+(రు|యి|డు|ది|ము|రుగా|ను)(?=$|[\s.,!?:;])")


def sanitize_telugu(text: str) -> str:
    """Cleans stray spaces, broken virama/conjuncts, and split verbal endings in Telugu text."""
    if not _TELUGU.search(text):
        return text
    text = _ZWSP.sub("", text)
    text = _TELUGU_COMBINING.sub(r"\1", text)
    text = _VIRAMA_CONJUNCT1.sub(r"\1్\2", text)
    text = _VIRAMA_CONJUNCT2.sub(r"\1\2", text)
    text = _AUX_VERBS.sub(r"\1\2", text)
    text = _PALGONNU.sub(r"పాల్గొ\1", text)
    text = _REFLEXIVE.sub(r"\1\2", text)
    text = _TELIYA.sub(r"తెలియ\1", text)
    text = _LONG_VOWEL_ENDING.sub(r"\1\2", text)
    return text


def clean(text: str, junk: set[str] | frozenset[str] = frozenset()) -> str:
    text = sanitize_telugu(text)
    lines = _lines(text)
    if not lines:
        return ""
    head, rest = lines[0], lines[1:]
    head_key = norm(head)
    telugu = _telugu_share(text) >= TELUGU_STORY

    def is_junk(line: str) -> bool:
        key = norm(line)
        if not key or key in junk or any(p.search(line) for p in _JUNK):
            return True
        if telugu and not _TELUGU.search(line) and len(line.split()) <= MAX_LATIN_WORDS:
            return True
        return key == head_key or (len(key) >= 15 and (key in head_key or (head_key in key and len(key) <= len(head_key) * 1.3)))

    paras = [_LATIN_LABEL.sub("", line) if telugu else line for line in rest if not is_junk(line)]
    keys = [norm(p) for p in paras]
    # A paragraph inside a longer one (a website summary of the article's opening) goes.
    paras = [p for i, p in enumerate(paras)
             if len(keys[i]) < 30 or not any(j != i and len(k) > len(keys[i]) and keys[i] in k for j, k in enumerate(keys))]
    seen: set[str] = set()
    out = [head]
    for p in paras:
        kept = []
        for sentence in _SENTENCE_END.split(p):
            key = norm(sentence)
            if not key or (key in seen and (len(key) >= 12 or sentence == p)):
                continue
            seen.add(key)
            kept.append(sentence)
        if kept:
            out.append(" ".join(kept))
    return sanitize_telugu("\n".join(out))


def _shingles(text: str) -> set[str]:
    words = [norm(w) for w in text.split()]
    words = [w for w in words if w]
    return {" ".join(words[i:i + 3]) for i in range(max(1, len(words) - 2))}


def overlap(a: str, b: str) -> float:
    """Share of the shorter text found in the other one (word triples)."""
    sa, sb = _shingles(a), _shingles(b)
    return len(sa & sb) / min(len(sa), len(sb)) if sa and sb else 0.0


def repeats(texts: dict[str, str]) -> dict[str, str]:
    """News pasted twice: {id of the copy: id of the one kept}. The longer text is kept."""
    ids = sorted(texts, key=lambda i: -len(texts[i]))
    out: dict[str, str] = {}
    for n, i in enumerate(ids):
        for kept in ids[:n]:
            if kept not in out and overlap(texts[i], texts[kept]) >= SAME_STORY:
                out[i] = kept
                break
    return out
