// 每日經驗 Email：讀 public/data 的資料，用 Gmail SMTP 寄出
// 用法：node send-daily-mail.js [--dry-run]
// 環境變數：GMAIL_USER、GMAIL_APP_PASSWORD、MAIL_TO（逗號分隔，以密件副本寄出）
const fs = require('fs');
const path = require('path');

const IDS = ['jerry', 'lushi', 'yuming']; // alucard 不寄
const DRY = process.argv.includes('--dry-run');
const DATA = path.join(__dirname, 'public', 'data');

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// 台北時間的「昨天」，格式 YYYY-MM-DD（與 fetch-data.js 抓取的日期一致）
function twDay(offset) {
  const d = new Date(Date.now() + offset * 86400000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei' }).format(d);
}
function prevDay(s) {
  const d = new Date(s + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

function summarize(id) {
  const read = f => JSON.parse(fs.readFileSync(path.join(DATA, id, f), 'utf8'));
  const b = read('profile.json').data.basic;
  const pts = read('history.json').points;
  const date = String(b.date).slice(0, 10);
  const today = pts.find(p => p.d === date);
  const before = pts.find(p => p.d === prevDay(date));
  let gain = '—';
  if (today && before) {
    gain = today.lv !== before.lv
      ? `升級了（Lv${before.lv}→Lv${today.lv}）`
      : `+${(today.rate - before.rate).toFixed(3)}%`;
  }
  return { id, name: b.character_name, lv: b.character_level, rate: Number(b.character_exp_rate), date, gain, best: bestPower(id, read) };
}

// 歷史最高戰力：取 power.json 的最大值（同值取最新）；沒有紀錄檔時退回目前的戰鬥力
function bestPower(id, read) {
  let pts = [];
  try { pts = read('power.json').points; } catch {}
  if (!pts.length) {
    const cp = Number(read('profile.json').data.stat?.final_stat?.find(s => s.stat_name === '戰鬥力')?.stat_value);
    return cp ? { cp, d: '', eq: null, hy: null, ab: null } : null;
  }
  return pts.reduce((m, p) => (p.cp >= m.cp ? p : m));
}
function fmtBest(b) {
  if (!b) return '—';
  const pre = [b.eq && `裝備${b.eq}`, b.hy && `極限屬性${b.hy}`, b.ab && `能力${b.ab}`].filter(Boolean).join('・');
  return `${b.cp.toLocaleString('en-US')}${pre ? `（${pre}）` : ''}`;
}

function buildMail(rows, date) {
  const subject = `${twDay(0).slice(2).replace(/-/g, '')}經驗追蹤`; // 例：261221經驗追蹤（寄出當天的台北日期）
  const text = [`資料日期：${date}`, ...rows.map(r =>
    `${r.name}  Lv${r.lv}  ${r.rate.toFixed(3)}%  昨日 ${r.gain}  最高戰力 ${fmtBest(r.best)}`)].join('\n');
  const td = 'style="padding:6px 12px;border:1px solid #ddd"';
  const html = `<p>資料日期：${esc(date)}</p>
<table style="border-collapse:collapse;font-size:15px">
<tr style="background:#f3f3f3"><th ${td}>角色</th><th ${td}>等級</th><th ${td}>現在經驗值</th><th ${td}>昨天練了</th><th ${td}>最高戰力</th></tr>
${rows.map(r => `<tr><td ${td}>${esc(r.name)}</td><td ${td}>Lv${r.lv}</td><td ${td}>${r.rate.toFixed(3)}%</td><td ${td}>${esc(r.gain)}</td><td ${td}>${esc(fmtBest(r.best))}</td></tr>`).join('\n')}
</table>`;
  return { subject, text, html };
}

async function main() {
  const rows = IDS.map(summarize);
  const expected = twDay(-1);
  const stale = rows.filter(r => r.date !== expected);
  if (stale.length) {
    const msg = `資料不是最新（應為 ${expected}）：${stale.map(r => `${r.id}=${r.date}`).join('、')}`;
    if (!DRY) { console.log(`略過寄信：${msg}`); return; }
    console.log(`[警告] ${msg}`);
  }
  const mail = buildMail(rows, rows[0].date);

  if (DRY) {
    console.log(`主旨：${mail.subject}\n${mail.text}`);
    return;
  }
  const { GMAIL_USER, GMAIL_APP_PASSWORD, MAIL_TO } = process.env;
  if (!GMAIL_USER || !GMAIL_APP_PASSWORD || !MAIL_TO) {
    console.log('略過寄信：未設定 GMAIL_USER／GMAIL_APP_PASSWORD／MAIL_TO');
    return;
  }
  const nodemailer = require('nodemailer'); // 只有真的寄信時才需要，CI 內才安裝
  const tp = nodemailer.createTransport({ service: 'gmail', auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD } });
  await tp.sendMail({ from: GMAIL_USER, to: GMAIL_USER, bcc: MAIL_TO, subject: mail.subject, text: mail.text, html: mail.html });
  console.log('已寄出');
}

main().catch(e => { console.error('寄信失敗：', e.message); process.exit(1); });
