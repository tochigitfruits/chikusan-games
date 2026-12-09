/* とちぎの牧場づくり（子ども用）
   牧場のしくみ（farm.js・画像・設定）は普及指導員用ハンドブックと同じものを読みこんで使う。
   ちがう点：クイズのかわりにミニゲームの得点でポイントをかせぐ／むずかしい言葉に読みがな／1日1回のルーレット。
   セーブは、この端末の bokujo.v1 に入る（ハンドブックのセーブとは別）。 */
'use strict';
(() => {
const KEY = 'bokujo.v1', QKEY = 'bokujo.q';
const BASE = window.FARM_BASE;
const DAY_CAP = 30;      // ゲームでかせげるのは1日30ポイントまで（普及指導員用のクイズ1日分と同じくらい）
const GAME_MAX = 10;     // 1回のゲームで最大10ポイント
const $ = id => document.getElementById(id);
const V = () => $('view');
const esc = SH.esc;
const today = () => SH.today();
let S = null; const D = {};
try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { S = null; }
if (!S) S = { v: 1 };
S.quiz = S.quiz || {}; S.sessions = S.sessions || []; S.take = S.take || []; S.kentei = null;
S.kids = S.kids || { pts: {}, total: 0, rou: { d: '', streak: 0 } };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('この端末では記録を保存できません'); } };
let toastT = 0;
function toast(msg) { const t = $('toast'); if (!t) return; t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 2600); }
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
async function copy(text) { try { await navigator.clipboard.writeText(text); toast('コピーしました'); } catch (e) { toast('コピーできませんでした'); } }
const APP = { D, S: () => S, save, toast, shuffle, copy, record() {}, catCorrect: () => ({ game: S.kids.total || 0 }), catLabel: () => '', viewRec() { location.hash = '#farm'; }, startCat() { location.hash = '#farm/games'; }, setAsk() {} };

/* ---------- ミニゲーム ---------- */
const ic = svg => `<span style="display:inline-block;width:64px;height:44px">${svg}</span>`;
const A2 = window.ART || { cow: () => '🐄', pig: () => '🐖' };
const GAMES = [
  { id: 'ushi', file: 'game_ushi.html', ic: ic(A2.cow({ kind: 'holstein', hot: true })), c: '#0288d1', nm: 'うしを あつさから まもれ！', ds: '天気に合う あつさ対策を えらぼう' },
  { id: 'cheese', file: 'game_cheese.html', ic: '🧀', c: '#f9a825', nm: 'チーズ こうぼう', ds: '牛乳から チーズを 作ろう' },
  { id: 'wagyu', file: 'game_wagyu.html', ic: ic(A2.cow({ kind: 'wagyu' })), c: '#6d4c41', nm: 'わぎゅう そだて めいじん', ds: 'お父さん牛を えらんで 育てよう' },
  { id: 'buta', file: 'game_buta.html', ic: ic(A2.pig({ kind: 'lw' })), c: '#e57373', nm: 'ぶたさん けんこう パトロール', ds: '具合の わるい 豚を 見つけよう' },
  { id: 'makiba', file: 'game_makiba.html', ic: '🌾', c: '#558b2f', nm: 'まきばの かりとり めいじん', ds: '天気を 見て 牛の ごはんを かりとろう' },
  { id: 'taihi', file: 'game_taihi.html', ic: '♨️', c: '#795548', nm: 'たいひ こうじょう', ds: 'ふんを まぜて 畑の えいように' },
  { id: 'houboku', file: 'game_houboku.html', ic: '🛸', c: '#33691e', nm: 'ほうぼく うしおい', ds: '牛を おいかけて おうちへ かえそう' },
  { id: 'pairs', file: 'game_pairs.html', ic: '🃏', c: '#2e7d32', nm: 'うし・ぶた しんけいすいじゃく', ds: '牛や 豚の なかまの ペアを 探そう' }
];
const kpic = (key, emoji, size = 96) => { const it = D.assets && D.assets.items[key]; return it && it.ready ? `<img src="${BASE}img/a/${key}.png" alt="" style="width:${size}px;height:${size}px;object-fit:contain">` : `<span style="font-size:${Math.round(size * .6)}px">${emoji}</span>`; };
const ptsToday = () => (S.kids.pts[today()] || 0);
/* 得点 → ポイント。じぶんの最高点とくらべて決める（どのゲームでも同じくらいかせげる） */
function gameLp(e) {
  if (!(e.s > 0)) return 1;
  if (!(e.b > 0) || e.s >= e.b) return GAME_MAX;
  return Math.max(2, Math.min(GAME_MAX, 2 + Math.round((GAME_MAX - 2) * e.s / e.b)));
}
function takeQueue() {
  let q = []; try { q = JSON.parse(localStorage.getItem(QKEY) || '[]'); } catch (e) { q = []; }
  if (!q.length) return;
  try { localStorage.removeItem(QKEY); } catch (e) { return; }
  const t = today(); let got = 0, over = 0;
  q.forEach(e => {
    const lp = gameLp(e); const room = Math.max(0, DAY_CAP - ptsToday());
    const add = Math.min(lp, room); if (add < lp) over++;
    if (add > 0) { S.kids.pts[t] = ptsToday() + add; S.kids.total = (S.kids.total || 0) + add; got += add; }
  });
  Object.keys(S.kids.pts).sort().slice(0, -14).forEach(k => delete S.kids.pts[k]);
  if (got > 0) { FARM.kidsEarn(got); toast(`🎮 ゲームで ${got}ポイント かせぎました`); }
  else if (over) toast('今日は もう ゲームのポイントが いっぱいです（1日30ポイントまで）');
  save();
}
function viewGames() {
  const n = ptsToday();
  V().innerHTML = `<a class="back" href="#farm">← 牧場へ</a><h2>🎮 ゲームでポイントをかせぐ</h2>
  <div class="card small"><div style="float:right;margin:-4px 0 0 8px">${kpic('kids-gamepad', '🎮', 84)}</div>ゲームの得点が、牧場のポイント（LP）になります。1回で最大${GAME_MAX}ポイント、<b>1日${DAY_CAP}ポイントまで</b>。じぶんの最高点に近いほど たくさん もらえます。
  <div class="kbar"><i style="width:${Math.min(100, n / DAY_CAP * 100)}%"></i></div>今日：<b>${n} / ${DAY_CAP}</b>ポイント${n >= DAY_CAP ? '（今日は いっぱい。また明日！）' : ''}</div>
  ${GAMES.map(g => { let best = 0; try { best = Number(localStorage.getItem('labs_best_' + g.id) || 0); } catch (e) {} return `<a class="kgame" href="${g.file}?from=menu" style="--c:${g.c}"><div class="ic">${g.ic}</div><div><b>${g.nm}</b><span>${g.ds}${best ? `　最高 ${best}点` : ''}</span></div></a>`; }).join('')}`;
}

/* ---------- 1日1回のルーレット ---------- */
const PRIZES = [   // w：出やすさ。tier 0：いつでも／1：3日つづけて／2：7日つづけて
  { k: 'lp', n: 3, e: '🪙', label: '3ポイント', w: 30, tier: 0 }, { k: 'lp', n: 5, e: '🪙', label: '5ポイント', w: 22, tier: 0 },
  { k: 'item', id: 'field-tip', e: '🌱', w: 12, tier: 0 }, { k: 'item', id: 'beast-guard', e: '🦌', w: 12, tier: 0 }, { k: 'item', id: 'vet-call', e: '🩺', w: 10, tier: 0 },
  { k: 'lp', n: 8, e: '💰', label: '8ポイント', w: 10, tier: 0 },
  { k: 'item', id: 'feed-guard', e: '🌾', w: 10, tier: 1 }, { k: 'item', id: 'helper-ticket', e: '🧑‍🌾', w: 9, tier: 1 }, { k: 'lp', n: 12, e: '💰', label: '12ポイント', w: 9, tier: 1 },
  { k: 'item', id: 'insurance', e: '🛡️', w: 6, tier: 2 }, { k: 'item', id: 'ai-program', e: '🧬', w: 5, tier: 2 }, { k: 'lp', n: 20, e: '💎', label: '20ポイント', w: 5, tier: 2 }, { k: 'item', id: 'golden-brush', e: '✨', w: 2, tier: 2 }
];
const COLORS = ['#ffd54f', '#aed581', '#4fc3f7', '#ffb74d', '#f48fb1', '#b39ddb', '#80cbc4', '#e6ee9c'];
const pLabel = p => p.k === 'lp' ? p.label : FARM.itemLabel(p.id);
function streakNow() { const r = S.kids.rou; const t = today(); if (r.d === t) return r.streak; return r.d === SH.addDays(t, -1) ? r.streak : 0; }
function viewRoulette() {
  const t = today(); const r = S.kids.rou; const done = r.d === t; const st = streakNow(); const next = done ? st : st + 1;
  const tier = next >= 7 ? 2 : next >= 3 ? 1 : 0;
  const pool = PRIZES.filter(p => p.tier <= tier);
  // 円ばんには8つ並べる：いいものから順に入れ、残りはふつうの賞品
  const seg = pool.filter(p => p.tier === tier && tier > 0).slice(0, 4).concat(pool.filter(p => p.tier < tier || tier === 0)).slice(0, 8);
  while (seg.length < 8) seg.push(PRIZES[seg.length % 2]);
  const order = shuffle(seg);
  const grad = order.map((_, i) => `${COLORS[i]} ${i * 45}deg ${(i + 1) * 45}deg`).join(',');
  V().innerHTML = `<a class="back" href="#farm">← 牧場へ</a><h2>🎡 1日1回のルーレット</h2>
  <div class="card small"><div style="float:right;margin:-4px 0 0 8px">${kpic('kids-stamp', '📅', 76)}</div>毎日1回、お世話に役立つものが当たります。<b>つづけて来ると、ちょっといいもの</b>が入ります（3日・7日）。
  <div class="stamps">${[1, 2, 3, 4, 5, 6, 7].map(i => `<i class="${i <= Math.min(7, next) ? 'on' : ''}">${i === 3 ? '🎁' : i === 7 ? '👑' : i <= Math.min(7, next) ? '🐄' : ''}</i>`).join('')}</div>
  <div style="text-align:center">つづけて <b>${next}日目</b>${tier === 2 ? '（とてもいいものが入っています）' : tier === 1 ? '（いいものが入っています）' : ''}</div></div>
  <div class="wheelwrap"><div class="wpin">🔻</div><div class="wheel" id="wh" style="background:conic-gradient(${grad})">${order.map((p, i) => { const th = (i * 45 + 22.5) * Math.PI / 180; return `<span style="left:${50 + 34 * Math.sin(th)}%;top:${50 - 34 * Math.cos(th)}%;transform:translate(-50%,-50%) rotate(${i * 45 + 22.5}deg)">${p.e}</span>`; }).join('')}</div><div class="whub">🐄</div></div>
  <div id="rz">${done ? `<div class="prize">今日は もう 回しました<br><span class="small">${esc(r.last || '')}</span></div><p class="small muted" style="text-align:center">また明日 来てね</p>` : '<button class="btn pri block big-btn" id="spin">ルーレットを回す</button>'}</div>
  <div class="card small"><b>当たるもの</b><br>${pool.map(p => `${p.e} ${esc(pLabel(p))}`).join('　')}</div>`;
  const b = $('spin'); if (!b) return;
  b.onclick = () => {
    b.disabled = true;
    const tot = order.reduce((a, p) => a + p.w, 0); let x = Math.random() * tot; let idx = 0;
    for (let i = 0; i < order.length; i++) { x -= order[i].w; if (x <= 0) { idx = i; break; } }
    const p = order[idx];
    // 先に記録してから回す（途中で閉じても、もらえる）
    r.streak = next; r.d = t; r.last = `${p.e} ${pLabel(p)}`;
    if (p.k === 'lp') FARM.grant(p.n, {}); else FARM.grant(0, { [p.id]: 1 });
    save();
    $('wh').style.transform = `rotate(${360 * 5 - (idx * 45 + 22.5)}deg)`;
    setTimeout(() => { $('rz').innerHTML = `<div class="prize">${kpic('kids-prize', '🎁', 110)}<big>${p.e}</big>${esc(pLabel(p))} が 当たりました！</div><a class="btn pri block" href="#farm">牧場へもどる</a>`; ruby(V()); header(); }, 4400);
  };
}

/* ---------- 読みがな（むずかしい言葉だけ）と、子ども用の言いかえ ---------- */
const SWAP = [   // 長い言葉から先に言いかえる
  ['今日もクイズで学習を続けましょう', '毎日のお世話をつづけましょう'], ['毎日のお世話とクイズで', '毎日のお世話とゲームで'], ['学習ポイント', 'ポイント'], ['死亡までの日数', '重い病気になるまでの日数'], ['死亡', '重い病気'], ['クイズの正解', 'ゲーム'], ['クイズ', 'ゲーム'], ['農場へ', '牧場へ'],
  // 繁殖にかかわる言葉は、やさしい言い方に
  ['ほかの牛に乗られても、じっと動かずに立っている', 'そわそわして、いつもとちがう様子です'], ['発情（スタンディング）', 'お母さんになる準備のサイン'], ['性選別精液（記念品）', 'メスが生まれやすいお守り'], ['性選別精液', 'メスが生まれやすい方法'],
  ['定時授精プログラム', '赤ちゃんおうえんプログラム'], ['人工授精師', '繁殖のお手伝いさん'], ['授精師', '繁殖のお手伝いさん'], ['人工授精', '赤ちゃんを授かるお手伝い'],
  ['受胎していませんでした', 'まだ赤ちゃんはできていませんでした'], ['受胎していました', 'おなかに赤ちゃんができていました'], ['受胎率', '赤ちゃんができる確率'], ['受胎', '赤ちゃんができること'],
  ['で授精しました', 'とお見合いしました'], ['授精', 'お見合い'], ['種付け', 'お見合い'], ['精液', 'お父さん牛の力'], ['発情', 'お母さんになる準備のサイン'], ['種雄牛', 'お父さん牛'], ['交配', 'お見合い'],
  ['妊娠鑑定', '赤ちゃんの確認'], ['妊娠中', 'おなかに赤ちゃんがいる'], ['分娩', 'お産'], ['乾乳', 'お産前のお休み'], ['近交係数', '血のつながりの近さ'], ['繁殖', 'お見合い'],
  // えさの言葉
  ['粗飼料主体', '草のえさ多め'], ['濃厚飼料多め', 'こいえさ多め'], ['配合飼料', 'まぜえさ'], ['濃厚飼料', 'こいえさ'], ['粗飼料', '草のえさ'], ['🥣 配合', '🥣 まぜえさ'], ['配合 約', 'まぜえさ 約'], ['配合', 'まぜえさ'], ['飼料', 'えさ'], ['給餌', 'ごはん'], ['搾乳牛', 'ミルクを出す牛'], ['搾乳', 'ミルクしぼり'], ['除ふん', 'ふんのそうじ'], ['敷料', '寝わら'], ['削蹄', 'ひづめ切り']
];
const YOMI = { '育成牛': 'いくせいぎゅう', '初妊牛': 'しょにんぎゅう', '高能力牛': 'こうのうりょくぎゅう', '妊娠': 'にんしん', '泌乳': 'ひつにゅう', '血統': 'けっとう', '堆肥': 'たいひ', '蹄': 'ひづめ', '乳房炎': 'にゅうぼうえん', '乳量': 'にゅうりょう', '体細胞': 'たいさいぼう', '牛舎': 'ぎゅうしゃ', '預託放牧': 'よたくほうぼく', '預託': 'よたく', '放牧': 'ほうぼく', '提携': 'ていけい', '圃場': 'ほじょう', '収穫': 'しゅうかく', '収量': 'しゅうりょう', '施肥': 'せひ', '播種': 'はしゅ', '共進会': 'きょうしんかい', '獣医': 'じゅうい', '往診': 'おうしん', '診療': 'しんりょう', '獣害': 'じゅうがい', '設備': 'せつび', '経営': 'けいえい', '法人': 'ほうじん', '従業員': 'じゅうぎょういん', '決算': 'けっさん', '在庫': 'ざいこ', '購入': 'こうにゅう', '委託': 'いたく', '補償': 'ほしょう', '共済': 'きょうさい', '信頼': 'しんらい', '体調': 'たいちょう', '不調': 'ふちょう', '症状': 'しょうじょう', '回復': 'かいふく', '哺乳': 'ほにゅう', '子牛': 'こうし', '乳牛': 'にゅうぎゅう', '和牛': 'わぎゅう', '黒毛和種': 'くろげわしゅ', '交雑種': 'こうざつしゅ', '乳代': 'にゅうだい', '出荷': 'しゅっか', '枝肉': 'えだにく', '肥育': 'ひいく', '換気': 'かんき', '暑熱': 'しょねつ', '稲わら': 'いねわら', '牧草': 'ぼくそう', '乾草': 'かんそう', '青刈り': 'あおがり', '農業士': 'のうぎょうし', '天皇杯': 'てんのうはい', '表彰': 'ひょうしょう', '称号': 'しょうごう', '審査': 'しんさ', '毛づや': 'けづや', '反芻': 'はんすう', '初産': 'しょざん', '産次': 'さんじ', '月齢': 'げつれい', '導入': 'どうにゅう', '譲る': 'ゆずる', '猶予': 'ゆうよ', '研修': 'けんしゅう', '後継': 'こうけい', '持ち物': 'もちもの', '図鑑': 'ずかん', '台帳': 'だいちょう', '季節': 'きせつ', '暦': 'こよみ', '収支': 'しゅうし', '寝わら': 'ねわら', '家系': 'かけい' };
const WORDS = Object.keys(YOMI).sort((a, b) => b.length - a.length);
const RE = new RegExp(WORDS.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
let busy = false;
function ruby(root) {
  if (!root || busy) return; busy = true;
  try {
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode(n) { const p = n.parentElement; if (!p || p.closest('ruby,rt,select,option,textarea,script,style,input,.noruby')) return NodeFilter.FILTER_REJECT; return n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT; } });
    const nodes = []; while (tw.nextNode()) nodes.push(tw.currentNode);
    nodes.forEach(n => {
      let t = n.nodeValue; SWAP.forEach(([a, b]) => { if (t.includes(a)) t = t.split(a).join(b); });
      RE.lastIndex = 0;
      if (!RE.test(t)) { if (t !== n.nodeValue) n.nodeValue = t; return; }
      RE.lastIndex = 0; const frag = document.createDocumentFragment(); let last = 0, m;
      while ((m = RE.exec(t))) {
        if (m.index > last) frag.appendChild(document.createTextNode(t.slice(last, m.index)));
        const r = document.createElement('ruby'); r.textContent = m[0]; const rt = document.createElement('rt'); rt.textContent = YOMI[m[0]]; r.appendChild(rt); frag.appendChild(r);
        last = m.index + m[0].length;
      }
      if (last < t.length) frag.appendChild(document.createTextNode(t.slice(last)));
      n.parentNode.replaceChild(frag, n);
    });
    root.querySelectorAll('option').forEach(o => { let t = o.textContent; SWAP.forEach(([a, b]) => { if (t.includes(a)) t = t.split(a).join(b); }); if (t !== o.textContent) o.textContent = t; });
  } finally { busy = false; }
}

/* ---------- 画面の切りかえ ---------- */
function header() { const f = S.farm; const e = $('kpt'); if (e && f) e.textContent = `💰 ${Math.round(f.lp)}LP`; }
function welcome() {
  V().innerHTML = `<div class="card" style="text-align:center">${kpic('kids-title', '🐄', 220)}<h2 style="margin:6px 0">とちぎの牧場づくり</h2>
  <p>子牛の「はな」を育てて、じぶんの牧場を大きくしよう。</p></div>
  <div class="card"><b>あそびかた</b>
  <p>① 🧺 <b>毎日のお世話</b>で、牛を元気に育てる</p><p>② 🎮 <b>ゲーム</b>で、ポイント（LP）をかせぐ</p><p>③ 🏗️ ポイントで<b>設備</b>を買って、牧場を大きくする</p><p>④ 🤝 <b>ともだちの牧場</b>と提携して、牛を預けたり、ゆずったりできる</p>
  <p class="small muted">お世話を長く休むと、牛が病気になります。行けない日がつづくときは、設定の「おやすみ届」を出しましょう。</p></div>
  <button class="btn pri block big-btn" id="go">はじめる</button>`;
  $('go').onclick = () => { S.kids.welcomed = 1; save(); route(); };
}
function route() {
  if (!S.kids.welcomed) return welcome();
  const h = (location.hash || '#farm').slice(1).split('/');
  if (h[0] !== 'farm') { location.hash = '#farm'; return; }
  takeQueue();
  const sub = h[1] || '';
  if (sub === 'games') viewGames(); else if (sub === 'roulette') viewRoulette(); else FARM.view(h);
  document.querySelectorAll('nav.tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === (sub === 'care' || sub === 'games' || sub === 'roulette' || sub === 'swap' ? sub : 'farm')));
  header(); window.scrollTo(0, 0);
}
async function boot() {
  const get = async p => { const r = await fetch(BASE + 'data/' + p, { cache: 'no-cache' }); if (!r.ok) throw new Error(p); return r.json(); };
  try { [D.farmCfg, D.care, D.assets] = await Promise.all([get('farm.json'), get('care.json'), get('assets.json')]); }
  catch (e) { V().innerHTML = '<div class="card">読みこめませんでした。電波のよい所で、もう一度ひらいてください。</div>'; return; }
  D.quiz = { items: [] }; D.qa = { cards: [], categories: [] };
  FARM.init(APP);
  new MutationObserver(() => { if (!busy) { ruby(V()); header(); } }).observe(V(), { childList: true, subtree: true });
  window.addEventListener('hashchange', route);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { takeQueue(); header(); } });
  window.addEventListener('pageshow', e => { if (e.persisted) route(); });
  route();
}
boot();
})();
