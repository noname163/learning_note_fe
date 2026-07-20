import { normalizeEditorType } from './editorTypes';

export const emptyTiptapDocument = JSON.stringify({ type: 'doc', content: [{ type: 'paragraph' }] });

function escapeHtml(value) {
  return String(value || '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#039;');
}

export function isContentEmpty(content, editorType = 'MARKDOWN') {
  const type = normalizeEditorType(editorType);
  if (!content || !String(content).trim()) return true;
  if (type !== 'RICH_TEXT') return !String(content).trim();
  try {
    const parsed = JSON.parse(content);
    return !(parsed?.content || []).some((node) => JSON.stringify(node.content || '').replace(/["{}\[\]:,]/g, '').trim());
  } catch {
    return false;
  }
}

export function textFromTiptapJson(content) {
  try {
    const parsed = JSON.parse(content || emptyTiptapDocument);
    const walk = (node) => {
      if (!node) return '';
      if (node.type === 'text') return node.text || '';
      const childText = (node.content || []).map(walk).join('');
      if (['paragraph', 'heading', 'listItem'].includes(node.type)) return `${childText}\n`;
      if (['bulletList', 'orderedList'].includes(node.type)) return `${childText}\n`;
      if (node.type === 'hardBreak') return '\n';
      return childText;
    };
    return walk(parsed).replace(/\n{3,}/g, '\n\n').trim();
  } catch {
    return content || '';
  }
}

export function toTiptapJson(content) {
  const paragraphs = String(content || '').split(/\n{2,}/).map((block) => block.trim()).filter(Boolean)
    .map((block) => ({ type: 'paragraph', content: [{ type: 'text', text: block }] }));
  return JSON.stringify({ type: 'doc', content: paragraphs.length ? paragraphs : [{ type: 'paragraph' }] });
}

export function convertEditorContent(content, sourceType, targetType) {
  const source = normalizeEditorType(sourceType);
  const target = normalizeEditorType(targetType);
  if (source === target) return content || '';
  const sourceText = source === 'RICH_TEXT' ? textFromTiptapJson(content) : String(content || '');
  return target === 'RICH_TEXT' ? toTiptapJson(sourceText) : sourceText;
}

export function tiptapJsonToHtml(content) {
  try {
    const parsed = JSON.parse(content || emptyTiptapDocument);
    const render = (node) => {
      if (!node) return '';
      if (node.type === 'text') return escapeHtml(node.text || '');
      const inner = (node.content || []).map(render).join('');
      if (node.type === 'doc') return inner;
      if (node.type === 'paragraph') return `<p>${inner}</p>`;
      if (node.type === 'heading') return `<h${node.attrs?.level || 2}>${inner}</h${node.attrs?.level || 2}>`;
      if (node.type === 'bulletList') return `<ul>${inner}</ul>`;
      if (node.type === 'orderedList') return `<ol>${inner}</ol>`;
      if (node.type === 'listItem') return `<li>${inner}</li>`;
      if (node.type === 'blockquote') return `<blockquote>${inner}</blockquote>`;
      if (node.type === 'codeBlock') return `<pre><code>${inner}</code></pre>`;
      if (node.type === 'horizontalRule') return '<hr>';
      return inner;
    };
    return render(parsed);
  } catch {
    return `<p>${escapeHtml(content || '')}</p>`;
  }
}

export function sanitizeHtml(html) {
  const template = document.createElement('template');
  template.innerHTML = html || '';
  template.content.querySelectorAll('script, iframe, object, embed').forEach((node) => node.remove());
  template.content.querySelectorAll('*').forEach((node) => {
    [...node.attributes].forEach((attr) => {
      const name = attr.name.toLowerCase();
      const value = attr.value.toLowerCase().trim();
      if (name.startsWith('on') || value.startsWith('javascript:')) node.removeAttribute(attr.name);
    });
  });
  return template.innerHTML;
}
