import { esc } from './dom.js';

const TOKENS =
  /(\/\*[\s\S]*?\*\/|\/\/[^\n]*)|('(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|\b(import|export|from|const|let|function|return|if|else|for|of|in|new|class|extends|constructor|super|this|typeof|throw|try|catch|async|await|null|undefined|true|false)\b|\b(\d[\d_.]*)\b/g;
const KINDS = ['note', 'text', 'word', 'digit'];

/** Tô màu mã JavaScript rồi trả về từng dòng HTML riêng, kể cả khi chú thích dài nhiều dòng. */
export function highlight(source) {
  let html = '';
  let last = 0;
  for (const match of source.matchAll(TOKENS)) {
    html += esc(source.slice(last, match.index));
    const kind = KINDS[match.slice(1).findIndex((group) => group !== undefined)];
    html += match[0]
      .split('\n')
      .map((part) => `<span class="${kind}">${esc(part)}</span>`)
      .join('\n');
    last = match.index + match[0].length;
  }
  return (html + esc(source.slice(last))).split('\n');
}
