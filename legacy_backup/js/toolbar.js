/**
 * ClassNotes Pro v3.1 — Toolbar
 * Binds toolbar buttons, mode/format controls, and keyboard shortcuts.
 *
 * @module toolbar
 */

const CPToolbar = (function () {
  'use strict';

  /* ────────────────────────────────────────────
     INITIALIZATION
     ──────────────────────────────────────────── */

  function init() {
    _bindToolbarButtons();
    _bindModeToggle();
    _bindFormatSelect();
    _bindKeyboardShortcuts();
    _updateButtonStates();
  }

  /* ────────────────────────────────────────────
     TOOLBAR BUTTONS
     ──────────────────────────────────────────── */

  function _bindToolbarButtons() {
    _on('cp-toolbar-new-class', 'click', function () {
      CPApp.actionNewClass();
    });

    _on('cp-toolbar-new-note', 'click', function () {
      CPApp.actionNewNote();
    });

    _on('cp-toolbar-save', 'click', function () {
      CPEditor.saveWithFeedback();
    });

    _on('cp-toolbar-delete', 'click', function () {
      CPApp.actionDeleteCurrent();
    });

    _on('cp-toolbar-add-question', 'click', function () {
      CPApp.actionAddQuestion();
    });

    _on('cp-toolbar-print', 'click', function () {
      window.print();
    });
  }

  /* ────────────────────────────────────────────
     MODE TOGGLE (Edit / Preview)
     ──────────────────────────────────────────── */

  function _bindModeToggle() {
    _on('cp-mode-edit', 'click', function () {
      CPEditor.setMode('edit');
    });

    _on('cp-mode-preview', 'click', function () {
      CPEditor.setMode('preview');
    });
  }

  /* ────────────────────────────────────────────
     FORMAT SELECTOR
     ──────────────────────────────────────────── */

  function _bindFormatSelect() {
    const select = document.getElementById('cp-format-select');
    if (select) {
      select.addEventListener('change', function () {
        CPEditor.setFormat(select.value);
      });
    }
  }

  /* ────────────────────────────────────────────
     KEYBOARD SHORTCUTS
     ──────────────────────────────────────────── */

  function _bindKeyboardShortcuts() {
    document.addEventListener('keydown', function (e) {
      // Don't intercept in dialogs
      if (document.getElementById('cp-dialog-overlay').classList.contains('cp-dialog--open')) return;

      // Ctrl+S — Save
      if (e.ctrlKey && !e.shiftKey && e.key === 's') {
        e.preventDefault();
        CPEditor.saveWithFeedback();
      }

      // Ctrl+E — Toggle Edit/Preview
      if (e.ctrlKey && !e.shiftKey && e.key === 'e') {
        e.preventDefault();
        const newMode = CPEditor.getMode() === 'edit' ? 'preview' : 'edit';
        CPEditor.setMode(newMode);
      }

      // Ctrl+N — New Note
      if (e.ctrlKey && !e.shiftKey && e.key === 'n') {
        e.preventDefault();
        CPApp.actionNewNote();
      }

      // Ctrl+Shift+N — New Class
      if (e.ctrlKey && e.shiftKey && e.key === 'N') {
        e.preventDefault();
        CPApp.actionNewClass();
      }

      // Delete — Delete current note (only when not in textarea)
      if (e.key === 'Delete' && document.activeElement !== document.getElementById('cp-editor__textarea')) {
        CPApp.actionDeleteCurrent();
      }
    });
  }

  /* ────────────────────────────────────────────
     BUTTON STATE MANAGEMENT
     ──────────────────────────────────────────── */

  /**
   * Update enabled/disabled states of toolbar buttons
   * based on whether a note is currently loaded.
   */
  function updateButtonStates() {
    _updateButtonStates();
  }

  function _updateButtonStates() {
    const hasNote = !!CPEditor.getCurrentNoteId();

    _setEnabled('cp-toolbar-save', hasNote);
    _setEnabled('cp-toolbar-delete', hasNote);
    _setEnabled('cp-toolbar-add-question', hasNote);
    _setEnabled('cp-toolbar-print', hasNote);
  }

  function _setEnabled(id, enabled) {
    const btn = document.getElementById(id);
    if (!btn) return;
    if (enabled) {
      btn.classList.remove('cp-btn--disabled');
      btn.removeAttribute('disabled');
    } else {
      btn.classList.add('cp-btn--disabled');
      btn.setAttribute('disabled', 'true');
    }
  }

  /* ────────────────────────────────────────────
     HELPERS
     ──────────────────────────────────────────── */

  function _on(id, event, handler) {
    const el = document.getElementById(id);
    if (el) el.addEventListener(event, handler);
  }

  /* ────────────────────────────────────────────
     PUBLIC API
     ──────────────────────────────────────────── */

  return {
    init: init,
    updateButtonStates: updateButtonStates
  };
})();
