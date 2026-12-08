// portfolio/privacy.md(포트폴리오 사이트와 같은 원본)를 앱 화면용 HTML 로 바꾼다.
// 그 파일에 쓰는 모양만 안다: # 제목 · 문단 · - / 1. 목록(들여 쓴 - 는 안쪽 목록) · | 표 | · **굵게** · `코드`
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const inline = s => esc(s.trim()).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '<code>$1</code>');
const ITEM = /^(\s*)(-|\d+\.) /;

function block(lines) {
  if (lines[0].startsWith('|')) {
    const [head, ...body] = lines.filter(l => !/^\|[\s:|-]+\|$/.test(l)).map(l => l.slice(1, -1).split('|').map(inline));
    const row = (cells, tag) => `<tr>${cells.map(c => `<${tag}>${c}</${tag}>`).join('')}</tr>`;
    return `<div class="tbl"><table><thead>${row(head, 'th')}</thead><tbody>${body.map(r => row(r, 'td')).join('')}</tbody></table></div>`;
  }
  const m = ITEM.exec(lines[0]);
  if (!m) return `<p>${lines.map(inline).join('<br>')}</p>`;
  const items = [];
  lines.forEach(l => {
    const [all, indent] = ITEM.exec(l) || [l, ''];
    const text = inline(l.slice(all.length));
    if (indent && items.length) (items[items.length - 1].sub ||= []).push(text);
    else items.push({ text });
  });
  const li = it => `<li>${it.text}${it.sub ? `<ul>${it.sub.map(s => `<li>${s}</li>`).join('')}</ul>` : ''}</li>`;
  const ol = m[2] !== '-', start = ol ? parseInt(m[2]) : 1;
  return ol ? `<ol${start > 1 ? ` start="${start}"` : ''}>${items.map(li).join('')}</ol>` : `<ul>${items.map(li).join('')}</ul>`;
}

export function mdToHtml(md) {
  const out = [];
  let lines = [];
  const flush = () => { if (lines.length) out.push(block(lines)); lines = []; };
  for (const raw of md.split(/\r?\n/)) {
    const l = raw.trimEnd(), h = /^(#{1,3}) (.+)/.exec(l);
    if (h) { flush(); out.push(`<h${h[1].length + 1}>${inline(h[2])}</h${h[1].length + 1}>`); }
    else if (!l.trim()) flush();
    else lines.push(l);
  }
  flush();
  return out.join('');
}
