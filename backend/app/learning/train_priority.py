"""Run python -m app.learning.train_priority from backend after reviewing labels.
These are synthetic editorial examples, not reports of actual events.
"""
import json
import re
from pathlib import Path
from sklearn.linear_model import Ridge

PATTERNS = [
    "రెడ్ అలర్ట్|అత్యవసర|తుఫా|వరద|భూకంప|ప్రాణనష్ట|evacuation|red alert|earthquake|cyclone",
    "హెచ్చరిక|ఖాళీ చేయ|రద్దు|మూసివేత|నిషేధ|అమలు|ఆమోద|తీర్పు|ప్రకటన|warning|closure|approved|verdict",
    "రాష్ట్రవ్యాప్త|దేశవ్యాప్త|జిల్లావ్యాప్త|రాష్ట్రమంత|లక్షల మంది|కోట్ల మంది|statewide|nationwide",
    "బడ్జెట్|ఎన్నిక|ఆసుపత్ర|తాగునీ|పరీక్షల|రైతుల|విద్యుత్|ప్రభుత్వ|budget|election|drinking water|hospital",
    "సన్మాన|జన్మదిన|శుభాకాంక్ష|వార్షికోత్సవ|birthday|felicitation",
    "విజేత|స్వర్ణం|ప్రపంచకప్|చాంపియన్|championship|world cup",
    "ప్రమాదం|మృతి|గాయాలు|పేలుడు|accident|explosion",
]
EXAMPLES = [
    (10, "రాష్ట్రవ్యాప్తంగా తుఫాను హెచ్చరిక"), (9, "వరద ప్రాంతాలను ఖాళీ చేయాలని సూచన"),
    (8, "తీర ప్రాంతంలో రెడ్ అలర్ట్"), (8, "ఉత్తరాదిలో భూకంపం"),
    (10, "భూకంపంలో పలువురికి గాయాలు"), (9, "వరదలతో తాగునీటి సరఫరాకు అంతరాయం"),
    (9, "రాష్ట్రవ్యాప్తంగా పరీక్షల రద్దు"), (8, "ప్రభుత్వ బడ్జెట్‌కు ఆమోదం"),
    (7, "రైతుల రుణాలపై తీర్పు"), (6, "వంతెన మూసివేత"),
    (7, "జిల్లావ్యాప్తంగా బస్సులు రద్దు"), (6, "దేశవ్యాప్తంగా సర్వే"),
    (8, "రాష్ట్రవ్యాప్తంగా విద్యుత్ అంతరాయం"), (6, "రైతుల సమస్యలపై చర్చ"),
    (5, "ఆసుపత్రిలో కొత్త సేవలు"), (4, "కొత్త బస్సు ప్రారంభం"),
    (4, "నగరంలో పుస్తక ప్రదర్శన"), (4, "గ్రామంలో పారిశుద్ధ్య పనులు"),
    (2, "కవికి సన్మానం"), (2, "జన్మదిన వేడుకలు"), (3, "ప్రభుత్వ పాఠశాల వార్షికోత్సవం"),
    (3, "విజేతకు శుభాకాంక్షలు"), (7, "ప్రపంచకప్ గెలిచిన భారత జట్టు"),
    (6, "క్రీడల్లో స్వర్ణం"), (7, "కర్మాగారంలో పేలుడు"), (6, "రోడ్డు ప్రమాదం"),
    (8, "ప్రమాదం నేపథ్యంలో రహదారి మూసివేత"), (8, "ఆసుపత్రిలో అగ్ని ప్రమాదం"),
]
if __name__ == "__main__":
    x = [[int(bool(re.search(p, text))) for p in PATTERNS] for _, text in EXAMPLES]
    model = Ridge(alpha=0.5).fit(x, [score for score, _ in EXAMPLES])
    data = dict(intercept=round(float(model.intercept_), 6),
                features=[dict(pattern=p, weight=round(float(w), 6)) for p, w in zip(PATTERNS, model.coef_)])
    Path(__file__).with_name("priority.json").write_text(
        json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
