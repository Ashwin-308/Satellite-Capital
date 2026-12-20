import { Link } from 'react-router-dom';

const steps = [
  {
    number: '01',
    title: 'Share your farm',
    text: 'Sign up with your mobile number, give consent and mark your plot on the map.',
  },
  {
    number: '02',
    title: 'Build the evidence',
    text: 'Your crop history and monthly cash flow are converted into a clear farm score.',
  },
  {
    number: '03',
    title: 'Receive a loan offer',
    text: 'Get a risk band, plain reasons and an offer timed around your harvest.',
  },
];

const audiences = [
  {
    eyebrow: 'For farmers',
    title: 'A loan decision that sees the farm, not just the paperwork.',
    text: 'Apply from your phone with no collateral. Understand why your application was scored and what to do next.',
    link: 'Start an application',
  },
  {
    eyebrow: 'For lenders',
    title: 'Move from fragmented evidence to a clearer credit view.',
    text: 'Review farm-level evidence, approve or reject applications, and route uncertain cases for a field check.',
    link: 'Lender access',
  },
  {
    eyebrow: 'For field teams',
    title: 'Take the right checks to the right plot.',
    text: 'See assigned field tasks, confirm the farm in person and return a verified result to the lender.',
    link: 'Field team access',
  },
];

function FarmVisual() {
  return (
    <div className="landing-visual" aria-label="Illustration of crop health evidence from satellite imagery">
      <svg viewBox="0 0 720 560" role="img" aria-hidden="true">
        <defs>
          <linearGradient id="land" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#8fbf75" />
            <stop offset=".55" stopColor="#3d7651" />
            <stop offset="1" stopColor="#1a4838" />
          </linearGradient>
          <linearGradient id="field" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#d8b55c" />
            <stop offset="1" stopColor="#769e45" />
          </linearGradient>
          <filter id="shadow" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="16" stdDeviation="14" floodOpacity=".25" />
          </filter>
        </defs>
        <rect width="720" height="560" rx="32" fill="#0b3b32" />
        <g opacity=".12" fill="none" stroke="#bfe4cb" strokeWidth="1">
          {[80, 160, 240, 320, 400, 480, 560, 640].map((x) => <line key={`v${x}`} x1={x} y1="0" x2={x} y2="560" />)}
          {[80, 160, 240, 320, 400, 480].map((y) => <line key={`h${y}`} x1="0" y1={y} x2="720" y2={y} />)}
        </g>
        <path d="M-20 188C99 148 135 247 251 192S435 110 522 172 674 241 751 198V590H-20Z" fill="url(#land)" />
        <path d="M-20 365C91 292 199 382 296 329S459 267 552 323 675 371 751 324V590H-20Z" fill="#214f40" opacity=".72" />
        <path d="M115 195 313 111 511 194 380 320 176 329Z" fill="url(#field)" stroke="#ecf7e8" strokeWidth="3" filter="url(#shadow)" />
        <path d="M127 208 309 131 492 202 374 300 187 308Z" fill="none" stroke="#f5e6a5" strokeWidth="2" strokeDasharray="10 8" opacity=".8" />
        <g fill="none" stroke="#f4d66f" strokeWidth="3" opacity=".8">
          <path d="M168 197 355 266" />
          <path d="M202 181 392 249" />
          <path d="M237 163 427 232" />
          <path d="M274 147 463 216" />
          <path d="M310 130 499 199" />
        </g>
        <g filter="url(#shadow)">
          <circle cx="365" cy="229" r="23" fill="#f4bf43" />
          <circle cx="365" cy="229" r="10" fill="#fff" />
        </g>
        <g fill="#dff3e2">
          <circle cx="128" cy="88" r="4" />
          <circle cx="586" cy="91" r="3" />
          <circle cx="628" cy="435" r="4" />
          <circle cx="90" cy="441" r="3" />
        </g>
      </svg>
      <div className="visual-chip visual-chip-score">
        <span>Farm score</span>
        <strong>82</strong>
        <small>Low risk</small>
      </div>
      <div className="visual-chip visual-chip-health">
        <span className="health-dot" />
        <div><strong>Crop health</strong><small>Strong over 3 seasons</small></div>
      </div>
    </div>
  );
}

export default function Landing() {
  return (
    <div className="landing">
      <header className="landing-header">
        <Link className="landing-brand" to="/" aria-label="satcap-able home">
          <span>s</span> satcap-able
        </Link>
        <nav aria-label="Landing page">
          <a href="#how-it-works">How it works</a>
          <a href="#platform">Platform</a>
          <a href="#for-who">For whom</a>
        </nav>
        <Link className="landing-login" to="/login">Sign in <span aria-hidden="true">↗</span></Link>
      </header>

      <main>
        <section className="landing-hero">
          <div className="hero-copy">
            <p className="eyebrow"><span /> Evidence-first crop credit</p>
            <h1>When the farm is the evidence, <em>every farmer can be seen.</em></h1>
            <p className="hero-lede">
              satcap-able turns crop health, plot history and cash flow into a clear loan decision—
              helping small farmers access credit without traditional collateral.
            </p>
            <div className="hero-actions">
              <Link className="landing-primary" to="/login">Apply for a loan <span aria-hidden="true">→</span></Link>
              <a className="landing-secondary" href="#how-it-works">See how it works</a>
            </div>
            <div className="hero-proof">
              <div><strong>3 seasons</strong><span>of crop evidence</span></div>
              <div><strong>1 clear score</strong><span>with plain reasons</span></div>
              <div><strong>Field check</strong><span>when it matters</span></div>
            </div>
          </div>
          <FarmVisual />
        </section>

        <section className="landing-marquee" aria-label="Platform capabilities">
          <span>Satellite evidence</span><i />
          <span>Cash-flow scoring</span><i />
          <span>Plain-language decisions</span><i />
          <span>Human field checks</span>
        </section>

        <section className="landing-section" id="how-it-works">
          <div className="section-heading">
            <p className="eyebrow dark"><span /> From plot to offer</p>
            <h2>A clearer path to crop credit.</h2>
            <p>One connected journey gives farmers a fairer assessment and lenders a decision they can explain.</p>
          </div>
          <div className="steps">
            {steps.map((step) => (
              <article key={step.number}>
                <span>{step.number}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="landing-section platform-section" id="platform">
          <div className="platform-copy">
            <p className="eyebrow"><span /> One connected platform</p>
            <h2>Evidence for the farmer.<br />Confidence for the lender.</h2>
            <p>
              satcap-able combines farm-level satellite signals with income and existing loan payments,
              then puts the full picture into a simple, reviewable workflow.
            </p>
            <ul>
              <li><span>✓</span> Crop-health history across past seasons</li>
              <li><span>✓</span> Cash-flow capacity and risk band</li>
              <li><span>✓</span> Explainable reasons and harvest-timed offers</li>
              <li><span>✓</span> Field verification and a complete audit trail</li>
            </ul>
          </div>
          <div className="score-card">
            <div className="score-card-head">
              <div><span>Farm assessment</span><strong>North field · Wheat</strong></div>
              <span className="score-status">Ready to review</span>
            </div>
            <div className="score-main">
              <div className="score-ring"><strong>82</strong><span>/100</span></div>
              <div><span>Risk band</span><strong>A · Low risk</strong><small>Offer timed to harvest</small></div>
            </div>
            <div className="score-factors">
              <div><span>Crop health</span><strong>Strong</strong><i><b style={{ width: '86%' }} /></i></div>
              <div><span>Cash flow</span><strong>Healthy</strong><i><b style={{ width: '72%' }} /></i></div>
              <div><span>Season consistency</span><strong>High</strong><i><b style={{ width: '91%' }} /></i></div>
            </div>
          </div>
        </section>

        <section className="landing-section audience-section" id="for-who">
          <div className="section-heading">
            <p className="eyebrow dark"><span /> Built for the whole journey</p>
            <h2>Every role gets the right view.</h2>
          </div>
          <div className="audience-grid">
            {audiences.map((audience) => (
              <article key={audience.eyebrow}>
                <p>{audience.eyebrow}</p>
                <h3>{audience.title}</h3>
                <span>{audience.text}</span>
                <Link to="/login">{audience.link} <b aria-hidden="true">→</b></Link>
              </article>
            ))}
          </div>
        </section>

        <section className="landing-cta">
          <div>
            <p className="eyebrow"><span /> A more visible path to credit</p>
            <h2>Turn farm evidence into a loan decision.</h2>
          </div>
          <Link className="landing-primary light" to="/login">Get started <span aria-hidden="true">→</span></Link>
        </section>
      </main>

      <footer className="landing-footer">
        <Link className="landing-brand" to="/"><span>s</span> satcap-able</Link>
        <p>Crop loans assessed from farm evidence—not traditional collateral.</p>
        <span>Built for small farmers in India</span>
      </footer>
    </div>
  );
}
