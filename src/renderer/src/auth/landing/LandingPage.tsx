import { useState, useEffect, useRef } from 'react'
import { Icon } from '@/components/ui/Icon'
import { useAuth, DEFAULT_USER } from '../ts/authStore'
import './LandingPage.css'

export type LandingTab = 'home' | '3d-paper' | 'features' | 'engine' | 'typography'

export function LandingPage() {
  const [activeTab, setActiveTab] = useState<LandingTab>('home')
  const setAuthView = useAuth((s) => s.setAuthView)
  const login = useAuth((s) => s.login)

  // 3D Newspaper Page Flip State
  const [currentSpread, setCurrentSpread] = useState<number>(0) // 0: Pages 1-2, 1: Pages 3-4, 2: Pages 5-6
  const [isFlipping, setIsFlipping] = useState<boolean>(false)
  const [flipDirection, setFlipDirection] = useState<'next' | 'prev'>('next')
  const [autoFlip, setAutoFlip] = useState<boolean>(false)
  const autoFlipRef = useRef<number | null>(null)

  // Quick Demo Access
  const handleDemoAccess = async () => {
    await login({
      email: DEFAULT_USER.email,
      password: 'demoPassword2027',
      rememberMe: true
    })
  }

  // Handle Page Turn with 3D Flip
  const handleTurnNext = () => {
    if (isFlipping) return
    if (currentSpread >= 2) {
      setCurrentSpread(0)
    } else {
      setFlipDirection('next')
      setIsFlipping(true)
      setTimeout(() => {
        setCurrentSpread((s) => (s < 2 ? s + 1 : 0))
        setIsFlipping(false)
      }, 500)
    }
  }

  const handleTurnPrev = () => {
    if (isFlipping) return
    setFlipDirection('prev')
    setIsFlipping(true)
    setTimeout(() => {
      setCurrentSpread((s) => (s > 0 ? s - 1 : 2))
      setIsFlipping(false)
    }, 500)
  }

  // Auto flip effect
  useEffect(() => {
    if (!autoFlip) {
      if (autoFlipRef.current) clearInterval(autoFlipRef.current)
      return
    }
    autoFlipRef.current = window.setInterval(() => {
      handleTurnNext()
    }, 4500)
    return () => {
      if (autoFlipRef.current) clearInterval(autoFlipRef.current)
    }
  }, [autoFlip, currentSpread, isFlipping])

  // Spreads data for 3D Newspaper
  const spreads = [
    {
      left: {
        pageNo: '02',
        edition: 'STATE & CAPITAL HERALD',
        date: 'OCTOBER 2027 • MORNING ISSUE',
        masthead: 'ఆంధ్రప్రదేశ్ సమాచారం',
        kicker: 'DEVELOPMENT & INFRASTRUCTURE',
        headline: 'Amaravati Riverfront Freight Corridor Clears Final Ecological Clearance',
        bodyText:
          'VIJAYAWADA: The Capital Region Development Authority approved the ecological buffer zoning along the Krishna River. The multimodal transit network connects key industrial corridors while preserving three thousand hectares of wetland biodiversity reserves. Sustainable civil engineering guarantees zero flood inundation risk even during hundred-year discharge cycles.',
        calloutTitle: 'HIGHLIGHTS:',
        calloutDesc: '42 km green belt boulevard • 100% solar illuminated lanes • Fast freight rail access.',
        col2Text:
          'Municipal engineers confirmed modern underground drainage telemetry sensors have been installed across fifty-eight urban wards. Automated pumps report real-time drainage levels to central control rooms.'
      },
      right: {
        pageNo: '01',
        edition: 'NATIONAL BROADSHEET LEAD',
        date: 'THURSDAY, OCTOBER 28, 2027 • ₹5.00',
        masthead: 'ది న్యూస్‌డెస్క్',
        kicker: 'AI BROADSHEET BREAKTHROUGH',
        headline: 'Next-Gen Broadsheets: Automated Regional Newspaper Publishing Goes Live',
        bodyText:
          'HYDERABAD: The future of newspaper journalism arrives with automated algorithmic broadsheet pagination. Regional newsrooms eliminate tedious manual copy-fitting with syllable-aware zero-gap Telugu and English justification. Over forty percent reduction in overnight editorial production deadlines achieved.',
        photoCaption: 'Automated 8-column layout with circular shape masking and vector print typography.',
        col2Text:
          'Editors assemble complex multi-page editions with automated continuation jump lines, datelines, and 300+ DPI press-ready CMYK vector PDF export directly to web-offset printing machinery.'
      }
    },
    {
      left: {
        pageNo: '04',
        edition: 'MANDALAM & DISTRICT SPECIAL',
        date: 'GUNTUR DISTRICT EDITION • VOL. 18',
        masthead: 'మండలం దినపత్రిక',
        kicker: 'CIVIC PROGRESS REPORT',
        headline: 'Guntur: New Modern Flyover Opens to Alleviate Central Market Congestion',
        bodyText:
          'GUNTUR: Commuters celebrated the inauguration of the four-lane elevated corridor connecting the central vegetable market to the inner bypass highway. Built with high-tensile pre-stressed concrete girders, the flyover cuts peak travel time from forty-five minutes to just eight minutes.',
        calloutTitle: 'DISTRICT SCOOP:',
        calloutDesc: 'Dedicated cycle track • Smart traffic camera surveillance • 12 modern LED high-mast lights.',
        col2Text:
          'Regional grain market yards recorded historic chilly and cotton arrivals, with electronic payment disbursements reaching farmers directly into bank accounts within twenty-four hours.'
      },
      right: {
        pageNo: '03',
        edition: 'OPINION & EDITORIAL ESSAYS',
        date: 'THOUGHT LEADERSHIP TRIBUNE',
        masthead: 'సంపాదకీయం',
        kicker: 'JOURNALISM & DEMOCRACY',
        headline: 'Preserving the Soul of Broadsheets in an Algorithmic Generation',
        bodyText:
          'EDITORIAL: The physical newspaper remains a tactile monument of civic trust and editorial deliberation. While AI streamlines column fitting and typography balancing, the ethical mandate of journalism—truthful inquiry, investigative courage, and civic responsibility—remains essentially human.',
        photoCaption: 'Editorial woodblock engraving: The Linotype printing press tradition honored.',
        col2Text:
          'Balanced columns and elegant serif typography elevate the reading experience, inviting readers to engage with nuanced public debates beyond fleeting digital soundbites.'
      }
    },
    {
      left: {
        pageNo: '06',
        edition: 'SPORTS ARENA & ATHLETICS',
        date: 'EVENING SPORTS EXTRA',
        masthead: 'క్రీడా లోకం',
        kicker: 'CHAMPIONSHIP VICTORY',
        headline: 'Historic Triumph: India Clinches Trophy in Thrilling Last-Over Finish',
        bodyText:
          'MUMBAI: A breathless final over decided the championship as the middle-order stalwart defended twelve runs with pinpoint yorkers before a ecstatic home crowd of eighty-four thousand spectators. Fireworks illuminated the stadium sky as the captain hoisted the gleaming silver cup.',
        calloutTitle: 'MATCH METRICS:',
        calloutDesc: 'Score: 284/7 vs 278/9 • Player of the Match: 114* off 92 balls • 4 key catches.',
        col2Text:
          'National athletics selectors announced the 48-member squad for the upcoming Asian Games, highlighting fourteen promising young sprinters from regional rural academies.'
      },
      right: {
        pageNo: '05',
        edition: 'FINANCIAL & SENSEX MARKETS',
        date: 'BUSINESS & ECONOMY JOURNAL',
        masthead: 'వాణిజ్య ప్రపంచం',
        kicker: 'MARKET BENCHMARK RALLY',
        headline: 'Sensex Surges Past Fresh Milestone on Robust Foreign Investment Flows',
        bodyText:
          'MUMBAI: Blue-chip banking and renewable energy shares led the benchmark index to fresh record territories as institutional investors deployed over twenty-two thousand crore rupees. Manufacturing export order books expanded for the sixth consecutive month.',
        photoCaption: 'Stock exchange floor celebrates historic indices and manufacturing growth.',
        col2Text:
          'The central bank retained benchmark interest rates while projecting robust seven-point-two percent GDP growth driven by rural consumption and capital expenditure infrastructure.'
      }
    }
  ]

  const activeSpread = spreads[currentSpread] ?? spreads[0]!

  return (
    <div className="landing-wrap">
      {/* ----------------- Top Navigation Bar (Sign In / Register) ----------------- */}
      <header className="landing-navbar">
        <div className="landing-brand" onClick={() => setActiveTab('home')}>
          <div className="brand-icon-box">
            <Icon name="newspaper" size={20} />
          </div>
          <div className="brand-titles">
            <span className="brand-main-name">NewsDesk AI</span>
            <span className="brand-sub-badge">Broadsheet Studio</span>
          </div>
        </div>

        <nav className="landing-nav-links" aria-label="Landing Navigation">
          <button
            type="button"
            className={`landing-nav-link${activeTab === 'home' ? ' active' : ''}`}
            onClick={() => setActiveTab('home')}
          >
            Home
          </button>
          <button
            type="button"
            className={`landing-nav-link${activeTab === '3d-paper' ? ' active' : ''}`}
            onClick={() => setActiveTab('3d-paper')}
          >
            <span style={{ marginRight: 4 }}>🗞️</span> 3D Broadsheet
          </button>
          <button
            type="button"
            className={`landing-nav-link${activeTab === 'features' ? ' active' : ''}`}
            onClick={() => setActiveTab('features')}
          >
            Features
          </button>
          <button
            type="button"
            className={`landing-nav-link${activeTab === 'engine' ? ' active' : ''}`}
            onClick={() => setActiveTab('engine')}
          >
            AI Engine
          </button>
          <button
            type="button"
            className={`landing-nav-link${activeTab === 'typography' ? ' active' : ''}`}
            onClick={() => setActiveTab('typography')}
          >
            Typography
          </button>
        </nav>

        {/* Clear Sign In and Register options on top */}
        <div className="landing-auth-buttons">
          <button
            type="button"
            className="btn-nav-login"
            onClick={() => setAuthView('login')}
          >
            Sign In
          </button>
          <button
            type="button"
            className="btn-nav-register"
            onClick={() => setAuthView('register')}
          >
            <Icon name="spark" size={14} />
            <span>Register Free</span>
          </button>
        </div>
      </header>

      {/* ----------------- Main Landing Content ----------------- */}
      <main className="landing-main-view">
        {/* ================= PAGE 1: HOME ================= */}
        {activeTab === 'home' && (
          <div className="home-unified-flow">
            {/* 1. Hero Section */}
            <section className="hero-art-section">
              <div className="hero-content-wrap">
                <div className="hero-badge-pill">
                  <Icon name="spark" size={14} />
                  <span>THE ART OF REGIONAL NEWSPAPER PUBLISHING</span>
                </div>

                <h1 className="hero-grand-title">
                  Design Production-Ready <span className="highlight-ink">Broadsheets</span> with AI Precision.
                </h1>

                <p className="hero-lead-text">
                  Transform raw stories and images into authentic, multi-column print-ready newspapers automatically.
                  Featuring syllable-aware zero-gap Telugu and English justification, automated continuation jump lines,
                  and 300+ DPI press-ready PDF export.
                </p>

                <div className="hero-cta-group">
                  <button
                    type="button"
                    className="btn-hero-primary"
                    onClick={() => setAuthView('login')}
                  >
                    <span>Sign In to Studio</span>
                    <span>→</span>
                  </button>

                  <button
                    type="button"
                    className="btn-hero-flipper"
                    onClick={() => setActiveTab('3d-paper')}
                  >
                    <span>🗞️ Experience 3D Paper Flip</span>
                  </button>

                  <button
                    type="button"
                    className="btn-hero-demo"
                    onClick={handleDemoAccess}
                    title="Launch studio instantly with demo account"
                  >
                    <Icon name="spark" size={15} />
                    <span>Instant Studio Demo</span>
                  </button>
                </div>
              </div>

              {/* Tally-Style Metrics Ribbon Banner */}
              <div className="tally-stats-ribbon">
                <div className="tally-stat-card">
                  <span className="tally-stat-value">30+</span>
                  <span className="tally-stat-label">Ready Newspaper Templates</span>
                </div>
                <div className="tally-stat-divider" />
                <div className="tally-stat-card">
                  <span className="tally-stat-value">100%</span>
                  <span className="tally-stat-label">Syllable Zero-Gap Justify</span>
                </div>
                <div className="tally-stat-divider" />
                <div className="tally-stat-card">
                  <span className="tally-stat-value">300 DPI</span>
                  <span className="tally-stat-label">Press-Ready Vector PDF Export</span>
                </div>
                <div className="tally-stat-divider" />
                <div className="tally-stat-card">
                  <span className="tally-stat-value">0.05s</span>
                  <span className="tally-stat-label">Automated Column Balancing</span>
                </div>
                <div className="tally-stat-divider" />
                <div className="tally-stat-card">
                  <span className="tally-stat-value">10k+</span>
                  <span className="tally-stat-label">Editions Published</span>
                </div>
              </div>
            </section>

            {/* 2. THE 3D NEWSPAPER PAGE-TURNER SHOWCASE */}
            <section className="paper-3d-showcase-section" id="3d-newspaper-section">
              <div className="showcase-header-area">
                <div className="showcase-tagline">INTERACTIVE 3D BROADSHEET EXPERIENCE</div>
                <h2 className="showcase-main-heading">
                  Feel the Morning Paper. Turn Pages in Realistic 3D.
                </h2>
                <p className="showcase-subtext">
                  Experience the tactile elegance of authentic broadsheet newsprint. Watch pages curl and turn in real-time 3D perspective as you scroll or click.
                </p>
              </div>

              {/* Interactive Flipper Controls Bar */}
              <div className="flipper-controls-bar">
                <button
                  type="button"
                  className="flipper-btn-nav"
                  onClick={handleTurnPrev}
                  disabled={isFlipping}
                  title="Turn to Previous Page"
                >
                  ← వెనుక పేజీ (Previous)
                </button>

                <div className="flipper-spread-indicators">
                  <button
                    type="button"
                    className={`spread-pill ${currentSpread === 0 ? 'active' : ''}`}
                    onClick={() => setCurrentSpread(0)}
                  >
                    Pages 1 & 2 (Lead & State)
                  </button>
                  <button
                    type="button"
                    className={`spread-pill ${currentSpread === 1 ? 'active' : ''}`}
                    onClick={() => setCurrentSpread(1)}
                  >
                    Pages 3 & 4 (Mandalam & Op-Ed)
                  </button>
                  <button
                    type="button"
                    className={`spread-pill ${currentSpread === 2 ? 'active' : ''}`}
                    onClick={() => setCurrentSpread(2)}
                  >
                    Pages 5 & 6 (Sports & Business)
                  </button>
                </div>

                <button
                  type="button"
                  className="flipper-btn-nav primary"
                  onClick={handleTurnNext}
                  disabled={isFlipping}
                  title="Turn to Next Page"
                >
                  తరువాతి పేజీ (Next Page) →
                </button>

                <button
                  type="button"
                  className={`flipper-auto-btn ${autoFlip ? 'active' : ''}`}
                  onClick={() => setAutoFlip(!autoFlip)}
                  title="Toggle continuous auto-page turning"
                >
                  {autoFlip ? '⏸ Stop Auto-Flip' : '▶ Auto-Flip Paper'}
                </button>
              </div>

              {/* 3D Newspaper Double Spread Scene */}
              <div className="broadsheet-3d-viewport">
                <div className={`broadsheet-3d-desk ${isFlipping ? `flipping-${flipDirection}` : ''}`}>
                  {/* Newspaper Center Crease Shadow */}
                  <div className="newspaper-crease-spine" />

                  {/* LEFT PAGE (Spread Left) */}
                  <div className="newspaper-page-sheet sheet-left">
                    <div className="page-header-strip">
                      <span className="page-meta-ed">{activeSpread.left.edition}</span>
                      <span className="page-meta-num">PAGE {activeSpread.left.pageNo}</span>
                      <span className="page-meta-date">{activeSpread.left.date}</span>
                    </div>

                    <div className="page-masthead-box left-masthead">
                      <span className="masthead-telugu-name">{activeSpread.left.masthead}</span>
                    </div>

                    <div className="page-kicker-strip">{activeSpread.left.kicker}</div>
                    <h3 className="page-headline-lead">{activeSpread.left.headline}</h3>

                    <div className="page-two-col-layout">
                      <div className="page-col-text">
                        <p>{activeSpread.left.bodyText}</p>
                        <div className="page-callout-box">
                          <b>{activeSpread.left.calloutTitle}</b>
                          <span>{activeSpread.left.calloutDesc}</span>
                        </div>
                      </div>
                      <div className="page-col-text">
                        <p>{activeSpread.left.col2Text}</p>
                        <div className="page-jump-strip">
                          <span>సమగ్ర వార్త పేజీ 7 లో కొనసాగింపు ➔</span>
                        </div>
                      </div>
                    </div>

                    <div className="page-bottom-dateline">
                      <span>THE NEWSDESK PRESS • VERIFIED BROADSHEET FORMAT</span>
                    </div>
                  </div>

                  {/* RIGHT PAGE (Spread Right - flips in 3D) */}
                  <div className="newspaper-page-sheet sheet-right">
                    <div className="page-header-strip">
                      <span className="page-meta-num">PAGE {activeSpread.right.pageNo}</span>
                      <span className="page-meta-ed">{activeSpread.right.edition}</span>
                      <span className="page-meta-date">{activeSpread.right.date}</span>
                    </div>

                    <div className="page-masthead-box right-masthead">
                      <span className="masthead-lead-title">{activeSpread.right.masthead}</span>
                    </div>

                    <div className="page-kicker-strip">{activeSpread.right.kicker}</div>
                    <h3 className="page-headline-lead main-lead">{activeSpread.right.headline}</h3>

                    {/* Photo Mask Frame */}
                    <div className="page-lead-photo-frame">
                      <div className="photo-inner-canvas">
                        <div className="photo-sun-circle" />
                        <span className="photo-cutline-text">{activeSpread.right.photoCaption}</span>
                      </div>
                    </div>

                    <div className="page-two-col-layout">
                      <div className="page-col-text">
                        <p>{activeSpread.right.bodyText}</p>
                      </div>
                      <div className="page-col-text">
                        <p>{activeSpread.right.col2Text}</p>
                        <div className="page-bottom-stamp">
                          <span>✓ 100% ZERO-GAP TELUGU JUSTIFIED</span>
                        </div>
                      </div>
                    </div>

                    <div className="page-bottom-dateline">
                      <span>హైదరాబాద్ • విజయవాడ • విశాఖపట్నం • తిరుపతి ఎడిషన్లు</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Flipper Action Prompt */}
              <div className="flipper-action-prompt">
                <span className="flipper-hint">
                  💡 Tip: Click <b>"తరువాతి పేజీ (Next Page)"</b> above to turn pages in authentic 3D perspective!
                </span>
                <button
                  type="button"
                  className="btn-open-in-studio"
                  onClick={() => setAuthView('login')}
                >
                  Sign In to Open Studio →
                </button>
              </div>
            </section>

            {/* 3. Core Editorial Features Grid */}
            <section className="features-editorial-grid-section">
              <div className="section-header-compact">
                <span className="section-super-tag">WHY NEWSPAPER EDITORS LOVE US</span>
                <h2 className="section-compact-title">Engineered Exclusively for Daily Broadsheet Production</h2>
              </div>

              <div className="editorial-cards-3x2">
                <div className="ed-card">
                  <div className="ed-card-icon">⚡</div>
                  <h3>Automated Multi-Column Balancing</h3>
                  <p>
                    Stop spending hours manually nudging paragraphs. Our engine automatically splits stories across 4 to 8 columns and balances vertical gutters cleanly.
                  </p>
                </div>

                <div className="ed-card">
                  <div className="ed-card-icon">✍️</div>
                  <h3>Syllable-Aware Zero-Gap Justification</h3>
                  <p>
                    Calibrated specifically for Telugu and Indian regional scripts. Eliminates unsightly whitespace rivers without awkward character breaking.
                  </p>
                </div>

                <div className="ed-card">
                  <div className="ed-card-icon">🖼️</div>
                  <h3>Intelligent Shape Masking</h3>
                  <p>
                    Apply circles, arched cutouts, and custom polygon frames to photo blocks with automatic text wrapping around image contours.
                  </p>
                </div>

                <div className="ed-card">
                  <div className="ed-card-icon">📄</div>
                  <h3>Automated Story Continuation Lines</h3>
                  <p>
                    When a lead story extends onto Page 2 or Page 4, jump lines like <i>“Continued on Page 2 →”</i> and <i>“Continued from Page 1”</i> are synced automatically.
                  </p>
                </div>

                <div className="ed-card">
                  <div className="ed-card-icon">🖨️</div>
                  <h3>300+ DPI Vector PDF Press Export</h3>
                  <p>
                    Export press-ready PDFs with true CMYK color profiles, embedded vector fonts, crop marks, and zero pixelation on high-speed web offset presses.
                  </p>
                </div>

                <div className="ed-card">
                  <div className="ed-card-icon">📁</div>
                  <h3>Design & Template Management Hub</h3>
                  <p>
                    Organize your daily morning editions, evening specials, and district pullouts in one sleek dashboard with instant search and 3D preview toggles.
                  </p>
                </div>
              </div>
            </section>

            {/* 4. Bottom Grand Call-to-Action */}
            <section className="bottom-cta-banner">
              <div className="cta-inner-card">
                <div className="cta-brand-tag">NEWSROOM AGILITY • ZERO PRINT DELAY</div>
                <h2 className="cta-title">Ready to Publish Tomorrow’s Broadsheet Today?</h2>
                <p className="cta-desc">
                  Join hundreds of publications, independent journalists, and production teams creating beautiful newspapers in minutes.
                </p>
                <div className="cta-buttons">
                  <button
                    type="button"
                    className="btn-cta-white"
                    onClick={() => setAuthView('register')}
                  >
                    Create Free Account
                  </button>
                  <button
                    type="button"
                    className="btn-cta-outline"
                    onClick={() => setAuthView('login')}
                  >
                    Sign In to Studio
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ================= PAGE 2: 3D NEWSPAPER VIEWER (DEDICATED) ================= */}
        {activeTab === '3d-paper' && (
          <section className="landing-page-section dedicated-page-view">
            <div className="section-header-row">
              <div className="section-title-wrap">
                <div className="section-tag">AUTHENTIC 3D BROADSHEET VIEWER</div>
                <h2 className="section-main-heading">Flip Through the Daily Edition in 3D</h2>
                <p className="section-sub-desc">
                  Full dual-page spread reader with realistic perspective rotation and page curls.
                </p>
              </div>
              <button
                type="button"
                className="landing-back-home-btn"
                onClick={() => setActiveTab('home')}
              >
                ← Back to Home
              </button>
            </div>

            {/* Same 3D Scene in Full View */}
            <div className="flipper-controls-bar">
              <button type="button" className="flipper-btn-nav" onClick={handleTurnPrev} disabled={isFlipping}>
                ← Previous Page
              </button>
              <div className="flipper-spread-indicators">
                {spreads.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    className={`spread-pill ${currentSpread === i ? 'active' : ''}`}
                    onClick={() => setCurrentSpread(i)}
                  >
                    Spread {i + 1}
                  </button>
                ))}
              </div>
              <button type="button" className="flipper-btn-nav primary" onClick={handleTurnNext} disabled={isFlipping}>
                Next Page →
              </button>
            </div>

            <div className="broadsheet-3d-viewport full-height">
              <div className={`broadsheet-3d-desk ${isFlipping ? `flipping-${flipDirection}` : ''}`}>
                <div className="newspaper-crease-spine" />
                {/* Left Page */}
                <div className="newspaper-page-sheet sheet-left">
                  <div className="page-header-strip">
                    <span>{activeSpread.left.edition}</span>
                    <span>PAGE {activeSpread.left.pageNo}</span>
                  </div>
                  <div className="page-masthead-box left-masthead">
                    <span className="masthead-telugu-name">{activeSpread.left.masthead}</span>
                  </div>
                  <h3 className="page-headline-lead">{activeSpread.left.headline}</h3>
                  <div className="page-two-col-layout">
                    <div className="page-col-text"><p>{activeSpread.left.bodyText}</p></div>
                    <div className="page-col-text"><p>{activeSpread.left.col2Text}</p></div>
                  </div>
                </div>
                {/* Right Page */}
                <div className="newspaper-page-sheet sheet-right">
                  <div className="page-header-strip">
                    <span>PAGE {activeSpread.right.pageNo}</span>
                    <span>{activeSpread.right.edition}</span>
                  </div>
                  <div className="page-masthead-box right-masthead">
                    <span className="masthead-lead-title">{activeSpread.right.masthead}</span>
                  </div>
                  <h3 className="page-headline-lead main-lead">{activeSpread.right.headline}</h3>
                  <div className="page-two-col-layout">
                    <div className="page-col-text"><p>{activeSpread.right.bodyText}</p></div>
                    <div className="page-col-text"><p>{activeSpread.right.col2Text}</p></div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ================= PAGE 3: FEATURES ================= */}
        {activeTab === 'features' && (
          <section className="landing-page-section dedicated-page-view">
            <div className="section-header-row">
              <div className="section-title-wrap">
                <div className="section-tag">ENGINEERED FOR MODERN NEWSPAPERS</div>
                <h2 className="section-main-heading">Everything You Need to Publish Broadsheets & Tabloids</h2>
                <p className="section-sub-desc">
                  Built specifically for editors, journalists, and print production teams with powerful AI design automation.
                </p>
              </div>
              <button
                type="button"
                className="landing-back-home-btn"
                onClick={() => setActiveTab('home')}
              >
                ← Back to Home
              </button>
            </div>

            <div className="features-grid-4">
              <div className="feature-box">
                <div className="feature-icon-badge"><Icon name="spark" size={24} /></div>
                <h3 className="feature-title">Automated AI Layout</h3>
                <p className="feature-desc">
                  Balance 6 to 8 columns with datelines, headlines, pastel callout boxes, and lead stories automatically.
                </p>
              </div>
              <div className="feature-box">
                <div className="feature-icon-badge"><Icon name="alignJustify" size={24} /></div>
                <h3 className="feature-title">Zero-Gap Justification</h3>
                <p className="feature-desc">
                  Syllable-aware soft break algorithm ensures smooth, balanced newspaper justification without irregular word gaps.
                </p>
              </div>
              <div className="feature-box">
                <div className="feature-icon-badge"><Icon name="print" size={24} /></div>
                <h3 className="feature-title">300 DPI Vector PDF</h3>
                <p className="feature-desc">
                  Generate press-ready vector PDFs formatted for commercial web offset printing machinery with sharp typography.
                </p>
              </div>
              <div className="feature-box">
                <div className="feature-icon-badge"><Icon name="newspaper" size={24} /></div>
                <h3 className="feature-title">Intuitive Design Hub</h3>
                <p className="feature-desc">
                  Manage multiple editions, district pullouts, and templates in one place with instant search.
                </p>
              </div>
            </div>
          </section>
        )}

        {/* ================= PAGE 4: AI ENGINE ================= */}
        {activeTab === 'engine' && (
          <section className="landing-page-section dedicated-page-view">
            <div className="section-header-row">
              <div className="section-title-wrap">
                <div className="section-tag">THE INTELLIGENCE BEHIND THE BROADSHEET</div>
                <h2 className="section-main-heading">AI Page Composition Engine</h2>
                <p className="section-sub-desc">
                  How our algorithms transform raw copy into balanced print-ready newspaper editions in seconds.
                </p>
              </div>
              <button
                type="button"
                className="landing-back-home-btn"
                onClick={() => setActiveTab('home')}
              >
                ← Back to Home
              </button>
            </div>

            <div className="engine-steps-grid">
              <div className="engine-step-card">
                <span className="step-num">01</span>
                <h4>Editorial Ingestion & Headline Extraction</h4>
                <p>Analyzes your news text, generates punchy kickers, lead headlines, and editorial datelines.</p>
              </div>
              <div className="engine-step-card">
                <span className="step-num">02</span>
                <h4>Syllable Break & Justification Matrix</h4>
                <p>Calculates micro-spacing and soft breakpoints for regional scripts to prevent ragged whitespace.</p>
              </div>
              <div className="engine-step-card">
                <span className="step-num">03</span>
                <h4>Continuation Jump Line Synchronization</h4>
                <p>Flows overflowing story blocks onto subsequent pages with verified jump cross-references.</p>
              </div>
            </div>
          </section>
        )}

        {/* ================= PAGE 5: TYPOGRAPHY ================= */}
        {activeTab === 'typography' && (
          <section className="landing-page-section dedicated-page-view">
            <div className="section-header-row">
              <div className="section-title-wrap">
                <div className="section-tag">PRINT-READY TYPE DESIGN</div>
                <h2 className="section-main-heading">Regional & Broadsheet Font Library</h2>
                <p className="section-sub-desc">
                  Curated Unicode typography calibrated for authentic high-density broadsheet legibility.
                </p>
              </div>
              <button
                type="button"
                className="landing-back-home-btn"
                onClick={() => setActiveTab('home')}
              >
                ← Back to Home
              </button>
            </div>

            <div className="typography-specimen-grid">
              <div className="font-specimen-card">
                <span className="font-name-label">Ramabhadra</span>
                <div className="font-sample-headline" style={{ fontFamily: 'Ramabhadra, serif' }}>
                  రాష్ట్ర శాసనసభ చారిత్రాత్మక తీర్మానం
                </div>
                <p className="font-usage-note">Bold Headline Typography for Broadsheet Lead Stories</p>
              </div>
              <div className="font-specimen-card">
                <span className="font-name-label">Noto Serif Telugu</span>
                <div className="font-sample-headline" style={{ fontFamily: '"Noto Serif Telugu", serif', fontSize: 24 }}>
                  దినసరి వార్తా కథనాలు మరియు సంపాదకీయ పేజీలు
                </div>
                <p className="font-usage-note">Authentic Editorial Body Columns with Zero-Gap Justification</p>
              </div>
              <div className="font-specimen-card">
                <span className="font-name-label">Mandali</span>
                <div className="font-sample-headline" style={{ fontFamily: 'Mandali, sans-serif', fontSize: 24 }}>
                  ప్రజా సమస్యలు - సమగ్ర వార్తా విశ్లేషణ
                </div>
                <p className="font-usage-note">Kickers, Subtitles, and Dateline Banners</p>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* ----------------- Clean Footer ----------------- */}
      <footer className="landing-footer">
        <div className="footer-inner">
          <div className="footer-left">
            <div className="footer-brand">
              <Icon name="newspaper" size={16} />
              <span>NewsDesk AI Broadsheet Studio</span>
            </div>
            <p className="footer-subtext">
              The premier AI-driven broadsheet publishing platform for regional journalists and production teams.
            </p>
          </div>
          <div className="footer-right">
            <button type="button" className="footer-link" onClick={() => setActiveTab('3d-paper')}>
              3D Broadsheet Reader
            </button>
            <button type="button" className="footer-link" onClick={() => setAuthView('login')}>
              Sign In
            </button>
            <button type="button" className="footer-link" onClick={() => setAuthView('register')}>
              Register Free
            </button>
          </div>
        </div>
      </footer>
    </div>
  )
}
