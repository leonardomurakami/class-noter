/**
 * ClassNotes Pro v3.1 — Application Controller
 * Initializes all modules, handles global actions,
 * menu bar, and orchestrates inter-module communication.
 *
 * @module app
 */

const CPApp = (function () {
  'use strict';

  /** Whether the all-questions view is currently shown */
  let _inQuestionsView = false;

  /* ────────────────────────────────────────────
     INITIALIZATION
     ──────────────────────────────────────────── */

  function init() {
    // Initialize modules in dependency order
    CPStore.init();
    CPDialogs.init();
    CPRenderer.init();
    CPEditor.init();

    CPSidebar.init({
      onNoteSelect: _onNoteSelect
    });

    CPQuestions.init();
    CPStatusBar.init();
    CPToolbar.init();

    // Wire menu bar
    _initMenuBar();

    // Listen to store changes for status bar updates
    CPStore.on('change', function (event) {
      if (event.type === 'question-created' || event.type === 'question-updated' || event.type === 'question-deleted') {
        CPStatusBar.updateQuestionCount();
      }
      if (event.type === 'note-updated') {
        CPStatusBar.updateSaved();
      }
    });

    // Store error events
    CPStore.on('error', function (event) {
      showToast(event.message, 'error');
    });

    console.log('[CPApp] ClassNotes Pro v3.1 initialized');
  }

  /* ────────────────────────────────────────────
     NOTE SELECTION
     ──────────────────────────────────────────── */

  function _onNoteSelect(noteId) {
    // Exit questions view if active
    if (_inQuestionsView) {
      CPQuestions.hideAllQuestionsView();
      _inQuestionsView = false;
    }

    // Load note in editor
    CPEditor.loadNote(noteId);
    CPToolbar.updateButtonStates();

    // Update content header
    updateContentHeader(noteId);

    // Load questions for this note
    CPQuestions.renderForNote(noteId);

    // Update status bar
    CPStatusBar.updateSaved();
    CPStatusBar.updateQuestionCount();
  }

  /**
   * Update the content header with note title and metadata.
   * @param {string} noteId
   */
  function updateContentHeader(noteId) {
    const note = CPStore.getNote(noteId);
    if (!note) return;

    const titleEl = document.getElementById('cp-content__title');
    const metaEl = document.getElementById('cp-content__meta');

    titleEl.textContent = note.title;
    titleEl.title = note.title;

    if (note.updatedAt) {
      const date = new Date(note.updatedAt);
      metaEl.textContent = 'Last Modified: ' + date.toLocaleDateString('en-US', {
        year: 'numeric', month: 'long', day: 'numeric'
      }) + ' ' + date.toLocaleTimeString('en-US', {
        hour: 'numeric', minute: '2-digit', hour12: true
      });
    }

    // Update title bar
    document.getElementById('cp-titlebar__text').textContent =
      'ClassNotes Pro v3.1 - ' + note.title;
  }

  /**
   * Navigate to a specific note (from questions view).
   * @param {string} noteId
   */
  function navigateToNote(noteId) {
    CPSidebar.selectNote(noteId);
    _onNoteSelect(noteId);
  }

  /**
   * Clear editor and show empty state.
   */
  function clearEditor() {
    CPEditor.clearEditor();
    CPToolbar.updateButtonStates();

    document.getElementById('cp-content__title').textContent = 'Select a note to view';
    document.getElementById('cp-content__meta').textContent = '';
    document.getElementById('cp-titlebar__text').textContent = 'ClassNotes Pro v3.1 - Managed Notes';

    CPStatusBar.setReady();
  }

  /* ────────────────────────────────────────────
     GLOBAL ACTIONS
     ──────────────────────────────────────────── */

  /**
   * Create a new class via dialog.
   */
  async function actionNewClass() {
    const result = await CPDialogs.newClassDialog();
    if (!result) return;

    const cls = CPStore.createClass(result.name, result.color);
    CPSidebar.expandClass(cls.id);
    CPSidebar.render();
    showToast('Class "' + result.name + '" created', 'success');
  }

  /**
   * Create a new note. If a class is selected or a note in a class,
   * use that class. Otherwise prompt for class selection.
   */
  async function actionNewNote() {
    const classes = CPStore.getClasses();
    if (classes.length === 0) {
      showToast('Create a class first before adding notes.', 'error');
      return;
    }

    // Determine target class
    let classId = null;
    const selectedNoteId = CPSidebar.getSelectedNoteId();
    if (selectedNoteId) {
      const note = CPStore.getNote(selectedNoteId);
      if (note) classId = note.classId;
    }

    // If no class context, use the first class
    if (!classId) {
      classId = classes[0].id;
    }

    const result = await CPDialogs.newNoteDialog(classId, classes);
    if (!result) return;

    const note = CPStore.createNote(classId, result.title, result.type, result.format);
    CPSidebar.expandClass(classId);
    CPSidebar.selectNote(note.id);
    _onNoteSelect(note.id);
    showToast('Note "' + result.title + '" created', 'success');
  }

  /**
   * Delete the currently selected note.
   */
  async function actionDeleteCurrent() {
    const noteId = CPSidebar.getSelectedNoteId();
    if (!noteId) return;

    const note = CPStore.getNote(noteId);
    if (!note) return;

    const questionCount = CPStore.getQuestionsByNote(noteId).length;
    const extraWarning = questionCount > 0
      ? 'This will also delete ' + questionCount + ' question(s) associated with this note.'
      : null;

    const confirmed = await CPDialogs.confirmDeleteDialog(note.title, 'note', extraWarning);
    if (!confirmed) return;

    CPSidebar.clearSelection();
    clearEditor();
    CPStore.deleteNote(noteId);
    CPSidebar.render();
    showToast('Note "' + note.title + '" deleted', 'success');
  }

  /**
   * Add a question to the current note.
   */
  async function actionAddQuestion() {
    const noteId = CPEditor.getCurrentNoteId();
    if (!noteId) {
      showToast('Select a note first to add a question.', 'error');
      return;
    }
    await CPQuestions.addQuestion(noteId);
  }

  /* ────────────────────────────────────────────
     MENU BAR
     ──────────────────────────────────────────── */

  function _initMenuBar() {
    const menuItems = document.querySelectorAll('.cp-menu-item');
    let _activeMenu = null;

    // Toggle dropdown on click
    menuItems.forEach(function (item) {
      item.addEventListener('click', function (e) {
        if (e.target.closest('.cp-dropdown')) return; // Don't toggle when clicking dropdown items
        const menuName = item.dataset.menu;

        if (_activeMenu === menuName) {
          _closeAllMenus();
          _activeMenu = null;
        } else {
          _closeAllMenus();
          const dropdown = document.getElementById('cp-dropdown-' + menuName);
          if (dropdown) {
            dropdown.classList.add('cp-dropdown--open');
            item.classList.add('cp-menu-item--active');
            _activeMenu = menuName;
          }
        }
      });

      // Hover to switch when a menu is already open
      item.addEventListener('mouseenter', function () {
        if (_activeMenu) {
          _closeAllMenus();
          const menuName = item.dataset.menu;
          const dropdown = document.getElementById('cp-dropdown-' + menuName);
          if (dropdown) {
            dropdown.classList.add('cp-dropdown--open');
            item.classList.add('cp-menu-item--active');
            _activeMenu = menuName;
          }
        }
      });
    });

    // Close menus on outside click
    document.addEventListener('click', function (e) {
      if (!e.target.closest('#cp-menubar')) {
        _closeAllMenus();
        _activeMenu = null;
      }
    });

    function _closeAllMenus() {
      document.querySelectorAll('.cp-dropdown').forEach(function (d) {
        d.classList.remove('cp-dropdown--open');
      });
      document.querySelectorAll('.cp-menu-item').forEach(function (m) {
        m.classList.remove('cp-menu-item--active');
      });
    }

    // Bind dropdown actions
    document.querySelectorAll('.cp-dropdown__item').forEach(function (item) {
      item.addEventListener('click', function () {
        const action = item.dataset.action;
        _closeAllMenus();
        _activeMenu = null;
        _handleMenuAction(action);
      });
    });
  }

  function _handleMenuAction(action) {
    switch (action) {
      case 'new-class':
        actionNewClass();
        break;
      case 'new-note':
        actionNewNote();
        break;
      case 'save':
        CPEditor.saveWithFeedback();
        break;
      case 'toggle-edit':
        var newMode = CPEditor.getMode() === 'edit' ? 'preview' : 'edit';
        CPEditor.setMode(newMode);
        break;
      case 'toggle-sidebar':
        _toggleSidebar();
        break;
      case 'toggle-statusbar':
        _toggleStatusBar();
        break;
      case 'view-questions':
        _inQuestionsView = true;
        CPSidebar.clearSelection();
        CPEditor.clearEditor();
        CPQuestions.showAllQuestionsView();
        break;
      case 'prev-note':
        _navigatePrevNext(-1);
        break;
      case 'next-note':
        _navigatePrevNext(1);
        break;
      case 'export':
        _exportData();
        break;
      case 'import':
        _importData();
        break;
      case 'about':
        CPDialogs.aboutDialog();
        break;
    }
  }

  function _toggleSidebar() {
    const sidebar = document.getElementById('cp-sidebar');
    sidebar.style.display = sidebar.style.display === 'none' ? '' : 'none';
  }

  function _toggleStatusBar() {
    const statusbar = document.getElementById('cp-statusbar');
    statusbar.style.display = statusbar.style.display === 'none' ? '' : 'none';
  }

  function _navigatePrevNext(direction) {
    const allNotes = CPStore.getAllNotes();
    if (allNotes.length === 0) return;

    const currentId = CPSidebar.getSelectedNoteId();
    if (!currentId) {
      navigateToNote(allNotes[0].id);
      return;
    }

    const currentIdx = allNotes.findIndex(function (n) { return n.id === currentId; });
    let newIdx = currentIdx + direction;
    if (newIdx < 0) newIdx = allNotes.length - 1;
    if (newIdx >= allNotes.length) newIdx = 0;
    navigateToNote(allNotes[newIdx].id);
  }

  /* ────────────────────────────────────────────
     IMPORT / EXPORT
     ──────────────────────────────────────────── */

  function _exportData() {
    const data = CPStore.exportData();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'classnotes_pro_export_' + new Date().toISOString().slice(0, 10) + '.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Data exported successfully', 'success');
  }

  function _importData() {
    const fileInput = document.getElementById('cp-file-import');
    fileInput.value = '';
    fileInput.onchange = function () {
      const file = fileInput.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = function (e) {
        const success = CPStore.importData(e.target.result);
        if (success) {
          CPSidebar.render();
          clearEditor();
          showToast('Data imported successfully', 'success');
        }
      };
      reader.readAsText(file);
    };
    fileInput.click();
  }

  /* ────────────────────────────────────────────
     TOAST NOTIFICATIONS
     ──────────────────────────────────────────── */

  /**
   * Show a toast notification.
   * @param {string} message
   * @param {string} [type='info'] - 'info', 'success', or 'error'
   */
  function showToast(message, type) {
    type = type || 'info';
    const container = document.getElementById('cp-toast-container');
    const toast = document.createElement('div');
    toast.className = 'cp-toast' + (type !== 'info' ? ' cp-toast--' + type : '');
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(function () {
      toast.classList.add('cp-toast--fade-out');
      setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 300);
    }, 2500);
  }

  /* ────────────────────────────────────────────
     PUBLIC API
     ──────────────────────────────────────────── */

  return {
    init: init,
    showToast: showToast,
    clearEditor: clearEditor,
    updateContentHeader: updateContentHeader,
    navigateToNote: navigateToNote,
    actionNewClass: actionNewClass,
    actionNewNote: actionNewNote,
    actionDeleteCurrent: actionDeleteCurrent,
    actionAddQuestion: actionAddQuestion
  };
})();

// Boot the application
document.addEventListener('DOMContentLoaded', function () {
  CPApp.init();
});
