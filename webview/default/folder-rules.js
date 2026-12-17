/* 資料夾名稱規則：專輯標頭（index.html）與聆聽紀錄（stats.html）共用（2026-11-23 從 index.html 原樣搬出來）
   只放純函式與正規表示式，不碰 fb2k。改規則先在 fb2k-webui\標題規則草案\ 跑過再搬過來（check_port.js 會一起載入這個檔）
   兩個網頁用 <script src="folder-rules.js"> 載入，取 globalThis.NocturneFolderRules 裡的名字
   這個檔只放通用規則（公開版也帶）；個人規則在 stats-personal.js，兩個網頁都要先載入它（見下面 MY 那段） */
globalThis.NocturneFolderRules = (() => {
  'use strict';
  // 最後一個分隔符號之前的部分（沒有分隔符號就原樣）；用 lastIndexOf 而不是正規表示式：5 萬首的清單這個函式要跑好幾輪
  const dirOf = p => { const i = Math.max(p.lastIndexOf('\\'), p.lastIndexOf('/')); return i < 0 ? p : p.slice(0, i); };

  const stripNo = n => n.replace(/^\d+\s*[.．、_-]\s*/, '');           // 「20. anemoi」→「anemoi」

  const norm = s => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');   // 比對名稱用：忽略大小寫與標點

  const CAT = '(?:動畫|動画|アニメ|anime|遊戲|ゲーム|games?|ost|專輯|單曲)';   // 可以用「&」串在一起的分類名（OST&專輯、動畫&遊戲）
  // 版本：通常盤、初回(生産)(限定)盤、期間／完全／数量生産限定盤、限定盤，後面可以接 A／B 這種分版字母（2026-12-05 加生産、期間、完全）
  const EDITION = '(?:通常|初回(?:生[産產])?(?:限定)?|(?:期間|完全|[数數]量)?(?:生[産產])?限定)盤\\s*[a-z]?';
  // 格式＋括號版本：「CD [初回限定盤]」「HI-RES (通常盤)」（2026-12-05）
  const EDITION_FMT = '(?:cd|flac|alac|mp3|aac|wav|dsd|dsf|hi-?res|lossless|web|vinyl)\\s*[\\[(（【]\\s*' + EDITION + '\\s*[\\])）】]';
  // 分類、分季、分片、格式與音質、附件、下載常見的通用資料夾名，不適合當標題
  const GENERIC = new RegExp('^(' + [
    '專輯', '單曲', '迷你專輯', '原創專輯', '精選專輯', 'best專輯', '大專輯', '小專輯', '錄音室專輯', '配信單曲', 'live專輯', '其他專輯', '其他',
    '本人', '成員', '團體歌', '主題曲', '插入曲', 'op&ed', 'ost', '劇場版', '特典', 'live', 'live特典', 'live音源', 'live\\s*bd', 'bd', 'dvd', 'bk',
    'instrumentals?', 'hi-?res', 'dsd', 'flac', 'wav', 'mp3', 'cd\\s*\\d*', 'dis[ck]\\s*\\d+', '第[一二三四五六七八九十\\d]+[季期]',
    'albums?', 'singles?', 'eps?', 'others?', 'misc', 'bonus', '\\d+',
    '(?:cd|dis[ck]|disco|disque)[\\s\\-_.]*\\d+(?:\\s*[~～\\-:：].*)?', 'ディスク\\s*\\d+', 'side[\\s\\-_.]*[a-d]', '第\\s*[一二三四五六七八九十\\d]+\\s*[張张碟片]',
    '(?:flac|alac|mp3|aac|wav|dsd|dsf)(?:[\\s\\-+./]+[\\w.\\-+/]+)+', '\\d{2}\\s*bit(?:[\\s\\-/]*\\d+(?:\\.\\d+)?\\s*k(?:hz)?)?', '\\d+(?:\\.\\d+)?\\s*khz', 'lossless', 'web', 'vinyl',
    'scans?', 'artworks?', 'covers?', 'booklets?', 'iso', 'mv', 'pv', 'videos?', 'extras?', 'bonus\\s*tracks?',
    'new folder(?:\\s*\\(\\d+\\))?', '新增資料夾(?:\\s*\\(\\d+\\))?', '新しいフォルダー?(?:\\s*\\(\\d+\\))?', 'unsorted', '未分類', '未整理',
    EDITION, EDITION_FMT,
    `${CAT}(?:\\s*[&＆]\\s*${CAT})*`, '角色歌', 'キャラソン', 'character\\s*songs?', '樂團', 'op', 'ed',
    '配信限定單曲', '原創單曲', '合作專輯', '翻唱專輯', '散裝', 'yt', 'youtube', 'menu', 'bonus\\s*(?:cd|dis[ck])\\s*\\d*', 'digital\\s*media\\s*\\d+',
  ].join('|') + ')$', 'i');
  const SILENT = /^(?:new folder|新增資料夾|新しいフォルダー?|unsorted)/i;   // 這幾種通用名連資訊列都不放
  const DISC_DIR = /^(?:(?:cd|dis[ck]|disco|disque|ディスク|digital\s*media)[\s\-_.]*\d+|side[\s\-_.]*[a-d](?![a-z])|第\s*[一二三四五六七八九十\d]+\s*[張张碟片])/i;
  const SIDE_DIR = /^side[\s\-_.]*[a-d](?![a-z])/i;   // 黑膠分面，套裝寫「N 面」
  // 專輯資料夾裡常見、不代表另一張專輯的子資料夾：格式與音質（CD／HI-RES 兩版並存）、版本、附錄（分片另外用 isDiscName 判斷）
  const ALBUM_SUB = new RegExp(String.raw`^(?:cd|(?:flac|alac|mp3|aac|wav|dsd|dsf|hi-?res|lossless|web|vinyl)(?:[\s\-+./]+[\w.\-+/]+)*|\d{2}\s*bit(?:[\s\-/]*\d+(?:\.\d+)?\s*k(?:hz)?)?|\d+(?:\.\d+)?\s*khz|` +
    EDITION + '|' + EDITION_FMT + String.raw`|bonus(?:\s*(?:tracks?|cd|dis[ck])\s*\d*)?|extras?)$`, 'i');
  // 佔位用的專輯標籤，視同沒有標籤
  const PLACEHOLDER = /^(?:unknown(?:\s+album)?|untitled(?:\s+album)?|no\s+album|none|\[unknown\]|\(unknown\)|未知(?:專輯|专辑|唱片)|無標題|不明なアルバム|アルバム不明)$/i;
  const clean = s => { s = String(s || '').trim(); return s === '?' ? '' : s; };   // fb2k 沒標籤時回傳「?」
  const albumTag = s => { const v = clean(s); return PLACEHOLDER.test(v) ? '' : v; };
  const pathOf = r => { const p = r[2] || ''; return p.includes('|') ? p.replace(/\|/g, '\\') : p; };   // 壓縮檔裡的歌（a.rar|CD1\01.flac）把壓縮檔當成資料夾
  // 合輯標記：有其他歌手時不列進代表歌手
  const VA = /^(?:various(?:\s+artists?)?|v\.?\s*a\.?|群星|オムニバス|合輯|多位藝人|未知藝術家|unknown artist)$/i;
  // 括號裡是這些內容就當成標記拿掉：格式、音質、來源、年份與日期、唱片編號
  const TECH = /^(?:flac|alac|ape|wv|wav|aiff?|mp3|aac|m4a|ogg|opus|dsd(?:64|128|256)?|dsf|dff|sacd|hi-?res|lossless|web|cd|lp|vinyl|cassette|anthology|remaster(?:ed)?|\d{4}\s*remaster(?:ed)?|log|cue|\d{1,2}\s*bit(?:[\s\-/]*\d+(?:\.\d+)?\s*k(?:hz)?)?|\d+(?:\.\d+)?\s*khz|\d{2,3}\s*kbps|\d{2}[-_/]\d{2,3}(?:\.\d+|000|100)?|\d{4}(?:[.\-/]\d{1,2}){0,2}|(?:web|cd|vinyl|flac|hi-?res|lp)(?:[\s\-+/／]+[\w.\-+/／]+)+|[A-Z]{2,6}\d?-?\d{3,6}(?:[~\-]\d{1,4})?|mkv|mp4|bd(?:rip)?|web-?(?:dl|rip)|hevc.*|avc.*|x26[45].*|\d{3,4}p)$/i;
  // 名稱尾端的分片：「XXX (Disc 1)」「XXX [Disc 2]」「XXX CD3」「XXX - Disc 1」；沒有分片尾巴時原樣不動
  // 分片字前面不能緊接英數字，免得把唱片編號「[IBCD-0001]」的 CD-0001 當成分片
  const DISC_TAIL = /\s*[(\[{（【〈<]?\s*((?<![A-Za-z0-9])(?:disc|disk|cd|disco|disque|ディスク)[\s\-_.]*\d+(?:\s*(?:of|\/)\s*\d+)?)\s*[)\]}）】〉>]?\s*$/i;
  function splitDiscTail(s) {
    const m = s.match(DISC_TAIL);
    if (!m || m.index === 0) return { base: s, label: '' };
    const base = s.slice(0, m.index).replace(/\s+[-:~～]\s*$/, '').trim();   // 只拿掉前面有空格的分隔符，「～あの頃へ～」的收尾符號保留
    return base ? { base, label: m[1].replace(/\s+/g, ' ') } : { base: s, label: '' };
  }

  const ZW = /[\u200b-\u200d\ufeff]/g;   // 檔名前面用來排序的零寬空白
  // 作品資料夾裡的主題曲檔名：「OP - 歌名」「ED2 - 歌名」「OP & ED - 歌名」「插入曲 - 歌名」
  const THEME = /^(?:OP|ED)\s*\d*(?:\s*[&＆]\s*(?:OP|ED)\s*\d*)?\s*[-－–]\s|^(?:插入曲|主題曲)\s*\d*\s*[-－–]\s/;
  // 舊番資料夾的寫法：「迷家 OP.mp3」「MAGI 魔奇少年 ED1.mp3」；開頭是曲序（05. ED.flac）的是專輯裡的歌，不算
  const THEME_TAIL = /^(?!\d+\.\s)[^\\|]*\s(?:OP|ED)\s*\d*\.[^.]+$/;
  const isThemeSong = r => { const f = String(r[2] || '').replace(/^.*[\\|]/, '').replace(ZW, ''); return THEME.test(f) || THEME_TAIL.test(f); };
  const URL_TAG = /^(?:https?:\/\/|www\.|youtube\.com\/|youtu\.be\/)/i;   // 從 YouTube 下載的歌，專輯標籤是影片網址
  // 個人規則（照使用者曲庫命名習慣寫的額外通用名、分片寫法、改名、標題標記）在個人擴展檔 stats-personal.js 的 folder，
  // 那個檔要比這個檔先載入（聆聽紀錄公開版計畫書 Step 2，2026-12-13 搬出去）。匯出的名字不變，頁面不用跟著改。
  // 沒有擴展檔（公開版）時：不認額外的通用名和分片寫法、不改名、第一層不保留、標題不清標記
  const MY = (globalThis.NocturneStatsPersonal || {}).folder || {};
  const NEVER = /(?!)/;   // 什麼都不符合
  const MY_DISC = MY.disc || NEVER;
  const MY_GENERIC = MY.generic || NEVER;
  const MY_STRUCT = MY.struct || NEVER;
  const MY_KEEP_TOP = MY.keepTop || 0;
  const myRename = MY.rename || (() => '');
  const myCleanTitle = MY.cleanTitle || (t => t);

  const isDiscName = n => DISC_DIR.test(n) || MY_DISC.test(n) || !!splitDiscTail(n).label;
  // 分片資料夾名裡的分片那段（Disc 1 - clear → Disc 1），不是分片資料夾就是空字串；資訊列用
  const discPart = n => ((n.match(DISC_DIR) || n.match(MY_DISC) || [])[0] || splitDiscTail(n).label || '').trim();
  // 專輯資料夾：從歌所在的資料夾往上跳過分片、格式、版本、附錄子資料夾
  function albumFolderOfDir(d) {
    for (;;) {
      const last = stripNo(d.slice(d.lastIndexOf('\\') + 1)).trim();
      if (!(isDiscName(last) || ALBUM_SUB.test(last))) return d.toLowerCase();
      const up = dirOf(d);
      if (up === d) return d.toLowerCase();
      d = up;
    }
  }
  // 資料夾名當標題前先清理：拿掉日期、唱片編號、格式標記，拆出歌手、年份、分片
  function cleanFolderName(raw, knownArtists) {
    let s = raw.trim(), artist = '', year = '', disc = '';
    // 0. 開頭的完整日期（2008.05.25 …）先處理，免得被當成「05.」這種編號；不是日期才去掉編號
    const d0 = s.match(/^((?:19|20)\d{2})[.\-/](\d{1,2})[.\-/](\d{1,2})\s+(.+)$/);
    if (d0) { year = d0[1]; s = d0[4]; } else s = stripNo(s).trim();
    s = s.replace(/\.(?:rar|zip|7z)$/i, '');   // 壓縮檔副檔名
    // 1. 大括號幾乎都是唱片編號（{Victor GAM-1003}），整組拿掉
    s = s.replace(/\s*\{[^}]*\}/g, '');
    // 2. 名稱尾端的分片（100 Romantic Classics - Disc 1）
    const dt = splitDiscTail(s);
    if (dt.label) { s = dt.base; disc = dt.label; }
    // 3. 開頭的日期、唱片編號（[200101][ABCD-1234] …）
    let m = s.match(/^\[(\d{6}|\d{8})\]\s*(.+)$/);
    if (m) { year = m[1].length === 6 ? '20' + m[1].slice(0, 2) : m[1].slice(0, 4); s = m[2]; }
    m = s.match(/^\[([A-Z]{2,6}\d?-?\d{3,6}(?:[~\-]\d{1,4})?)\]\s*(.+)$/i);
    if (m) s = m[2];
    // 4. [歌手][類型] 專輯名；或 [歌手] 專輯名；後面全是方括號（[發布組][標題][1080P][FLAC]…）時，第二個方括號才是標題
    m = s.match(/^\[([^\]]+)\]\s*\[([^\]]+)\]\s*(.+)$/);
    if (m && /^(?:\[[^\]]*\]\s*)+$/.test(m[3])) { artist = m[1]; s = m[2]; }
    else if (m) { artist = m[1]; s = m[3]; }
    else if ((m = s.match(/^\[([^\]]+)\]\s+(.+)$/)) && !TECH.test(m[1])) { artist = m[1]; s = m[2].replace(/^[\s\-–:~]+/, ''); }
    // 5. 歌手 - (年份) 專輯名、歌手 - 年份 - 專輯名、(日期) - 專輯名、年份 - 專輯名
    m = s.match(/^(.+?)\s+-\s+[(\[](\d{4})[)\]]\s+(.+)$/) || s.match(/^(.+?)\s+-\s+(\d{4})\s+-\s+(.+)$/);
    if (m) { artist = artist || m[1]; year = year || m[2]; s = m[3]; }
    else if ((m = s.match(/^[(\[]((?:19|20)\d{2})(?:[.\-/]\d{1,2}){0,2}[)\]]\s*[-–]?\s*(.+)$/))) { year = year || m[1]; s = m[2]; }
    else if ((m = s.match(/^((?:19|20)\d{2})\s*[-.–]\s+(.+)$/))) { year = year || m[1]; s = m[2]; }   // 年份後面要接「 - 」才拆（2000 Miles、1989 (Deluxe) 不拆）
    // 6. 歌手 - 專輯名：前面還沒拆出歌手，且前半跟主要歌手或上一層資料夾相同才拆（避免把專輯名裡的「 - 」切掉）
    m = artist ? null : s.match(/^(.+?)\s+-\s+(.+)$/);
    if (m && knownArtists.some(a => a && norm(a) === norm(m[1]))) { artist = m[1]; s = m[2]; }
    // 7. 中間的日期括號與 (anthology)；尾端一路往前拿掉標記括號
    const mid = /\s*[(\[](?:\d{4}(?:[.\-/]\d{1,2}){1,2}|anthology|remaster(?:ed)?)[)\]]/gi;
    if (mid.test(s)) s = s.replace(mid, '').replace(/^[\s\-–:~]+/, '');
    let again = true, tail = false;
    while (again) {
      again = false;
      s = s.replace(/\s*[(\[（【]([^)\]）】]*)[)\]）】]\s*$/, (all, inner) => {
        if (s.trim() === all.trim() || !TECH.test(inner.trim())) return all;   // 整串就是一個括號（例如 [Alexandros]）不動
        if (/^(?:19|20)\d{2}$/.test(inner.trim())) year = year || inner.trim();
        again = tail = true; return '';
      });
      // 用「 - 」接在尾端的格式標記（… - CD FLAC）
      s = s.replace(/\s+[-–]\s+([^-–]+)$/, (all, inner) => {
        if (!TECH.test(inner.trim())) return all;
        again = tail = true; return '';
      });
      // 尾端裸寫的音檔格式（精选 2000 FLAC）
      s = s.replace(/\s+(?:flac|mp3|wav|ape|alac|dsd|dsf|hi-?res|lossless)$/i, () => { again = tail = true; return ''; });
    }
    if (tail) s = s.replace(/\s*[-–]\s*$/, '');
    s = s.trim();
    return { title: s || stripNo(raw).trim() || raw, artist, year, disc };
  }

  return { dirOf, stripNo, norm, CAT, GENERIC, SILENT, DISC_DIR, SIDE_DIR, ALBUM_SUB, PLACEHOLDER, clean, albumTag, pathOf, VA, TECH, DISC_TAIL, splitDiscTail, ZW, THEME, THEME_TAIL, isThemeSong, URL_TAG, MY_DISC, MY_GENERIC, MY_STRUCT, MY_KEEP_TOP, myRename, myCleanTitle, isDiscName, discPart, albumFolderOfDir, cleanFolderName };
})();
