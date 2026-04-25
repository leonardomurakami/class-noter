/**
 * ClassNotes Pro v3.1 — Sidebar / Tree View
 * Renders the class → note hierarchy as an expandable tree.
 * Handles expand/collapse, selection, and context menus.
 *
 * @module sidebar
 */

const CPSidebar = (function () {
  'use strict';

  /** @type {HTMLElement} */
  let _treeRoot;
  /** @type {HTMLElement} */
  let _emptyMsg;

  /** Currently selected note ID */
  let _selectedNoteId = null;

  /** Map of expanded class IDs */
  const _expandedClasses = {};

  /** Callback when a note is selected */
  let _onNoteSelect = null;

  /* ────────────────────────────────────────────
     INITIALIZATION
     ──────────────────────────────────────────── */

  /**
   * Initialize the sidebar component.
   * @param {Object} opts
   * @param {Function} opts.onNoteSelect - Called with noteId when a note is clicked
   */
  function init(opts) {
    _treeRoot = document.getElementById('cp-tree-root');
    _emptyMsg = document.getElementById('cp-tree-empty');
    _onNoteSelect = opts.onNoteSelect || function () {};

    // Context menu
    document.addEventListener('click', _closeContextMenu);

    render();
  }

  /* ────────────────────────────────────────────
     RENDERING
     ──────────────────────────────────────────── */

  /**
   * Re-render the entire tree view from store data.
   */
  function render() {
    const classes = CPStore.getClasses();

    if (classes.length === 0) {
      _emptyMsg.style.display = '';
      // Clear any existing tree nodes
      const existingNodes = _treeRoot.querySelectorAll('.cp-tree__node');
      existingNodes.forEach(function (n) { n.remove(); });
      return;
    }

    _emptyMsg.style.display = 'none';

    // Build tree HTML
    let html = '';
    classes.forEach(function (cls) {
      const isExpanded = _expandedClasses[cls.id];
      const notes = CPStore.getNotesByClass(cls.id);

      html += '<div class="cp-tree__node' + (isExpanded ? ' cp-tree__node--expanded' : '') + '" data-class-id="' + cls.id + '">';
      html += '  <div class="cp-tree__item" data-depth="0" data-class-id="' + cls.id + '">';
      html += '    <span class="cp-tree__toggle"></span>';
      html += '    <div class="cp-tree__color" style="background:' + cls.color + '"></div>';
      html += '    <svg class="cp-tree__icon"><use href="#icon-folder-' + (isExpanded ? 'open' : 'closed') + '"/></svg>';
      html += '    <span class="cp-tree__label" title="' + _escapeAttr(cls.name) + '">' + _escapeHtml(cls.name) + '</span>';
      html += '  </div>';

      if (isExpanded) {
        html += '  <div class="cp-tree__children">';
        if (notes.length === 0) {
          html += '    <div class="cp-tree__empty" style="padding-left:32px;font-size:10px">No notes in this class</div>';
        } else {
          notes.forEach(function (note) {
            const isSelected = note.id === _selectedNoteId;
            const icon = note.type === 'summary' ? 'summary' : 'document';
            const badge = note.type === 'summary' ? 'TEST' : '';
            html += '    <div class="cp-tree__node" data-note-id="' + note.id + '">';
            html += '      <div class="cp-tree__item' + (isSelected ? ' cp-tree__item--selected' : '') + '" data-depth="1" data-note-id="' + note.id + '">';
            html += '        <svg class="cp-tree__icon"><use href="#icon-' + icon + '"/></svg>';
            html += '        <span class="cp-tree__label" title="' + _escapeAttr(note.title) + '">' + _escapeHtml(note.title) + '</span>';
            if (badge) {
              html += '        <span class="cp-tree__badge">' + badge + '</span>';
            }
            html += '      </div>';
            html += '    </div>';
          });
        }
        html += '  </div>';
      }
      html += '</div>';
    });

    // Replace tree content (keep empty msg)
    const existingNodes = _treeRoot.querySelectorAll('.cp-tree__node');
    existingNodes.forEach(function (n) { n.remove(); });
    _treeRoot.insertAdjacentHTML('beforeend', html);

    // Bind events
    _bindTreeEvents();
  }

  /* ────────────────────────────────────────────
     EVENT BINDING
     ──────────────────────────────────────────── */

  function _bindTreeEvents() {
    // Click handler for the entire tree
    _treeRoot.addEventListener('click', _onTreeClick);

    // Context menu (right-click)
    _treeRoot.addEventListener('contextmenu', _onTreeContextMenu);
  }

  function _onTreeClick(e) {
    const item = e.target.closest('.cp-tree__item');
    if (!item) return;

    const noteId = item.dataset.noteId;
    const classId = item.dataset.classId;

    if (classId && !noteId) {
      // Toggle expand/collapse
      _toggleClass(classId);
    } else if (noteId) {
      // Select note
      _selectNote(noteId);
    }
  }

  function _onTreeContextMenu(e) {
    e.preventDefault();
    const item = e.target.closest('.cp-tree__item');
    if (!item) return;

    const noteId = item.dataset.noteId;
    const classId = item.dataset.classId;

    if (classId && !noteId) {
      _showClassContextMenu(classId, e.clientX, e.clientY);
    } else if (noteId) {
      _showNoteContextMenu(noteId, e.clientX, e.clientY);
    }
  }

  /* ────────────────────────────────────────────
     TREE ACTIONS
     ──────────────────────────────────────────── */

  function _toggleClass(classId) {
    if (_expandedClasses[classId]) {
      delete _expandedClasses[classId];
    } else {
      _expandedClasses[classId] = true;
    }
    render();
  }

  function _selectNote(noteId) {
    _selectedNoteId = noteId;
    render();
    if (_onNoteSelect) _onNoteSelect(noteId);
  }

  /**
   * Expand a class node (used when creating notes to ensure parent is visible).
   * @param {string} classId
   */
  function expandClass(classId) {
    _expandedClasses[classId] = true;
  }

  /**
   * Select a note programmatically.
   * @param {string} noteId
   */
  function selectNote(noteId) {
    _selectedNoteId = noteId;
    // Also expand the parent class
    const note = CPStore.getNote(noteId);
    if (note) {
      _expandedClasses[note.classId] = true;
    }
    render();
  }

  /**
   * Get the currently selected note ID.
   * @returns {string|null}
   */
  function getSelectedNoteId() {
    return _selectedNoteId;
  }

  /**
   * Clear selected note.
   */
  function clearSelection() {
    _selectedNoteId = null;
    render();
  }

  /* ────────────────────────────────────────────
     CONTEXT MENUS
     ──────────────────────────────────────────── */

  function _showClassContextMenu(classId, x, y) {
    const cls = CPStore.getClass(classId);
    if (!cls) return;

    const menu = document.getElementById('cp-context-menu');
    const noteCount = CPStore.getNotesByClass(classId).length;

    menu.innerHTML = '' +
      '<div class="cp-context-menu__item" data-action="new-note-in" data-class-id="' + classId + '">📄 New Note</div>' +
      '<div class="cp-context-menu__separator"></div>' +
      '<div class="cp-context-menu__item" data-action="rename-class" data-class-id="' + classId + '">✏️ Rename</div>' +
      '<div class="cp-context-menu__item cp-context-menu__item--danger" data-action="delete-class" data-class-id="' + classId + '">🗑️ Delete' +
      (noteCount > 0 ? ' (' + noteCount + ' note' + (noteCount > 1 ? 's' : '') + ')' : '') + '</div>';

    _positionContextMenu(menu, x, y);
    _bindContextMenuActions(menu);
  }

  function _showNoteContextMenu(noteId, x, y) {
    const menu = document.getElementById('cp-context-menu');

    menu.innerHTML = '' +
      '<div class="cp-context-menu__item" data-action="rename-note" data-note-id="' + noteId + '">✏️ Rename</div>' +
      '<div class="cp-context-menu__separator"></div>' +
      '<div class="cp-context-menu__item cp-context-menu__item--danger" data-action="delete-note" data-note-id="' + noteId + '">🗑️ Delete</div>';

    _positionContextMenu(menu, x, y);
    _bindContextMenuActions(menu);
  }

  function _positionContextMenu(menu, x, y) {
    menu.style.left = x + 'px';
    menu.style.top = y + 'px';
    menu.classList.add('cp-context-menu--open');

    // Adjust if off-screen
    setTimeout(function () {
      const rect = menu.getBoundingClientRect();
      if (rect.right > window.innerWidth) {
        menu.style.left = (x - rect.width) + 'px';
      }
      if (rect.bottom > window.innerHeight) {
        menu.style.top = (y - rect.height) + 'px';
      }
    }, 0);
  }

  function _closeContextMenu() {
    document.getElementById('cp-context-menu').classList.remove('cp-context-menu--open');
  }

  function _bindContextMenuActions(menu) {
    menu.querySelectorAll('.cp-context-menu__item').forEach(function (item) {
      item.addEventListener('click', function () {
        const action = item.dataset.action;
        const classId = item.dataset.classId;
        const noteId = item.dataset.noteId;

        _closeContextMenu();

        switch (action) {
          case 'new-note-in':
            _createNoteInClass(classId);
            break;
          case 'rename-class':
            _renameClass(classId);
            break;
          case 'delete-class':
            _deleteClass(classId);
            break;
          case 'rename-note':
            _renameNote(noteId);
            break;
          case 'delete-note':
            _deleteNote(noteId);
            break;
        }
      });
    });
  }

  /* ────────────────────────────────────────────
     CRUD ACTIONS (via dialogs)
     ──────────────────────────────────────────── */

  async function _createNoteInClass(classId) {
    const classes = CPStore.getClasses();
    const result = await CPDialogs.newNoteDialog(classId, classes);
    if (!result) return;

    const note = CPStore.createNote(classId, result.title, result.type, result.format);
    expandClass(classId);
    _selectNote(note.id);
    CPApp.showToast('Note "' + result.title + '" created', 'success');
  }

  async function _renameClass(classId) {
    const cls = CPStore.getClass(classId);
    if (!cls) return;

    const result = await CPDialogs.renameDialog(cls.name, 'class');
    if (!result) return;

    CPStore.updateClass(classId, { name: result.name });
    render();
    CPApp.showToast('Class renamed to "' + result.name + '"', 'success');
  }

  async function _deleteClass(classId) {
    const cls = CPStore.getClass(classId);
    if (!cls) return;

    const noteCount = CPStore.getNotesByClass(classId).length;
    const extraWarning = noteCount > 0
      ? 'This will also delete all ' + noteCount + ' note(s) and their questions in this class.'
      : null;

    const confirmed = await CPDialogs.confirmDeleteDialog(cls.name, 'class', extraWarning);
    if (!confirmed) return;

    // If the selected note belongs to this class, clear selection
    if (_selectedNoteId) {
      const note = CPStore.getNote(_selectedNoteId);
      if (note && note.classId === classId) {
        _selectedNoteId = null;
        CPApp.clearEditor();
      }
    }

    CPStore.deleteClass(classId);
    delete _expandedClasses[classId];
    render();
    CPApp.showToast('Class "' + cls.name + '" deleted', 'success');
  }

  async function _renameNote(noteId) {
    const note = CPStore.getNote(noteId);
    if (!note) return;

    const result = await CPDialogs.renameDialog(note.title, 'note');
    if (!result) return;

    CPStore.updateNote(noteId, { title: result.name });
    render();
    if (noteId === _selectedNoteId) {
      CPApp.updateContentHeader(noteId);
    }
    CPApp.showToast('Note renamed to "' + result.name + '"', 'success');
  }

  async function _deleteNote(noteId) {
    const note = CPStore.getNote(noteId);
    if (!note) return;

    const questionCount = CPStore.getQuestionsByNote(noteId).length;
    const extraWarning = questionCount > 0
      ? 'This will also delete ' + questionCount + ' question(s) associated with this note.'
      : null;

    const confirmed = await CPDialogs.confirmDeleteDialog(note.title, 'note', extraWarning);
    if (!confirmed) return;

    if (_selectedNoteId === noteId) {
      _selectedNoteId = null;
      CPApp.clearEditor();
    }

    CPStore.deleteNote(noteId);
    render();
    CPApp.showToast('Note "' + note.title + '" deleted', 'success');
  }

  /* ────────────────────────────────────────────
     HELPERS
     ──────────────────────────────────────────── */

  function _escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function _escapeAttr(str) {
    return str.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /* ────────────────────────────────────────────
     PUBLIC API
     ──────────────────────────────────────────── */

  return {
    init: init,
    render: render,
    selectNote: selectNote,
    expandClass: expandClass,
    getSelectedNoteId: getSelectedNoteId,
    clearSelection: clearSelection
  };
})();
