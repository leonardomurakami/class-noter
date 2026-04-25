/**
 * ClassNotes Pro v3.1 — Status Bar
 * Manages the three status bar segments:
 * - Left: global unanswered question count
 * - Center: word count for current note
 * - Right: last saved timestamp
 *
 * @module statusbar
 */

const CPStatusBar = (function () {
  'use strict';

  /** @type {HTMLElement} */
  let _questionsText;
  /** @type {HTMLElement} */
  let _wordsText;
  /** @type {HTMLElement} */
  let _savedText;

  /* ────────────────────────────────────────────
     INITIALIZATION
     ──────────────────────────────────────────── */

  function init() {
    _questionsText = document.getElementById('cp-statusbar-questions-text');
    _wordsText = document.getElementById('cp-statusbar-words-text');
    _savedText = document.getElementById('cp-statusbar-saved-text');

    updateQuestionCount();
  }

  /* ────────────────────────────────────────────
     UPDATES
     ──────────────────────────────────────────── */

  /**
   * Update the global unanswered question count display.
   */
  function updateQuestionCount() {
    const count = CPStore.getUnansweredCount();
    _questionsText.textContent = count + ' question' + (count !== 1 ? 's' : '') + ' unanswered';
  }

  /**
   * Update the word count display.
   * @param {number} count
   */
  function updateWordCount(count) {
    _wordsText.textContent = _formatNumber(count) + ' word' + (count !== 1 ? 's' : '');
  }

  /**
   * Update the "last saved" timestamp.
   */
  function updateSaved() {
    const now = new Date();
    const hours = now.getHours();
    const minutes = now.getMinutes().toString().padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const h12 = hours % 12 || 12;
    _savedText.textContent = 'Last saved: ' + h12 + ':' + minutes + ' ' + ampm;
  }

  /**
   * Set the status bar to "Ready" state.
   */
  function setReady() {
    _savedText.textContent = 'Ready';
    updateWordCount(0);
  }

  /* ────────────────────────────────────────────
     HELPERS
     ──────────────────────────────────────────── */

  /**
   * Format a number with commas.
   * @param {number} n
   * @returns {string}
   */
  function _formatNumber(n) {
    return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  /* ────────────────────────────────────────────
     PUBLIC API
     ──────────────────────────────────────────── */

  return {
    init: init,
    updateQuestionCount: updateQuestionCount,
    updateWordCount: updateWordCount,
    updateSaved: updateSaved,
    setReady: setReady
  };
})();
