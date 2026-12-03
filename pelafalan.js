// ============================================================
//  PELAFALAN.JS – Mesin Audio Bahasa Belanda (nl-NL), Analisis
//  Fonetik Otomatis, Normalisasi Angka Belanda, & Masterclass Bunyi
// ============================================================
(function () {
  'use strict';

  /* ---------- 1. Pembersih Teks Sebelum Dikirim ke TTS Belanda ---------- */
  function cleanForDutchTTS(raw) {
    if (!raw) return '';
    let s = String(raw).trim();
    // Ganti garis miring alternatif (mis. "jij / je", "heer/mevrouw") menjadi jeda alami atau "of"
    s = s.replace(/\bheer\s*\/\s*mevrouw\b/gi, 'heer of mevrouw');
    s = s.replace(/\s+\/\s+/g, ', ');
    s = s.replace(/([a-zA-Zéëïöüáíóú])\s*\/\s*([a-zA-Zéëïöüáíóú])/g, '$1 of $2');
    // Ganti elipsis "…" di tengah kalimat menjadi jeda pendek, atau hapus di ujung
    s = s.replace(/\s*…\s*([?!.,])/g, '$1');
    s = s.replace(/\s*…\s*$/g, '');
    s = s.replace(/\s*…\s*/g, ', ');
    s = s.replace(/\s+/g, ' ').trim();
    return s;
  }

  /* Pecah teks panjang (>180 karakter) agar aman untuk endpoint audio cloud */
  function splitChunks(text, maxLen = 175) {
    const clean = cleanForDutchTTS(text);
    if (!clean) return [];
    if (clean.length <= maxLen) return [clean];
    const parts = clean.split(/(?<=[.!?।,;])\s+/);
    const out = [];
    let cur = '';
    for (const p of parts) {
      if ((cur + ' ' + p).trim().length <= maxLen) {
        cur = (cur + ' ' + p).trim();
      } else {
        if (cur) out.push(cur);
        if (p.length <= maxLen) cur = p;
        else {
          const words = p.split(/\s+/);
          cur = '';
          for (const w of words) {
            if ((cur + ' ' + w).trim().length <= maxLen) cur = (cur + ' ' + w).trim();
            else { if (cur) out.push(cur); cur = w; }
          }
        }
      }
    }
    if (cur) out.push(cur);
    return out;
  }

  /* ---------- 2. Mesin Audio Multi-Sumber Bahasa Belanda Asli ---------- */
  const audioCache = new Map(); // key -> url yang sudah terbukti berhasil
  const sharedAudio = typeof Audio !== 'undefined' ? new Audio() : null;
  if (sharedAudio) {
    sharedAudio.referrerPolicy = 'no-referrer';
    sharedAudio.preload = 'auto';
  }
  let audioUnlocked = false;
  function unlockMobileAudio() {
    if (audioUnlocked || !sharedAudio) return;
    audioUnlocked = true;
    try {
      sharedAudio.muted = true;
      sharedAudio.src = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
      const p = sharedAudio.play();
      if (p && p.then) p.then(() => { sharedAudio.pause(); sharedAudio.muted = false; }).catch(() => { sharedAudio.muted = false; });
      else sharedAudio.muted = false;
    } catch (e) {
      sharedAudio.muted = false;
    }
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('pointerdown', unlockMobileAudio, { once: true, passive: true });
    window.addEventListener('touchstart', unlockMobileAudio, { once: true, passive: true });
  }

  let currentAudio = null;
  let playToken = 0;
  let nlVoices = [];
  let stateListeners = [];

  const prefs = {
    engine: 'cloud', // 'cloud' | nama voice nl-NL
    rate: 1.0,       // 1.0 | 0.85 | 0.7
    autoSpeak: false
  };

  try {
    const saved = JSON.parse(localStorage.getItem('kb_audio_prefs') || '{}');
    if (saved.engine) prefs.engine = saved.engine;
    if (saved.rate) prefs.rate = Number(saved.rate) || 1.0;
    if (typeof saved.autoSpeak === 'boolean') prefs.autoSpeak = saved.autoSpeak;
  } catch (e) {}

  function savePrefs() {
    try { localStorage.setItem('kb_audio_prefs', JSON.stringify(prefs)); } catch (e) {}
  }

  function refreshVoices() {
    if (!('speechSynthesis' in window)) return;
    try {
      const all = speechSynthesis.getVoices() || [];
      // Hanya izinkan suara bahasa Belanda asli (nl-NL / nl-BE / nl), JANGAN pernah pakai suara Inggris!
      nlVoices = all
        .filter(v => /^nl([-_]|$)/i.test(v.lang))
        .sort((a, b) => {
          const score = v =>
            (/natural|neural|online/i.test(v.name) ? 40 : 0) +
            (/google/i.test(v.name) ? 30 : 0) +
            (/nl[-_]NL/i.test(v.lang) ? 20 : 10) +
            (v.localService ? 2 : 5);
          return score(b) - score(a);
        });
    } catch (e) {
      nlVoices = [];
    }
  }
  if ('speechSynthesis' in window) {
    refreshVoices();
    speechSynthesis.onvoiceschanged = refreshVoices;
  }

  function emitState(playing, text, mode) {
    document.body.classList.toggle('is-speaking', !!playing);
    stateListeners.forEach(fn => { try { fn({ playing, text: text || '', mode: mode || 'normal' }); } catch (e) {} });
  }

  function buildCloudUrls(chunk, slow) {
    const q = encodeURIComponent(chunk);
    const spd = slow ? '0.24' : (prefs.rate <= 0.75 ? '0.35' : '1');
    return [
      `https://translate.googleapis.com/translate_tts?ie=UTF-8&tl=nl&client=gtx&ttsspeed=${spd}&q=${q}`,
      `https://translate.google.com/translate_tts?ie=UTF-8&tl=nl&client=tw-ob&ttsspeed=${spd}&q=${q}`,
      `https://dict.youdao.com/dictvoice?le=nl&audio=${q}`
    ];
  }

  function stopAudio() {
    playToken++;
    if (currentAudio) {
      try {
        currentAudio.oncanplay = null;
        currentAudio.onended = null;
        currentAudio.onerror = null;
        currentAudio.pause();
      } catch (e) {}
      currentAudio = null;
    }
    if ('speechSynthesis' in window) {
      try { speechSynthesis.cancel(); } catch (e) {}
    }
    emitState(false, '');
  }

  function playSingleUrl(url, playbackRate, token) {
    return new Promise((resolve, reject) => {
      if (token !== playToken) return resolve(false);
      const a = sharedAudio || new Audio();
      a.muted = false;
      a.referrerPolicy = 'no-referrer';
      a.preload = 'auto';
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) { settled = true; try { a.pause(); } catch (e) {} reject(new Error('timeout')); }
      }, 7500);

      a.oncanplay = () => {
        clearTimeout(timer);
        if (token !== playToken) { settled = true; try { a.pause(); } catch (e) {} return resolve(false); }
        try {
          if ('preservesPitch' in a) a.preservesPitch = true;
          if ('webkitPreservesPitch' in a) a.webkitPreservesPitch = true;
          a.playbackRate = playbackRate;
        } catch (e) {}
      };
      a.onended = () => {
        clearTimeout(timer);
        if (!settled) { settled = true; resolve(true); }
      };
      a.onerror = () => {
        clearTimeout(timer);
        if (!settled) { settled = true; reject(new Error('audio_error')); }
      };
      currentAudio = a;
      a.src = url;
      const p = a.play();
      if (p && typeof p.catch === 'function') {
        p.catch(err => {
          clearTimeout(timer);
          if (!settled) { settled = true; reject(err); }
        });
      }
    });
  }

  async function playChunkCloud(chunk, slow, rateOverride, token) {
    const cacheKey = `${slow ? 'S' : 'N'}:${prefs.rate}:${chunk}`;
    const urls = buildCloudUrls(chunk, slow);
    if (audioCache.has(cacheKey)) {
      const cached = audioCache.get(cacheKey);
      urls.unshift(cached);
    }
    const baseRate = rateOverride || (slow ? 0.92 : prefs.rate);
    for (let i = 0; i < urls.length; i++) {
      if (token !== playToken) return false;
      const u = urls[i];
      // Jika fallback ke Youdao (tidak punya param ttsspeed), turunkan playbackRate saat mode pelan
      const effectiveRate = u.includes('youdao') && slow ? 0.68 : baseRate;
      try {
        const ok = await playSingleUrl(u, effectiveRate, token);
        if (ok) {
          audioCache.set(cacheKey, u);
          return true;
        }
      } catch (e) {
        // lanjut ke URL cadangan berikutnya
      }
    }
    return false;
  }

  function playWithVoice(text, voice, slow, pitch, token) {
    return new Promise((resolve) => {
      if (!voice || !('speechSynthesis' in window) || token !== playToken) return resolve(false);
      try {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.voice = voice;
        u.lang = voice.lang || 'nl-NL';
        u.rate = slow ? 0.62 : Math.min(1.05, prefs.rate * 0.96);
        if (pitch) u.pitch = pitch;
        u.onend = () => resolve(true);
        u.onerror = () => resolve(false);
        speechSynthesis.speak(u);
      } catch (e) {
        resolve(false);
      }
    });
  }

  async function speakDutch(rawText, opts = {}) {
    const slow = !!(opts === 1 || opts === true || (opts && opts.slow));
    const pitch = opts && opts.pitch ? opts.pitch : 1;
    const onDone = opts && opts.onDone;
    const text = cleanForDutchTTS(rawText);
    if (!text) return false;

    stopAudio();
    const myToken = ++playToken;
    emitState(true, rawText, slow ? 'slow' : 'normal');

    refreshVoices();
    const chosenVoice = prefs.engine !== 'cloud' ? nlVoices.find(v => v.name === prefs.engine) : null;

    let success = false;
    if (chosenVoice) {
      success = await playWithVoice(text, chosenVoice, slow, pitch, myToken);
    }

    if (!success && myToken === playToken) {
      const chunks = splitChunks(text);
      let allOk = true;
      for (const ch of chunks) {
        if (myToken !== playToken) break;
        const ok = await playChunkCloud(ch, slow, opts && opts.rate, myToken);
        if (!ok) { allOk = false; break; }
      }
      success = allOk;
    }

    // Jika cloud gagal (mis. sedang offline) dan ada suara nl-NL lokal di browser
    if (!success && myToken === playToken && nlVoices.length > 0) {
      success = await playWithVoice(text, nlVoices[0], slow, pitch, myToken);
    }

    if (myToken === playToken) {
      emitState(false, '');
      if (onDone) onDone(success);
    }
    return success;
  }

  /* Preload ringan untuk kata yang sedang dibuka supaya klik 🔊 terasa instan */
  function preloadDutch(rawText) {
    const text = cleanForDutchTTS(rawText);
    if (!text || text.length > 140 || prefs.engine !== 'cloud') return;
    const cacheKey = `N:${prefs.rate}:${text}`;
    if (audioCache.has(cacheKey)) return;
    const url = buildCloudUrls(text, false)[0];
    const a = new Audio();
    a.referrerPolicy = 'no-referrer';
    a.preload = 'metadata';
    a.src = url;
  }

  /* Eja per kata dengan highlight bertahap */
  async function speakWordByWord(rawText, onWordIndex) {
    const cleaned = String(rawText || '').replace(/…/g, '').trim();
    const rawWords = cleaned.split(/\s+/).filter(Boolean);
    if (!rawWords.length) return;
    stopAudio();
    const myToken = ++playToken;
    emitState(true, rawText, 'words');

    for (let i = 0; i < rawWords.length; i++) {
      if (myToken !== playToken) break;
      const w = rawWords[i].replace(/^[“"'(]+|[.,!?;:”"')]+$/g, '');
      if (!w || w === '/') continue;
      if (onWordIndex) onWordIndex(i, w);
      refreshVoices();
      const chosenVoice = prefs.engine !== 'cloud' ? nlVoices.find(v => v.name === prefs.engine) : null;
      let ok = false;
      if (chosenVoice) ok = await playWithVoice(w, chosenVoice, true, 1, myToken);
      if (!ok && myToken === playToken) ok = await playChunkCloud(w, true, 0.88, myToken);
      if (!ok && myToken === playToken && nlVoices.length) await playWithVoice(w, nlVoices[0], true, 1, myToken);
      if (myToken !== playToken) break;
      await new Promise(r => setTimeout(r, 280));
    }
    if (myToken === playToken) {
      if (onWordIndex) onWordIndex(-1, '');
      emitState(false, '');
    }
  }

  /* Putar dialog baris demi baris dengan highlight pembicara A & B */
  async function speakSequence(items, onLineIndex) {
    stopAudio();
    const myToken = ++playToken;
    emitState(true, 'dialog', 'dialog');
    for (let i = 0; i < items.length; i++) {
      if (myToken !== playToken) break;
      const [speaker, lineText] = items[i];
      const cleaned = cleanForDutchTTS(lineText);
      if (!cleaned) continue;
      if (onLineIndex) onLineIndex(i, speaker);

      refreshVoices();
      const chosenVoice = prefs.engine !== 'cloud' ? nlVoices.find(v => v.name === prefs.engine) : null;
      let ok = false;
      if (chosenVoice) {
        // Jika ada ≥2 suara Belanda, bedakan suara A & B
        const altVoice = speaker === 'B' && nlVoices.length > 1 ? nlVoices.find(v => v !== chosenVoice) || chosenVoice : chosenVoice;
        ok = await playWithVoice(cleaned, altVoice, false, speaker === 'A' ? 1.08 : 0.92, myToken);
      }
      if (!ok && myToken === playToken) {
        const chunks = splitChunks(cleaned);
        for (const ch of chunks) {
          if (myToken !== playToken) break;
          const rate = speaker === 'A' ? Math.min(1.06, prefs.rate * 1.02) : Math.max(0.84, prefs.rate * 0.94);
          ok = await playChunkCloud(ch, false, rate, myToken);
        }
      }
      if (!ok && myToken === playToken && nlVoices.length) {
        await playWithVoice(cleaned, nlVoices[0], false, speaker === 'A' ? 1.1 : 0.9, myToken);
      }
      if (myToken !== playToken) break;
      await new Promise(r => setTimeout(r, 380));
    }
    if (myToken === playToken) {
      if (onLineIndex) onLineIndex(-1, null);
      emitState(false, '');
    }
  }

  /* ---------- 3. Konversi Perkiraan IPA Belanda & Tips Bunyi Otomatis ---------- */
  function approxDutchIPA(ph) {
    if (!ph) return '';
    // Mengubah notasi cara baca ke simbol fonetik IPA Belanda yang rapi sebagai referensi tambahan
    const parts = String(ph).split(/\s+/).map(word => {
      const syls = word.split('-');
      const hasCaps = syls.length > 1 && syls.some(s => /[A-ZÖÜ]/.test(s) && s === s.toUpperCase());
      return syls.map(s => {
        const stressed = hasCaps && /[A-ZÖÜ]/.test(s) && s === s.toUpperCase();
        let x = s.toLowerCase();
        x = x
          .replace(/skh/g, 'sx')
          .replace(/kh/g, 'ɣ')
          .replace(/tsy/g, 'tʃ')
          .replace(/sy/g, 'ʃ')
          .replace(/zy/g, 'ʒ')
          .replace(/ng/g, 'ŋ')
          .replace(/öy/g, 'œy')
          .replace(/ey/g, 'eː')
          .replace(/ei/g, 'ɛi')
          .replace(/au/g, 'ɑu')
          .replace(/ü/g, 'y')
          .replace(/ö/g, 'øː')
          .replace(/y/g, 'j');
        return (stressed ? 'ˈ' : '') + x;
      }).join('.');
    });
    return '/' + parts.join(' ') + '/';
  }

  /* Deteksi otomatis aturan pelafalan yang muncul di dalam sebuah kata/frasa Belanda */
  function analyzeDutchWord(nl) {
    const tips = [];
    const clean = String(nl || '').replace(/…/g, '').trim();
    const lower = clean.toLowerCase();
    const bare = lower.replace(/^(de|het|een)\s+/, '');

    if (/^het\s+/.test(lower)) {
      tips.push({ key: 'het', badge: 'het → ət / het', desc: 'Artikel "het" tanpa tekanan sering terdengar lembut seperti "et" dalam bicara alami.' });
    }
    if (/^een\s+/.test(lower)) {
      tips.push({ key: 'een', badge: 'een → ən', desc: 'Artikel "een" (sebuah) dibaca lemah "en", berbeda dengan angka satu "één" (EYN).' });
    }
    if (/sch(?!$)/i.test(bare) && !/isch\b/i.test(bare)) {
      tips.push({ key: 'sch', badge: 'sch → s + kh', desc: 'Gabungan "sch" di awal/tengah dibaca "s" diikuti gesekan tenggorokan "kh" (bukan "sy").' });
    }
    if (/isch\b/i.test(bare)) {
      tips.push({ key: 'isch', badge: '-isch → -is', desc: 'Akhiran "-isch" cukup dibaca "-is" (huruf ch tidak dibaca kh).' });
    }
    if (/(^|[^s])ch|g/i.test(bare) && !/ng\b/i.test(bare)) {
      if (/g|ch/i.test(bare.replace(/ng/g, '').replace(/isch$/g, ''))) {
        tips.push({ key: 'g', badge: 'g / ch → kh', desc: 'Bunyi "g" & "ch" Belanda keluar dari langit-langit belakang tenggorokan seperti "kh" pada kata "khusus".' });
      }
    }
    if (/ui/i.test(bare)) {
      tips.push({ key: 'ui', badge: 'ui → öy [œy]', desc: 'Mulai dengan mulut agak terbuka lalu bulatkan bibir ke depan seperti "öy" (bukan "u-i").' });
    }
    if (/ij|ei/i.test(bare)) {
      if (/lijk\b/i.test(bare) && !/^(gelijk|rijk|ongelijk|tegelijk|vergelijk|belangrijk)/i.test(bare)) {
        tips.push({ key: 'lijk', badge: '-lijk → -lek', desc: 'Akhiran "-lijk" tanpa tekanan dibaca "-lek" ringan, bukan "-leik".' });
      } else {
        tips.push({ key: 'ij', badge: 'ij / ei → ei [ɛi]', desc: '"ij" dan "ei" berbunyi persis sama, seperti "ei" pada kata "survei".' });
      }
    }
    if (/oe/i.test(bare)) {
      tips.push({ key: 'oe', badge: 'oe → u', desc: 'Tulisannya "oe" (ejaan lama Indonesia!) dan dibaca "u" jelas seperti pada "buku".' });
    }
    if (/eu/i.test(bare)) {
      tips.push({ key: 'eu', badge: 'eu → ö [øː]', desc: 'Ucapkan "e" (seperti "enak") sambil membulatkan kedua bibir ke depan.' });
    }
    if (/uu|(?<![aoeui])u(?![ui])/i.test(bare) && !/qu/i.test(bare)) {
      tips.push({ key: 'uu', badge: 'u / uu → ü', desc: 'Bulatkan bibir seperti mau bilang "u", tetapi posisi lidah mengucapkan "i".' });
    }
    if (/ou|au/i.test(bare)) {
      tips.push({ key: 'ou', badge: 'ou / au → au', desc: 'Dibaca "au" mantap seperti pada kata "pulau" atau "kau".' });
    }
    if (/tie\b/i.test(bare)) {
      tips.push({ key: 'tie', badge: '-tie → -(t)si', desc: 'Akhiran "-tie" umumnya dibaca "-tsi" atau "-si" (kecuali sesudah huruf s seperti "kwestie").' });
    }
    if (/ig\b|ige\b/i.test(bare)) {
      tips.push({ key: 'ig', badge: '-ig → -ekh/-ikh', desc: 'Akhiran "-ig" dibaca lembut "-ekh" atau "-ikh" di tenggorokan.' });
    }
    if (/[a-z]d\b/i.test(bare)) {
      tips.push({ key: 'finald', badge: '-d akhir → -t', desc: 'Huruf "d" di akhir kata Belanda selalu terdengar tajam sebagai "t" (mis. goed → khut).' });
    }
    if (/v/i.test(bare)) {
      tips.push({ key: 'v', badge: 'v → f lembut', desc: 'Huruf "v" Belanda terdengar sangat dekat dengan "f" bersuara lembut.' });
    }
    if (/w/i.test(bare)) {
      tips.push({ key: 'w', badge: 'w Belanda [ʋ]', desc: 'Sentuhkan bibir bawah ringan ke gigi seri atas (antara "w" dan "v", tanpa memonyongkan bibir).' });
    }
    if (/j/i.test(bare) && !/ij/i.test(bare.replace(/j/g, m => m))) {
      const noIj = bare.replace(/ij/g, '');
      if (/j/i.test(noIj)) {
        tips.push({ key: 'j', badge: 'j → y', desc: 'Huruf "j" Belanda selalu dibaca "y" (mis. ja → ya, jongen → yongen).' });
      }
    }
    if (/en\b/i.test(bare) && bare.length > 4) {
      tips.push({ key: 'en', badge: '-en → -e(n)', desc: 'Pada akhiran "-en", bunyi "e" lemah (pepet) dan huruf "n" di ujung diucapkan sangat tipis.' });
    }
    return tips.slice(0, 4);
  }

  /* Render suku kata cara baca dengan penekanan visual pada suku kata KAPITAL */
  function formatPhoneticHTML(ph, escFn) {
    if (!ph) return '';
    return String(ph).split(/(\s+|\/)/).map(tok => {
      if (/^\s+$/.test(tok) || tok === '/') return tok === '/' ? ' <span class="ph-sep">/</span> ' : ' ';
      const syls = tok.split('-');
      const multi = syls.length > 1;
      return '<span class="ph-word">' + syls.map(s => {
        const isStress = /[A-ZÖÜ]/.test(s) && s === s.toUpperCase() && /[a-zA-ZÖÜöü]/.test(s);
        return `<span class="ph-syl${isStress ? ' is-stress' : ''}" title="${isStress ? 'Suku kata bertekanan utama' : 'Suku kata tanpa tekanan'}">${escFn(s)}</span>`;
      }).join('<span class="ph-dot">·</span>') + '</span>';
    }).join('');
  }

  /* ---------- 4. Normalisasi Angka Belanda untuk Penilaian Suara ---------- */
  const NL_NUMS = {
    '0': 'nul', '1': 'een', '2': 'twee', '3': 'drie', '4': 'vier', '5': 'vijf',
    '6': 'zes', '7': 'zeven', '8': 'acht', '9': 'negen', '10': 'tien',
    '11': 'elf', '12': 'twaalf', '13': 'dertien', '14': 'veertien', '15': 'vijftien',
    '16': 'zestien', '17': 'zeventien', '18': 'achttien', '19': 'negentien', '20': 'twintig',
    '30': 'dertig', '40': 'veertig', '50': 'vijftig', '60': 'zestig', '70': 'zeventig',
    '80': 'tachtig', '90': 'negentig', '100': 'honderd', '1000': 'duizend'
  };
  function expandDutchNumbers(s) {
    return String(s || '').replace(/\b(\d+)\b/g, (m) => NL_NUMS[m] || m);
  }

  /* ---------- 5. Data Masterclass Bunyi & Pasangan Minimal ---------- */
  const SOUND_MASTERCLASS = [
    {
      group: 'Diftong & Vokal Khas Belanda',
      desc: 'Bunyi vokal ini menjadi ciri khas utama bahasa Belanda yang membedakannya dari bahasa Indonesia dan Inggris.',
      items: [
        { g: 'ui', ipa: '[œy]', rule: 'Buka mulut sedikit seperti mau bilang "a/ö", lalu bulatkan bibir ke arah "ü". Jangan dibaca "u-i" terpisah.', ex: [['het huis', 'et HÖYS', 'rumah'], ['buiten', 'BÖY-ten', 'di luar'], ['luisteren', 'LÖYS-te-ren', 'mendengarkan']] },
        { g: 'ij / ei', ipa: '[ɛi]', rule: 'Kedua ejaan ini bunyinya 100% identik: seperti "ei" dalam kata "survei". Pengecualian penting: akhiran "-lijk" dibaca "-lek".', ex: [['vijf', 'FEIF', 'lima'], ['de trein', 'de TREIN', 'kereta'], ['makkelijk', 'MA-ke-lek', 'mudah']] },
        { g: 'eu', ipa: '[øː]', rule: 'Lidah berada di posisi vokal "e" (seperti "enak"), sambil kedua bibir dibulatkan maju.', ex: [['leuk', 'LÖK', 'seru'], ['de keuken', 'de KÖ-ken', 'dapur'], ['de deur', 'de DÖR', 'pintu']] },
        { g: 'oe', ipa: '[u]', rule: 'Sama seperti ejaan lama bahasa Indonesia ("Soekarno"): selalu dibaca "u" murni.', ex: [['goed', 'KHUT', 'baik'], ['de stoel', 'de STUL', 'kursi'], ['het boek', 'et BUK', 'buku']] },
        { g: 'u / uu', ipa: '[ʏ] / [yː]', rule: 'Untuk "uu" (atau "u" di suku kata terbuka seperti "nu"): bulatkan bibir seperti "u", tetapi lidah di depan seperti mengucapkan "i".', ex: [['nu', 'NÜ', 'sekarang'], ['duur', 'DÜR', 'mahal'], ['het uur', 'et ÜR', 'jam']] },
        { g: 'ou / au', ipa: '[ɑu]', rule: 'Dibaca "au" jelas seperti pada kata "pulau" atau "harimau".', ex: [['koud', 'KAUT', 'dingin'], ['blauw', 'BLAU', 'biru'], ['ik hou van jou', 'ik HAU fan YAU', 'aku sayang kamu']] }
      ]
    },
    {
      group: 'Vokal Panjang vs Vokal Pendek',
      desc: 'Dalam bahasa Belanda, panjang-pendek vokal membedakan arti kata! Vokal tunggal di suku kata terbuka (ma-ken) juga dibaca panjang.',
      items: [
        { g: 'aa vs a', ipa: '[aː] vs [ɑ]', rule: '"aa" terdengar terang dan panjang dengan mulut terbuka lebar, sedangkan "a" tertutup (man) lebih pendek dan agak ke belakang.', ex: [['de straat', 'de STRAT', 'jalan'], ['maken', 'MA-ken', 'membuat'], ['de man', 'de MAN', 'laki-laki']] },
        { g: 'ee vs e', ipa: '[eː] vs [ɛ]', rule: '"ee" dibaca panjang dengan luncuran tipis di ujung ("ey"), sedangkan "e" tertutup seperti "e" pada "bebek".', ex: [['twee', 'TWEY', 'dua'], ['eten', 'EY-ten', 'makan'], ['het bed', 'et BET', 'tempat tidur']] },
        { g: 'oo vs o', ipa: '[oː] vs [ɔ]', rule: '"oo" dibaca panjang dan bulat penuh, sedangkan "o" tertutup lebih pendek seperti pada "botol".', ex: [['het brood', 'et BROT', 'roti'], ['wonen', 'WO-nen', 'tinggal'], ['de zon', 'de ZON', 'matahari']] },
        { g: 'aai / ooi / oei', ipa: '[aːi / oːi / ui]', rule: 'Vokal panjang yang meluncur mulus ke bunyi "y" di akhir.', ex: [['mooi', 'MOY', 'indah'], ['doei', 'DU-i', 'dah'], ['draaien', 'DRA-yen', 'memutar']] }
      ]
    },
    {
      group: 'Konsonan & Aturan Ejaan Penting',
      desc: 'Kunci agar terdengar alami saat berbicara bahasa Belanda sehari-hari.',
      items: [
        { g: 'g / ch', ipa: '[ɣ] / [x]', rule: 'Gesekan lembut dari langit-langit belakang tenggorokan, mirip "kh" dalam "khusus" atau "akhir" — jangan dibaca "g" keras!', ex: [['goedemorgen', 'khu-de-MOR-khen', 'selamat pagi'], ['acht', 'AKHT', 'delapan'], ['graag gedaan', 'KHRAKH khe-DAN', 'sama-sama']] },
        { g: 'sch vs -isch', ipa: '[sx] vs [is]', rule: 'Di awal kata, "sch" = "s" + "kh" (school → skhol). Namun di akhiran sifat "-isch", cukup dibaca "-is"!', ex: [['de school', 'de SKHOL', 'sekolah'], ['schrijven', 'SKHREI-fen', 'menulis'], ['typisch', 'TI-pis', 'khas']] },
        { g: 'v & w', ipa: '[v̥] & [ʋ]', rule: '"v" terdengar hampir seperti "f" halus. Untuk "w", sentuhkan bibir bawah ke gigi atas dengan ringan (tanpa memonyongkan bibir).', ex: [['de vader', 'de FA-der', 'ayah'], ['het water', 'et WA-ter', 'air'], ['waar woon je?', 'war WON ye', 'tinggal di mana?']] },
        { g: 'j', ipa: '[j]', rule: 'Huruf "j" dalam bahasa Belanda selalu dibaca "y" seperti dalam bahasa Indonesia ejaan lama.', ex: [['ja', 'YA', 'ya'], ['jullie', 'YÜ-li', 'kalian'], ['het jaar', 'et YAR', 'tahun']] },
        { g: '-d & -b di akhir', ipa: '[-t] & [-p]', rule: 'Konsonan bersuara "d" dan "b" di ujung kata selalu berubah menjadi bunyi tajam "t" dan "p" (final devoicing).', ex: [['het kind', 'et KINT', 'anak'], ['rood', 'ROT', 'merah'], ['ik heb', 'ik HEP', 'saya punya']] },
        { g: '-en, -ig, -tie', ipa: '[-ə(n), -əx, -(t)si]', rule: 'Akhiran "-en" dibaca pepet lembut dengan "n" tipis; "-ig" dibaca "-ekh/-ikh"; "-tie" dibaca "-tsi/-si".', ex: [['spreken', 'SPREY-ken', 'berbicara'], ['gezellig', 'khe-ZE-likh', 'nyaman/asyik'], ['de garantie', 'de kha-RAN-tsi', 'garansi']] }
      ]
    }
  ];

  const MINIMAL_PAIRS = [
    { title: 'Vokal Pendek vs Panjang (a / aa)', a: ['de man', 'de MAN', 'laki-laki'], b: ['de maan', 'de MAN (panjang)', 'bulan'], note: 'Dengarkan perbedaan durasi dan warna vokal "a" vs "aa".' },
    { title: 'Vokal Pendek vs Panjang (o / oo)', a: ['de bom', 'de BOM', 'bom'], b: ['de boom', 'de BOM (panjang)', 'pohon'], note: '"oo" terdengar jauh lebih panjang dan bulat.' },
    { title: 'Tiga Vokal Bulat: oe vs uu vs ui', a: ['het boek', 'et BUK [u]', 'buku'], b: ['het huis', 'et HÖYS [œy]', 'rumah'], c: ['duur', 'DÜR [yː]', 'mahal'], note: 'Bandingkan "oe" (u biasa), "ui" (öy), dan "uu" (bibir u, lidah i).' },
    { title: 'eu vs oe', a: ['de deur', 'de DÖR [øː]', 'pintu'], b: ['de boer', 'de BUR [uː]', 'petani'], note: '"eu" memakai lidah "e" dengan bibir bulat, sedangkan "oe" adalah "u" belakang.' },
    { title: 'v vs w Belanda', a: ['vier', 'FIR', 'empat'], b: ['weer', 'WEYR', 'cuaca / lagi'], note: '"v" berdesis halus seperti "f", sedangkan "w" menyentuh gigi atas tanpa desisan.' },
    { title: 'g Tenggorokan vs h', a: ['goed', 'KHUT', 'baik'], b: ['hoed', 'HUT', 'topi'], note: '"g" memiliki gesekan tenggorokan "kh", sedangkan "h" hembusan napas bersih.' }
  ];

  window.DutchAudio = {
    prefs,
    savePrefs,
    getVoices: () => { refreshVoices(); return nlVoices.slice(); },
    onState: fn => stateListeners.push(fn),
    cleanForDutchTTS,
    speak: speakDutch,
    preload: preloadDutch,
    speakWordByWord,
    speakSequence,
    stop: stopAudio,
    approxDutchIPA,
    analyzeDutchWord,
    formatPhoneticHTML,
    expandDutchNumbers,
    SOUND_MASTERCLASS,
    MINIMAL_PAIRS
  };
})();
