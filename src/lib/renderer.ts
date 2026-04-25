// @ts-nocheck
"use client";

export const CPRenderer = (function () {
  let _md = null;

  function init() {
    if (typeof window !== 'undefined' && typeof window.markdownit === 'function') {
      _md = window.markdownit({
        html: false,
        linkify: true,
        typographer: true,
        breaks: false
      });
    }
  }

  function renderMarkdown(content) {
    if (!_md) init();
    if (!_md) return '<p class="cp-render-error">Markdown renderer not available.</p>';

    try {
      const processed = _protectMathBlocks(content);
      let html = _md.render(processed.text);
      html = _restoreAndRenderMath(html, processed.blocks);
      return html;
    } catch (e) {
      return '<div class="cp-render-error">Render Error: ' + _escapeHtml(e.message) + '</div>';
    }
  }

  function _protectMathBlocks(text) {
    const blocks = [];
    let idx = 0;

    text = text.replace(/\$\$([\s\S]*?)\$\$/g, function (match, math) {
      const placeholder = 'CPMATHDISPLAY' + idx + 'ENDCPMATH';
      blocks.push({ id: idx, type: 'display', math: math.trim() });
      idx++;
      return placeholder;
    });

    text = text.replace(/(?<!\$)\$(?!\$)((?:[^$\\]|\\.)+?)\$(?!\$)/g, function (match, math) {
      const placeholder = 'CPMATHINLINE' + idx + 'ENDCPMATH';
      blocks.push({ id: idx, type: 'inline', math: math.trim() });
      idx++;
      return placeholder;
    });

    return { text: text, blocks: blocks };
  }

  function _restoreAndRenderMath(html, blocks) {
    blocks.forEach(function (block) {
      const placeholderType = block.type === 'display' ? 'DISPLAY' : 'INLINE';
      const placeholder = 'CPMATH' + placeholderType + block.id + 'ENDCPMATH';
      let rendered;
      try {
        rendered = window.katex.renderToString(block.math, {
          displayMode: block.type === 'display',
          throwOnError: false,
          trust: false
        });
      } catch (e) {
        rendered = '<span class="cp-render-error" style="display:inline">' + _escapeHtml(block.math) + '</span>';
      }
      html = html.replace(new RegExp('<p>' + placeholder + '</p>'), rendered);
      html = html.replace(placeholder, rendered);
    });
    return html;
  }

  function renderLatex(content) {
    try {
      let html = content;

      html = html.replace(/\\documentclass(\[.*?\])?\{.*?\}/g, '');
      html = html.replace(/\\usepackage(\[.*?\])?\{.*?\}/g, '');
      html = html.replace(/\\begin\{document\}/g, '');
      html = html.replace(/\\end\{document\}/g, '');
      html = html.replace(/\\title\{(.*?)\}/g, '<h1 class="latex-section">$1</h1>');
      html = html.replace(/\\author\{(.*?)\}/g, '<p style="text-align:center;color:#666;font-style:italic">$1</p>');
      html = html.replace(/\\date\{(.*?)\}/g, '<p style="text-align:center;color:#888;font-size:11px">$1</p>');
      html = html.replace(/\\maketitle/g, '');

      html = html.replace(/\\\[([\s\S]*?)\\\]/g, function (match, math) {
        return _renderKaTeX(math.trim(), true);
      });
      html = html.replace(/\$\$([\s\S]*?)\$\$/g, function (match, math) {
        return _renderKaTeX(math.trim(), true);
      });

      html = html.replace(/\\begin\{(equation|align|gather|multline)\*?\}([\s\S]*?)\\end\{\1\*?\}/g, function (match, env, math) {
        return _renderKaTeX(math.trim(), true);
      });

      html = html.replace(/\\\((.*?)\\\)/g, function (match, math) {
        return _renderKaTeX(math.trim(), false);
      });
      html = html.replace(/(?<!\$)\$(?!\$)((?:[^$\\]|\\.)+?)\$(?!\$)/g, function (match, math) {
        return _renderKaTeX(math.trim(), false);
      });

      html = html.replace(/\\section\*?\{(.*?)\}/g, '<h2 class="latex-section">$1</h2>');
      html = html.replace(/\\subsection\*?\{(.*?)\}/g, '<h3 class="latex-subsection">$1</h3>');
      html = html.replace(/\\subsubsection\*?\{(.*?)\}/g, '<h4 class="latex-subsubsection">$1</h4>');

      html = html.replace(/\\textbf\{(.*?)\}/g, '<strong>$1</strong>');
      html = html.replace(/\\textit\{(.*?)\}/g, '<em>$1</em>');
      html = html.replace(/\\underline\{(.*?)\}/g, '<u>$1</u>');
      html = html.replace(/\\texttt\{(.*?)\}/g, '<code>$1</code>');
      html = html.replace(/\\emph\{(.*?)\}/g, '<em>$1</em>');

      html = html.replace(/\\begin\{itemize\}/g, '<ul>');
      html = html.replace(/\\end\{itemize\}/g, '</ul>');
      html = html.replace(/\\begin\{enumerate\}/g, '<ol>');
      html = html.replace(/\\end\{enumerate\}/g, '</ol>');
      html = html.replace(/\\item\s*/g, '<li>');

      html = html.replace(/<li>([\s\S]*?)(?=<li>|<\/ul>|<\/ol>)/g, '<li>$1</li>');

      html = html.replace(/\\\\(?:\[.*?\])?/g, '<br>');
      html = html.replace(/\\href\{(.*?)\}\{(.*?)\}/g, '<a href="$1">$2</a>');
      html = html.replace(/\\label\{.*?\}/g, '');
      html = html.replace(/\\ref\{.*?\}/g, '[ref]');
      html = html.replace(/\\cite\{.*?\}/g, '[cite]');
      html = html.replace(/\\footnote\{(.*?)\}/g, '<sup style="color:#4488CC;cursor:help" title="$1">[*]</sup>');

      html = html.replace(/\\[a-zA-Z]+\{(.*?)\}/g, '$1');
      html = html.replace(/\\[a-zA-Z]+/g, '');

      const paragraphs = html.split(/\n\s*\n/);
      html = paragraphs.map(function (p) {
        p = p.trim();
        if (!p) return '';
        if (p.match(/^<(h[1-6]|ul|ol|li|div|table|blockquote|pre)/)) return p;
        return '<p>' + p + '</p>';
      }).join('\n');

      html = html.replace(/<p>\s*<\/p>/g, '');
      return html;
    } catch (e) {
      return '<div class="cp-render-error">LaTeX Render Error: ' + _escapeHtml(e.message) + '</div>';
    }
  }

  function _renderKaTeX(math, displayMode) {
    if (typeof window === 'undefined' || typeof window.katex === 'undefined') {
      return '<span class="cp-render-error">KaTeX not loaded</span>';
    }
    try {
      return window.katex.renderToString(math, {
        displayMode: displayMode,
        throwOnError: false,
        trust: false
      });
    } catch (e) {
      return '<span class="cp-render-error">' + _escapeHtml(math) + '</span>';
    }
  }

  function render(content, format) {
    if (!content || content.trim() === '') {
      return '<p style="color:#808080;font-style:italic">Nothing to preview. Start writing in edit mode.</p>';
    }
    if (format === 'latex') {
      return renderLatex(content);
    }
    return renderMarkdown(content);
  }

  function _escapeHtml(str) {
    if (typeof document === 'undefined') return str;
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  return { init, render, renderMarkdown, renderLatex };
})();
