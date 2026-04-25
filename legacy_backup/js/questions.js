/**
 * ClassNotes Pro v3.1 — Question Tracker
 * Manages the question panel within each note:
 * adding, answering, and deleting study questions.
 *
 * @module questions
 */

const CPQuestions = (function () {
  'use strict';

  /** @type {HTMLElement} */
  let _panel;
  /** @type {HTMLElement} */
  let _list;
  /** @type {HTMLElement} */
  let _headerCount;
  /** @type {HTMLElement} */
  let _questionsView;

  /** Currently displayed note ID for questions */
  let _currentNoteId = null;

  /* ────────────────────────────────────────────
     INITIALIZATION
     ──────────────────────────────────────────── */

  function init() {
    _panel = document.getElementById('cp-questions-panel');
    _list = document.getElementById('cp-questions__list');
    _headerCount = document.getElementById('cp-questions__header-count');
    _questionsView = document.getElementById('cp-questions-view');

    // Toggle questions panel visibility
    document.getElementById('cp-questions__header').addEventListener('click', function () {
      _list.style.display = _list.style.display === 'none' ? '' : 'none';
    });
  }

  /* ────────────────────────────────────────────
     RENDER QUESTIONS FOR A NOTE
     ──────────────────────────────────────────── */

  /**
   * Render questions panel for a specific note.
   * @param {string} noteId
   */
  function renderForNote(noteId) {
    _currentNoteId = noteId;

    if (!noteId) {
      _panel.classList.remove('cp-questions--visible');
      return;
    }

    const questions = CPStore.getQuestionsByNote(noteId);
    _panel.classList.add('cp-questions--visible');
    _headerCount.textContent = questions.length + ' question' + (questions.length !== 1 ? 's' : '');

    if (questions.length === 0) {
      _list.innerHTML = '<div class="cp-tree__empty" style="padding:8px">No questions yet. Click "Add Question" to add one.</div>';
      return;
    }

    let html = '';
    questions.forEach(function (q) {
      const isAnswered = q.answer && q.answer.trim() !== '';
      const statusClass = isAnswered ? 'cp-question__status--answered' : 'cp-question__status--unanswered';
      const statusText = isAnswered ? '✅ Answered' : '⬜ Unanswered';

      html += '<div class="cp-question" data-question-id="' + q.id + '">';
      html += '  <div class="cp-question__text">';
      html += '    <span class="cp-question__status ' + statusClass + '">' + statusText + '</span>';
      html += '    ' + _escapeHtml(q.question);
      html += '  </div>';
      html += '  <div class="cp-question__answer">';
      html += '    <textarea class="cp-question__answer-textarea" placeholder="Type your answer here..." data-question-id="' + q.id + '">' + _escapeHtml(q.answer || '') + '</textarea>';
      html += '  </div>';
      html += '  <div class="cp-question__actions">';
      html += '    <button class="cp-btn" data-action="save-answer" data-question-id="' + q.id + '">💾 Save Answer</button>';
      html += '    <button class="cp-btn" data-action="delete-question" data-question-id="' + q.id + '">🗑 Delete</button>';
      html += '  </div>';
      html += '</div>';
    });

    _list.innerHTML = html;

    // Bind action buttons
    _list.querySelectorAll('[data-action="save-answer"]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        _saveAnswer(btn.dataset.questionId);
      });
    });

    _list.querySelectorAll('[data-action="delete-question"]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        _deleteQuestion(btn.dataset.questionId);
      });
    });
  }

  /* ────────────────────────────────────────────
     ACTIONS
     ──────────────────────────────────────────── */

  /**
   * Add a question to the current note.
   * @param {string} noteId
   */
  async function addQuestion(noteId) {
    const result = await CPDialogs.addQuestionDialog();
    if (!result) return;

    CPStore.createQuestion(noteId, result.question);
    renderForNote(noteId);
    CPStatusBar.updateQuestionCount();
    CPApp.showToast('Question added', 'success');
  }

  function _saveAnswer(questionId) {
    const textarea = _list.querySelector('textarea[data-question-id="' + questionId + '"]');
    if (!textarea) return;

    const answer = textarea.value.trim();
    CPStore.updateQuestion(questionId, { answer: answer });
    renderForNote(_currentNoteId);
    CPStatusBar.updateQuestionCount();

    if (answer) {
      CPApp.showToast('Answer saved', 'success');
    }
  }

  async function _deleteQuestion(questionId) {
    CPStore.deleteQuestion(questionId);
    renderForNote(_currentNoteId);
    CPStatusBar.updateQuestionCount();
    CPApp.showToast('Question deleted', 'success');
  }

  /* ────────────────────────────────────────────
     ALL QUESTIONS VIEW
     ──────────────────────────────────────────── */

  /**
   * Render the global "All Unanswered Questions" view.
   */
  function renderAllQuestionsView() {
    const classes = CPStore.getClasses();
    const allQuestions = CPStore.getAllQuestions();
    const unanswered = allQuestions.filter(function (q) {
      return !q.answer || q.answer.trim() === '';
    });

    if (unanswered.length === 0) {
      _questionsView.innerHTML = '<div style="padding:20px;text-align:center;color:#808080">' +
        '<svg style="width:32px;height:32px;margin:0 auto 8px"><use href="#icon-check"/></svg>' +
        '<div style="font-size:14px;font-weight:bold;color:#228822">All Caught Up!</div>' +
        '<div style="font-size:11px;margin-top:4px">No unanswered questions across any notes.</div>' +
        '</div>';
      return;
    }

    let html = '<h2 style="font-size:14px;color:#003C74;margin-bottom:12px;border-bottom:2px solid #7F9DB9;padding-bottom:4px">📋 Unanswered Questions (' + unanswered.length + ')</h2>';

    // Group by class → note
    classes.forEach(function (cls) {
      const notes = CPStore.getNotesByClass(cls.id);
      let classHasQuestions = false;
      let classHtml = '<div class="cp-questions-view__class">' +
        '<div class="cp-questions-view__class-header">' +
        '<div class="cp-tree__color" style="background:' + cls.color + ';display:inline-block"></div>' +
        _escapeHtml(cls.name) + '</div>';

      notes.forEach(function (note) {
        const noteQuestions = unanswered.filter(function (q) { return q.noteId === note.id; });
        if (noteQuestions.length === 0) return;
        classHasQuestions = true;

        classHtml += '<div class="cp-questions-view__note-group">';
        classHtml += '<div class="cp-questions-view__note-title">📄 ' + _escapeHtml(note.title) + '</div>';
        noteQuestions.forEach(function (q) {
          classHtml += '<div class="cp-questions-view__question" data-note-id="' + note.id + '" data-question-id="' + q.id + '">';
          classHtml += '❓ ' + _escapeHtml(q.question);
          classHtml += '</div>';
        });
        classHtml += '</div>';
      });

      classHtml += '</div>';

      if (classHasQuestions) {
        html += classHtml;
      }
    });

    _questionsView.innerHTML = html;

    // Click a question to navigate to its note
    _questionsView.querySelectorAll('.cp-questions-view__question').forEach(function (el) {
      el.addEventListener('click', function () {
        const noteId = el.dataset.noteId;
        CPApp.navigateToNote(noteId);
      });
    });
  }

  /**
   * Show the all-questions view.
   */
  function showAllQuestionsView() {
    document.getElementById('cp-content__empty').style.display = 'none';
    document.getElementById('cp-editor').style.display = 'none';
    document.getElementById('cp-preview').style.display = 'none';
    document.getElementById('cp-preview').classList.remove('cp-preview--active');
    _panel.classList.remove('cp-questions--visible');

    _questionsView.classList.add('cp-questions-view--active');
    renderAllQuestionsView();

    // Update header
    document.getElementById('cp-content__title').textContent = 'All Unanswered Questions';
    document.getElementById('cp-content__meta').textContent = '';
  }

  /**
   * Hide the all-questions view.
   */
  function hideAllQuestionsView() {
    _questionsView.classList.remove('cp-questions-view--active');
  }

  /* ────────────────────────────────────────────
     HELPERS
     ──────────────────────────────────────────── */

  function _escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str || '';
    return div.innerHTML;
  }

  /* ────────────────────────────────────────────
     PUBLIC API
     ──────────────────────────────────────────── */

  return {
    init: init,
    renderForNote: renderForNote,
    addQuestion: addQuestion,
    showAllQuestionsView: showAllQuestionsView,
    hideAllQuestionsView: hideAllQuestionsView
  };
})();
