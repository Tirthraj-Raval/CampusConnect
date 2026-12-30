/**
 * Starter templates for club About pages and event pages.
 *
 * Plain CSS in a <style> block (pages render in a sandboxed iframe where the
 * app's Tailwind classes do not exist). Every template is responsive and uses
 * tokens, so picking one gives a finished-looking page straight away.
 */

export type TemplateKind = 'about' | 'event';

export type StarterTemplate = {
  id: string;
  kind: TemplateKind;
  name: string;
  description: string;
  html: string;
};

const FONT = (family: string) =>
  `@import url('https://fonts.googleapis.com/css2?family=${family}&display=swap');`;

// ---------------------------------------------------------------- About pages

const aboutGradient = `<section class="club">
  <style>
    ${FONT('Poppins:wght@400;600;700')}
    .club { font-family: 'Poppins', system-ui, sans-serif; color: #1f2937; }
    .hero { display: flex; flex-wrap: wrap; align-items: center; gap: 20px; padding: 36px 28px; border-radius: 20px; color: #fff; background: linear-gradient(135deg, #059669, #0ea5e9); }
    .hero img { width: 84px; height: 84px; border-radius: 50%; object-fit: cover; border: 3px solid rgba(255,255,255,.7); background: #fff; }
    .hero h1 { margin: 0 0 6px; font-size: 30px; color: #fff; }
    .hero p { margin: 0; max-width: 560px; opacity: .92; }
    .club h2 { margin: 32px 0 12px; font-size: 22px; }
    .cards { display: grid; gap: 16px; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); }
    .card { padding: 18px; border-radius: 14px; background: #f0fdf4; border: 1px solid #bbf7d0; }
    .card h3 { margin: 0 0 6px; font-size: 17px; color: #047857; }
    .card p { margin: 0; font-size: 14px; color: #4b5563; }
  </style>
  <div class="hero">
    <img src="{{club.logo_url}}" alt="">
    <div>
      <h1>{{club.name}}</h1>
      <p>{{club.description}}</p>
    </div>
  </div>
  <h2>What we do</h2>
  <div class="cards">
    <div class="card"><h3>Workshops</h3><p>Hands-on sessions every month.</p></div>
    <div class="card"><h3>Projects</h3><p>Build real things in small teams.</p></div>
    <div class="card"><h3>Events</h3><p>Talks, hackathons and meetups.</p></div>
  </div>
  <h2>Meet the team</h2>
  {{club.members}}
</section>`;

const aboutMinimal = `<section class="club">
  <style>
    ${FONT('Inter:wght@400;600;800')}
    .club { font-family: 'Inter', system-ui, sans-serif; color: #111827; max-width: 760px; margin: 0 auto; }
    .head { display: flex; align-items: center; gap: 18px; padding-bottom: 24px; border-bottom: 1px solid #e5e7eb; }
    .head img { width: 72px; height: 72px; border-radius: 16px; object-fit: cover; }
    .head h1 { margin: 0; font-size: 28px; font-weight: 800; letter-spacing: -0.02em; }
    .head p { margin: 4px 0 0; color: #6b7280; }
    .club h2 { margin: 32px 0 10px; font-size: 13px; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; color: #6b7280; }
    .lead { font-size: 18px; line-height: 1.7; color: #374151; }
    .facts { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; }
    .fact { padding: 16px; border: 1px solid #e5e7eb; border-radius: 12px; }
    .fact strong { display: block; font-size: 24px; }
    .fact span { color: #6b7280; font-size: 14px; }
  </style>
  <div class="head">
    <img src="{{club.logo_url}}" alt="">
    <div>
      <h1>{{club.name}}</h1>
      <p>{{club.description}}</p>
    </div>
  </div>
  <h2>About us</h2>
  <p class="lead">Tell students who you are, what you care about and why they should join. Two or three sentences work best.</p>
  <h2>At a glance</h2>
  <div class="facts">
    <div class="fact"><strong>2019</strong><span>Founded</span></div>
    <div class="fact"><strong>120+</strong><span>Members</span></div>
    <div class="fact"><strong>15</strong><span>Events a year</span></div>
  </div>
  <h2>Committee</h2>
  {{club.members}}
</section>`;

const aboutDark = `<section class="club">
  <style>
    ${FONT('Space+Grotesk:wght@400;600;700')}
    .club { font-family: 'Space Grotesk', system-ui, sans-serif; color: #e5e7eb; background: #0b1220; border-radius: 20px; padding: 32px 24px; }
    .club h1 { margin: 0; font-size: 36px; line-height: 1.1; color: #fff; }
    .club h1 span { color: #34d399; }
    .tag { display: inline-block; margin-bottom: 14px; padding: 4px 12px; border-radius: 999px; border: 1px solid #334155; color: #94a3b8; font-size: 13px; }
    .intro { margin: 14px 0 0; max-width: 600px; color: #94a3b8; }
    .club h2 { margin: 36px 0 14px; color: #fff; font-size: 20px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 14px; }
    .item { padding: 18px; border-radius: 14px; background: #111a2e; border: 1px solid #1e293b; }
    .item h3 { margin: 0 0 6px; color: #34d399; font-size: 16px; }
    .item p { margin: 0; font-size: 14px; color: #94a3b8; }
    .club .cc-member strong { color: #fff; }
  </style>
  <span class="tag">Student club</span>
  <h1>{{club.name}}<span>.</span></h1>
  <p class="intro">{{club.description}}</p>
  <h2>What we work on</h2>
  <div class="grid">
    <div class="item"><h3>Build</h3><p>Weekly build nights where members ship side projects.</p></div>
    <div class="item"><h3>Learn</h3><p>Peer-led sessions on the tools the industry uses.</p></div>
    <div class="item"><h3>Compete</h3><p>Teams for national hackathons and contests.</p></div>
  </div>
  <h2>The people behind it</h2>
  {{club.members}}
</section>`;

const aboutCultural = `<section class="club">
  <style>
    ${FONT('Playfair+Display:wght@600;800&family=Lato:wght@400;700')}
    .club { font-family: 'Lato', system-ui, sans-serif; color: #3f2a1d; }
    .banner { padding: 40px 28px; border-radius: 22px; text-align: center; color: #fff; background: radial-gradient(circle at 20% 20%, #f59e0b, transparent 55%), linear-gradient(135deg, #be185d, #7c3aed); }
    .banner img { width: 80px; height: 80px; border-radius: 50%; object-fit: cover; border: 3px solid #fff; }
    .banner h1 { margin: 12px 0 6px; font-family: 'Playfair Display', serif; font-size: 34px; color: #fff; }
    .banner p { margin: 0 auto; max-width: 540px; opacity: .95; }
    .club h2 { margin: 34px 0 12px; font-family: 'Playfair Display', serif; font-size: 24px; text-align: center; color: #9d174d; }
    .pillars { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 14px; }
    .pillar { padding: 20px; border-radius: 16px; background: #fff7ed; text-align: center; }
    .pillar b { display: block; margin-bottom: 4px; color: #be185d; }
    .club .cc-member img { border: 3px solid #fbcfe8; }
  </style>
  <div class="banner">
    <img src="{{club.logo_url}}" alt="">
    <h1>{{club.name}}</h1>
    <p>{{club.description}}</p>
  </div>
  <h2>What we celebrate</h2>
  <div class="pillars">
    <div class="pillar"><b>Music</b>Jams, open mics and the annual concert.</div>
    <div class="pillar"><b>Dance</b>Classical to hip-hop, every style welcome.</div>
    <div class="pillar"><b>Theatre</b>Street plays and stage productions.</div>
  </div>
  <h2>Our team</h2>
  {{club.members}}
</section>`;

// ---------------------------------------------------------------- Event pages

const eventHackathon = `<section class="hack">
  <style>
    ${FONT('JetBrains+Mono:wght@400;700&family=Space+Grotesk:wght@500;700')}
    .hack { font-family: 'Space Grotesk', system-ui, sans-serif; color: #d1fae5; background: #030712; border-radius: 20px; padding: 36px 24px; overflow: hidden; }
    .hack .by { font-family: 'JetBrains Mono', monospace; color: #34d399; font-size: 13px; }
    .hack h1 { margin: 10px 0; font-size: 40px; line-height: 1.05; color: #fff; text-shadow: 0 0 24px rgba(52,211,153,.45); }
    .meta { display: flex; flex-wrap: wrap; gap: 10px; margin: 18px 0 26px; }
    .meta span { padding: 6px 14px; border: 1px solid #065f46; border-radius: 999px; font-family: 'JetBrains Mono', monospace; font-size: 13px; }
    .hack h2 { margin: 30px 0 12px; color: #fff; font-size: 20px; }
    .timeline { border-left: 2px solid #065f46; padding-left: 18px; }
    .timeline p { margin: 0 0 12px; }
    .timeline b { font-family: 'JetBrains Mono', monospace; color: #34d399; margin-right: 8px; }
    .prizes { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; }
    .prize { padding: 16px; border-radius: 14px; background: #052e22; text-align: center; }
    .prize strong { display: block; font-size: 24px; color: #fff; }
    .cta { display: inline-block; margin-top: 28px; padding: 12px 26px; border-radius: 10px; background: #34d399; color: #022c22; font-weight: 700; text-decoration: none; }
  </style>
  <div class="by">// {{club.name}} presents</div>
  <h1>{{event.title}}</h1>
  <p>{{event.description}}</p>
  <div class="meta"><span>{{event.date}}</span><span>{{event.venue}}</span><span>{{event.capacity}} hackers</span></div>
  <h2>Schedule</h2>
  <div class="timeline">
    <p><b>09:00</b>Check-in and team formation</p>
    <p><b>10:00</b>Hacking starts</p>
    <p><b>14:00</b>Mentor rounds</p>
    <p><b>18:00</b>Demos and judging</p>
  </div>
  <h2>Prizes</h2>
  <div class="prizes">
    <div class="prize"><strong>1st</strong>Prize to be announced</div>
    <div class="prize"><strong>2nd</strong>Prize to be announced</div>
    <div class="prize"><strong>3rd</strong>Prize to be announced</div>
  </div>
  <a class="cta" href="{{event.register_url}}">Register your team</a>
</section>`;

const eventWorkshop = `<section class="ws">
  <style>
    ${FONT('Nunito:wght@400;700;800')}
    .ws { font-family: 'Nunito', system-ui, sans-serif; color: #1e293b; }
    .top { padding: 30px 26px; border-radius: 20px; background: #eff6ff; border: 1px solid #bfdbfe; }
    .top small { color: #2563eb; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
    .top h1 { margin: 8px 0; font-size: 32px; font-weight: 800; color: #1e3a8a; }
    .info { display: flex; flex-wrap: wrap; gap: 18px; margin-top: 12px; color: #334155; }
    .ws h2 { margin: 28px 0 12px; font-size: 21px; color: #1e3a8a; }
    .steps { display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); counter-reset: step; }
    .step { position: relative; padding: 18px 18px 18px 56px; border-radius: 14px; background: #fff; border: 1px solid #e2e8f0; }
    .step::before { counter-increment: step; content: counter(step); position: absolute; left: 16px; top: 16px; width: 28px; height: 28px; border-radius: 50%; background: #2563eb; color: #fff; text-align: center; line-height: 28px; font-weight: 800; }
    .bring li { margin-bottom: 6px; }
    .cta { display: inline-block; margin-top: 18px; padding: 12px 26px; border-radius: 999px; background: #2563eb; color: #fff; font-weight: 700; text-decoration: none; }
  </style>
  <div class="top">
    <small>Workshop by {{club.name}}</small>
    <h1>{{event.title}}</h1>
    <p>{{event.description}}</p>
    <div class="info"><span>📅 {{event.date}}</span><span>📍 {{event.venue}}</span><span>👥 {{event.capacity}} seats</span></div>
  </div>
  <h2>What you will learn</h2>
  <div class="steps">
    <div class="step">The basics, explained from scratch.</div>
    <div class="step">A guided hands-on exercise.</div>
    <div class="step">Build your own small project.</div>
  </div>
  <h2>What to bring</h2>
  <ul class="bring">
    <li>A laptop with a charger</li>
    <li>Any required software installed beforehand</li>
    <li>Curiosity, no experience needed</li>
  </ul>
  <a class="cta" href="{{event.register_url}}">Save my seat</a>
</section>`;

const eventSeminar = `<section class="talk">
  <style>
    ${FONT('Merriweather:wght@400;700&family=Inter:wght@400;600')}
    .talk { font-family: 'Inter', system-ui, sans-serif; color: #1f2937; }
    .talk h1 { margin: 0 0 8px; font-family: 'Merriweather', serif; font-size: 32px; line-height: 1.25; }
    .talk .host { color: #6b7280; }
    .speaker { display: flex; flex-wrap: wrap; align-items: center; gap: 18px; margin: 26px 0; padding: 20px; border-radius: 16px; background: #faf5ff; border: 1px solid #e9d5ff; }
    .speaker .photo { width: 88px; height: 88px; border-radius: 50%; background: linear-gradient(135deg, #a855f7, #6366f1); }
    .speaker h3 { margin: 0; font-size: 18px; }
    .speaker p { margin: 2px 0 0; color: #6b7280; }
    .talk h2 { margin: 28px 0 10px; font-family: 'Merriweather', serif; font-size: 20px; }
    .details { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; }
    .details div { padding: 14px; border-radius: 12px; background: #f9fafb; }
    .details b { display: block; font-size: 12px; letter-spacing: .08em; text-transform: uppercase; color: #7c3aed; }
    .cta { display: inline-block; margin-top: 24px; padding: 12px 26px; border-radius: 10px; background: #7c3aed; color: #fff; font-weight: 600; text-decoration: none; }
  </style>
  <h1>{{event.title}}</h1>
  <p class="host">Hosted by {{club.name}}</p>
  <div class="speaker">
    <div class="photo"></div>
    <div>
      <h3>Speaker name</h3>
      <p>Role, organisation</p>
    </div>
  </div>
  <h2>About the talk</h2>
  <p>{{event.description}}</p>
  <h2>Details</h2>
  <div class="details">
    <div><b>Date</b>{{event.date}}</div>
    <div><b>Venue</b>{{event.venue}}</div>
    <div><b>Seats</b>{{event.capacity}}</div>
  </div>
  <a class="cta" href="{{event.register_url}}">RSVP</a>
</section>`;

const eventCompetition = `<section class="comp">
  <style>
    ${FONT('Oswald:wght@500;700&family=Inter:wght@400;600')}
    .comp { font-family: 'Inter', system-ui, sans-serif; color: #1c1917; }
    .hero { padding: 34px 26px; border-radius: 20px; color: #fff; background: linear-gradient(135deg, #b45309, #dc2626); }
    .hero h1 { margin: 0 0 8px; font-family: 'Oswald', sans-serif; font-size: 42px; letter-spacing: .02em; text-transform: uppercase; color: #fff; }
    .hero p { margin: 0; opacity: .92; }
    .chips { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 16px; }
    .chips span { padding: 6px 12px; border-radius: 8px; background: rgba(0,0,0,.25); font-size: 14px; }
    .comp h2 { margin: 28px 0 12px; font-family: 'Oswald', sans-serif; font-size: 24px; text-transform: uppercase; }
    .podium { display: flex; align-items: flex-end; justify-content: center; gap: 10px; }
    .podium div { flex: 1; max-width: 160px; padding: 14px 8px; border-radius: 12px 12px 0 0; text-align: center; color: #fff; font-weight: 600; }
    .p1 { height: 150px; background: #f59e0b; } .p2 { height: 115px; background: #9ca3af; } .p3 { height: 90px; background: #b45309; }
    .podium strong { display: block; font-family: 'Oswald', sans-serif; font-size: 28px; }
    .rules li { margin-bottom: 6px; }
    .cta { display: inline-block; margin-top: 20px; padding: 12px 28px; border-radius: 8px; background: #dc2626; color: #fff; font-weight: 700; text-decoration: none; text-transform: uppercase; }
  </style>
  <div class="hero">
    <h1>{{event.title}}</h1>
    <p>{{event.description}}</p>
    <div class="chips"><span>{{event.date}}</span><span>{{event.venue}}</span><span>By {{club.name}}</span></div>
  </div>
  <h2>Prizes</h2>
  <div class="podium">
    <div class="p2"><strong>2</strong>Prize</div>
    <div class="p1"><strong>1</strong>Prize</div>
    <div class="p3"><strong>3</strong>Prize</div>
  </div>
  <h2>Rules</h2>
  <ul class="rules">
    <li>Teams of up to 3 students.</li>
    <li>Bring your college ID.</li>
    <li>The judges' decision is final.</li>
  </ul>
  <a class="cta" href="{{event.register_url}}">Enter now</a>
</section>`;

const eventCultural = `<section class="fest">
  <style>
    ${FONT('Pacifico&family=Poppins:wght@400;600')}
    .fest { font-family: 'Poppins', system-ui, sans-serif; color: #fff; text-align: center; padding: 44px 24px; border-radius: 24px; background: radial-gradient(circle at 15% 20%, #fde047 0, transparent 35%), radial-gradient(circle at 85% 80%, #22d3ee 0, transparent 35%), linear-gradient(135deg, #db2777, #7c3aed); }
    .fest .by { opacity: .9; letter-spacing: .1em; text-transform: uppercase; font-size: 13px; }
    .fest h1 { margin: 10px 0; font-family: 'Pacifico', cursive; font-size: 46px; font-weight: 400; color: #fff; text-shadow: 0 4px 18px rgba(0,0,0,.25); }
    .fest p { max-width: 560px; margin: 0 auto 18px; }
    .when { display: inline-flex; flex-wrap: wrap; justify-content: center; gap: 10px; }
    .when span { padding: 8px 16px; border-radius: 999px; background: rgba(255,255,255,.2); }
    .acts { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 12px; margin: 28px 0; }
    .acts div { padding: 16px; border-radius: 16px; background: rgba(255,255,255,.15); font-weight: 600; }
    .cta { display: inline-block; padding: 14px 32px; border-radius: 999px; background: #fff; color: #9d174d; font-weight: 600; text-decoration: none; }
  </style>
  <div class="by">{{club.name}} presents</div>
  <h1>{{event.title}}</h1>
  <p>{{event.description}}</p>
  <div class="when"><span>{{event.date}}</span><span>{{event.venue}}</span></div>
  <div class="acts">
    <div>Live music</div>
    <div>Dance</div>
    <div>Food stalls</div>
    <div>Open mic</div>
  </div>
  <a class="cta" href="{{event.register_url}}">I'm going</a>
</section>`;

const eventAnnouncement = `<section class="notice">
  <style>
    ${FONT('Inter:wght@400;600;700')}
    .notice { font-family: 'Inter', system-ui, sans-serif; color: #1f2937; max-width: 720px; margin: 0 auto; }
    .bar { display: flex; align-items: center; gap: 12px; padding-bottom: 16px; border-bottom: 3px solid #059669; }
    .bar img { width: 48px; height: 48px; border-radius: 12px; object-fit: cover; }
    .bar span { font-weight: 600; color: #047857; }
    .notice h1 { margin: 22px 0 10px; font-size: 30px; }
    .callout { margin: 20px 0; padding: 16px 18px; border-radius: 12px; background: #ecfdf5; border-left: 4px solid #059669; }
    .callout b { display: block; margin-bottom: 4px; }
    .cta { display: inline-block; margin-top: 8px; padding: 11px 24px; border-radius: 10px; background: #059669; color: #fff; font-weight: 600; text-decoration: none; }
  </style>
  <div class="bar"><img src="{{club.logo_url}}" alt=""><span>{{club.name}}</span></div>
  <h1>{{event.title}}</h1>
  <p>{{event.description}}</p>
  <div class="callout">
    <b>When and where</b>
    {{event.date}} at {{event.venue}}
  </div>
  <p>Questions? Reply to us on our social pages linked on the club profile.</p>
  <a class="cta" href="{{event.register_url}}">Count me in</a>
</section>`;

const eventRecruitment = `<section class="rec">
  <style>
    ${FONT('DM+Sans:wght@400;500;700')}
    .rec { font-family: 'DM Sans', system-ui, sans-serif; color: #0f172a; }
    .hero { padding: 34px 26px; border-radius: 20px; background: #0f172a; color: #fff; }
    .hero small { color: #fbbf24; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; }
    .hero h1 { margin: 10px 0 8px; font-size: 34px; color: #fff; }
    .hero p { margin: 0; color: #cbd5e1; }
    .rec h2 { margin: 28px 0 12px; font-size: 21px; }
    .roles { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; }
    .role { padding: 18px; border-radius: 14px; border: 1px solid #e2e8f0; }
    .role h3 { margin: 0 0 6px; font-size: 17px; }
    .role p { margin: 0; color: #64748b; font-size: 14px; }
    .dates { padding: 16px 18px; border-radius: 12px; background: #fffbeb; border: 1px solid #fde68a; }
    .cta { display: inline-block; margin-top: 22px; padding: 12px 26px; border-radius: 10px; background: #f59e0b; color: #0f172a; font-weight: 700; text-decoration: none; }
  </style>
  <div class="hero">
    <small>{{club.name}} is recruiting</small>
    <h1>{{event.title}}</h1>
    <p>{{event.description}}</p>
  </div>
  <h2>Open roles</h2>
  <div class="roles">
    <div class="role"><h3>Design</h3><p>Posters, social media and event branding.</p></div>
    <div class="role"><h3>Tech</h3><p>Websites, tools and workshops.</p></div>
    <div class="role"><h3>Operations</h3><p>Planning, logistics and sponsors.</p></div>
  </div>
  <h2>Interviews</h2>
  <div class="dates">{{event.date}} at {{event.venue}}</div>
  <a class="cta" href="{{event.register_url}}">Apply</a>
</section>`;

export const STARTER_TEMPLATES: StarterTemplate[] = [
  { id: 'about-gradient', kind: 'about', name: 'Gradient hero', description: 'Colourful header, three feature cards and your committee.', html: aboutGradient },
  { id: 'about-minimal', kind: 'about', name: 'Minimal profile', description: 'Clean and text-first, with quick facts.', html: aboutMinimal },
  { id: 'about-dark', kind: 'about', name: 'Dark tech', description: 'Dark background with a bright accent, for tech clubs.', html: aboutDark },
  { id: 'about-cultural', kind: 'about', name: 'Cultural', description: 'Warm and festive, for music, dance and arts clubs.', html: aboutCultural },
  { id: 'event-hackathon', kind: 'event', name: 'Hackathon poster', description: 'Dark neon poster with schedule and prizes.', html: eventHackathon },
  { id: 'event-workshop', kind: 'event', name: 'Workshop', description: 'What you will learn, what to bring, save a seat.', html: eventWorkshop },
  { id: 'event-seminar', kind: 'event', name: 'Seminar or talk', description: 'Speaker card, abstract and details.', html: eventSeminar },
  { id: 'event-competition', kind: 'event', name: 'Competition', description: 'Bold header, prize podium and rules.', html: eventCompetition },
  { id: 'event-cultural', kind: 'event', name: 'Cultural night', description: 'Vibrant festival poster.', html: eventCultural },
  { id: 'event-announcement', kind: 'event', name: 'Announcement', description: 'Simple notice with a when-and-where box.', html: eventAnnouncement },
  { id: 'event-recruitment', kind: 'event', name: 'Recruitment drive', description: 'Open roles and interview details.', html: eventRecruitment },
];
