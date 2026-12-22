// 원본(source/index.html, source/notes)을 사이트용으로 바꿔 저장소 맨 위(=GitHub Pages)에 씀.
// 허브는 로그인 없이 폰 안(localStorage)에 저장하도록 바꿈.
// 사용: node source/app/make-www.js  (어디서 실행해도 됨)
const fs = require("fs"), path = require("path");
const SRC = path.join(__dirname, "..");          // source/
const SITE = path.join(__dirname, "..", "..");   // 저장소 맨 위 = 사이트
const src = path.join(SRC, "index.html");
const out = path.join(SITE, "index.html");
let html = fs.readFileSync(src, "utf8");

// 1) window.claude 대신 폰 저장소를 쓰는 작은 어댑터
const shim = `<script>
/* 앱 전용: 로그인 없이 이 폰에만 저장 */
(function(){
  const KEY = p => "diary:" + p;
  const subs = {};
  function snap(p){ const raw = localStorage.getItem(KEY(p)); const v = raw ? JSON.parse(raw) : null;
    return { exists: !!v, data: () => v }; }
  function doc(p){ return {
    set(v){ localStorage.setItem(KEY(p), JSON.stringify(v)); (subs[p]||[]).forEach(f => f(snap(p))); return Promise.resolve(); },
    get(){ return Promise.resolve(snap(p)); },
    onSnapshot(cb){ (subs[p] = subs[p] || []).push(cb); setTimeout(() => cb(snap(p)), 0); return () => {}; }
  }; }
  // 새 노트 표지를 빈 칸에 한 번만 자동으로 꽂아 둠 (이미 있거나 예전에 지웠으면 건드리지 않음)
  const SEED = [{kr:"카드키 관리", d:"직원별 카드키 배정·분실·회수", url:"notes/cardkey.html", c:"#8a6a4f", locked:false,
                 en:"Card Keys", lab:"card key log", tag:"one key, one person"},
                {kr:"사물함 배정", d:"요양보호사 사물함 36칸", url:"notes/locker.html", c:"#6f9a95", locked:false,
                 en:"Lockers", lab:"locker room", tag:"a little space of my own"},
                {kr:"교육 수료", d:"보수교육·법정의무교육 수료 확인", url:"notes/edu.html", c:"#9fb2e3", locked:false,
                 en:"Training Log", lab:"keep learning", tag:"every lesson, checked"},
                {kr:"물품 재고", d:"입고·재고 기록과 월 평균 정리", url:"notes/stock.html", c:"#d9a184", locked:false,
                 en:"Supplies", lab:"stock room", tag:"in, out, and what's left"}];
  const CK = KEY("data/users/local/covers");
  const cur = JSON.parse(localStorage.getItem(CK) || "null") || {slots: Array(9).fill({empty:true})};
  let changed = false;
  SEED.forEach(s => {
    const flag = "diary:seeded:" + s.url;
    if (localStorage.getItem(flag)) return;
    localStorage.setItem(flag, "1");
    if (cur.slots.some(x => x && x.url === s.url)) return;
    const i = cur.slots.findIndex(x => !x || x.empty || !x.kr);
    if (i >= 0) { cur.slots[i] = s; changed = true; }
  });
  if (changed) localStorage.setItem(CK, JSON.stringify(cur));
  const db = { doc }, user = { id: () => Promise.resolve("local") };
  window.claude = { use: name => Promise.resolve(name === "db" ? db : name === "user" ? user : null) };
})();
</script>
`;
html = html.replace("<script>\nconst PALETTE", shim + "<script>\nconst PALETTE");

// 2) 앱 안 노트(상대 경로)는 같은 창에서, 바깥 https 링크만 새 창으로
html = html.replace(
  `if (cv.url && !cv.locked) { a.href = cv.url; a.target = "_blank"; a.rel = "noopener"; }`,
  `if (cv.url && !cv.locked) { a.href = cv.url; if (/^https:/.test(cv.url)) { a.target = "_blank"; a.rel = "noopener"; } }`);
html = html.replace(`<a class="go" id="goLink" hidden target="_blank" rel="noopener"></a>`, `<a class="go" id="goLink" hidden></a>`);
html = html.replace(
  `if (url && !/^https:\\/\\//.test(url)) { $("fnote").textContent = "링크는 https:// 로 시작해야 합니다."; return; }`,
  `if (url && !/^(https:\\/\\/|notes\\/)/.test(url)) { $("fnote").textContent = "링크는 https:// 또는 notes/ 로 시작해야 합니다."; return; }`);

// 3) 확인: 바꿔야 할 곳이 다 바뀌었는지
for (const must of ["앱 전용: 로그인 없이", "a.target = \"_blank\"; a.rel = \"noopener\"; } }", "notes\\/"])
  if (!html.includes(must)) { console.error("치환 실패: " + must); process.exit(1); }
// 4) 새 버전 확인: 폰(WebView)이 예전 화면을 최대 10분 기억(캐시)하므로,
//    화면을 열 때마다 version.txt를 캐시 없이 읽어 더 새 버전이 있으면 주소에 ?v=를 붙여 바로 새로 불러옴
const VER = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
const updater = isNote => `<script>/* 새 버전 확인 */(function(){var V="${VER}";
fetch("${isNote ? "../" : ""}version.txt?t="+Date.now(),{cache:"no-store"}).then(function(r){return r.ok?r.text():""}).then(function(t){
t=(t||"").trim(); if(!t||t===V) return; var u=new URL(location.href); if(u.searchParams.get("v")===t) return;
u.searchParams.set("v",t); location.replace(u.toString());}).catch(function(){});})();</script>`;
const withUpdater = (h, isNote) => {
  if (!h.includes('<meta charset="utf-8">')) { console.error("새 버전 확인을 넣을 곳이 없음"); process.exit(1); }
  return h.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n' + updater(isNote));
};
fs.writeFileSync(out, withUpdater(html, false));
// 5) 노트 페이지들 복사 (새 버전 확인 포함)
const notesSrc = path.join(SRC, "notes"), notesOut = path.join(SITE, "notes");
fs.mkdirSync(notesOut, {recursive: true});
for (const f of fs.readdirSync(notesSrc)) {
  const p = path.join(notesSrc, f);
  if (f.endsWith(".html")) fs.writeFileSync(path.join(notesOut, f), withUpdater(fs.readFileSync(p, "utf8"), true));
  else fs.cpSync(p, path.join(notesOut, f), {recursive: true});
}
fs.writeFileSync(path.join(SITE, "version.txt"), VER + "\n");
console.log("사이트 파일 생성 완료 · 버전 " + VER);
