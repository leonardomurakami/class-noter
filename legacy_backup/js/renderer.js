/**
 * ClassNotes Pro v3.1 — Rendering Pipeline
 * Markdown rendering via markdown-it with KaTeX math support,
 * and LaTeX structural rendering with KaTeX.
 *
 * @module renderer
 */

const CPRenderer = (function () {
  'use strict';

  /** @type {Object} markdown-it instance */
  let _md = null;

  /* ────────────────────────────────────────────
     INITIALIZATION
     ──────────────────────────────────────────── */

  function init() {
    // Initialize markdown-it with sensible defaults
    if (typeof window.markdownit === 'function') {
      _md = window.markdownit({
        html: false,       // Disable raw HTML for security
        linkify: true,     // Auto-detect links
        typographer: true, // Smart quotes, dashes, etc.
        breaks: false
      });
    } else {
      console.warn('[CPRenderer] markdown-it not loaded');
    }
  }

  /* ────────────────────────────────────────────
     MARKDOWN RENDERING
     ──────────────────────────────────────────── */

  /**
   * Render Markdown content to HTML, with KaTeX math support.
   * @param {string} content - Raw Markdown source
   * @returns {string} HTML string
   */
  function renderMarkdown(content) {
    if (!_md) return '<p class="cp-render-error">Markdown renderer not available.</p>';

    try {
      // Pre-process: protect math blocks from markdown-it processing
      const processed = _protectMathBlocks(content);

      // Render markdown
      let html = _md.render(processed.text);

      // Restore and render math blocks
      html = _restoreAndRenderMath(html, processed.blocks);

      return html;
    } catch (e) {
      console.error('[CPRenderer] Markdown render error:', e);
      return '<div class="cp-render-error">Render Error: ' + _escapeHtml(e.message) + '</div>';
    }
  }

  /**
   * Protect math blocks from markdown-it processing by replacing them
   * with unique printable placeholders.
   * @param {string} text
   * @returns {{text: string, blocks: Object[]}}
   */
  function _protectMathBlocks(text) {
    const blocks = [];
    let idx = 0;

    // Display math: $$...$$
    text = text.replace(/\$\$([\s\S]*?)\$\$/g, function (match, math) {
      const placeholder = 'CPMATHDISPLAY' + idx + 'ENDCPMATH';
      blocks.push({ id: idx, type: 'display', math: math.trim() });
      idx++;
      return placeholder;
    });

    // Inline math: $...$  (not preceded/followed by $)
    text = text.replace(/(?<!\$)\$(?!\$)((?:[^$\\]|\\.)+?)\$(?!\$)/g, function (match, math) {
      const placeholder = 'CPMATHINLINE' + idx + 'ENDCPMATH';
      blocks.push({ id: idx, type: 'inline', math: math.trim() });
      idx++;
      return placeholder;
    });

    return { text: text, blocks: blocks };
  }

  /**
   * Restore math placeholders with rendered KaTeX output.
   * @param {string} html
   * @param {Object[]} blocks
   * @returns {string}
   */
  function _restoreAndRenderMath(html, blocks) {
    blocks.forEach(function (block) {
      const placeholderType = block.type === 'display' ? 'DISPLAY' : 'INLINE';
      const placeholder = 'CPMATH' + placeholderType + block.id + 'ENDCPMATH';
      let rendered;
      try {
        rendered = katex.renderToString(block.math, {
          displayMode: block.type === 'display',
          throwOnError: false,
          trust: false
        });
      } catch (e) {
        rendered = '<span class="cp-render-error" style="display:inline">' + _escapeHtml(block.math) + '</span>';
      }
      // The placeholder may be wrapped in <p> tags by markdown-it
      // Handle both raw placeholder and paragraph-wrapped placeholder
      html = html.replace(new RegExp('<p>' + placeholder + '</p>'), rendered);
      html = html.replace(placeholder, rendered);
    });
    return html;
  }

  /* ────────────────────────────────────────────
     LATEX STRUCTURAL RENDERING
     ──────────────────────────────────────────── */

  /**
   * Render LaTeX structural content to HTML.
   * Handles common structural commands for class notes.
   * @param {string} content - Raw LaTeX source
   * @returns {string} HTML string
   */
  function renderLatex(content) {
    try {
      let html = content;

      // Strip preamble commands
      html = html.replace(/\\documentclass(\[.*?\])?\{.*?\}/g, '');
      html = html.replace(/\\usepackage(\[.*?\])?\{.*?\}/g, '');
      html = html.replace(/\\begin\{document\}/g, '');
      html = html.replace(/\\end\{document\}/g, '');
      html = html.replace(/\\title\{(.*?)\}/g, '<h1 class="latex-section">$1</h1>');
      html = html.replace(/\\author\{(.*?)\}/g, '<p style="text-align:center;color:#666;font-style:italic">$1</p>');
      html = html.replace(/\\date\{(.*?)\}/g, '<p style="text-align:center;color:#888;font-size:11px">$1</p>');
      html = html.replace(/\\maketitle/g, '');

      // Display math environments: \[ ... \] and $$ ... $$
      html = html.replace(/\\\[([\s\S]*?)\\\]/g, function (match, math) {
        return _renderKaTeX(math.trim(), true);
      });
      html = html.replace(/\$\$([\s\S]*?)\$\$/g, function (match, math) {
        return _renderKaTeX(math.trim(), true);
      });

      // Math environments: equation, align, etc.
      html = html.replace(/\\begin\{(equation|align|gather|multline)\*?\}([\s\S]*?)\\end\{\1\*?\}/g, function (match, env, math) {
        return _renderKaTeX(math.trim(), true);
      });

      // Inline math: \( ... \) and $ ... $
      html = html.replace(/\\\((.*?)\\\)/g, function (match, math) {
        return _renderKaTeX(math.trim(), false);
      });
      html = html.replace(/(?<!\$)\$(?!\$)((?:[^$\\]|\\.)+?)\$(?!\$)/g, function (match, math) {
        return _renderKaTeX(math.trim(), false);
      });

      // Sections
      html = html.replace(/\\section\*?\{(.*?)\}/g, '<h2 class="latex-section">$1</h2>');
      html = html.replace(/\\subsection\*?\{(.*?)\}/g, '<h3 class="latex-subsection">$1</h3>');
      html = html.replace(/\\subsubsection\*?\{(.*?)\}/g, '<h4 class="latex-subsubsection">$1</h4>');

      // Text formatting
      html = html.replace(/\\textbf\{(.*?)\}/g, '<strong>$1</strong>');
      html = html.replace(/\\textit\{(.*?)\}/g, '<em>$1</em>');
      html = html.replace(/\\underline\{(.*?)\}/g, '<u>$1</u>');
      html = html.replace(/\\texttt\{(.*?)\}/g, '<code>$1</code>');
      html = html.replace(/\\emph\{(.*?)\}/g, '<em>$1</em>');

      // Lists
      html = html.replace(/\\begin\{itemize\}/g, '<ul>');
      html = html.replace(/\\end\{itemize\}/g, '</ul>');
      html = html.replace(/\\begin\{enumerate\}/g, '<ol>');
      html = html.replace(/\\end\{enumerate\}/g, '</ol>');
      html = html.replace(/\\item\s*/g, '<li>');

      // Close list items (simple heuristic: <li> ended by next <li>, </ul>, or </ol>)
      html = html.replace(/<li>([\s\S]*?)(?=<li>|<\/ul>|<\/ol>)/g, '<li>$1</li>');

      // Other
      html = html.replace(/\\\\(?:\[.*?\])?/g, '<br>'); // Line breaks
      html = html.replace(/\\href\{(.*?)\}\{(.*?)\}/g, '<a href="$1">$2</a>');
      html = html.replace(/\\label\{.*?\}/g, '');
      html = html.replace(/\\ref\{.*?\}/g, '[ref]');
      html = html.replace(/\\cite\{.*?\}/g, '[cite]');
      html = html.replace(/\\footnote\{(.*?)\}/g, '<sup style="color:#4488CC;cursor:help" title="$1">[*]</sup>');

      // Clean up remaining backslash commands (just strip them)
      html = html.replace(/\\[a-zA-Z]+\{(.*?)\}/g, '$1');
      html = html.replace(/\\[a-zA-Z]+/g, '');

      // Paragraphs: double newlines become <p>
      const paragraphs = html.split(/\n\s*\n/);
      html = paragraphs.map(function (p) {
        p = p.trim();
        if (!p) return '';
        // Don't wrap already-block elements in <p>
        if (p.match(/^<(h[1-6]|ul|ol|li|div|table|blockquote|pre)/)) return p;
        return '<p>' + p + '</p>';
      }).join('\n');

      // Clean up empty paragraphs
      html = html.replace(/<p>\s*<\/p>/g, '');

      return html;
    } catch (e) {
      console.error('[CPRenderer] LaTeX render error:', e);
      return '<div class="cp-render-error">LaTeX Render Error: ' + _escapeHtml(e.message) + '</div>';
    }
  }

  /**
   * Render a math expression via KaTeX.
   * @param {string} math
   * @param {boolean} displayMode
   * @returns {string}
   */
  function _renderKaTeX(math, displayMode) {
    if (typeof katex === 'undefined') {
      return '<span class="cp-render-error">KaTeX not loaded</span>';
    }
    try {
      return katex.renderToString(math, {
        displayMode: displayMode,
        throwOnError: false,
        trust: false
      });
    } catch (e) {
      return '<span class="cp-render-error">' + _escapeHtml(math) + '</span>';
    }
  }

  /* ────────────────────────────────────────────
     PUBLIC RENDER ENTRY POINT
     ──────────────────────────────────────────── */

  /**
   * Render content based on format.
   * @param {string} content - Raw source text
   * @param {string} format - 'markdown' or 'latex'
   * @returns {string} HTML string
   */
  function render(content, format) {
    if (!content || content.trim() === '') {
      return '<p style="color:#808080;font-style:italic">Nothing to preview. Start writing in edit mode.</p>';
    }
    if (format === 'latex') {
      return renderLatex(content);
    }
    return renderMarkdown(content);
  }

  /* ────────────────────────────────────────────
     HELPERS
     ──────────────────────────────────────────── */

  function _escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  /* ────────────────────────────────────────────
     PUBLIC API
     ──────────────────────────────────────────── */

  return {
    init: init,
    render: render,
    renderMarkdown: renderMarkdown,
    renderLatex: renderLatex
  };
})();
