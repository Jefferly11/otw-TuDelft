// ============================================================
//  BELAJAR.JS – Jalur Pelajaran Bertahap + Kuis Tanpa Nyawa
//  Dioptimalkan untuk layar HP & Desktop
// ============================================================
{
const K = window.KB;
const DA = window.DutchAudio;
const { W, CATS, speak, esc, norm, grade } = K;
const $ = s => document.querySelector(s);
const LESSON_SIZE = 6;      // kata per pelajaran
const UNIT_SIZE = 48;       // kata per unit (8 pelajaran)
const DAILY_GOAL = 30;      // XP per hari

/* ---------- Gaya Modern Jalur Belajar (Mobile-First & Tanpa Nyawa) ---------- */
const css = `
#v-belajar{max-width:680px;margin:0 auto;--k:1}
@media(max-width:440px){#v-belajar{--k:.68}}
.bstats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;background:var(--surface);border:1px solid var(--line);border-radius:var(--r-xl);padding:14px 16px;margin-bottom:16px;box-shadow:var(--shadow-sm)}
.bstat{display:flex;align-items:center;gap:8px;font-weight:800;font-size:17px}
.bstat svg{width:26px;height:26px;flex:none}
.bstat small{display:block;font-size:11.5px;font-weight:600;color:var(--mute);line-height:1.15}
.bflag{display:inline-grid;place-items:center;width:36px;height:26px;border-radius:6px;overflow:hidden;box-shadow:0 0 0 1.5px var(--line);flex:none}
.bgoal{grid-column:1/-1;display:flex;align-items:center;gap:10px;font-size:13.5px;color:var(--ink-2);padding-top:10px;border-top:1px solid var(--line)}
.bgoal .gbar{flex:1;height:10px;border-radius:99px;background:var(--surface-2);border:1px solid var(--line);overflow:hidden}
.bgoal .gbar i{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--or),#22c55e);border-radius:99px;transition:width .4s}
@media(max-width:560px){
  .bstats{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;padding:12px 14px;border-radius:18px}
  .bstat{font-size:16px}
}

.ubanner{position:sticky;top:8px;z-index:10;display:flex;align-items:stretch;border-radius:20px;color:#fff;background:linear-gradient(135deg,var(--uc,#173b8f),color-mix(in srgb,var(--uc,#173b8f) 76%,#000));box-shadow:0 8px 24px rgba(10,20,45,.22);margin-bottom:12px;overflow:hidden;transition:background .3s}
.ubanner .ut{flex:1;padding:14px 16px}
.ubanner small{display:block;font-weight:800;opacity:.88;font-size:11.5px;letter-spacing:.06em}
.ubanner b{display:block;font-family:Fraunces,Georgia,serif;font-size:clamp(19px,4.8vw,25px);line-height:1.18;margin-top:2px}
.ubanner button{flex:none;width:60px;border:0;border-left:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:#fff;display:grid;place-items:center}
.ubanner button:hover{background:rgba(255,255,255,.18)}
.ubanner button svg{width:25px;height:25px}

.unit{position:relative;padding:12px 0 28px}
.udiv{display:flex;align-items:center;gap:12px;color:var(--mute);font-weight:700;font-size:13.5px;margin:16px 0 22px;text-align:center}
.udiv::before,.udiv::after{content:"";flex:1;height:1.5px;background:var(--line)}
.nodes{position:relative;display:flex;flex-direction:column;align-items:center;gap:20px}
.nwrap{--x:calc(var(--rx,0px) * var(--k,1));position:relative;transform:translateX(var(--x));display:grid;justify-items:center}
.node{width:74px;height:68px;border-radius:50%;border:0;display:grid;place-items:center;color:#fff;background:var(--uc);box-shadow:0 7px 0 color-mix(in srgb,var(--uc) 60%,#000),0 10px 20px rgba(0,0,0,.14);transition:transform .12s;position:relative}
.node:hover:not(.locked){filter:brightness(1.06)}
.node:active{transform:translateY(4px);box-shadow:0 3px 0 color-mix(in srgb,var(--uc) 60%,#000)}
.node svg{width:32px;height:32px}
.node.done{background:linear-gradient(180deg,#fbbf24,#eab308);box-shadow:0 7px 0 #b48500,0 10px 18px rgba(234,179,8,.25)}
.node.locked{background:var(--surface-3);box-shadow:0 7px 0 var(--line-strong);color:var(--mute)}
.node.cur{outline:none}
.node.cur::after{content:"";position:absolute;inset:-10px;border-radius:50%;border:6px solid color-mix(in srgb,var(--uc) 28%,transparent)}
.node.test{border-radius:22px;width:84px}
.nwrap.hs{margin-bottom:44px}
.start{position:absolute;top:calc(100% + 15px);left:50%;transform:translateX(-50%);background:var(--surface);color:var(--uc);border:2px solid var(--line-strong);font-weight:800;font-size:12.5px;padding:6px 13px;border-radius:12px;white-space:nowrap;box-shadow:var(--shadow-sm);animation:bob 1.6s ease-in-out infinite;pointer-events:none}
.start::after{content:"";position:absolute;bottom:100%;left:50%;transform:translateX(-50%);border:8px solid transparent;border-bottom-color:var(--line-strong)}
@keyframes bob{50%{transform:translate(-50%,-5px)}}
@media (prefers-reduced-motion:reduce){.start{animation:none}}
.deco{position:absolute;top:90px;width:104px;height:142px;opacity:.9;pointer-events:none}
.deco.l{left:0}.deco.r{right:0}
@media(max-width:440px){.deco{width:68px;height:96px;opacity:.75}}

/* Popover selalu rata tengah di layar HP & panah tetap menunjuk ke node */
.pop{position:absolute;top:calc(100% + 14px);left:50%;transform:translateX(calc(-50% - var(--x,0px)));z-index:15;width:min(308px,88vw);background:var(--uc);color:#fff;border-radius:18px;padding:16px 18px;box-shadow:var(--shadow-lg)}
.pop::before{content:"";position:absolute;bottom:100%;left:calc(50% + var(--x,0px));transform:translateX(-50%);border:10px solid transparent;border-bottom-color:var(--uc)}
.pop.locked{background:var(--surface);color:var(--ink);border:2px solid var(--line-strong)}
.pop.locked::before{border-bottom-color:var(--line-strong)}
.pop h4{margin:0 0 4px;font-size:17.5px;font-family:Plus Jakarta Sans,sans-serif}
.pop p{margin:0 0 13px;opacity:.92;font-size:14px;line-height:1.45}
.pop button{width:100%;min-height:46px;border:0;border-radius:12px;background:#fff;color:var(--uc);font-weight:800;font-size:15px;box-shadow:0 4px 0 rgba(0,0,0,.18)}
.bend{text-align:center;color:var(--mute);padding:26px 8px 10px;font-size:13.5px}

/* Sheet Daftar Kata Unit */
.wsheet{position:fixed;inset:0;z-index:55;background:rgba(6,12,26,.58);backdrop-filter:blur(4px);display:grid;align-items:end;justify-items:center}
.wsheet[hidden]{display:none}
.wsheet .panel{background:var(--surface);width:min(660px,100%);max-height:86dvh;overflow:auto;overscroll-behavior:contain;border-radius:24px 24px 0 0;padding:18px 16px calc(26px + env(safe-area-inset-bottom));box-shadow:var(--shadow-lg)}
.wsheet h3{font-family:Fraunces,serif;font-size:23px;margin:2px 0 6px;color:var(--delft)}
.wsheet ul{list-style:none;padding:0;margin:14px 0 0;display:grid;gap:8px}
.wsheet li{display:flex;align-items:center;gap:8px;border:1px solid var(--line);background:var(--surface-2);border-radius:14px;padding:10px 12px}
.wsheet li span{flex:1}.wsheet li b{display:block;font-size:15.5px}.wsheet li em{font-style:normal;color:var(--mute);font-size:13px}

/* Layar Sesi Pelajaran Fullscreen Ramah HP */
#lesson{position:fixed;inset:0;height:100vh;height:100dvh;z-index:70;background:var(--bg);display:flex;flex-direction:column;overscroll-behavior:contain}
#lesson[hidden]{display:none}
.lh{display:flex;align-items:center;gap:12px;padding:calc(12px + env(safe-area-inset-top)) 14px 8px;max-width:740px;width:100%;margin:0 auto;flex:none}
.lx{width:42px;height:42px;border:1px solid var(--line);background:var(--surface);color:var(--ink-2);font-size:19px;border-radius:50%;display:grid;place-items:center;flex:none}
.lbar{flex:1;height:13px;border-radius:99px;background:var(--surface-3);overflow:hidden}
.lbar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#22c55e,#16a34a);border-radius:99px;transition:width .35s}
.lstep{flex:none;font:800 13px 'JetBrains Mono',monospace;color:var(--delft);background:var(--delft-soft);border:1px solid color-mix(in srgb,var(--delft) 22%,transparent);padding:6px 11px;border-radius:99px}

.lbody{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:14px 16px 24px;max-width:660px;width:100%;margin:0 auto}
.lq{font-family:Fraunces,Georgia,serif;font-size:clamp(20px,5.2vw,28px);line-height:1.22;margin:6px 0 14px;color:var(--ink)}
.ltag{display:inline-flex;align-items:center;gap:6px;font-size:11.5px;font-weight:800;letter-spacing:.06em;color:var(--delft);background:var(--delft-soft);padding:4px 10px;border-radius:99px;margin-bottom:4px}
.lword{display:flex;align-items:center;gap:12px;margin-bottom:16px;flex-wrap:wrap;background:var(--surface);border:1px solid var(--line);padding:13px 14px;border-radius:18px}
.lword .big{font-size:clamp(22px,6.2vw,33px);font-weight:700;color:var(--delft);font-family:Fraunces,serif;overflow-wrap:anywhere}
.spk{flex:none;width:50px;height:50px;border-radius:15px;border:0;background:var(--delft);color:var(--surface);display:grid;place-items:center;box-shadow:0 4px 0 color-mix(in srgb,var(--delft) 60%,#000)}
.spk svg{width:25px;height:25px}
.spk.s{width:44px;height:44px;border-radius:12px;background:var(--surface-2);color:var(--delft);border:1px solid var(--line);box-shadow:0 3px 0 var(--line)}
.spk.big{width:96px;height:96px;border-radius:24px}
.spk.big svg{width:44px;height:44px}
.opts{display:grid;gap:10px}
.opt{min-height:56px;text-align:left;padding:10px 14px;border-radius:15px;border:2px solid var(--line);border-bottom-width:4px;background:var(--surface);color:var(--ink);font-size:16px;font-weight:600;display:flex;align-items:center;gap:11px;overflow-wrap:anywhere}
.opt:hover{border-color:var(--line-strong);background:var(--surface-2)}
.opt kbd{flex:none;width:27px;height:27px;border-radius:8px;border:1.5px solid var(--line-strong);display:grid;place-items:center;font:700 12px JetBrains Mono,monospace;color:var(--mute)}
@media(max-width:600px){.opt kbd{display:none}}
.opt[aria-pressed=true]{border-color:var(--delft);background:var(--delft-soft);color:var(--delft)}
.opt.good{border-color:#16a34a;color:var(--ok);background:color-mix(in srgb,#16a34a 14%,var(--surface))}
.opt.badx{border-color:#e5484d;color:var(--bad);background:color-mix(in srgb,#e5484d 12%,var(--surface))}
.opt.gone{visibility:hidden}
.mgrid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:9px}
.mgrid .opt{justify-content:center;text-align:center;padding:10px;font-size:15px;min-height:58px}

/* Kartu Kata Baru dengan Panduan Pelafalan */
.newc{border:1.5px solid var(--line);border-radius:22px;padding:18px;background:var(--surface);box-shadow:var(--shadow-md)}
.newc .big{font-size:clamp(28px,7.5vw,40px);font-weight:700;color:var(--ink);font-family:Fraunces,serif;overflow-wrap:anywhere}
.newc .mean{font-size:19px;font-weight:700;color:var(--delft);margin-top:4px}
.newc .ex{border-top:1px dashed var(--line-strong);padding-top:12px;margin-top:14px}

.answer{min-height:62px;border:1.5px dashed var(--line-strong);border-radius:16px;background:var(--surface);padding:10px;display:flex;flex-wrap:wrap;gap:8px;align-content:flex-start;margin-bottom:16px}
.bank{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
.tile{min-height:46px;padding:0 14px;border-radius:12px;border:2px solid var(--line);border-bottom-width:4px;background:var(--surface);color:var(--ink);font-size:16px;font-weight:700}
.tile.used{visibility:hidden}
.tinput{width:100%;min-height:104px;border-radius:16px;border:2px solid var(--line);background:var(--surface);color:var(--ink);padding:14px;font:500 16px Plus Jakarta Sans,sans-serif;resize:none}
.micbig{display:grid;justify-items:center;gap:12px;margin-top:10px}
.micbig .mic{width:100%;min-height:58px;font-size:16.5px;border-radius:16px;justify-content:center}
.heardx{min-height:26px;font-size:16px;text-align:center;color:var(--ink-2);font-weight:600}
.skipl{background:none;border:0;color:var(--mute);text-decoration:underline;font-weight:600;min-height:42px}

.lfoot{flex:none;border-top:1.5px solid var(--line);background:var(--surface);padding:12px 16px calc(12px + env(safe-area-inset-bottom))}
.lfoot .in{max-width:660px;margin:0 auto;display:flex;flex-direction:column;gap:10px}
.lfoot.ok{background:color-mix(in srgb,#16a34a 15%,var(--surface));border-color:transparent}
.lfoot.bad{background:color-mix(in srgb,#e5484d 14%,var(--surface));border-color:transparent}
.lfb{display:none;font-weight:800;font-size:18px}
.lfb small{display:block;font-weight:600;font-size:14.5px;margin-top:3px}
.lfoot.ok .lfb{display:block;color:var(--ok)}
.lfoot.bad .lfb{display:block;color:var(--bad)}
.lbtn{min-height:52px;border:0;border-radius:15px;background:#16a34a;color:#fff;font-weight:800;font-size:16px;letter-spacing:.04em;box-shadow:0 4px 0 #15803d;width:100%}
.lbtn:disabled{background:var(--surface-3);color:var(--mute);box-shadow:0 4px 0 var(--line-strong)}
.lfoot.bad .lbtn{background:#e5484d;box-shadow:0 4px 0 #b91c1c}

.lend{text-align:center;padding-top:14px}
.lend h2{font-family:Fraunces,serif;font-size:clamp(26px,7vw,36px);color:#d79a00;margin:8px 0 16px}
.lend .tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:0 auto 16px;max-width:440px}
.lend .tiles div{background:var(--surface);border:1.5px solid var(--line);border-radius:16px;padding:12px 6px}
.lend .tiles b{display:block;font-size:23px}
.lend .tiles span{font-size:11.5px;color:var(--mute);font-weight:800}
.lend .wl{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}
.lend .wl button{background:var(--surface);border:1px solid var(--line);color:var(--ink);border-radius:99px;padding:6px 13px;font-weight:700;font-size:13.5px}
.trophy{width:96px;height:96px;margin:0 auto}
`;
document.head.appendChild(Object.assign(document.createElement('style'), { textContent: css }));

/* ---------- Ikon ---------- */
const I = {
  star: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.2 1.3-6.6L2.5 9.3l6.6-.8z"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 018 0v2.5" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>',
  trophy: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 3h10v2h3v3a4 4 0 01-4 4h-.3A5 5 0 0113 15v3h3v3H8v-3h3v-3a5 5 0 01-2.7-3H8a4 4 0 01-4-4V5h3zm-1 4v1a2 2 0 002 2V7zm12 0v3a2 2 0 002-2V7z"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M9 8h6M9 12h6M9 16h4"/><path d="M3 7h3M3 12h3M3 17h3"/></svg>',
  flame: '<svg viewBox="0 0 24 24"><path fill="#ff6b1a" d="M12 2c1 4 6 6 6 12a6 6 0 01-12 0c0-3 1.5-5 3-6.5C9 10 10 11 11 11c0-3 0-6 1-9z"/><path fill="#ffc800" d="M12 12c.5 2 3 3 3 5.5a3 3 0 01-6 0c0-1.6 1-2.6 2-3.4.3.9.8 1.4 1.3 1.4 0-1.3-.3-2.3-.3-3.5z"/></svg>',
  flameOff: '<svg viewBox="0 0 24 24"><path fill="currentColor" opacity=".3" d="M12 2c1 4 6 6 6 12a6 6 0 01-12 0c0-3 1.5-5 3-6.5C9 10 10 11 11 11c0-3 0-6 1-9z"/></svg>',
  xp: '<svg viewBox="0 0 24 24"><path fill="#f2b705" d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg>',
  words: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3" fill="#173b8f"/><path d="M7 9h10M7 13h7" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>',
  sound: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11"/></svg>',
  turtle: '<svg viewBox="0 0 24 24" fill="currentColor"><ellipse cx="11" cy="13" rx="7" ry="5"/><circle cx="19.5" cy="12" r="2.3"/><rect x="5" y="16.5" width="3" height="3" rx="1.2"/><rect x="13" y="16.5" width="3" height="3" rx="1.2"/></svg>',
  flagNL: '<svg viewBox="0 0 30 20"><rect width="30" height="20" fill="#21468b"/><rect width="30" height="13.3" fill="#fff"/><rect width="30" height="6.7" fill="#ae1c28"/></svg>'
};
const windmill = () => `<svg viewBox="0 0 110 150" aria-hidden="true">
  <ellipse cx="55" cy="145" rx="40" ry="5" fill="currentColor" opacity=".12"/>
  <path d="M40 145 L46 70 H64 L70 145 Z" style="fill:var(--uc)" opacity=".85"/>
  <path d="M46 70 L55 56 L64 70 Z" style="fill:var(--uc)"/>
  <rect x="51" y="118" width="9" height="27" rx="4" fill="#000" opacity=".25"/>
  <g transform="translate(55 64)"><g class="sails">
    <rect x="-4" y="-52" width="8" height="52" rx="2" fill="#fff" style="stroke:var(--uc)" stroke-width="2"/>
    <rect x="-4" y="0" width="8" height="52" rx="2" fill="#fff" style="stroke:var(--uc)" stroke-width="2"/>
    <rect x="-52" y="-4" width="52" height="8" rx="2" fill="#fff" style="stroke:var(--uc)" stroke-width="2"/>
    <rect x="0" y="-4" width="52" height="8" rx="2" fill="#fff" style="stroke:var(--uc)" stroke-width="2"/>
  </g><circle r="5" style="fill:var(--uc)"/></g></svg>`;
const tulips = () => `<svg viewBox="0 0 110 150" aria-hidden="true">
  <ellipse cx="55" cy="145" rx="44" ry="5" fill="currentColor" opacity=".12"/>
  ${[[30, 70, '#e5484d'], [55, 52, '#ff6b1a'], [80, 74, 'var(--uc)']].map(([x, y, f]) => `
  <path d="M${x} 145 V${y + 18}" stroke="#16a34a" stroke-width="4"/>
  <path d="M${x} ${y + 60} q-14 -6 -16 -22 q12 4 16 16" fill="#22c55e"/>
  <path d="M${x - 11} ${y} q0 20 11 20 q11 0 11 -20 l-5 6 l-6 -8 l-6 8 z" style="fill:${f}"/>`).join('')}
</svg>`;
document.head.appendChild(Object.assign(document.createElement('style'), { textContent: '.sails{animation:spin 9s linear infinite;transform-origin:0 0}@keyframes spin{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){.sails{animation:none}}' }));

/* ---------- Susunan Unit & Pelajaran ---------- */
const SECTIONS = [
  { t: 'Dasar', c: 'light-dark(#173b8f,#3d72e6)', parts: [['sapaan', 0, 24], ['angka', 0, 48], ['ganti'], ['tanya'], ['warna', 0, 24], ['frasa', 0, 48]] },
  { t: 'Sehari-hari', c: 'light-dark(#d9580d,#f07f2e)', parts: [['frasa', 48, 192], ['orang', 0, 96], ['makanan', 0, 192], ['waktu', 0, 96], ['rumah', 0, 192], ['rasa', 0, 48], ['kerja', 0, 288]] },
  { t: 'Di Luar Rumah', c: 'light-dark(#0d7a6b,#1fae9f)', parts: [['tempat', 0, 192], ['belanja', 0, 96], ['pakaian'], ['benda', 0, 192], ['tubuh', 0, 144], ['hewan'], ['alam', 0, 144], ['sifat', 0, 240]] },
  { t: 'Sekolah, Kerja & Tata Bahasa', c: 'light-dark(#ad2852,#e2607f)', parts: [['sekolah', 0, 192], ['hobi'], ['sambung', 0, 240], ['umum', 0, 240], ['serapan', 0, 96], ['kerja', 288, 624], ['sifat', 240, 432]] },
  { t: 'Percakapan Lanjut & Mahir', c: 'light-dark(#5b3ec8,#8f75f5)', parts: [['sambung', 240], ['frasa', 192], ['serapan', 96], ['kerja', 624], ['sifat', 432], ['makanan', 192], ['rumah', 192], ['tempat', 192], ['benda', 192], ['umum', 240], ['sekolah', 192], ['belanja', 96], ['alam', 144], ['tubuh', 144], ['orang', 96], ['waktu', 96], ['angka', 48], ['rasa', 48], ['warna', 24], ['sapaan', 24]] }
];
const byCat = {};
W.forEach(w => (byCat[w.cat] = byCat[w.cat] || []).push(w));
const used = new Set();
const UNITS = [];
SECTIONS.forEach((s, si) => {
  const lists = s.parts.map(([cat, a = 0, b]) => {
    const arr = (byCat[cat] || []).slice(a, b).filter(w => !used.has(w.i));
    arr.forEach(w => used.add(w.i));
    const ch = [];
    for (let i = 0; i < arr.length; i += UNIT_SIZE) ch.push(arr.slice(i, i + UNIT_SIZE));
    if (ch.length > 1 && ch[ch.length - 1].length < 12) { const last = ch.pop(); ch[ch.length - 1] = ch[ch.length - 1].concat(last); }
    return ch.map(words => ({ cat, words }));
  }).filter(l => l.length);
  for (let r = 0; lists.some(l => l[r]); r++) for (const l of lists) if (l[r]) UNITS.push({ ...l[r], si, color: s.c, section: s.t });
});
const rest = W.filter(w => !used.has(w.i));
if (rest.length) {
  const cats = [...new Set(rest.map(w => w.cat))];
  cats.forEach(cat => { const arr = rest.filter(w => w.cat === cat); for (let i = 0; i < arr.length; i += UNIT_SIZE) UNITS.push({ cat, words: arr.slice(i, i + UNIT_SIZE), si: SECTIONS.length, color: 'light-dark(#5b4bc4,#8f80f0)', section: 'Tambahan' }); });
}
const catCount = {}, catSeen = {};
UNITS.forEach(u => catCount[u.cat] = (catCount[u.cat] || 0) + 1);
const unitNo = {};
const NODES = [];
UNITS.forEach((u, ui) => {
  catSeen[u.cat] = (catSeen[u.cat] || 0) + 1;
  u.title = (CATS[u.cat] || u.cat) + (catCount[u.cat] > 1 ? ' ' + catSeen[u.cat] : '');
  unitNo[u.si] = (unitNo[u.si] || 0) + 1; u.no = unitNo[u.si];
  const ls = [];
  for (let i = 0; i < u.words.length; i += LESSON_SIZE) ls.push(u.words.slice(i, i + LESSON_SIZE));
  if (ls.length > 1 && ls[ls.length - 1].length < 3) { const last = ls.pop(); ls[ls.length - 1] = ls[ls.length - 1].concat(last); }
  u.nodes = [];
  ls.forEach((words, li) => { const n = { type: 'lesson', unit: ui, li, total: ls.length, words, key: 'L:' + words[0].nl + '|' + words[0].id }; u.nodes.push(n); NODES.push(n); });
  if (ls.length > 1) { const n = { type: 'test', unit: ui, words: u.words, key: 'T:' + u.words[0].nl + '|' + u.words[0].id }; u.nodes.push(n); NODES.push(n); }
});
NODES.forEach((n, i) => n.idx = i);

/* ---------- Progres ---------- */
const blank = () => ({ done: {}, xp: 0, streak: 0, last: '', day: '', dayXp: 0 });
let P = Object.assign(blank(), K.store.get('progress', {}));
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
let remote = null, writing = Promise.resolve();
function save() {
  K.store.set('progress', P);
  if (remote) { const data = JSON.parse(JSON.stringify(P)); writing = writing.then(() => remote.set(data)).catch(() => {}); }
}
(async () => {
  try {
    if (!window.claude || !claude.use) return;
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    if (!db || !user) return;
    const id = await user.id(); if (!id) return;
    const ref = db.doc('data/users/' + id + '/progress');
    const snap = await ref.get();
    remote = ref;
    if (snap.exists) {
      const d = snap.data() || {};
      if ((d.xp || 0) > (P.xp || 0)) { P = Object.assign(blank(), JSON.parse(JSON.stringify(d))); K.store.set('progress', P); renderPath(false); }
      else if ((P.xp || 0) > (d.xp || 0)) save();
    } else if (P.xp > 0) save();
  } catch (e) { remote = null; }
})();
const streakNow = () => (P.last === today() || P.last === yesterday()) ? P.streak : 0;
const dayXp = () => P.day === today() ? P.dayXp : 0;
const curIdx = () => { const i = NODES.findIndex(n => !P.done[n.key]); return i < 0 ? NODES.length : i; };
const learned = () => NODES.reduce((a, n) => a + (n.type === 'lesson' && P.done[n.key] ? n.words.length : 0), 0);

/* ---------- Render Jalur ---------- */
const view = $('#v-belajar');
const OFFS = [0, -52, -84, -52, 0, 52, 84, 52];
let openPop = null;
function renderPath(scroll) {
  const ci = curIdx(), dx = dayXp();
  let html = `<div class="bstats">
    <div class="bstat"><span class="bflag">${I.flagNL}</span><div>NL<small>Bebas Latih</small></div></div>
    <div class="bstat">${streakNow() ? I.flame : I.flameOff}<div>${streakNow()}<small>Hari Beruntun</small></div></div>
    <div class="bstat">${I.xp}<div>${P.xp}<small>Total XP</small></div></div>
    <div class="bstat">${I.words}<div>${learned()}<small>Kata Dikuasai</small></div></div>
    <div class="bgoal"><span>🎯 Target Harian</span><span class="gbar"><i style="width:${Math.min(100, dx / DAILY_GOAL * 100)}%"></i></span><b>${dx}/${DAILY_GOAL} XP</b></div>
  </div>
  <div class="ubanner" id="ubanner"><div class="ut"><small id="ubSub"></small><b id="ubTitle"></b></div><button type="button" id="ubList" title="Lihat daftar kata & pelafalan unit ini" aria-label="Daftar kata unit ini">${I.book}</button></div>`;
  UNITS.forEach((u, ui) => {
    html += `<section class="unit" data-u="${ui}" style="--uc:${u.color}">`;
    if (ui > 0) html += `<div class="udiv">${esc(u.title)}</div>`;
    html += `<div class="nodes">`;
    u.nodes.forEach((n, k) => {
      const st = P.done[n.key] ? 'done' : (n.idx === ci ? 'cur' : (n.idx < ci ? 'done' : 'locked'));
      const icon = n.type === 'test' ? I.trophy : st === 'done' ? I.check : st === 'locked' ? I.lock : I.star;
      const label = n.type === 'test' ? `Ujian unit ${esc(u.title)}` : `Pelajaran ${n.li + 1} dari ${n.total}, ${esc(u.title)}`;
      html += `<div class="nwrap${st === 'cur' ? ' hs' : ''}" style="--rx:${OFFS[k % OFFS.length]}px"><button type="button" class="node ${st}${n.type === 'test' ? ' test' : ''}" data-n="${n.idx}" aria-label="${label}">${icon}</button>${st === 'cur' ? `<span class="start">${P.xp ? 'LANJUTKAN' : 'MULAI DI SINI'}</span>` : ''}</div>`;
    });
    html += `</div><div class="deco ${ui % 2 ? 'l' : 'r'}" style="color:var(--ink)">${ui % 3 === 1 ? tulips() : windmill()}</div></section>`;
  });
  html += `<p class="bend">Seluruh ${W.length.toLocaleString('id-ID')} kosakata Belanda tersusun bertahap tanpa batas nyawa — bebas salah &amp; ulangi sampai paham.</p>`;
  view.innerHTML = html;
  $('#ubList').addEventListener('click', () => showWords(curUnit));
  updBanner();
  if (scroll) requestAnimationFrame(() => { const el = view.querySelector('.node.cur'); if (el) el.scrollIntoView({ block: 'center' }); updBanner(); });
}
let curUnit = 0;
function updBanner() {
  const b = $('#ubanner'); if (!b) return;
  const top = b.getBoundingClientRect().bottom + 10;
  let u = 0;
  view.querySelectorAll('.unit').forEach(s => { if (s.getBoundingClientRect().top < top) u = +s.dataset.u; });
  if (u === curUnit && b.dataset.set) return;
  curUnit = u; b.dataset.set = 1;
  const U = UNITS[u];
  b.style.setProperty('--uc', U.color);
  $('#ubSub').textContent = `BAGIAN ${U.si + 1}, UNIT ${U.no} · ${U.section.toUpperCase()}`;
  $('#ubTitle').textContent = U.title;
}
let ticking = false;
window.addEventListener('scroll', () => { if (ticking || document.body.dataset.v !== 'belajar') return; ticking = true; requestAnimationFrame(() => { ticking = false; updBanner(); }); }, { passive: true });

view.addEventListener('click', e => {
  const startBtn = e.target.closest('[data-go]');
  if (startBtn) { closePop(); startLesson(NODES[+startBtn.dataset.go]); return; }
  const nb = e.target.closest('.node');
  if (!nb) return;
  const n = NODES[+nb.dataset.n];
  if (openPop && openPop.dataset.n === nb.dataset.n) { closePop(); return; }
  closePop();
  const ci = curIdx();
  const locked = n.idx > ci && !P.done[n.key];
  const U = UNITS[n.unit];
  const pop = document.createElement('div');
  pop.className = 'pop' + (locked ? ' locked' : '');
  pop.dataset.n = nb.dataset.n;
  const preview = n.words.slice(0, 4).map(w => w.nl).join(' · ') + (n.words.length > 4 ? ' …' : '');
  if (n.type === 'test') pop.innerHTML = `<h4>🏆 Ujian Unit</h4><p>${locked ? 'Selesaikan semua pelajaran di unit ini terlebih dahulu.' : `Uji penguasaan ${n.words.length} kata dari “${esc(U.title)}” tanpa batas nyawa.`}</p>${locked ? '' : `<button type="button" data-go="${n.idx}">${P.done[n.key] ? 'ULANGI +10 XP' : 'MULAI UJIAN +20 XP'}</button>`}`;
  else pop.innerHTML = `<h4>${esc(U.title)}</h4><p>Pelajaran ${n.li + 1} dari ${n.total}<br><b>${esc(preview)}</b></p>${locked ? '<p style="margin:0">Selesaikan pelajaran sebelumnya untuk membuka ini.</p>' : `<button type="button" data-go="${n.idx}">${P.done[n.key] ? 'LATIH LAGI +5 XP' : 'MULAI PELAJARAN +10 XP'}</button>`}`;
  nb.parentElement.appendChild(pop);
  nb.parentElement.style.zIndex = 12;
  openPop = pop;
});
function closePop() { if (openPop) { openPop.parentElement.style.zIndex = ''; openPop.remove(); openPop = null; } }
document.addEventListener('click', e => { if (openPop && !e.target.closest('.pop') && !e.target.closest('.node')) closePop(); });

/* ---------- Daftar Kata Unit ---------- */
const ws = document.createElement('div');
ws.className = 'wsheet'; ws.hidden = true;
document.body.appendChild(ws);
function showWords(ui) {
  const U = UNITS[ui];
  ws.innerHTML = `<div class="panel" role="dialog" aria-label="Daftar kata unit">
    <div class="grab"></div>
    <div style="display:flex;justify-content:space-between;align-items:start;gap:8px">
      <div><small style="color:var(--mute);font-weight:800">BAGIAN ${U.si + 1}, UNIT ${U.no}</small><h3>${esc(U.title)}</h3></div>
      <button type="button" class="lx" data-close aria-label="Tutup">✕</button>
    </div>
    <p class="note" style="margin:0">${U.words.length} kosakata di unit ini. Ketuk tombol suara untuk mendengar pelafalan Belanda.</p>
    <ul>${U.words.map(w => `<li><span><b>${esc(w.nl)}</b><em>${esc(w.id)} · ${esc(w.ph)}</em></span><button type="button" class="spk s" data-say="${w.i}" aria-label="Dengarkan">${I.sound}</button><button type="button" class="spk s" data-slow="${w.i}" aria-label="Dengarkan pelan">${I.turtle}</button></li>`).join('')}</ul>
  </div>`;
  ws.hidden = false;
}
ws.addEventListener('click', e => {
  if (e.target === ws || e.target.closest('[data-close]')) { ws.hidden = true; return; }
  const s = e.target.closest('[data-say]'); if (s) speak(W[+s.dataset.say].nl);
  const sl = e.target.closest('[data-slow]'); if (sl) speak(W[+sl.dataset.slow].nl, 1);
});

/* ---------- Pembuat Soal ---------- */
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const clean = s => s.replace(/…/g, '').replace(/\s+/g, ' ').trim();
function others(w, pool, n, field) {
  const seen = new Set([norm(w[field])]); const out = [];
  for (const src of [shuffle(pool), shuffle(byCat[w.cat] || []), shuffle(W)]) {
    for (const x of src) { if (out.length >= n) break; const k = norm(x[field]); if (!k || seen.has(k)) continue; seen.add(k); out.push(x); }
    if (out.length >= n) break;
  }
  return out;
}
const tokens = s => s.split(/\s+/).map(t => t.replace(/^[“"'(]+|[.,!?;:”"')]+$/g, '')).filter(Boolean);
function mk(type, w, pool) {
  if (type === 'mcqid') return { t: type, w, opts: shuffle([w, ...others(w, pool, 3, 'id')]) };
  if (type === 'mcqnl' || type === 'listen') return { t: type, w, opts: shuffle([w, ...others(w, pool, 3, 'nl')]) };
  if (type === 'type') return { t: type, w };
  if (type === 'speak') return { t: type, w };
  if (type === 'build') {
    const tk = tokens(w.exNl); const have = new Set(tk.map(norm));
    const extra = []; for (const x of shuffle(pool.concat(byCat[w.cat] || []))) { for (const t of tokens(x.exNl)) { if (extra.length < 3 && !have.has(norm(t))) { have.add(norm(t)); extra.push(t); } } if (extra.length >= 3) break; }
    return { t: type, w, tiles: shuffle(tk.concat(extra)) };
  }
}
const canBuild = w => { const n = tokens(w.exNl).length; return n >= 3 && n <= 9; };
const canType = w => !/[…\/]/.test(w.nl) && w.nl.length <= 22;
function buildLesson(n) {
  const L = n.words, steps = [];
  const cycle = ['mcqid', 'listen', 'mcqnl'];
  let c = 0;
  for (let i = 0; i < L.length; i += 2) {
    const grp = L.slice(i, i + 2);
    grp.forEach(w => steps.push({ t: 'new', w }));
    grp.forEach(w => steps.push(mk(cycle[c++ % 3], w, L)));
  }
  if (L.length >= 4) steps.push({ t: 'match', ws: shuffle(L).slice(0, 4) });
  const b = shuffle(L).find(canBuild); if (b) steps.push(mk('build', b, L));
  const ty = shuffle(L).find(canType); if (ty) steps.push(mk('type', ty, L));
  steps.push(mk('mcqid', pick(L), L));
  if (K.canSpeak()) steps.push(mk('speak', pick(L), L));
  return steps;
}
function buildTest(n) {
  const L = shuffle(n.words), steps = [];
  const kinds = ['mcqid', 'listen', 'mcqnl', 'type', 'build', 'mcqid', 'listen', 'mcqnl', 'match', 'type', 'build', 'mcqnl', 'mcqid', 'speak'];
  let k = 0;
  for (const kind of kinds) {
    if (kind === 'match') { steps.push({ t: 'match', ws: L.slice(0, 4) }); continue; }
    if (kind === 'speak' && !K.canSpeak()) continue;
    let w = L[k++ % L.length];
    if (kind === 'build' && !canBuild(w)) { w = L.find(canBuild); if (!w) continue; }
    if (kind === 'type' && !canType(w)) { w = L.find(canType); if (!w) continue; }
    steps.push(mk(kind, w, n.words));
  }
  return steps;
}

/* ---------- Efek Suara Umpan Balik ---------- */
let actx = null;
function beep(ok) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume().catch(() => {});
    const t = actx.currentTime;
    (ok ? [[587.33, 0], [880, .09]] : [[220, 0], [174.61, .12]]).forEach(([f, d]) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = ok ? 'sine' : 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(.0001, t + d); g.gain.exponentialRampToValueAtTime(ok ? .16 : .08, t + d + .02); g.gain.exponentialRampToValueAtTime(.0001, t + d + .22);
      o.connect(g).connect(actx.destination); o.start(t + d); o.stop(t + d + .25);
    });
  } catch (e) {}
}

/* ---------- Layar Sesi Pelajaran Tanpa Nyawa ---------- */
const LS = document.createElement('div');
LS.id = 'lesson'; LS.hidden = true;
LS.innerHTML = `<div class="lh"><button type="button" class="lx" id="lClose" aria-label="Keluar dari pelajaran">✕</button><div class="lbar" role="progressbar" aria-label="Kemajuan pelajaran"><i id="lBar"></i></div><div class="lstep" id="lStep" title="Langkah soal">1/1</div></div>
<div class="lbody" id="lBody"></div>
<div class="lfoot" id="lFoot"><div class="in"><div class="lfb" id="lFb"></div><button type="button" class="lbtn" id="lBtn" disabled>PERIKSA</button></div></div>`;
document.body.appendChild(LS);
const lBody = $('#lBody'), lBtn = $('#lBtn'), lFoot = $('#lFoot'), lFb = $('#lFb');
let S = null;

function startLesson(n) {
  const steps = n.type === 'test' ? buildTest(n) : buildLesson(n);
  S = { n, steps, i: 0, right: 0, wrong: 0, graded: 0, t0: Date.now(), phase: 'q', ans: null };
  LS.hidden = false; document.body.style.overflow = 'hidden';
  renderStep();
}
function endSession() {
  K.stopListen();
  DA.stop();
  LS.hidden = true; document.body.style.overflow = ''; S = null;
  renderPath(true);
}
$('#lClose').addEventListener('click', () => {
  if (S && S.phase !== 'end' && S.i > 0 && !confirmBox()) return;
  endSession();
});
function confirmBox() {
  if (LS.querySelector('.lquit')) return true;
  const d = document.createElement('div');
  d.className = 'pop lquit'; d.style.cssText = 'position:fixed;top:76px;left:50%;transform:translateX(-50%);background:var(--surface);color:var(--ink);border:2px solid var(--line-strong);z-index:80';
  d.innerHTML = '<h4>Keluar dari sesi belajar?</h4><p>Kemajuan pelajaran yang sedang berjalan belum tersimpan.</p><div style="display:grid;gap:8px"><button type="button" id="qStay" style="background:#16a34a;color:#fff">LANJUT BELAJAR</button><button type="button" id="qQuit" style="background:transparent;color:#e5484d;box-shadow:none">KELUAR</button></div>';
  LS.appendChild(d);
  d.querySelector('#qStay').onclick = () => d.remove();
  d.querySelector('#qQuit').onclick = () => { d.remove(); endSession(); };
  return false;
}
function setFoot(state, msg, sub, label, enabled) {
  lFoot.className = 'lfoot' + (state ? ' ' + state : '');
  lFb.innerHTML = msg ? esc(msg) + (sub ? `<small>${sub}</small>` : '') : '';
  lBtn.textContent = label; lBtn.disabled = !enabled;
}
const spkBtns = text => `<button type="button" class="spk" data-say="${esc(text)}" title="Putar normal" aria-label="Dengarkan">${I.sound}</button><button type="button" class="spk s" data-slow="${esc(text)}" title="Putar pelan" aria-label="Dengarkan pelan">${I.turtle}</button>`;
const PRAISE = ['Benar!', 'Bagus sekali!', 'Hebat!', 'Mantap!', 'Tepat sekali!', 'Goed gedaan!'];

function renderStep() {
  const st = S.steps[S.i];
  if (S.steps[S.i + 1]?.w) DA.preload(S.steps[S.i + 1].w.nl);
  $('#lBar').style.width = (S.i / S.steps.length * 100) + '%';
  $('#lStep').textContent = `${S.i + 1}/${S.steps.length}`;
  S.phase = 'q'; S.ans = null;
  lBody.scrollTop = 0;
  const w = st.w;
  let h = '';
  if (st.t === 'new') {
    const tips = DA.analyzeDutchWord(w.nl);
    const ipa = DA.approxDutchIPA(w.ph);
    h = `<span class="ltag">✨ KATA BARU</span>
      <div class="newc">
        <div style="display:flex;justify-content:space-between;gap:12px;align-items:start">
          <div>
            <div class="big">${esc(w.nl)}</div>
            <div class="mean">${esc(w.id)}</div>
          </div>
          <div style="display:flex;gap:8px">${spkBtns(w.nl)}</div>
        </div>
        <div class="pron-box" style="margin:14px 0 0">
          <div class="pron-row"><span class="pron-label">Cara Baca &amp; Tekanan</span>${ipa ? `<span class="ipa-badge">${esc(ipa)}</span>` : ''}</div>
          <div class="ph-line">${DA.formatPhoneticHTML(w.ph, esc)}</div>
          ${tips.length ? `<div class="pron-tips">${tips.map(t => `<div class="pron-tip"><code>${esc(t.badge)}</code><span>${esc(t.desc)}</span></div>`).join('')}</div>` : ''}
        </div>
        <div class="ex">
          <b style="font-size:16.5px">${esc(w.exNl)}</b>
          <div class="note" style="margin-top:2px">${esc(w.exId)}</div>
          <div style="display:flex;gap:8px;margin-top:10px">
            <button type="button" class="spk s" data-say="${esc(w.exNl)}" aria-label="Dengarkan kalimat">${I.sound}</button>
            <button type="button" class="spk s" data-slow="${esc(w.exNl)}" aria-label="Dengarkan kalimat pelan">${I.turtle}</button>
          </div>
        </div>
      </div>`;
    setFoot('', '', '', 'LANJUT', true);
    setTimeout(() => S && S.steps[S.i] === st && speak(w.nl), 220);
  } else if (st.t === 'mcqid') {
    h = `<span class="ltag">${st._retried ? '🔁 ULANGI KATA' : 'PILIH ARTI'}</span><h2 class="lq">Apa arti kata Belanda ini?</h2><div class="lword">${spkBtns(w.nl)}<div><span class="big">${esc(w.nl)}</span><div class="note">${esc(w.ph)}</div></div></div><div class="opts">${st.opts.map((o, k) => `<button type="button" class="opt" data-o="${k}" aria-pressed="false"><kbd>${k + 1}</kbd>${esc(o.id)}</button>`).join('')}</div>`;
    setFoot('', '', '', 'PERIKSA', false);
    setTimeout(() => S && S.steps[S.i] === st && speak(w.nl), 220);
  } else if (st.t === 'mcqnl') {
    h = `<span class="ltag">${st._retried ? '🔁 ULANGI KATA' : 'TERJEMAHKAN'}</span><h2 class="lq">Bagaimana mengucapkan “${esc(w.id)}” dalam bahasa Belanda?</h2><div class="opts">${st.opts.map((o, k) => `<button type="button" class="opt" data-o="${k}" aria-pressed="false"><kbd>${k + 1}</kbd>${esc(o.nl)}</button>`).join('')}</div>`;
    setFoot('', '', '', 'PERIKSA', false);
  } else if (st.t === 'listen') {
    h = `<span class="ltag">🎧 DENGARKAN</span><h2 class="lq">Pilih kata yang kamu dengar</h2><div class="lword" style="justify-content:center;padding:20px"><button type="button" class="spk big" data-say="${esc(w.nl)}" aria-label="Putar suara">${I.sound}</button><button type="button" class="spk s" data-slow="${esc(w.nl)}" aria-label="Putar pelan">${I.turtle}</button></div><div class="opts">${st.opts.map((o, k) => `<button type="button" class="opt" data-o="${k}" aria-pressed="false"><kbd>${k + 1}</kbd>${esc(o.nl)}</button>`).join('')}</div>`;
    setFoot('', '', '', 'PERIKSA', false);
    setTimeout(() => S && S.steps[S.i] === st && speak(w.nl), 220);
  } else if (st.t === 'match') {
    st.left = shuffle(st.ws); st.right = shuffle(st.ws); st.sel = null; st.ok = 0; st.miss = 0;
    h = `<span class="ltag">PASANGKAN</span><h2 class="lq">Ketuk pasangan kata Belanda &amp; artinya</h2><div class="mgrid">${st.left.map((x, k) => `<button type="button" class="opt" data-ml="${x.i}">${esc(x.nl)}</button><button type="button" class="opt" data-mr="${st.right[k].i}">${esc(st.right[k].id)}</button>`).join('')}</div>`;
    setFoot('', '', '', 'PERIKSA', false);
  } else if (st.t === 'build') {
    st.chosen = [];
    h = `<span class="ltag">SUSUN KALIMAT</span><h2 class="lq">Susun kalimat bahasa Belanda ini</h2><div class="lword">${spkBtns(w.exNl)}<span style="font-size:17px;font-weight:700">${esc(w.exId)}</span></div><div class="answer" id="lAns"></div><div class="bank">${st.tiles.map((t, k) => `<button type="button" class="tile" data-t="${k}">${esc(t)}</button>`).join('')}</div>`;
    setFoot('', '', '', 'PERIKSA', false);
  } else if (st.t === 'type') {
    h = `<span class="ltag">TULIS</span><h2 class="lq">Ketik dalam bahasa Belanda</h2><div class="lword"><span style="font-size:20px;font-weight:700">${esc(w.id)}</span></div><textarea class="tinput" id="lType" placeholder="Ketik kata bahasa Belanda…" autocapitalize="off" autocomplete="off" spellcheck="false"></textarea><p class="note">Boleh ditulis dengan atau tanpa artikel de/het.</p>`;
    setFoot('', '', '', 'PERIKSA', false);
  } else if (st.t === 'speak') {
    const target = w.nl.includes('…') ? w.exNl : w.nl;
    st.target = clean(target);
    h = `<span class="ltag">🎙️ UCAPKAN</span><h2 class="lq">Dengarkan lalu ucapkan dalam bahasa Belanda</h2><div class="lword">${spkBtns(st.target)}<div><span class="big" style="font-size:clamp(21px,5.5vw,29px)">${esc(st.target)}</span>${!w.nl.includes('…') && w.ph ? `<div class="note">${esc(w.ph)}</div>` : ''}</div></div><div class="micbig"><button type="button" class="btn or mic" id="lMic">🎤 Mulai Bicara Bahasa Belanda</button><div class="heardx" id="lHeard">Tekan tombol oranye lalu ucapkan dengan jelas</div><button type="button" class="skipl" id="lSkip">Lewati soal bicara untuk saat ini</button></div>`;
    setFoot('', '', '', 'PERIKSA', false);
  }
  lBody.innerHTML = h;
  if (st.t === 'type') setTimeout(() => { const t = $('#lType'); t && t.focus(); }, 80);
}

lBody.addEventListener('click', e => {
  if (!S) return;
  const st = S.steps[S.i];
  const say = e.target.closest('[data-say]'); if (say) { speak(say.dataset.say); return; }
  const slow = e.target.closest('[data-slow]'); if (slow) { speak(slow.dataset.slow, 1); return; }
  if (S.phase !== 'q') return;
  const o = e.target.closest('[data-o]');
  if (o) {
    lBody.querySelectorAll('[data-o]').forEach(b => b.setAttribute('aria-pressed', b === o));
    S.ans = +o.dataset.o; lBtn.disabled = false;
    if (st.t !== 'mcqid') speak(st.opts[S.ans].nl);
    return;
  }
  if (st.t === 'match') {
    const b = e.target.closest('[data-ml],[data-mr]'); if (!b || b.classList.contains('gone')) return;
    if (b.dataset.ml) speak(W[+b.dataset.ml].nl);
    if (!st.sel || (st.sel.dataset.ml && b.dataset.ml) || (st.sel.dataset.mr && b.dataset.mr)) {
      if (st.sel) st.sel.setAttribute('aria-pressed', 'false');
      st.sel = b; b.setAttribute('aria-pressed', 'true'); return;
    }
    const a = st.sel; st.sel = null; a.setAttribute('aria-pressed', 'false');
    const l = a.dataset.ml || b.dataset.ml, r = a.dataset.mr || b.dataset.mr;
    if (l === r) {
      [a, b].forEach(x => x.classList.add('good')); beep(true);
      setTimeout(() => [a, b].forEach(x => { x.classList.remove('good'); x.classList.add('gone'); }), 350);
      if (++st.ok === st.ws.length) { S.graded++; S.right++; S.phase = 'a'; setFoot('ok', pick(PRAISE), st.miss ? `${st.miss} kali salah pasang` : 'Semua pasangan tepat!', 'LANJUT', true); }
    } else {
      st.miss++; [a, b].forEach(x => x.classList.add('badx')); beep(false);
      setTimeout(() => [a, b].forEach(x => x.classList.remove('badx')), 450);
    }
    return;
  }
  if (st.t === 'build') {
    const t = e.target.closest('.tile'); if (!t) return;
    if (t.dataset.t !== undefined && !t.closest('#lAns')) {
      if (t.classList.contains('used')) return;
      t.classList.add('used'); st.chosen.push(+t.dataset.t);
      speak(st.tiles[+t.dataset.t]);
    } else if (t.dataset.a !== undefined) {
      const k = +t.dataset.a; st.chosen = st.chosen.filter(x => x !== k);
      lBody.querySelector(`.bank [data-t="${k}"]`).classList.remove('used');
    }
    $('#lAns').innerHTML = st.chosen.map(k => `<button type="button" class="tile" data-a="${k}">${esc(st.tiles[k])}</button>`).join('');
    lBtn.disabled = !st.chosen.length; return;
  }
  if (st.t === 'speak') {
    if (e.target.closest('#lSkip')) { K.stopListen(); S.phase = 'a'; setFoot('', '', '', 'LANJUT', true); next(); return; }
    if (e.target.closest('#lMic')) {
      K.listen(said => {
        if (!S || S.steps[S.i] !== st) return;
        $('#lHeard').textContent = '“' + said + '”';
        S.ans = said; lBtn.disabled = false; check();
      }, live => { const hx = $('#lHeard'); if (hx) hx.textContent = live; });
    }
  }
});
lBody.addEventListener('input', e => { if (e.target.id === 'lType' && S && S.phase === 'q') { S.ans = e.target.value; lBtn.disabled = !e.target.value.trim(); } });

const variants = s => { const a = clean(s).split('/').map(x => x.trim()).filter(Boolean); return a.flatMap(x => [norm(x), norm(x.replace(/^(de|het|een)\s+/i, ''))]); };
const sim = (a, b) => { const m = a.length, n = b.length; if (!m || !n) return 0; let p = Array.from({ length: n + 1 }, (_, j) => j); for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return 1 - p[n] / Math.max(m, n); };

function check() {
  const st = S.steps[S.i], w = st.w;
  if (st.t === 'new') { next(); return; }
  if (S.phase === 'a') { next(); return; }
  let ok = false, sub = '', almost = false;
  if (st.t === 'mcqid' || st.t === 'mcqnl' || st.t === 'listen') {
    ok = st.opts[S.ans] === w;
    lBody.querySelectorAll('[data-o]').forEach((b, k) => { if (st.opts[k] === w) b.classList.add('good'); else if (k === S.ans) b.classList.add('badx'); });
    sub = ok ? `${esc(w.nl)} (${esc(w.ph)}) = ${esc(w.id)}` : `Jawaban benar: <b>${esc(st.t === 'mcqid' ? w.id : w.nl)}</b> (${esc(w.ph)})`;
  } else if (st.t === 'build') {
    const said = norm(st.chosen.map(k => st.tiles[k]).join(' '));
    ok = said === norm(w.exNl);
    sub = ok ? esc(w.exNl) : `Jawaban benar: <b>${esc(w.exNl)}</b>`;
  } else if (st.t === 'type') {
    const a = norm(S.ans || ''), va = variants(w.nl), aa = [a, norm((S.ans || '').replace(/^(de|het|een)\s+/i, ''))];
    ok = aa.some(x => va.includes(x));
    if (!ok && aa.some(x => va.some(v => sim(x, v) >= .8))) { ok = true; almost = true; }
    sub = almost ? `Hampir tepat! Ejaan lengkap: <b>${esc(w.nl)}</b>` : ok ? `${esc(w.nl)} = ${esc(w.id)}` : `Jawaban benar: <b>${esc(w.nl)}</b>`;
  } else if (st.t === 'speak') {
    const g = grade(st.target, S.ans || '');
    ok = g.score >= 70;
    sub = `Skor pelafalan: <b>${g.score}/100</b>` + (ok ? '' : ' · dengarkan lagi versi pelan lalu coba nanti');
  }
  S.phase = 'a';
  if (st.t === 'speak' && !ok) { beep(false); setFoot('bad', 'Hampir pas, lanjut dulu!', sub, 'LANJUT', true); return; }
  S.graded++;
  if (ok) {
    S.right++; beep(true);
    setFoot('ok', almost ? 'Hampir sempurna!' : pick(PRAISE), sub, 'LANJUT', true);
    if (st.t !== 'mcqid' && st.t !== 'speak') speak(st.t === 'build' ? w.exNl : w.nl);
  } else {
    S.wrong++; beep(false);
    setFoot('bad', 'Belum tepat — kita latih lagi di akhir sesi', sub, 'MENGERTI & LANJUT', true);
    // Ulangi maksimal 1 kali di akhir sesi tanpa mengurangi nyawa apa pun
    if (st.t !== 'speak' && !st._retried) {
      const retryStep = st.t === 'type' ? { t: 'type', w } : st.t === 'build' ? { ...st } : mk(st.t, w, S.n.words);
      retryStep._retried = true;
      S.steps.push(retryStep);
      $('#lStep').textContent = `${S.i + 1}/${S.steps.length}`;
    }
  }
  lBody.querySelectorAll('button.opt,.tile,#lType').forEach(b => { if (b.tagName === 'TEXTAREA') b.readOnly = true; });
}
function next() {
  K.stopListen();
  S.i++;
  if (S.i >= S.steps.length) { renderEnd(); return; }
  renderStep();
}
lBtn.addEventListener('click', () => { if (!S) return; if (S.phase === 'end') { endSession(); return; } if (S.phase === 'a' || S.steps[S.i].t === 'new') next(); else check(); });
document.addEventListener('keydown', e => {
  if (!S || LS.hidden) return;
  if (e.key === 'Enter' && !e.shiftKey && !lBtn.disabled) { e.preventDefault(); lBtn.click(); return; }
  if (/^[1-4]$/.test(e.key) && S.phase === 'q' && document.activeElement.tagName !== 'TEXTAREA') { const b = lBody.querySelector(`[data-o="${+e.key - 1}"]`); if (b) b.click(); }
  if (e.key === 'Escape') $('#lClose').click();
});

function award(xp) {
  const t = today();
  if (P.last !== t) { P.streak = P.last === yesterday() ? P.streak + 1 : 1; P.last = t; }
  if (P.day !== t) { P.day = t; P.dayXp = 0; }
  P.xp += xp; P.dayXp += xp;
}
function renderEnd() {
  const n = S.n, first = !P.done[n.key];
  const acc = S.graded ? Math.round(S.right / (S.right + S.wrong) * 100) : 100;
  let xp = n.type === 'test' ? (first ? 20 : 10) : (first ? 10 : 5);
  if (!S.wrong) xp += 5;
  P.done[n.key] = 1; award(xp); save();
  const secs = Math.round((Date.now() - S.t0) / 1000);
  S.phase = 'end';
  $('#lBar').style.width = '100%';
  $('#lStep').textContent = 'Selesai';
  lBody.innerHTML = `<div class="lend"><div class="trophy" style="color:#f2b705">${I.trophy}</div><h2>${n.type === 'test' ? 'Unit Selesai!' : S.wrong ? 'Pelajaran Selesai!' : 'Sempurna! Goed gedaan!'}</h2>
  <div class="tiles"><div><b style="color:#d79a00">+${xp}</b><span>XP</span></div><div><b style="color:#16a34a">${acc}%</b><span>AKURASI</span></div><div><b style="color:var(--delft)">${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}</b><span>WAKTU</span></div></div>
  <p class="note">🔥 ${streakNow()} hari beruntun · Target hari ini ${dayXp()}/${DAILY_GOAL} XP</p>
  <p style="font-weight:700;margin:18px 0 8px">Ketuk kata untuk mendengar lagi pelafalannya:</p>
  <div class="wl">${n.words.slice(0, 24).map(w => `<button type="button" data-say="${esc(w.nl)}">🔊 ${esc(w.nl)}</button>`).join('')}</div></div>`;
  setFoot('', '', '', 'SELESAI', true);
  beep(true);
}

/* ---------- Mulai ---------- */
let rendered = false;
function onView(v) { if (v === 'belajar') { renderPath(!rendered); rendered = true; } }
window.addEventListener('kb:view', e => onView(e.detail));
onView(document.body.dataset.v);
}
