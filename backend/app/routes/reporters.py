"""Reporter invite links, device-locked selfie registration, security alerts, and news submissions."""
import secrets
import socket
import time
from typing import Any

from fastapi import APIRouter, HTTPException, Query, Request
from fastapi.responses import HTMLResponse
from pydantic import BaseModel
from sqlalchemy import select

from app.config import settings
from app.db.database import Session
from app.db.tables import Reporter, ReporterLink, ReporterSubmission, SecurityAlert


def _lan_ip() -> str:
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("8.8.8.8", 80))
            return s.getsockname()[0]
    except Exception:
        return "127.0.0.1"


def _public_url() -> str:
    return settings.public_url.strip().rstrip("/")

router = APIRouter(tags=["reporters"])


class LinkRequest(BaseModel):
    email: str
    editionName: str = "NewsDesk"


class DecisionPayload(BaseModel):
    status: str  # approved | rejected


class SubmissionStatusPayload(BaseModel):
    status: str  # imported | rejected


class ReporterRegisterPayload(BaseModel):
    deviceId: str
    deviceInfo: str = ""
    name: str
    phone: str
    email: str = ""
    area: str = ""
    selfieData: str


class ReporterSubmitPayload(BaseModel):
    submissionId: str
    deviceId: str
    title: str = ""
    subtitle: str = ""
    body: str
    images: list[str] = []


def _now_ms() -> int:
    return int(time.time() * 1000)


@router.post("/api/reporters/link")
async def get_or_create_link(payload: LinkRequest) -> dict[str, Any]:
    clean_email = payload.email.strip().lower()
    if not clean_email:
        raise HTTPException(400, "Editor email is required")
    async with Session() as session:
        existing = (
            await session.execute(
                select(ReporterLink).where(ReporterLink.editor_email == clean_email, ReporterLink.active == True)  # noqa: E712
            )
        ).scalars().first()
        if existing:
            return {
                "token": existing.token,
                "editionName": existing.edition_name,
                "publicUrl": _public_url(),
                "lanIp": _lan_ip(),
                "port": settings.port,
            }
        token = secrets.token_urlsafe(12)
        session.add(
            ReporterLink(
                token=token,
                editor_email=clean_email,
                edition_name=payload.editionName[:160] or "NewsDesk",
                active=True,
                created_at=_now_ms(),
            )
        )
        await session.commit()
        return {
            "token": token,
            "editionName": payload.editionName,
            "publicUrl": _public_url(),
            "lanIp": _lan_ip(),
            "port": settings.port,
        }


@router.post("/api/reporters/link/regenerate")
async def regenerate_link(payload: LinkRequest) -> dict[str, Any]:
    clean_email = payload.email.strip().lower()
    if not clean_email:
        raise HTTPException(400, "Editor email is required")
    async with Session() as session:
        olds = (
            await session.execute(
                select(ReporterLink).where(ReporterLink.editor_email == clean_email, ReporterLink.active == True)  # noqa: E712
            )
        ).scalars().all()
        for old in olds:
            old.active = False
        token = secrets.token_urlsafe(12)
        session.add(
            ReporterLink(
                token=token,
                editor_email=clean_email,
                edition_name=payload.editionName[:160] or "NewsDesk",
                active=True,
                created_at=_now_ms(),
            )
        )
        await session.commit()
        return {
            "token": token,
            "editionName": payload.editionName,
            "publicUrl": _public_url(),
            "lanIp": _lan_ip(),
            "port": settings.port,
        }


@router.get("/api/reporters/overview")
async def get_reporters_overview(email: str = Query(..., min_length=1)) -> dict[str, Any]:
    clean_email = email.strip().lower()
    async with Session() as session:
        link = (
            await session.execute(
                select(ReporterLink).where(ReporterLink.editor_email == clean_email, ReporterLink.active == True)  # noqa: E712
            )
        ).scalars().first()
        if not link:
            return {"linkToken": None, "publicUrl": _public_url(), "lanIp": _lan_ip(), "port": settings.port, "reporters": [], "alerts": [], "submissions": []}

        reporters = (
            await session.execute(
                select(Reporter).where(Reporter.link_token == link.token).order_by(Reporter.created_at.desc())
            )
        ).scalars().all()
        alerts = (
            await session.execute(
                select(SecurityAlert)
                .where(SecurityAlert.link_token == link.token)
                .order_by(SecurityAlert.created_at.desc())
                .limit(30)
            )
        ).scalars().all()
        submissions = (
            await session.execute(
                select(ReporterSubmission)
                .where(ReporterSubmission.link_token == link.token)
                .order_by(ReporterSubmission.created_at.desc())
                .limit(50)
            )
        ).scalars().all()

        return {
            "linkToken": link.token,
            "publicUrl": _public_url(),
            "lanIp": _lan_ip(),
            "port": settings.port,
            "reporters": [
                {
                    "id": r.id,
                    "name": r.name,
                    "phone": r.phone,
                    "email": r.email,
                    "area": r.area,
                    "deviceId": r.device_id,
                    "deviceInfo": r.device_info,
                    "selfieData": r.selfie_data,
                    "status": r.status,
                    "createdAt": r.created_at,
                }
                for r in reporters
            ],
            "alerts": [
                {
                    "id": a.id,
                    "reporterName": a.reporter_name,
                    "reporterPhone": a.reporter_phone,
                    "deviceInfo": a.device_info,
                    "message": a.message,
                    "seen": a.seen,
                    "createdAt": a.created_at,
                }
                for a in alerts
            ],
            "submissions": [
                {
                    "id": s.id,
                    "reporterId": s.reporter_id,
                    "reporterName": s.reporter_name,
                    "reporterArea": s.reporter_area,
                    "title": s.title,
                    "subtitle": s.subtitle,
                    "body": s.body,
                    "images": s.images,
                    "status": s.status,
                    "createdAt": s.created_at,
                }
                for s in submissions
            ],
        }


@router.post("/api/reporters/{reporter_id}/decision")
async def decide_reporter(reporter_id: str, payload: DecisionPayload) -> dict[str, Any]:
    if payload.status not in ("approved", "rejected"):
        raise HTTPException(400, "Invalid status")
    async with Session() as session:
        reporter = await session.get(Reporter, reporter_id)
        if not reporter:
            raise HTTPException(404, "Reporter not found")
        reporter.status = payload.status
        await session.commit()
        return {"ok": True, "status": reporter.status}


@router.post("/api/reporters/alerts/{alert_id}/ack")
async def acknowledge_alert(alert_id: int) -> dict[str, bool]:
    async with Session() as session:
        alert = await session.get(SecurityAlert, alert_id)
        if alert:
            alert.seen = True
            await session.commit()
    return {"ok": True}


@router.post("/api/reporters/submissions/{sub_id}/status")
async def update_submission_status(sub_id: str, payload: SubmissionStatusPayload) -> dict[str, bool]:
    if payload.status not in ("imported", "rejected", "pending"):
        raise HTTPException(400, "Invalid submission status")
    async with Session() as session:
        sub = await session.get(ReporterSubmission, sub_id)
        if not sub:
            raise HTTPException(404, "Submission not found")
        sub.status = payload.status
        await session.commit()
    return {"ok": True}


# ---------------- Public Mobile Reporter Portal ----------------

@router.get("/api/portal/{token}/status")
async def portal_status(
    token: str,
    request: Request,
    device_id: str = Query(..., min_length=4),
) -> dict[str, Any]:
    async with Session() as session:
        link = await session.get(ReporterLink, token)
        if not link or not link.active:
            raise HTTPException(404, "This reporter invite link is invalid or disabled.")

        reporter = (
            await session.execute(
                select(Reporter).where(Reporter.link_token == token, Reporter.device_id == device_id)
            )
        ).scalars().first()

        if reporter:
            return {
                "editionName": link.edition_name,
                "status": reporter.status,
                "reporter": {
                    "id": reporter.id,
                    "name": reporter.name,
                    "area": reporter.area,
                },
            }

        # Check if any reporter was already approved on a DIFFERENT device for this link
        existing_others = (
            await session.execute(select(Reporter).where(Reporter.link_token == token))
        ).scalars().all()
        if existing_others:
            ua = (request.headers.get("user-agent") or "Unknown Device")[:220]
            recent_dup = (
                await session.execute(
                    select(SecurityAlert).where(
                        SecurityAlert.link_token == token,
                        SecurityAlert.device_id == device_id,
                    )
                )
            ).scalars().first()
            if not recent_dup:
                session.add(
                    SecurityAlert(
                        link_token=token,
                        editor_email=link.editor_email,
                        device_id=device_id[:120],
                        device_info=ua,
                        message=f"Link opened on a new/unregistered device ({ua[:80]}). Re-registration & selfie required.",
                        seen=False,
                        created_at=_now_ms(),
                    )
                )
                await session.commit()

        return {"editionName": link.edition_name, "status": "unregistered"}


@router.post("/api/portal/{token}/register")
async def portal_register(token: str, payload: ReporterRegisterPayload, request: Request) -> dict[str, Any]:
    if not payload.selfieData.startswith("data:image/"):
        raise HTTPException(400, "Mandatory live selfie is required.")
    if not payload.name.strip() or not payload.phone.strip():
        raise HTTPException(400, "Name and phone number are required.")

    async with Session() as session:
        link = await session.get(ReporterLink, token)
        if not link or not link.active:
            raise HTTPException(404, "Invite link is invalid or disabled.")

        ua = (payload.deviceInfo or request.headers.get("user-agent") or "Mobile Browser")[:280]
        # Check if same phone was used from a different device -> create security alert
        same_phone = (
            await session.execute(
                select(Reporter).where(Reporter.link_token == token, Reporter.phone == payload.phone.strip())
            )
        ).scalars().first()
        if same_phone and same_phone.device_id != payload.deviceId:
            session.add(
                SecurityAlert(
                    link_token=token,
                    editor_email=link.editor_email,
                    reporter_name=payload.name.strip()[:120],
                    reporter_phone=payload.phone.strip()[:40],
                    device_id=payload.deviceId[:120],
                    device_info=ua,
                    message=f"Phone {payload.phone.strip()} attempted registration from a different mobile device.",
                    seen=False,
                    created_at=_now_ms(),
                )
            )

        existing_device = (
            await session.execute(
                select(Reporter).where(Reporter.link_token == token, Reporter.device_id == payload.deviceId)
            )
        ).scalars().first()
        if existing_device:
            existing_device.name = payload.name.strip()[:120]
            existing_device.phone = payload.phone.strip()[:40]
            existing_device.email = payload.email.strip()[:160]
            existing_device.area = payload.area.strip()[:120]
            existing_device.selfie_data = payload.selfieData
            existing_device.device_info = ua
            existing_device.status = "pending"
            await session.commit()
            return {"status": "pending", "reporterId": existing_device.id}

        rid = f"rep_{secrets.token_hex(8)}"
        session.add(
            Reporter(
                id=rid,
                link_token=token,
                name=payload.name.strip()[:120],
                phone=payload.phone.strip()[:40],
                email=payload.email.strip()[:160],
                area=payload.area.strip()[:120],
                device_id=payload.deviceId[:120],
                device_info=ua,
                selfie_data=payload.selfieData,
                status="pending",
                created_at=_now_ms(),
            )
        )
        await session.commit()
        return {"status": "pending", "reporterId": rid}


@router.post("/api/portal/{token}/submit")
async def portal_submit(token: str, payload: ReporterSubmitPayload, request: Request) -> dict[str, Any]:
    if not payload.body.strip():
        raise HTTPException(400, "News story body is required.")
    if len(payload.images) > 5:
        raise HTTPException(400, "Maximum 5 images allowed per story.")

    async with Session() as session:
        link = await session.get(ReporterLink, token)
        if not link or not link.active:
            raise HTTPException(404, "Invite link is invalid.")

        reporter = (
            await session.execute(
                select(Reporter).where(Reporter.link_token == token, Reporter.device_id == payload.deviceId)
            )
        ).scalars().first()
        if not reporter:
            ua = (request.headers.get("user-agent") or "Unknown")[:220]
            session.add(
                SecurityAlert(
                    link_token=token,
                    editor_email=link.editor_email,
                    device_id=payload.deviceId[:120],
                    device_info=ua,
                    message="Blocked submission attempt from an unregistered device.",
                    seen=False,
                    created_at=_now_ms(),
                )
            )
            await session.commit()
            raise HTTPException(403, "Device not registered. Please register with a live selfie first.")

        if reporter.status != "approved":
            raise HTTPException(403, f"Reporter access is {reporter.status}. Waiting for editor approval.")

        # Idempotent duplicate check
        existing = await session.get(ReporterSubmission, payload.submissionId)
        if existing:
            return {"ok": True, "id": existing.id, "duplicate": True}

        clean_imgs = [img for img in payload.images[:5] if isinstance(img, str) and img.startswith("data:image/")]
        session.add(
            ReporterSubmission(
                id=payload.submissionId[:80],
                link_token=token,
                reporter_id=reporter.id,
                reporter_name=reporter.name,
                reporter_area=reporter.area,
                title=payload.title.strip()[:500],
                subtitle=payload.subtitle.strip()[:500],
                body=payload.body.strip(),
                images=clean_imgs,
                status="pending",
                created_at=_now_ms(),
            )
        )
        await session.commit()
        return {"ok": True, "id": payload.submissionId}


@router.get("/submit/{token}", response_class=HTMLResponse)
async def serve_reporter_portal(token: str) -> HTMLResponse:
    html = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>NewsDesk · Field Reporter Portal</title>
<style>
  *{{box-sizing:border-box}}
  body{{margin:0;font-family:system-ui,-apple-system,sans-serif;background:#f1f5f9;color:#0f172a;padding:16px}}
  .card{{max-width:520px;margin:0 auto;background:#fff;border-radius:16px;padding:22px;box-shadow:0 8px 28px rgba(15,23,42,.08);border:1px solid #e2e8f0}}
  h1{{margin:0 0 4px;font-size:20px;color:#1e3a8a}}
  .sub{{margin:0 0 18px;font-size:13px;color:#64748b}}
  label{{display:block;font-size:13px;font-weight:700;margin:12px 0 5px;color:#334155}}
  input,textarea{{width:100%;padding:10px 12px;border:1px solid #cbd5e1;border-radius:10px;font:inherit;font-size:14px}}
  textarea{{min-height:140px;resize:vertical}}
  .btn{{width:100%;margin-top:16px;padding:12px;border:0;border-radius:10px;background:#1d4ed8;color:#fff;font-weight:700;font-size:15px;cursor:pointer}}
  .btn:disabled{{opacity:.55;cursor:not-allowed}}
  .btn-sec{{background:#e2e8f0;color:#1e293b;margin-top:8px}}
  .selfie-box{{display:flex;align-items:center;gap:12px;padding:10px;border:1px dashed #94a3b8;border-radius:10px;background:#f8fafc}}
  .selfie-preview{{width:64px;height:64px;border-radius:50%;object-fit:cover;border:2px solid #2563eb;display:none}}
  .thumbs{{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}}
  .thumbs img{{width:64px;height:64px;object-fit:cover;border-radius:8px;border:1px solid #cbd5e1}}
  .badge{{display:inline-block;padding:6px 12px;border-radius:999px;font-size:12px;font-weight:700;margin-bottom:12px}}
  .pending{{background:#fef3c7;color:#92400e}}
  .rejected{{background:#fee2e2;color:#991b1b}}
  .approved{{background:#dcfce7;color:#166534}}
  .msg{{margin-top:12px;font-size:13px;font-weight:600}}
  [hidden]{{display:none!important}}
</style>
</head>
<body>
<div class="card">
  <h1 id="edTitle">NewsDesk Reporter Portal</h1>
  <p class="sub">Secure device-verified news submission</p>

  <div id="viewLoading">Checking device security…</div>

  <form id="viewRegister" hidden>
    <div class="badge pending">🔒 First-time / New Device Verification</div>
    <label>Full Name *</label><input id="rName" required placeholder="e.g. Ramesh Babu">
    <label>Phone Number *</label><input id="rPhone" type="tel" required placeholder="e.g. 9876543210">
    <label>Email</label><input id="rEmail" type="email" placeholder="reporter@example.com">
    <label>Area / Mandal / District *</label><input id="rArea" required placeholder="e.g. Guntur">
    <label>Mandatory Live Selfie *</label>
    <div class="selfie-box">
      <img id="selfiePrev" class="selfie-preview" alt="Selfie">
      <div>
        <input id="rSelfie" type="file" accept="image/*" capture="user" required>
        <small style="display:block;color:#64748b;margin-top:4px">Take a live selfie for Chief Editor approval</small>
      </div>
    </div>
    <button class="btn" type="submit" id="rBtn">Register & Request Approval</button>
    <div id="rMsg" class="msg"></div>
  </form>

  <div id="viewPending" hidden>
    <div class="badge pending">⏳ Waiting for Chief Editor Approval</div>
    <p>Your registration & selfie have been sent to the Chief Editor. Once approved, you can submit news from this mobile.</p>
    <button class="btn btn-sec" type="button" onclick="checkStatus()">↻ Refresh Status</button>
  </div>

  <div id="viewRejected" hidden>
    <div class="badge rejected">🚫 Access Rejected / Blocked</div>
    <p>Your access for this reporter link was rejected by the Chief Editor.</p>
  </div>

  <form id="viewSubmit" hidden>
    <div class="badge approved" id="repBadge">✓ Approved Reporter</div>
    <label>Headline (Title)</label><input id="sTitle" placeholder="వార్త శీర్షిక / Headline">
    <label>Subtitle (Deck)</label><input id="sSub" placeholder="ఉప శీర్షిక / Subtitle (optional)">
    <label>News Content *</label><textarea id="sBody" required placeholder="పూర్తి వార్త ఇక్కడ రాయండి లేదా పేస్ట్ చేయండి..."></textarea>
    <label>Attach News Photos (Max 5)</label>
    <input id="sImgs" type="file" accept="image/*" multiple>
    <div id="imgThumbs" class="thumbs"></div>
    <button class="btn" type="submit" id="sBtn">Submit News to Desk</button>
    <div id="sMsg" class="msg"></div>
  </form>
</div>
<script>
const TOKEN = {token!r};
const DEV_KEY = 'newsdesk_reporter_device_id';
let deviceId = localStorage.getItem(DEV_KEY);
if (!deviceId) {{
  deviceId = 'dev_' + (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now());
  localStorage.setItem(DEV_KEY, deviceId);
}}
let selfieData = '';
let storyImages = [];
let pendingSubId = 'sub_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);

function compressImage(file, maxW, quality) {{
  return new Promise((resolve, reject) => {{
    const r = new FileReader();
    r.onload = () => {{
      const img = new Image();
      img.onload = () => {{
        const scale = Math.min(1, maxW / Math.max(1, img.width));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * scale));
        c.height = Math.max(1, Math.round(img.height * scale));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', quality));
      }};
      img.onerror = reject;
      img.src = r.result;
    }};
    r.onerror = reject;
    r.readAsDataURL(file);
  }});
}}

document.getElementById('rSelfie').addEventListener('change', async (e) => {{
  const f = e.target.files[0];
  if (!f) return;
  selfieData = await compressImage(f, 640, 0.8);
  const p = document.getElementById('selfiePrev');
  p.src = selfieData;
  p.style.display = 'block';
}});

document.getElementById('sImgs').addEventListener('change', async (e) => {{
  const files = Array.from(e.target.files || []).slice(0, 5);
  storyImages = [];
  const thumbs = document.getElementById('imgThumbs');
  thumbs.innerHTML = '';
  for (const f of files) {{
    const dataUrl = await compressImage(f, 1600, 0.85);
    storyImages.push(dataUrl);
    const img = document.createElement('img');
    img.src = dataUrl;
    thumbs.appendChild(img);
  }}
}});

function show(id) {{
  ['viewLoading','viewRegister','viewPending','viewRejected','viewSubmit'].forEach(v => {{
    document.getElementById(v).hidden = v !== id;
  }});
}}

async function checkStatus() {{
  try {{
    const res = await fetch('/api/portal/' + encodeURIComponent(TOKEN) + '/status?device_id=' + encodeURIComponent(deviceId));
    if (!res.ok) throw new Error('Invalid link');
    const data = await res.json();
    document.getElementById('edTitle').textContent = (data.editionName || 'NewsDesk') + ' · Reporter Portal';
    if (data.status === 'approved') {{
      document.getElementById('repBadge').textContent = '✓ ' + data.reporter.name + (data.reporter.area ? ' · ' + data.reporter.area : '');
      show('viewSubmit');
    }} else if (data.status === 'pending') {{
      show('viewPending');
    }} else if (data.status === 'rejected') {{
      show('viewRejected');
    }} else {{
      show('viewRegister');
    }}
  }} catch (err) {{
    document.getElementById('viewLoading').textContent = 'Invalid or expired reporter link.';
  }}
}}

document.getElementById('viewRegister').addEventListener('submit', async (e) => {{
  e.preventDefault();
  if (!selfieData) {{ alert('Please take a live selfie.'); return; }}
  const btn = document.getElementById('rBtn');
  btn.disabled = true;
  try {{
    const res = await fetch('/api/portal/' + encodeURIComponent(TOKEN) + '/register', {{
      method: 'POST',
      headers: {{'Content-Type':'application/json'}},
      body: JSON.stringify({{
        deviceId,
        deviceInfo: navigator.userAgent,
        name: document.getElementById('rName').value,
        phone: document.getElementById('rPhone').value,
        email: document.getElementById('rEmail').value,
        area: document.getElementById('rArea').value,
        selfieData
      }})
    }});
    if (!res.ok) throw new Error((await res.json()).detail || 'Registration failed');
    show('viewPending');
  }} catch (err) {{
    document.getElementById('rMsg').textContent = err.message;
  }} finally {{
    btn.disabled = false;
  }}
}});

document.getElementById('viewSubmit').addEventListener('submit', async (e) => {{
  e.preventDefault();
  const btn = document.getElementById('sBtn');
  const msg = document.getElementById('sMsg');
  btn.disabled = true;
  msg.textContent = 'Sending news…';
  try {{
    const res = await fetch('/api/portal/' + encodeURIComponent(TOKEN) + '/submit', {{
      method: 'POST',
      headers: {{'Content-Type':'application/json'}},
      body: JSON.stringify({{
        submissionId: pendingSubId,
        deviceId,
        title: document.getElementById('sTitle').value,
        subtitle: document.getElementById('sSub').value,
        body: document.getElementById('sBody').value,
        images: storyImages
      }})
    }});
    if (!res.ok) throw new Error((await res.json()).detail || 'Failed to submit');
    msg.style.color = '#166534';
    msg.textContent = '✓ News sent to editor desk successfully!';
    document.getElementById('sTitle').value = '';
    document.getElementById('sSub').value = '';
    document.getElementById('sBody').value = '';
    document.getElementById('sImgs').value = '';
    document.getElementById('imgThumbs').innerHTML = '';
    storyImages = [];
    pendingSubId = 'sub_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
  }} catch (err) {{
    msg.style.color = '#991b1b';
    msg.textContent = err.message;
  }} finally {{
    btn.disabled = false;
  }}
}});

checkStatus();
</script>
</body>
</html>"""
    return HTMLResponse(html)
