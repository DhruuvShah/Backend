"use strict";

// Build only known elements. Model output is never interpreted as HTML.
export function renderReply(source, cache = new Map()) {
  function node(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function inline(parent, text, depth = 0) {
    if (depth > 5) return parent.append(text);
    const tokens = /\\([*_~#\x60\\])|\x60([^\x60]+)\x60|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|\*\*(.+?)\*\*|__(.+?)__|~~(.+?)~~|\*([^*]+)\*|(?<!\w)_([^_]+)_(?!\w)/gi;
    let start = 0;
    for (const match of text.matchAll(tokens)) {
      parent.append(text.slice(start, match.index));
      const [, escaped, code, label, url, bold, strong, strike, italic, emphasis] = match;
      if (escaped) parent.append(escaped);
      else if (code) parent.append(node("code", "", code));
      else if (url) {
        const link = node("a", "", label);
        link.href = url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        parent.append(link);
      } else {
        const el = node(strike ? "del" : bold || strong ? "strong" : "em");
        inline(el, bold || strong || strike || italic || emphasis, depth + 1);
        parent.append(el);
      }
      start = match.index + match[0].length;
    }
    parent.append(text.slice(start));
  }

  const root = node("div", "reply");
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const list = /^(\s*)([-+*•]|\d+[.)])\s+(.+)/;
  const fence = /^\s*(\x60{3,}|~{3,})(.*)$/;
  const cells = line => line.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map(s => s.trim().replace(/\\\|/g, "|"));
  let paragraph, quote;
  const stack = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const text = line.trim();
    const entry = line.match(list);
    const heading = text.match(/^(#{1,6})\s+(.+)/);
    const opening = line.match(fence);
    if (!entry && text) stack.length = 0;
    if (!text.startsWith(">")) quote = null;
    if (!text) { paragraph = null; continue; }
    if (opening) {
      const code = [];
      const close = new RegExp("^" + opening[1][0] + "{" + opening[1].length + ",}$");
      while (++i < lines.length && !close.test(lines[i].trim())) code.push(lines[i]);
      const box = node("div", "code-block");
      const lang = opening[2].trim().split(/\s/)[0].toLowerCase();
      const bar = node("div", "code-bar", lang || "Code");
      bar.append(node("button", "copy", "Copy code"));
      const pre = node("pre");
      const raw = code.join("\n");
      const snippet = node("code", "hljs", raw);
      const language = ({ "c++": "cpp", "c#": "csharp" })[lang] || lang;
      if (/^(js|jsx|javascript|ts|tsx|typescript|python|py|java|cpp|c|csharp|go|rust)$/.test(language)) {
        snippet.classList.add("identifiers");
      }
      if (window.hljs && raw && raw.length < 100000) {
        const key = lang + "\n" + raw;
        let markup = cache.get(key);
        if (!markup) {
          if (typeof language === "string" && hljs.getLanguage(language)) {
            markup = hljs.highlight(raw, { language, ignoreIllegals: true }).value;
          } else if (!lang && i < lines.length) {
            markup = hljs.highlightAuto(raw, ["javascript","python","java","cpp","sql","bash","css","xml"]).value;
          }
          if (markup && i < lines.length) cache.set(key, markup);
        }
        // Only the highlighter's escaped output may be inserted as markup.
        if (markup) snippet.innerHTML = markup;
      }
      pre.append(snippet);
      box.append(bar, pre);
      root.append(box);
    } else if (heading) {
      const el = node("h" + Math.min(6, heading[1].length + 1));
      inline(el, heading[2]);
      root.append(el);
    } else if (/^(-{3,}|\*{3,}|_{3,})$/.test(text)) {
      root.append(node("hr"));
    } else if (text.includes("|") && lines[i+1]?.includes("|") &&
               cells(lines[i+1]).every(c => /^:?-{2,}:?$/.test(c))) {
      const wrap = node("div", "table-wrap");
      const table = node("table");
      const row = (values, tag) => {
        const tr = node("tr");
        for (const value of values) {
          const cell = node(tag);
          inline(cell, value);
          tr.append(cell);
        }
        table.append(tr);
      };
      row(cells(text), "th");
      i++;
      while (lines[i+1]?.includes("|")) row(cells(lines[++i]), "td");
      wrap.append(table);
      root.append(wrap);
    } else if (entry) {
      const indent = entry[1].length;
      const tag = /^\d/.test(entry[2]) ? "ol" : "ul";
      while (stack.length && stack.at(-1).indent > indent) stack.pop();
      if (stack.at(-1)?.indent === indent && stack.at(-1).tag !== tag) stack.pop();
      if (stack.at(-1)?.indent !== indent) {
        const el = node(tag);
        if (tag === "ol") el.start = parseInt(entry[2], 10);
        (stack.at(-1)?.el.lastElementChild || root).append(el);
        stack.push({ indent, tag, el });
      }
      const li = node("li");
      inline(li, entry[3]);
      stack.at(-1).el.append(li);
    } else if (text.startsWith(">")) {
      if (!quote) root.append(quote = node("blockquote"));
      else quote.append(node("br"));
      inline(quote, text.slice(1).trim());
    } else {
      if (!paragraph) root.append(paragraph = node("p"));
      else paragraph.append(node("br"));
      inline(paragraph, text);
      continue;
    }
    paragraph = null;
  }
  return root;
}
