/* Realce de sintaxe simples (TypeScript / Python / JSON) */
import { esc } from './util3d.js';
const KW = /\b(async|await|const|let|return|if|else|throw|new|export|class|function|private|readonly|constructor|import|from|def|raise|is|None|not|and|or|in|for|with|true|false|null|True|False|this|self|typeof|as|any)\b/g;
export function hl(code) {
  const out = []; const re = /(\/\/[^\n]*|#[^\n]*)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`[^`]*`)|(@\w+)|(\b\d+(?:\.\d+)?\b)/g;
  let last = 0, m;
  while ((m = re.exec(code))) {
    out.push(kw(code.slice(last, m.index)));
    if (m[1]) out.push('<span class="cm">' + esc(m[1]) + '</span>');
    else if (m[2]) out.push('<span class="st">' + esc(m[2]) + '</span>');
    else if (m[3]) out.push('<span class="fn">' + esc(m[3]) + '</span>');
    else out.push('<span class="nu">' + esc(m[4]) + '</span>');
    last = re.lastIndex;
  }
  out.push(kw(code.slice(last)));
  return out.join('');
}
function kw(s) { return esc(s).replace(KW, '<span class="kw">$1</span>').replace(/\b([a-zA-Z_]\w*)(?=\()/g, (m0) => '<span class="fx">' + m0 + '</span>'); }
export function codeTabs(nest, fast, id) {
  return '<div class="ctabs" id="' + id + '"><div class="seg"><button class="on" data-ct="nest">NestJS (TypeScript)</button><button data-ct="fast">FastAPI (Python)</button></div>' +
    '<pre class="code hl" data-c="nest">' + hl(nest) + '</pre><pre class="code hl" data-c="fast" hidden>' + hl(fast) + '</pre></div>';
}
export function bindTabs(root) {
  root.querySelectorAll('.ctabs').forEach(t => t.querySelectorAll('[data-ct]').forEach(b => b.onclick = () => {
    t.querySelectorAll('[data-ct]').forEach(x => x.classList.toggle('on', x === b));
    t.querySelectorAll('pre[data-c]').forEach(p => p.hidden = p.dataset.c !== b.dataset.ct);
  }));
}
