/* 숨비 할망 AI 중간 서버 (Vercel 서버 함수)
   - 화면(브라우저)은 이 주소(/api/ai)로 질문만 보내고, Anthropic API 키는 이 서버의 환경 변수에만 있어요.
   - 키 이름: ANTHROPIC_API_KEY  (Vercel > Settings > Environment Variables 에 넣기. 코드·GitHub에는 절대 쓰지 않기)
   - 하는 일: ① 요청 검사 ② prompts/system-prompt.md 를 고정 지시로 붙이기 ③ chat 은 단어장 자료를 서버가 직접 붙이기 ④ AI 호출 ⑤ JSON 답만 돌려주기
   - 화면은 답이 이상하면(없는 단어, 새 제주어 투 등) 버리고 규칙 답으로 대신해요. */
const fs = require('fs');
const path = require('path');

const MODEL = process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5';
const ROOT = path.resolve(__dirname, '..');
const FEATURES = ['recommend', 'word-card', 'chat', 'photo'];
const MAX_BODY = 60000, MAX_PHOTO = 900000;
const PER_IP = 20, WINDOW_MS = 10 * 60 * 1000;           // 한 사람이 10분에 20번까지
const DAILY_CAP = parseInt(process.env.AI_DAILY_CAP || '400', 10); // 서버 하나가 하루에 부르는 AI 최대 횟수(비용 안전장치)
const ALLOWED = (process.env.AI_ALLOWED_HOSTS || 'jeju-halmang-agent.vercel.app,localhost,127.0.0.1').split(',');

const hits = new Map();
let day = '', dayCount = 0;

function load(file) { return fs.readFileSync(path.join(ROOT, file), 'utf8'); }
let _sys = null, _words = null;
function systemPrompt() {
  if (!_sys) { const t = load('prompts/system-prompt.md'); const i = t.indexOf('\n---\n'); _sys = i >= 0 ? t.slice(i + 5).trim() : t; }
  return _sys;
}
function words() { if (!_words) _words = JSON.parse(load('words.json')).words; return _words; }

function limited(ip) {
  const now = Date.now(), a = (hits.get(ip) || []).filter(t => now - t < WINDOW_MS);
  a.push(now); hits.set(ip, a);
  if (hits.size > 5000) hits.clear();
  const d = new Date().toISOString().slice(0, 10);
  if (d !== day) { day = d; dayCount = 0; }
  dayCount++;
  return a.length > PER_IP || dayCount > DAILY_CAP;
}

function originOk(req) {
  const o = req.headers.origin || req.headers.referer || '';
  if (!o) return true; // 앱·서버끼리 부르는 경우
  try { const h = new URL(o).hostname; return ALLOWED.includes(h) || h.endsWith('.vercel.app') && h.startsWith('jeju-halmang-agent'); } catch (e) { return false; }
}

/* 챗봇 자료: 질문에 나온 단어는 전부, 나머지는 짧게(번호·말·뜻·상황·난이도·태그·확인 상태) */
const FULL = ['id', '제주어', '다른 표기', '표준어 뜻', '상황', '난이도', '분위기 태그', '사용 장면', '높임·대상', '예문(제주어)', '예문 풀이', '확인 상태'];
const SHORT = ['id', '제주어', '다른 표기', '표준어 뜻', '상황', '난이도', '분위기 태그', '메뉴판·간판에 나오는 말', '확인 상태'];
function pick(w, keys) { const o = {}; keys.forEach(k => { if (w[k] !== undefined && w[k] !== '') o[k] = w[k]; }); return o; }
function chatMaterial(question, history) {
  const text = (question + ' ' + history.map(h => h.text).join(' ')).replace(/[\s「」'"’‘“”?？!.,~]/g, '');
  const all = words();
  const named = all.filter(w => [w['제주어']].concat(String(w['다른 표기'] || '').split(/[,·\/]\s*/)).some(f => f && f.trim() && text.indexOf(f.trim().replace(/\s/g, '')) > -1));
  const ids = new Set(named.slice(0, 8).map(w => w.id));
  return all.map(w => pick(w, ids.has(w.id) ? FULL : SHORT));
}

function extractJson(t) {
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(t.slice(a, b + 1)); } catch (e) { return null; }
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.statusCode = 405; return res.end('POST only'); }
  if (!originOk(req)) { res.statusCode = 403; return res.end('forbidden'); }
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) { res.statusCode = 503; return res.end('AI not configured'); }

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== 'object' || JSON.stringify(body).length > (body.feature === 'photo' ? MAX_PHOTO : MAX_BODY)) { res.statusCode = 400; return res.end('bad request'); }
  if (FEATURES.indexOf(body.feature) < 0) { res.statusCode = 400; return res.end('unknown feature'); }

  let payload = body;
  if (body.feature === 'chat') {
    if (typeof body.question !== 'string' || !body.question.trim() || body.question.length > 200) { res.statusCode = 400; return res.end('bad question'); }
    const hist = Array.isArray(body.history) ? body.history.slice(-6).map(h => ({ role: h && h.role === 'bot' ? 'bot' : 'user', text: String((h && h.text) || '').slice(0, 400) })) : [];
    // 화면이 보낸 자료는 믿지 않고, 단어장은 서버가 직접 붙여요
    payload = { feature: 'chat', question: body.question.trim(), history: hist, '자료': chatMaterial(body.question, hist) };
  }

  let content = JSON.stringify(payload);
  if (body.feature === 'photo') {
    const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(body.image || ''));
    if (!m) { res.statusCode = 400; return res.end('bad image'); }
    content = [{ type: 'image', source: { type: 'base64', media_type: m[1], data: m[2] } }, { type: 'text', text: '{"feature":"photo"}' }];
  }

  const ip = String(req.headers['x-forwarded-for'] || req.socket && req.socket.remoteAddress || 'x').split(',')[0].trim();
  if (limited(ip) || (body.feature === 'photo' && (limited(ip), limited(ip)))) { res.statusCode = 429; return res.end('too many requests'); }

  try {
    const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 25000);
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: body.feature === 'chat' ? 400 : body.feature === 'photo' ? 500 : 900,
        temperature: 0.4,
        system: systemPrompt(),
        messages: [{ role: 'user', content }]
      }),
      signal: ctl.signal
    });
    clearTimeout(tm);
    if (!r.ok) { res.statusCode = 502; return res.end('ai error ' + r.status); }
    const j = await r.json();
    const text = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
    const out = extractJson(text);
    if (!out) { res.statusCode = 502; return res.end('bad ai answer'); }
    res.statusCode = 200; res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.end(JSON.stringify(out));
  } catch (e) {
    res.statusCode = 504; return res.end('ai timeout');
  }
};
