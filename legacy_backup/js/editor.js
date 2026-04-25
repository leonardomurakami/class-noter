/**
 * ClassNotes Pro v3.1 — Editor Component
 * Textarea editor with line numbers gutter, auto-save,
 * and edit/preview toggle management.
 *
 * @module editor
 */

const CPEditor = (function () {
  'use strict';

  /** @type {HTMLElement} */
  let _editorContainer;
  /** @type {HTMLTextAreaElement} */
  let _textarea;
  /** @type {HTMLElement} */
  let _gutter;
  /** @type {HTMLElement} */
  let _preview;
  /** @type {HTMLElement} */
  let _previewContent;
  /** @type {HTMLElement} */
  let _emptyState;

  /** Currently loaded note ID */
  let _currentNoteId = null;

  /** Current editor mode: 'edit' or 'preview' */
  let _mode = 'edit';

  /** Current format: 'markdown' or 'latex' */
  let _format = 'markdown';

  /** Debounce timer for auto-save */
  let _saveTimer = null;

  /** Last known cursor position */
  let _cursorPos = { start: 0, end: 0 };

  /** Last known scroll position */
  let _scrollTop = 0;

  /* ────────────────────────────────────────────
     INITIALIZATION
     ──────────────────────────────────────────── */

  function init() {
    _editorContainer = document.getElementById('cp-editor');
    _textarea = document.getElementById('cp-editor__textarea');
    _gutter = document.getElementById('cp-editor__gutter');
    _preview = document.getElementById('cp-preview');
    _previewContent = document.getElementById('cp-preview__content');
    _emptyState = document.getElementById('cp-content__empty');

    // Textarea events
    _textarea.addEventListener('input', _onInput);
    _textarea.addEventListener('scroll', _syncGutterScroll);
    _textarea.addEventListener('keydown', _onKeyDown);

    // Show empty state by default
    _showEmpty();
  }

  /* ────────────────────────────────────────────
     NOTE LOADING
     ──────────────────────────────────────────── */

  /**
   * Load a note into the editor.
   * @param {string} noteId
   */
  function loadNote(noteId) {
    // Save current note if exists
    if (_currentNoteId && _currentNoteId !== noteId) {
      _saveImmediately();
    }

    const note = CPStore.getNote(noteId);
    if (!note) {
      _showEmpty();
      return;
    }

    _currentNoteId = noteId;
    _format = note.format || 'markdown';
    _textarea.value = note.content || '';

    // Update format selector
    document.getElementById('cp-format-select').value = _format;

    // Show editor
    _emptyState.style.display = 'none';

    if (_mode === 'edit') {
      _showEditMode();
    } else {
      _showPreviewMode();
    }

    _updateLineNumbers();
    _updateWordCount();
  }

  /**
   * Get the current note ID.
   * @returns {string|null}
   */
  function getCurrentNoteId() {
    return _currentNoteId;
  }

  /**
   * Clear the editor (no note loaded).
   */
  function clearEditor() {
    _saveImmediately();
    _currentNoteId = null;
    _textarea.value = '';
    _showEmpty();
  }

  /* ────────────────────────────────────────────
     EDIT / PREVIEW TOGGLE
     ──────────────────────────────────────────── */

  /**
   * Set the editor mode.
   * @param {string} mode - 'edit' or 'preview'
   */
  function setMode(mode) {
    if (mode === _mode) return;
    _mode = mode;

    if (!_currentNoteId) return;

    if (mode === 'edit') {
      _showEditMode();
    } else {
      _showPreviewMode();
    }
  }

  /**
   * Get the current mode.
   * @returns {string}
   */
  function getMode() {
    return _mode;
  }

  function _showEditMode() {
    // Save scroll position from preview
    if (_preview.style.display !== 'none' && _preview.classList.contains('cp-preview--active')) {
      _scrollTop = _preview.scrollTop;
    }

    _preview.classList.remove('cp-preview--active');
    _preview.style.display = 'none';
    _editorContainer.style.display = 'flex';

    // Restore cursor position
    _textarea.setSelectionRange(_cursorPos.start, _cursorPos.end);
    _textarea.focus();
    _textarea.scrollTop = _scrollTop;

    _updateLineNumbers();

    // Update toggle buttons
    document.getElementById('cp-mode-edit').classList.add('cp-btn--active');
    document.getElementById('cp-mode-preview').classList.remove('cp-btn--active');
  }

  function _showPreviewMode() {
    // Save cursor and scroll position from editor
    _cursorPos = { start: _textarea.selectionStart, end: _textarea.selectionEnd };
    _scrollTop = _textarea.scrollTop;

    // Save before rendering
    _saveImmediately();

    _editorContainer.style.display = 'none';
    _preview.style.display = 'block';
    _preview.classList.add('cp-preview--active');

    // Render content
    const html = CPRenderer.render(_textarea.value, _format);
    _previewContent.innerHTML = html;

    // Restore approximate scroll position
    _preview.scrollTop = _scrollTop;

    // Update toggle buttons
    document.getElementById('cp-mode-edit').classList.remove('cp-btn--active');
    document.getElementById('cp-mode-preview').classList.add('cp-btn--active');
  }

  function _showEmpty() {
    _editorContainer.style.display = 'none';
    _preview.style.display = 'none';
    _preview.classList.remove('cp-preview--active');
    _emptyState.style.display = '';

    document.getElementById('cp-questions-panel').classList.remove('cp-questions--visible');
  }

  /* ────────────────────────────────────────────
     FORMAT SWITCH
     ──────────────────────────────────────────── */

  /**
   * Set the content format.
   * @param {string} format - 'markdown' or 'latex'
   */
  function setFormat(format) {
    _format = format;
    if (_currentNoteId) {
      CPStore.updateNote(_currentNoteId, { format: format });
      // If in preview mode, re-render
      if (_mode === 'preview') {
        const html = CPRenderer.render(_textarea.value, _format);
        _previewContent.innerHTML = html;
      }
    }
  }

  /**
   * Get the current format.
   * @returns {string}
   */
  function getFormat() {
    return _format;
  }

  /* ────────────────────────────────────────────
     TEXTAREA EVENTS
     ──────────────────────────────────────────── */

  function _onInput() {
    _updateLineNumbers();
    _updateWordCount();
    _scheduleSave();
  }

  function _onKeyDown(e) {
    // Tab key → insert spaces
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = _textarea.selectionStart;
      const end = _textarea.selectionEnd;
      const value = _textarea.value;
      _textarea.value = value.substring(0, start) + '    ' + value.substring(end);
      _textarea.selectionStart = _textarea.selectionEnd = start + 4;
      _onInput();
    }

    // Enter key → auto-indent
    if (e.key === 'Enter') {
      const start = _textarea.selectionStart;
      const value = _textarea.value;
      const lineStart = value.lastIndexOf('\n', start - 1) + 1;
      const currentLine = value.substring(lineStart, start);
      const indent = currentLine.match(/^(\s*)/)[1];

      if (indent) {
        e.preventDefault();
        const insertion = '\n' + indent;
        _textarea.value = value.substring(0, start) + insertion + value.substring(_textarea.selectionEnd);
        _textarea.selectionStart = _textarea.selectionEnd = start + insertion.length;
        _onInput();
      }
    }
  }

  /* ────────────────────────────────────────────
     LINE NUMBERS
     ──────────────────────────────────────────── */

  function _updateLineNumbers() {
    const lineCount = _textarea.value.split('\n').length;
    let html = '';
    for (let i = 1; i <= lineCount; i++) {
      html += '<span class="cp-editor__line-num">' + i + '</span>';
    }
    _gutter.innerHTML = html;
    _syncGutterScroll();
  }

  function _syncGutterScroll() {
    _gutter.scrollTop = _textarea.scrollTop;
  }

  /* ────────────────────────────────────────────
     AUTO-SAVE
     ──────────────────────────────────────────── */

  function _scheduleSave() {
    if (_saveTimer) clearTimeout(_saveTimer);
    _saveTimer = setTimeout(function () {
      _saveImmediately();
    }, 1000);
  }

  /**
   * Save the current note content immediately.
   */
  function _saveImmediately() {
    if (_saveTimer) {
      clearTimeout(_saveTimer);
      _saveTimer = null;
    }
    if (!_currentNoteId) return;

    const note = CPStore.getNote(_currentNoteId);
    if (!note) return;

    // Only save if content changed
    if (note.content !== _textarea.value) {
      CPStore.updateNote(_currentNoteId, { content: _textarea.value });
    }
  }

  /**
   * Save and provide visual feedback.
   */
  function saveWithFeedback() {
    _saveImmediately();
    if (_currentNoteId) {
      CPStatusBar.updateSaved();
      CPApp.showToast('Note saved', 'success');
    }
  }

  /**
   * Get the current content.
   * @returns {string}
   */
  function getContent() {
    return _textarea.value;
  }

  /* ────────────────────────────────────────────
     WORD COUNT
     ──────────────────────────────────────────── */

  function _updateWordCount() {
    const text = _textarea.value.trim();
    const wordCount = text ? text.split(/\s+/).length : 0;
    if (typeof CPStatusBar !== 'undefined') {
      CPStatusBar.updateWordCount(wordCount);
    }
  }

  /* ────────────────────────────────────────────
     PUBLIC API
     ──────────────────────────────────────────── */

  return {
    init: init,
    loadNote: loadNote,
    clearEditor: clearEditor,
    getCurrentNoteId: getCurrentNoteId,
    setMode: setMode,
    getMode: getMode,
    setFormat: setFormat,
    getFormat: getFormat,
    getContent: getContent,
    saveWithFeedback: saveWithFeedback
  };
})();
