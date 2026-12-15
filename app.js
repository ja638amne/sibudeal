/* =====================================================================
   Sibu Deal: local news, openings, events and deals around Sibu.
   Static site: hash router + localStorage (accounts, likes, saves,
   collections, comments). Built from Jane Ho's Figma design.
   ===================================================================== */
(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get: (k, d) => { try { const v = localStorage.getItem('sibudeal.' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set: (k, v) => { try { localStorage.setItem('sibudeal.' + k, JSON.stringify(v)); } catch { /* storage blocked */ } },
  };
  const DAY = 864e5;
  const fmtDate = (t) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const ago = (t) => { const d = Math.floor((Date.now() - t) / DAY); return d < 1 ? 'today' : d === 1 ? '1 day ago' : d < 7 ? `${d} days ago` : `${Math.floor(d / 7)} week${d >= 14 ? 's' : ''} ago`; };

  /* ------------------------------------------------------------------ */
  /* Categories + icons                                                  */
  /* ------------------------------------------------------------------ */
  const ICON = {
    food: '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M16 3c-2 2-2 6 0 8v10"/>',
    drink: '<path d="M6 7h12l-1.5 13a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2z"/><path d="M5 7h14M12 3v4"/>',
    beauty: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.5 7.5L20 18M8.5 16.5L20 6"/>',
    clean: '<path d="M14 3l-2 8M8 11h10l-1 10H9z"/><path d="M11 15v3M14 15v3"/>',
    move: '<rect x="2" y="7" width="12" height="10" rx="1"/><path d="M14 10h4l3 3v4h-7"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
    event: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    health: '<path d="M12 21s-8-5-8-11a5 5 0 0 1 8-4 5 5 0 0 1 8 4c0 6-8 11-8 11z"/><path d="M12 9v5M9.5 11.5h5"/>',
    tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>',
  };
  const svgIcon = (k) => `<svg viewBox="0 0 24 24">${ICON[k]}</svg>`;
  const CATS = [
    { id: 'food', name: 'Restaurants', icon: 'food', color: '#ffd9a8' },
    { id: 'drinks', name: 'Cafes & Drinks', icon: 'drink', color: '#ffe7b3' },
    { id: 'beauty', name: 'Beauty Services', icon: 'beauty', color: '#ffd0d6' },
    { id: 'cleaners', name: 'Home Cleaners', icon: 'clean', color: '#d4efe3' },
    { id: 'movers', name: 'Movers', icon: 'move', color: '#d6e4ff' },
    { id: 'events', name: 'Events', icon: 'event', color: '#e7dcff' },
    { id: 'community', name: 'Community', icon: 'health', color: '#ffdccc' },
    { id: 'deals', name: 'Deals', icon: 'tag', color: '#fff0a8' },
  ];
  const catOf = (id) => CATS.find((c) => c.id === id);

  /* ------------------------------------------------------------------ */
  /* Illustrations (drawn, so no third-party photos are reused)          */
  /* ------------------------------------------------------------------ */
  const ART = {
    cup: (a, b) => `<svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice"><rect width="400" height="260" fill="${a}"/><circle cx="320" cy="60" r="90" fill="${b}" opacity=".5"/><g transform="translate(150 40)"><path d="M10 40h90l-10 160a12 12 0 0 1-12 11H32a12 12 0 0 1-12-11z" fill="#fff"/><path d="M14 90h82l-6 100H22z" fill="${b}"/><rect x="0" y="26" width="110" height="18" rx="9" fill="#2a2a2a"/><path d="M70 26l14-26" stroke="#2a2a2a" stroke-width="6" stroke-linecap="round"/><circle cx="55" cy="140" r="16" fill="#fff" opacity=".9"/><text x="55" y="146" text-anchor="middle" font-family="Josefin Sans" font-weight="700" font-size="14" fill="${b}">S</text></g>${Array.from({ length: 6 }, (_, i) => `<circle cx="${40 + i * 60}" cy="${230 - (i % 2) * 14}" r="6" fill="#fff" opacity=".5"/>`).join('')}</svg>`,
    bowl: (a, b) => `<svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice"><rect width="400" height="260" fill="${a}"/><ellipse cx="200" cy="215" rx="150" ry="22" fill="rgba(0,0,0,.12)"/><path d="M70 130h260a130 90 0 0 1-260 0z" fill="#fff"/><path d="M84 130h232" stroke="${b}" stroke-width="10"/><path d="M110 128c20-30 50-30 70-4M170 126c20-40 70-40 90 0M230 128c16-20 40-20 60 2" stroke="#f2b544" stroke-width="12" fill="none" stroke-linecap="round"/><circle cx="160" cy="112" r="12" fill="#e8663d"/><circle cx="250" cy="110" r="10" fill="#7bbf5a"/><path d="M280 40l-60 90M300 46l-62 88" stroke="#6b4a2b" stroke-width="7" stroke-linecap="round"/><path d="M150 60c0-14 12-14 12-28M180 56c0-14 12-14 12-28" stroke="#fff" stroke-width="5" fill="none" opacity=".7" stroke-linecap="round"/></svg>`,
    vr: (a, b) => `<svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice"><rect width="400" height="260" fill="${a}"/>${Array.from({ length: 7 }, (_, i) => `<rect x="${i * 60}" y="0" width="40" height="260" fill="${b}" opacity="${0.1 + (i % 3) * 0.08}"/>`).join('')}<rect x="110" y="90" width="180" height="90" rx="30" fill="#2a2a2a"/><rect x="128" y="104" width="64" height="58" rx="18" fill="${b}"/><rect x="208" y="104" width="64" height="58" rx="18" fill="${b}"/><path d="M110 130H70M290 130h40" stroke="#2a2a2a" stroke-width="12" stroke-linecap="round"/><path d="M150 128l10 10 18-22M230 128l10 10 18-22" stroke="#fff" stroke-width="4" fill="none" opacity=".8"/><circle cx="60" cy="50" r="6" fill="#fff"/><circle cx="340" cy="210" r="8" fill="#fff" opacity=".7"/><path d="M330 40l6 14 14 6-14 6-6 14-6-14-14-6 14-6z" fill="#fff"/></svg>`,
    blood: (a, b) => `<svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice"><rect width="400" height="260" fill="${a}"/><path d="M200 34c40 60 70 92 70 132a70 70 0 0 1-140 0c0-40 30-72 70-132z" fill="${b}"/><path d="M176 170a26 26 0 0 0 24 26" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round"/><rect x="60" y="80" width="70" height="70" rx="16" fill="#fff"/><path d="M95 95v40M75 115h40" stroke="${b}" stroke-width="12" stroke-linecap="round"/><path d="M290 190c20-10 40-6 60 4" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="330" cy="80" r="26" fill="#fff" opacity=".6"/></svg>`,
    salon: (a, b) => `<svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice"><rect width="400" height="260" fill="${a}"/><circle cx="200" cy="130" r="96" fill="#fff" opacity=".55"/><path d="M200 60c-40 0-64 30-64 70 0 30 10 60 10 80h108c0-20 10-50 10-80 0-40-24-70-64-70z" fill="#3a2a22"/><ellipse cx="200" cy="140" rx="40" ry="48" fill="#f3c9a6"/><path d="M160 120c10-30 70-30 80 0-20-10-60-10-80 0z" fill="#3a2a22"/><circle cx="185" cy="140" r="4" fill="#3a2a22"/><circle cx="215" cy="140" r="4" fill="#3a2a22"/><path d="M190 162c6 6 14 6 20 0" stroke="#c0605a" stroke-width="3" fill="none"/><g transform="translate(300 70) rotate(30)" stroke="${b}" stroke-width="6" fill="none"><circle cx="0" cy="0" r="12"/><circle cx="0" cy="36" r="12"/><path d="M10 6l40 30M10 30l40-30"/></g><path d="M60 60l8 16 16 8-16 8-8 16-8-16-16-8 16-8z" fill="#fff"/></svg>`,
    house: (a, b) => `<svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice"><rect width="400" height="260" fill="${a}"/><rect y="200" width="400" height="60" fill="${b}" opacity=".5"/><path d="M110 120l90-70 90 70v90H110z" fill="#fff"/><path d="M96 126l104-82 104 82" stroke="#2a2a2a" stroke-width="10" fill="none" stroke-linejoin="round"/><rect x="180" y="150" width="40" height="60" fill="${b}"/><rect x="132" y="140" width="32" height="32" fill="${b}" opacity=".6"/><rect x="236" y="140" width="32" height="32" fill="${b}" opacity=".6"/>${[[80, 70], [320, 60], [340, 120], [60, 140]].map(([x, y]) => `<path d="M${x} ${y - 12}l4 8 8 4-8 4-4 8-4-8-8-4 8-4z" fill="#fff"/>`).join('')}<g transform="translate(300 150)"><path d="M0 0l-8 40" stroke="#6b4a2b" stroke-width="6"/><path d="M-16 40h20l4 22h-28z" fill="#f2b544"/></g></svg>`,
    truck: (a, b) => `<svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice"><rect width="400" height="260" fill="${a}"/><rect y="196" width="400" height="64" fill="#5d5d5d"/><path d="M0 226h400" stroke="#fff" stroke-width="5" stroke-dasharray="26 18"/><rect x="70" y="90" width="170" height="100" rx="8" fill="${b}"/><path d="M240 120h50l36 34v36h-86z" fill="#fff"/><path d="M262 128h26l22 22h-48z" fill="#bfe3ff"/><circle cx="120" cy="196" r="20" fill="#2a2a2a"/><circle cx="120" cy="196" r="8" fill="#ddd"/><circle cx="290" cy="196" r="20" fill="#2a2a2a"/><circle cx="290" cy="196" r="8" fill="#ddd"/><rect x="96" y="112" width="44" height="44" fill="#d9a55b"/><path d="M96 134h44M118 112v44" stroke="#b07f3a" stroke-width="3"/><rect x="150" y="122" width="54" height="34" fill="#e3b46a"/><text x="155" y="105" font-family="Josefin Sans" font-weight="700" font-size="14" fill="#fff">MOVE</text></svg>`,
    stage: (a, b) => `<svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice"><rect width="400" height="260" fill="#1d1830"/><path d="M80 0l60 200M320 0l-60 200M200 0v200" stroke="${a}" stroke-width="40" opacity=".18"/><rect y="190" width="400" height="70" fill="${b}"/>${Array.from({ length: 14 }, (_, i) => `<circle cx="${14 + i * 29}" cy="${236 + (i % 2) * 6}" r="13" fill="#2a2440"/>`).join('')}<rect x="150" y="120" width="100" height="70" rx="6" fill="#2a2440"/><circle cx="200" cy="100" r="22" fill="${a}"/><path d="M200 122v40M180 140h40" stroke="${a}" stroke-width="8" stroke-linecap="round"/>${[[60, 50], [340, 40], [300, 90], [100, 100]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#fff"/>`).join('')}</svg>`,
    market: (a, b) => `<svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice"><rect width="400" height="260" fill="${a}"/>${[0, 1, 2].map((i) => `<g transform="translate(${30 + i * 120} 60)"><path d="M0 30l50-30 50 30z" fill="${i % 2 ? b : '#e8663d'}"/>${Array.from({ length: 5 }, (_, j) => `<path d="M${j * 20} 30h20v14a10 10 0 0 1-20 0z" fill="${j % 2 ? '#fff' : (i % 2 ? b : '#e8663d')}"/>`).join('')}<rect x="8" y="50" width="84" height="100" fill="#fff"/><circle cx="30" cy="80" r="10" fill="#f2b544"/><circle cx="56" cy="84" r="9" fill="#7bbf5a"/><circle cx="76" cy="78" r="8" fill="#e8663d"/><rect x="18" y="104" width="64" height="12" fill="${b}" opacity=".5"/></g>`).join('')}<rect y="214" width="400" height="46" fill="#c9a26b"/></svg>`,
    beach: (a, b) => `<svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd3ff"/><stop offset="1" stop-color="#d9f2ff"/></linearGradient></defs><rect width="400" height="220" fill="url(#sky)"/><path d="M0 130c60-10 120 6 200-2s140-8 200 0v92H0z" fill="#38b6d8"/><path d="M0 160c80-14 160 8 240 0s120-6 160 0v60H0z" fill="#f3dca4"/><path d="M330 160c-6-50 0-90 16-120" stroke="#7a5a35" stroke-width="7" fill="none"/>${[-50, -10, 30, 70].map((r) => `<path d="M346 42c-30-10-56 0-66 18 24-12 46-10 66-18z" fill="#3f9a4a" transform="rotate(${r} 346 42)"/>`).join('')}<g transform="translate(150 98)"><ellipse cx="40" cy="96" rx="44" ry="8" fill="rgba(0,0,0,.12)"/><ellipse cx="40" cy="64" rx="30" ry="32" fill="#a5734a"/><circle cx="40" cy="28" r="26" fill="#a5734a"/><ellipse cx="22" cy="-6" rx="7" ry="20" fill="#a5734a"/><ellipse cx="58" cy="-6" rx="7" ry="20" fill="#a5734a"/><ellipse cx="40" cy="34" rx="16" ry="12" fill="#f0d9c0"/><circle cx="32" cy="26" r="3" fill="#222"/><circle cx="48" cy="26" r="3" fill="#222"/><path d="M34 38l6 4 6-4" stroke="#222" stroke-width="2" fill="none"/></g><rect x="236" y="168" width="34" height="22" rx="3" fill="#e8a43b"/><circle cx="246" cy="179" r="5" fill="#7a4d1a"/></svg>`,
  };
  const art = (kind, a = '#ffd9a8', b = '#ff8a1f') => ART[kind](a, b);

  /* ------------------------------------------------------------------ */
  /* Content (sample posts)                                              */
  /* ------------------------------------------------------------------ */
  const POSTS = [
    { id: 'teh-bar-opening', cat: 'drinks', zh: true, title: '诗巫新茶饮店正式开幕！开幕首三天买一送一', en: 'New tea bar opens in town: buy 1 free 1 for the first three days', author: 'Editor Mei', at: Date.now() - 1 * DAY, deal: 'Buy 1 Free 1',
      pics: [['cup', '#ffe0b8', '#c0392b'], ['cup', '#f3e2c7', '#2e7d5b']], where: 'Jalan Kampung Nyabor', when: 'Daily, 10am–10pm', price: 'From RM9.90',
      body: ['A new handcrafted tea bar has opened on Jalan Kampung Nyabor, serving fresh milk teas and fruit teas brewed to order.', 'For the first three days every drink is buy 1 free 1, and members get a free topping on their first order. Expect a queue after school hours.'] },
    { id: 'vr-exhibition', cat: 'events', title: 'Make your own VR exhibition: weekend workshop for students', author: 'Editor Daniel', at: Date.now() - 2 * DAY,
      pics: [['vr', '#5b4bd6', '#ffd451'], ['stage', '#ffd451', '#5b4bd6']], where: 'Sibu Town Square hall', when: 'Sat & Sun, 9am–5pm', price: 'RM25 per student',
      body: ['Students aged 13 to 18 can design a virtual art gallery and walk through it in VR by the end of the day.', 'Laptops and headsets are provided. Seats are limited to 30 per day, so register early.'] },
    { id: 'blood-donation', cat: 'community', title: 'Blood donation drive this Saturday: every pint helps', author: 'Editor Mei', at: Date.now() - 3 * DAY,
      pics: [['blood', '#ffe1dc', '#e5383b']], where: 'Community hall, Jalan Lanang', when: 'Sat, 8am–2pm', price: 'Free',
      body: ['The local hospital blood bank is running a donation drive. Donors receive a health check, refreshments and a certificate.', 'Bring your IC, eat a proper breakfast and drink plenty of water before donating.'] },
    { id: 'kampua-week', cat: 'food', zh: true, title: '干面周来了！全城 20 家面档参与', en: 'Kampua Week: 20 noodle stalls across town join in', author: 'Editor Daniel', at: Date.now() - 4 * DAY, deal: '20% off',
      pics: [['bowl', '#ffe9c4', '#c0392b'], ['market', '#fff3d6', '#2e7d5b']], where: 'Participating stalls around Sibu', when: 'This week', price: 'From RM4',
      body: ['Sibu\'s favourite breakfast gets its own week. Twenty kampua stalls are taking part, each with a special bowl and 20% off for anyone who shows the Sibu Deal post.', 'Collect stamps from five stalls to enter the lucky draw on Sunday.'] },
    { id: 'salon-raya', cat: 'beauty', title: 'Festive hair and nails packages at three local salons', author: 'Editor Aina', at: Date.now() - 5 * DAY, deal: 'Save RM40',
      pics: [['salon', '#ffd8e0', '#d6336c']], where: 'Three salons in town', when: 'Until the end of the month', price: 'Packages from RM88',
      body: ['Three neighbourhood salons have teamed up on festive packages: wash, cut and style plus a gel manicure.', 'Book through the salon\'s WhatsApp and mention Sibu Deal to get RM40 off.'] },
    { id: 'deep-clean', cat: 'cleaners', title: 'Year-end deep clean: home cleaners now taking bookings', author: 'Editor Aina', at: Date.now() - 6 * DAY, deal: 'Free fridge clean',
      pics: [['house', '#d8f1e5', '#2e9d6b']], where: 'Sibu and Sibu Jaya', when: 'Book 3 days ahead', price: 'From RM120',
      body: ['Year-end is the busiest time for home cleaners, so book early. Teams of two handle a three-bedroom house in about four hours.', 'This month every deep-clean booking includes a free fridge clean.'] },
    { id: 'movers-guide', cat: 'movers', title: 'Moving house? What local movers charge in 2026', author: 'Editor Daniel', at: Date.now() - 8 * DAY,
      pics: [['truck', '#dde8ff', '#3b6fd8']], where: 'Around Sibu', when: 'Mon–Sat', price: 'From RM250 per trip',
      body: ['We asked five local movers for quotes. A one-tonne lorry with two helpers usually costs RM250 to RM400 within town.', 'Ask whether wrapping, dismantling furniture and stairs are included before you book.'] },
    { id: 'night-market', cat: 'food', title: 'The night market is back with 60 stalls every Friday', author: 'Editor Mei', at: Date.now() - 10 * DAY,
      pics: [['market', '#ffe9c4', '#e8663d'], ['bowl', '#ffe0b8', '#e8663d']], where: 'Riverside car park', when: 'Fridays, 5pm–11pm', price: 'Free entry',
      body: ['Sixty stalls are back by the river every Friday: satay, kompia, desserts, clothes and toys.', 'Parking fills up by 7pm, so come early or take a ride-hail.'] },
  ];
  const HERO = [
    { kind: 'beach', a: 'Weekend escape', title: 'Weekend escapes near Sibu: 5 day trips under RM100', post: 'night-market', tag: 'Travel' },
    { kind: 'market', a: '#fff3d6', b: '#e8663d', title: 'The night market is back every Friday', post: 'night-market', tag: 'Food' },
    { kind: 'vr', a: '#5b4bd6', b: '#ffd451', title: 'Build your own VR exhibition this weekend', post: 'vr-exhibition', tag: 'Events' },
  ];
  const byId = (id) => POSTS.find((p) => p.id === id);
  const titleOf = (p) => p.title;

  /* ------------------------------------------------------------------ */
  /* State: accounts, likes, saves, collections, comments                */
  /* ------------------------------------------------------------------ */
  const state = {
    users: store.get('users', []),            // [{name, email, hash}]
    session: store.get('session', null) || (sessionStorage.getItem('sibudeal.session') ? JSON.parse(sessionStorage.getItem('sibudeal.session')) : null),
    likes: store.get('likes', {}),            // postId -> true
    colls: store.get('colls', [{ id: 'todo', name: 'To do list', items: [] }, { id: 'plan', name: 'Plan', items: [] }, { id: 'food', name: 'Food', items: [] }]),
    comments: store.get('comments', {}),      // postId -> [{who, text, at, likes}]
    cLikes: store.get('cLikes', {}),
    seen: store.get('seen', 0),
  };
  const SEED_COMMENTS = {
    'teh-bar-opening': [{ who: 'chuakiansin', text: 'Wow nice drink!', at: Date.now() - 2 * 3600e3 }, { who: 'huang123', text: 'Where is this?', at: Date.now() - 5 * 3600e3 }, { who: 'cyqaq2024', text: '@jane23 let\'s gooooo!', at: Date.now() - 3 * DAY }],
    'kampua-week': [{ who: 'sibufoodie', text: 'Stamp card done, 3 more stalls to go', at: Date.now() - DAY }],
  };
  const commentsOf = (id) => [...(SEED_COMMENTS[id] || []), ...(state.comments[id] || [])];
  const likeCount = (id) => (id.length % 5) + 1 + (state.likes[id] ? 1 : 0);
  const saved = (id) => state.colls.some((c) => c.items.includes(id));
  const persist = () => { store.set('likes', state.likes); store.set('colls', state.colls); store.set('comments', state.comments); store.set('cLikes', state.cLikes); };
  const me = () => state.session;

  // passwords are never stored in plain text; this demo keeps accounts in this browser only
  async function hash(text) {
    if (crypto?.subtle) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('sibudeal:' + text)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join(''); }
    let h = 0; for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) | 0; return 'x' + h;
  }

  /* ------------------------------------------------------------------ */
  /* UI helpers                                                          */
  /* ------------------------------------------------------------------ */
  let toastT; const toast = (t) => { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 2200); };
  const heartSvg = '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/></svg>';
  const chatSvg = '<svg viewBox="0 0 24 24"><path d="M4 18l1.5-4A7 7 0 1 1 9 18z"/></svg>';
  const markSvg = '<svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4-6 4z"/></svg>';
  const shareSvg = '<svg viewBox="0 0 24 24"><path d="M12 3v12M7 8l5-5 5 5M5 14v6h14v-6"/></svg>';
  const pic = (p, i = 0) => { const [k, a, b] = p.pics[i] || p.pics[0]; return art(k, a, b); };
  const itemRow = (p) => `<a class="item" href="#/post/${p.id}"><div class="thumb">${pic(p)}</div><div><h3 ${p.zh ? 'lang="zh"' : ''}>${esc(titleOf(p))}</h3><div class="meta"><span class="tag">${catOf(p.cat).name}</span>${p.deal ? `<span class="tag deal-badge">${esc(p.deal)}</span>` : ''}<span>${ago(p.at)}</span></div></div></a>`;
  const card = (p) => `<a class="card" href="#/post/${p.id}"><div class="thumb">${pic(p)}</div><div class="in"><span class="tag">${catOf(p.cat).name}</span>${p.deal ? ` <span class="tag deal-badge">${esc(p.deal)}</span>` : ''}<h3 ${p.zh ? 'lang="zh"' : ''}>${esc(titleOf(p))}</h3><div class="meta">${esc(p.author)} · ${ago(p.at)}</div></div></a>`;
  const chips = (active = '') => `<div class="chips">${CATS.map((c) => `<a class="chip ${active === c.id ? 'on' : ''}" href="#/c/${c.id}">${c.name}</a>`).join('')}</div>`;
  const side = () => `<aside class="side"><div class="box"><h4>Trending in Sibu</h4>${POSTS.slice().sort((a, b) => likeCount(b.id) + commentsOf(b.id).length - likeCount(a.id) - commentsOf(a.id).length).slice(0, 5).map((p, i) => `<a class="trend" href="#/post/${p.id}"><b>${i + 1}</b><span ${p.zh ? 'lang="zh"' : ''}>${esc(titleOf(p))}</span></a>`).join('')}</div>
    <div class="box"><h4>Deals this week</h4>${POSTS.filter((p) => p.deal).map((p) => `<a class="trend" href="#/post/${p.id}"><span class="tag deal-badge">${esc(p.deal)}</span><span>${esc(catOf(p.cat).name)}</span></a>`).join('')}</div>
    <div class="box"><h4>Got a deal to share?</h4><p style="font-size:14px;line-height:1.5">Local businesses can send openings, promos and events to the Sibu Deal team.</p></div></aside>`;

  /* ------------------------------------------------------------------ */
  /* Screens                                                             */
  /* ------------------------------------------------------------------ */
  const screens = {
    home() {
      return `<div class="wrap">${chips()}<div class="grid"><div>
        <div class="hero"><div class="slides" id="slides">${HERO.map((h) => `<a class="slide" href="#/post/${h.post}">${art(h.kind, h.a, h.b)}<div class="cap"><small>${h.tag}</small><h2>${esc(h.title)}</h2></div></a>`).join('')}</div></div>
        <div class="dots" id="dots">${HERO.map((_, i) => `<button aria-label="Slide ${i + 1}" data-dot="${i}" class="${i ? '' : 'on'}"></button>`).join('')}</div>
        <div class="section-title">Latest in Sibu <a href="#/explore">See all</a></div>
        <div class="list">${POSTS.map(itemRow).join('')}</div></div>${side()}</div></div>`;
    },
    explore(q) {
      const term = (q.get('q') || '').trim().toLowerCase();
      const res = term ? POSTS.filter((p) => (p.title + ' ' + (p.en || '') + ' ' + p.body.join(' ') + ' ' + catOf(p.cat).name).toLowerCase().includes(term)) : null;
      return `<div class="wrap"><div class="section-title" style="margin-top:4px">${term ? `Results for “${esc(term)}”` : 'Explore Sibu'}</div>
        <form class="search" id="search2" style="display:flex;max-width:520px;margin-bottom:16px"><input name="q" value="${esc(q.get('q') || '')}" placeholder="Search food, events, cleaners…" aria-label="Search"><button aria-label="Search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg></button></form>
        ${res ? (res.length ? `<div class="cards">${res.map(card).join('')}</div>` : '<div class="empty"><b>Nothing found.</b><p style="margin-top:6px">Try “kampua”, “VR” or “cleaners”.</p></div>') :
        `<div class="cat-grid">${CATS.map((c) => `<a class="cat" href="#/c/${c.id}"><i style="background:${c.color}">${svgIcon(c.icon)}</i>${c.name}<small>${POSTS.filter((p) => p.cat === c.id || (c.id === 'deals' && p.deal)).length} posts</small></a>`).join('')}</div>
        <div class="section-title">Editor's picks</div><div class="cards">${POSTS.slice(0, 6).map(card).join('')}</div>`}</div>`;
    },
    cat(id) {
      const c = catOf(id); if (!c) return screens.explore(new URLSearchParams());
      const list = POSTS.filter((p) => p.cat === id || (id === 'deals' && p.deal));
      return `<div class="wrap">${chips(id)}<div class="section-title" style="margin-top:4px">${c.name}</div>${list.length ? `<div class="cards">${list.map(card).join('')}</div>` : '<div class="empty"><b>No posts here yet.</b><p style="margin-top:6px">Check back soon.</p></div>'}</div>`;
    },
    post(id) {
      const p = byId(id); if (!p) return screens.home();
      const n = commentsOf(id).length;
      return `<div class="wrap"><article class="article"><a class="back" href="javascript:history.back()"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M15 6l-6 6 6 6"/></svg>Back</a>
        <h1 ${p.zh ? 'lang="zh"' : ''}>${esc(p.title)}</h1>${p.en ? `<p style="margin-top:6px;color:var(--soft)">${esc(p.en)}</p>` : ''}
        <div class="byline"><span><i class="pfp">${esc(p.author.split(' ').pop()[0])}</i>${esc(p.author)}</span><span>${fmtDate(p.at)}</span><span class="tag">${catOf(p.cat).name}</span></div>
        ${p.pics.map((_, i) => `<div class="post"><div class="pic">${pic(p, i)}</div>
          <div class="acts"><button class="act ${state.likes[id] ? 'liked' : ''}" data-like="${id}" aria-label="Like">${heartSvg}<span>${likeCount(id)} likes</span></button><button class="act" data-comments="${id}" aria-label="Comments">${chatSvg}<span>${n}</span></button><button class="act" data-share="${id}" aria-label="Share">${shareSvg}</button><button class="act right ${saved(id) ? 'saved' : ''}" data-save="${id}" aria-label="Save">${markSvg}</button></div>
          <div class="body">${i === 0 ? p.body.map((t) => `<p>${esc(t)}</p>`).join('') + `<div class="info"><div><b>Where</b>${esc(p.where)}</div><div><b>When</b>${esc(p.when)}</div><div><b>Price</b>${esc(p.price)}</div>${p.deal ? `<div><b>Deal</b>${esc(p.deal)}</div>` : ''}</div>` : `<p>${esc(p.body[1] || p.body[0])}</p>`}</div></div>`).join('')}
        <div class="section-title">More from ${catOf(p.cat).name}</div><div class="cards">${POSTS.filter((x) => x.id !== id).sort((a, b) => (b.cat === p.cat) - (a.cat === p.cat)).slice(0, 3).map(card).join('')}</div>
      </article></div><a class="to-top" href="#top" aria-label="Back to top" onclick="event.preventDefault();scrollTo({top:0,behavior:'smooth'})"><svg viewBox="0 0 24 24"><path d="M6 14l6-6 6 6"/></svg></a>`;
    },
    saved() {
      if (!me()) return gate('see your saved posts');
      return `<div class="wrap"><div class="section-title" style="margin-top:4px">Saved <button class="btn ghost" id="new-coll" style="padding:8px 16px;font-size:14px">+ New collection</button></div>
        ${state.colls.map((c) => `<div class="section-title" style="font-size:17px">${esc(c.name)} <small style="font-weight:400;color:var(--soft)">${c.items.length} saved</small></div>${c.items.length ? `<div class="cards">${c.items.map(byId).filter(Boolean).map(card).join('')}</div>` : '<div class="empty" style="padding:16px;font-size:14px">Nothing here yet. Tap the bookmark on any post to save it.</div>'}`).join('')}</div>`;
    },
    profile() {
      if (!me()) { location.replace('#/login'); return ''; }
      const u = me(), likes = Object.keys(state.likes).length, savedN = state.colls.reduce((s, c) => s + c.items.length, 0), cmts = Object.values(state.comments).flat().filter((c) => c.who === u.name).length;
      return `<div class="wrap" style="max-width:760px"><div class="profile-head"><span class="big">${esc(u.name[0].toUpperCase())}</span><div><h2>${esc(u.name)}</h2><p style="color:var(--soft)">${esc(u.email)}</p></div><button class="btn dark" id="logout" style="margin-left:auto;padding:10px 20px;font-size:14px">Log out</button></div>
        <div class="stats"><div><b>${likes}</b>Liked</div><div><b>${savedN}</b>Saved</div><div><b>${cmts}</b>Comments</div></div>
        <div class="section-title">Posts you liked</div>${likes ? `<div class="cards">${Object.keys(state.likes).map(byId).filter(Boolean).map(card).join('')}</div>` : '<div class="empty">You have not liked anything yet.</div>'}</div>`;
    },
    login() {
      document.body.classList.add('authing');
      return `<section class="auth"><div class="auth-card"><img class="mark" src="assets/mark.svg" alt=""><div class="blob-title"><h1>Login</h1><p>Sign in to continue</p></div>
        <p class="err" id="err" role="alert"></p>
        <form id="login-form" novalidate><label class="field"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg><input name="email" type="email" placeholder="user@gmail.com" autocomplete="email" required aria-label="Email"></label>
        <label class="field"><svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg><input name="pass" type="password" placeholder="••••••" autocomplete="current-password" required aria-label="Password"></label>
        <div class="row-opts"><label><input type="checkbox" name="remember" checked> Remember Me</label><a href="#/forgot">Forgot Password</a></div>
        <button class="btn">LOGIN</button></form>
        <p class="switch">Don't have an account? <a href="#/signup">Sign Up</a></p></div></section>`;
    },
    signup() {
      document.body.classList.add('authing');
      return `<section class="auth"><div class="auth-card"><div class="blob-title"><h1>Create new Account</h1><p>Already Registered? <a href="#/login">Login</a></p></div>
        <p class="err" id="err" role="alert"></p>
        <form id="signup-form" novalidate><label class="field"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg><input name="name" placeholder="NAME" autocomplete="nickname" required maxlength="24" aria-label="Name"></label>
        <label class="field"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg><input name="email" type="email" placeholder="EMAIL" autocomplete="email" required aria-label="Email"></label>
        <label class="field"><svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg><input name="pass" type="password" placeholder="PASSWORD" autocomplete="new-password" required minlength="6" aria-label="Password"></label>
        <button class="btn">SIGN UP</button></form><p class="switch" style="font-size:12.5px;color:var(--soft)">Demo accounts stay in this browser only.</p></div></section>`;
    },
    forgot() {
      document.body.classList.add('authing');
      return `<section class="auth"><div class="auth-card"><div class="blob-title"><h1>Forgot Password</h1><p>We'll help you get back in</p></div>
        <p style="line-height:1.6;margin-bottom:18px">In this demo, accounts are stored only in your browser, so there is no email to reset. Just create a new account with the same email.</p>
        <a class="btn" href="#/signup">Create account</a><p class="switch"><a href="#/login">Back to Login</a></p></div></section>`;
    },
  };
  const gate = (what) => `<div class="wrap"><div class="empty" style="max-width:520px;margin:30px auto"><h2 style="margin-bottom:8px">Log in to ${what}</h2><p style="margin-bottom:16px">Save posts into collections, like and comment.</p><a class="btn dark" href="#/login">Login</a> <a class="btn ghost" href="#/signup">Sign Up</a></div></div>`;

  /* ------------------------------------------------------------------ */
  /* Sheets: save-to-collection, comments, notifications                 */
  /* ------------------------------------------------------------------ */
  const sheet = $('#sheet'), sheetBg = $('#sheet-bg');
  function openSheet(html, onBind) { sheet.innerHTML = `<div class="grab"></div>${html}`; sheet.hidden = sheetBg.hidden = false; onBind?.(); $('button, input', sheet)?.focus(); }
  function closeSheet() { sheet.hidden = sheetBg.hidden = true; sheet.innerHTML = ''; }
  sheetBg.onclick = closeSheet; addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeSheet(); closeDrawer(); } });

  function saveSheet(id) {
    if (!me()) return needLogin('save posts');
    const draw = () => openSheet(`<div class="coll"><span class="cth">${pic(byId(id))}</span><span class="grow">Saved<small>Private</small></span>${markSvg.replace('<svg', '<svg width="24" height="24" fill="#161616"')}</div>
      <div class="sheet-head">Collections <button id="nc">New collection</button></div>
      ${state.colls.map((c) => `<div class="coll"><span class="cth">${c.items[0] ? pic(byId(c.items[0])) : ''}</span><span class="grow">${esc(c.name)}<small>${c.items.length} saved</small></span><button class="plus ${c.items.includes(id) ? 'on' : ''}" data-c="${c.id}" aria-label="${c.items.includes(id) ? 'Remove from' : 'Add to'} ${esc(c.name)}">${c.items.includes(id) ? '✓' : '+'}</button></div>`).join('')}`, () => {
      $$('[data-c]', sheet).forEach((b) => b.onclick = () => { const c = state.colls.find((x) => x.id === b.dataset.c); const i = c.items.indexOf(id); if (i >= 0) c.items.splice(i, 1); else c.items.unshift(id); persist(); toast(i >= 0 ? `Removed from ${c.name}` : `Saved to ${c.name}`); draw(); syncActs(id); });
      $('#nc', sheet).onclick = () => newCollection(() => draw());
    });
    draw();
  }
  function newCollection(after) {
    openSheet(`<h3>New collection</h3><form id="ncf" style="display:flex;gap:8px;margin-top:10px"><input name="n" maxlength="24" placeholder="e.g. Date night" style="flex:1;border:1px solid var(--line);border-radius:999px;padding:11px 16px;font:inherit" aria-label="Collection name"><button class="btn dark" style="padding:10px 18px">Create</button></form>`, () => {
      $('#ncf').onsubmit = (e) => { e.preventDefault(); const n = e.target.n.value.trim(); if (!n) return; state.colls.push({ id: 'c' + Date.now(), name: n, items: [] }); persist(); toast('Collection created'); after ? after() : (closeSheet(), route()); };
    });
  }
  const COLORS = ['#e8663d', '#3b6fd8', '#2e9d6b', '#d6336c', '#7a5af5'];
  function commentsSheet(id) {
    const draw = () => { const list = commentsOf(id);
      openSheet(`<h3>Comments</h3>${list.map((c, i) => { const key = id + ':' + i; return `<div class="cmt"><span class="pfp" style="background:${COLORS[c.who.length % COLORS.length]}">${esc(c.who[0].toUpperCase())}</span><div class="grow"><b>${esc(c.who)}</b><small>${ago(c.at)}</small><div>${esc(c.text)}</div></div><button class="heart ${state.cLikes[key] ? 'on' : ''}" data-cl="${key}" aria-label="Like comment">${heartSvg}</button></div>`; }).join('') || '<p style="text-align:center;padding:14px;color:var(--soft)">Be the first to comment.</p>'}
        <form class="add-cmt" id="cf"><input name="t" maxlength="200" placeholder="${me() ? 'Add a comment…' : 'Log in to comment'}" ${me() ? '' : 'disabled'} aria-label="Comment"><button class="btn dark" style="padding:10px 18px" ${me() ? '' : 'type="button" data-login'}>${me() ? 'Post' : 'Login'}</button></form>`, () => {
        $$('[data-cl]', sheet).forEach((b) => b.onclick = () => { if (!me()) return needLogin('like comments'); state.cLikes[b.dataset.cl] = !state.cLikes[b.dataset.cl]; persist(); b.classList.toggle('on'); });
        const login = $('[data-login]', sheet); if (login) login.onclick = () => { closeSheet(); location.hash = '#/login'; };
        $('#cf').onsubmit = (e) => { e.preventDefault(); const t = e.target.t.value.trim(); if (!t) return; (state.comments[id] = state.comments[id] || []).push({ who: me().name, text: t, at: Date.now() }); persist(); draw(); syncActs(id); };
      }); };
    draw();
  }
  function notifSheet() {
    const items = POSTS.filter((p) => p.at > Date.now() - 7 * DAY);
    state.seen = Date.now(); store.set('seen', state.seen); $('#bell-dot').hidden = true;
    openSheet(`<h3>Notifications</h3>${items.map((p) => `<a class="notif" href="#/post/${p.id}"><i></i><span>New in ${catOf(p.cat).name}: <b ${p.zh ? 'lang="zh"' : ''}>${esc(p.title)}</b><br><small style="color:var(--soft)">${ago(p.at)}</small></span></a>`).join('')}`, () => $$('.notif', sheet).forEach((a) => a.addEventListener('click', closeSheet)));
  }
  function needLogin(what) { toast(`Log in to ${what}`); setTimeout(() => { location.hash = '#/login'; }, 700); }
  function syncActs(id) {
    $$(`[data-like="${id}"]`).forEach((b) => { b.classList.toggle('liked', !!state.likes[id]); $('span', b).textContent = likeCount(id) + ' likes'; });
    $$(`[data-save="${id}"]`).forEach((b) => b.classList.toggle('saved', saved(id)));
    $$(`[data-comments="${id}"] span`).forEach((s) => { s.textContent = commentsOf(id).length; });
  }

  /* ------------------------------------------------------------------ */
  /* Drawer, router, bindings                                            */
  /* ------------------------------------------------------------------ */
  const drawer = $('#drawer');
  $('#drawer-nav').innerHTML = CATS.map((c) => `<a href="#/c/${c.id}"><i style="background:${c.color}">${svgIcon(c.icon)}</i>${c.name}</a>`).join('') + '<a href="#/saved"><i>' + markSvg + '</i>Saved</a>';
  function closeDrawer() { drawer.hidden = true; $('#menu-btn').setAttribute('aria-expanded', 'false'); }
  $('#menu-btn').onclick = () => { drawer.hidden = false; $('#menu-btn').setAttribute('aria-expanded', 'true'); };
  $('#drawer-x').onclick = closeDrawer; drawer.onclick = (e) => { if (e.target === drawer || e.target.closest('a')) closeDrawer(); };
  $('#bell').onclick = notifSheet;
  $('#search').onsubmit = (e) => { e.preventDefault(); location.hash = '#/explore?q=' + encodeURIComponent(e.target.q.value.trim()); };

  let heroT;
  function route() {
    closeSheet(); clearInterval(heroT); document.body.classList.remove('authing');
    const [path, qs] = (location.hash.slice(1) || '/').split('?');
    const parts = path.split('/').filter(Boolean), q = new URLSearchParams(qs || '');
    const view = $('#view'); let html, nav = parts[0] || 'home';
    if (!parts.length) html = screens.home();
    else if (parts[0] === 'post') html = screens.post(parts[1]);
    else if (parts[0] === 'c') { html = screens.cat(parts[1]); nav = 'explore'; }
    else if (screens[parts[0]]) html = screens[parts[0]](q);
    else html = screens.home();
    view.innerHTML = html; scrollTo(0, 0);
    $$('[data-nav]').forEach((a) => a.classList.toggle('on', a.dataset.nav === nav));
    const u = me(); $('#me-btn').textContent = u ? u.name[0].toUpperCase() : ''; $('#me-btn').innerHTML = u ? esc(u.name[0].toUpperCase()) : '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>';
    $('#bell-dot').hidden = !POSTS.some((p) => p.at > state.seen);
    bind();
  }
  function bind() {
    // hero carousel
    const slides = $('#slides');
    if (slides) { let i = 0; const go = (n) => { i = (n + HERO.length) % HERO.length; slides.style.transform = `translateX(${-i * 100}%)`; $$('[data-dot]').forEach((d, k) => d.classList.toggle('on', k === i)); };
      $$('[data-dot]').forEach((d) => d.onclick = () => { go(+d.dataset.dot); clearInterval(heroT); });
      heroT = setInterval(() => go(i + 1), 5000);
      let x0 = null; slides.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true }); slides.addEventListener('touchend', (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) { go(i + (dx < 0 ? 1 : -1)); clearInterval(heroT); } x0 = null; }); }
    $$('[data-like]').forEach((b) => b.onclick = () => { const id = b.dataset.like; if (!me()) return needLogin('like posts'); state.likes[id] = !state.likes[id]; if (!state.likes[id]) delete state.likes[id]; persist(); syncActs(id); });
    $$('[data-save]').forEach((b) => b.onclick = () => saveSheet(b.dataset.save));
    $$('[data-comments]').forEach((b) => b.onclick = () => commentsSheet(b.dataset.comments));
    $$('[data-share]').forEach((b) => b.onclick = async () => { const url = location.href; try { if (navigator.share) await navigator.share({ title: 'Sibu Deal', url }); else { await navigator.clipboard.writeText(url); toast('Link copied'); } } catch { /* share cancelled */ } });
    const s2 = $('#search2'); if (s2) s2.onsubmit = (e) => { e.preventDefault(); location.hash = '#/explore?q=' + encodeURIComponent(e.target.q.value.trim()); };
    const nc = $('#new-coll'); if (nc) nc.onclick = () => newCollection();
    const lo = $('#logout'); if (lo) lo.onclick = () => { state.session = null; store.set('session', null); sessionStorage.removeItem('sibudeal.session'); toast('Logged out'); location.hash = '#/'; };

    const lf = $('#login-form');
    if (lf) lf.onsubmit = async (e) => {
      e.preventDefault(); const email = lf.email.value.trim().toLowerCase(), h = await hash(lf.pass.value);
      const u = state.users.find((x) => x.email === email && x.hash === h);
      if (!u) { $('#err').textContent = 'Invalid user email or password. Please try again.'; lf.pass.value = ''; lf.pass.focus(); return; }
      signIn(u, lf.remember.checked);
    };
    const sf = $('#signup-form');
    if (sf) sf.onsubmit = async (e) => {
      e.preventDefault(); const name = sf.name.value.trim(), email = sf.email.value.trim().toLowerCase(), pass = sf.pass.value, err = $('#err');
      if (name.length < 2) return (err.textContent = 'Please enter your name.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return (err.textContent = 'Please enter a valid email.');
      if (pass.length < 6) return (err.textContent = 'Password needs at least 6 characters.');
      if (state.users.some((x) => x.email === email)) return (err.textContent = 'That email is already registered. Please log in.');
      const u = { name, email, hash: await hash(pass) }; state.users.push(u); store.set('users', state.users); signIn(u, true);
    };
  }
  function signIn(u, remember) {
    state.session = { name: u.name, email: u.email };
    if (remember) store.set('session', state.session); else sessionStorage.setItem('sibudeal.session', JSON.stringify(state.session));
    toast(`Welcome, ${u.name}!`); location.hash = '#/';
  }

  addEventListener('hashchange', route);
  route();
})();
