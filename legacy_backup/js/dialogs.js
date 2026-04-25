/**
 * ClassNotes Pro v3.1 — Dialog System
 * XP-style modal dialogs for creating classes, notes,
 * renaming, confirming deletions, and general prompts.
 *
 * @module dialogs
 */

const CPDialogs = (function () {
  'use strict';

  /** @type {HTMLElement} */
  let _overlay;
  /** @type {HTMLElement} */
  let _dialog;
  /** @type {HTMLElement} */
  let _titleElem;
  /** @type {HTMLElement} */
  let _bodyElem;
  /** @type {HTMLElement} */
  let _footerElem;
  /** @type {HTMLElement} */
  let _okBtn;
  /** @type {HTMLElement} */
  let _cancelBtn;
  /** @type {HTMLElement} */
  let _closeBtn;

  /** @type {Function|null} Resolve callback for the current dialog promise */
  let _resolve = null;

  /** Color palette for class color picker */
  const CLASS_COLORS = [
    '#3366CC', '#DC3912', '#FF9900', '#109618', '#990099',
    '#0099C6', '#DD4477', '#66AA00', '#B82E2E', '#316395',
    '#994499', '#22AA99', '#AAAA11', '#6633CC', '#E67300'
  ];

  /* ────────────────────────────────────────────
     INITIALIZATION
     ──────────────────────────────────────────── */

  function init() {
    _overlay = document.getElementById('cp-dialog-overlay');
    _dialog = document.getElementById('cp-dialog');
    _titleElem = document.getElementById('cp-dialog__title');
    _bodyElem = document.getElementById('cp-dialog__body');
    _footerElem = document.getElementById('cp-dialog__footer');
    _okBtn = document.getElementById('cp-dialog__ok');
    _cancelBtn = document.getElementById('cp-dialog__cancel');
    _closeBtn = document.getElementById('cp-dialog__close');

    _closeBtn.addEventListener('click', _cancel);
    _cancelBtn.addEventListener('click', _cancel);
    _okBtn.addEventListener('click', _submit);

    _overlay.addEventListener('click', function (e) {
      if (e.target === _overlay) _cancel();
    });

    document.addEventListener('keydown', function (e) {
      if (!_overlay.classList.contains('cp-dialog--open')) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        _cancel();
      }
      if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') {
        e.preventDefault();
        _submit();
      }
    });
  }

  /* ────────────────────────────────────────────
     DIALOG LIFECYCLE
     ──────────────────────────────────────────── */

  /**
   * Open a dialog and return a Promise that resolves with
   * the result data or null (on cancel).
   * @param {Object} config
   * @param {string} config.title
   * @param {string} config.body - HTML content for the body
   * @param {string} [config.okText='OK']
   * @param {string} [config.cancelText='Cancel']
   * @param {boolean} [config.showCancel=true]
   * @param {Function} [config.onSubmit] - Return result data or null to prevent close
   * @returns {Promise<*>}
   */
  function _open(config) {
    _titleElem.textContent = config.title || 'Dialog';
    _bodyElem.innerHTML = config.body || '';
    _okBtn.textContent = config.okText || 'OK';
    _cancelBtn.textContent = config.cancelText || 'Cancel';
    _cancelBtn.style.display = config.showCancel === false ? 'none' : '';

    _overlay.classList.add('cp-dialog--open');

    // Focus first input
    setTimeout(function () {
      const firstInput = _bodyElem.querySelector('input, select, textarea');
      if (firstInput) firstInput.focus();
    }, 50);

    return new Promise(function (resolve) {
      _resolve = function (value) {
        if (config.onSubmit && value !== null) {
          const result = config.onSubmit();
          if (result === null) return; // Prevent close
          resolve(result);
        } else {
          resolve(value);
        }
        _close();
      };
    });
  }

  function _close() {
    _overlay.classList.remove('cp-dialog--open');
    _bodyElem.innerHTML = '';
    _resolve = null;
  }

  function _submit() {
    if (_resolve) _resolve({});
  }

  function _cancel() {
    if (_resolve) {
      _resolve = null;
      _close();
    }
  }

  /* ────────────────────────────────────────────
     DIALOG TYPES
     ──────────────────────────────────────────── */

  /**
   * "New Class" dialog with name input and color picker.
   * @returns {Promise<{name:string, color:string}|null>}
   */
  function newClassDialog() {
    let selectedColor = CLASS_COLORS[0];

    const swatches = CLASS_COLORS.map(function (color, i) {
      return '<div class="cp-dialog__color-swatch' +
        (i === 0 ? ' cp-dialog__color-swatch--selected' : '') +
        '" data-color="' + color + '" style="background:' + color + '"></div>';
    }).join('');

    const body = '' +
      '<div class="cp-dialog__field">' +
      '  <label class="cp-dialog__label" for="cp-dlg-class-name">Class Name:</label>' +
      '  <input class="cp-dialog__input" type="text" id="cp-dlg-class-name" placeholder="e.g., CS 210 - Data Structures" maxlength="100">' +
      '</div>' +
      '<div class="cp-dialog__field">' +
      '  <label class="cp-dialog__label">Color:</label>' +
      '  <div class="cp-dialog__colors" id="cp-dlg-colors">' + swatches + '</div>' +
      '</div>';

    const promise = _open({
      title: 'New Class',
      body: body,
      onSubmit: function () {
        const name = document.getElementById('cp-dlg-class-name').value.trim();
        if (!name) {
          document.getElementById('cp-dlg-class-name').focus();
          return null;
        }
        return { name: name, color: selectedColor };
      }
    });

    // Wire up color picker
    const colorsEl = document.getElementById('cp-dlg-colors');
    colorsEl.addEventListener('click', function (e) {
      const swatch = e.target.closest('.cp-dialog__color-swatch');
      if (!swatch) return;
      colorsEl.querySelectorAll('.cp-dialog__color-swatch').forEach(function (s) {
        s.classList.remove('cp-dialog__color-swatch--selected');
      });
      swatch.classList.add('cp-dialog__color-swatch--selected');
      selectedColor = swatch.dataset.color;
    });

    return promise;
  }

  /**
   * "New Note" dialog with title, type, and format selectors.
   * @param {string} classId - The class to create the note in
   * @param {Object[]} classes - Available classes for context
   * @returns {Promise<{title:string, type:string, format:string}|null>}
   */
  function newNoteDialog(classId, classes) {
    const cls = classes.find(function (c) { return c.id === classId; });
    const className = cls ? cls.name : 'Unknown Class';

    const body = '' +
      '<div class="cp-dialog__field">' +
      '  <label class="cp-dialog__label">Creating note in: <strong>' + _escapeHtml(className) + '</strong></label>' +
      '</div>' +
      '<div class="cp-dialog__field">' +
      '  <label class="cp-dialog__label" for="cp-dlg-note-title">Note Title:</label>' +
      '  <input class="cp-dialog__input" type="text" id="cp-dlg-note-title" placeholder="e.g., Week 3 - Array Lists" maxlength="100">' +
      '</div>' +
      '<div class="cp-dialog__field">' +
      '  <label class="cp-dialog__label" for="cp-dlg-note-type">Type:</label>' +
      '  <select class="cp-dialog__select" id="cp-dlg-note-type">' +
      '    <option value="note">📄 Class Note</option>' +
      '    <option value="summary">📝 Test Summary</option>' +
      '  </select>' +
      '</div>' +
      '<div class="cp-dialog__field">' +
      '  <label class="cp-dialog__label" for="cp-dlg-note-format">Format:</label>' +
      '  <select class="cp-dialog__select" id="cp-dlg-note-format">' +
      '    <option value="markdown">Markdown</option>' +
      '    <option value="latex">LaTeX</option>' +
      '  </select>' +
      '</div>';

    return _open({
      title: 'New Note',
      body: body,
      onSubmit: function () {
        const title = document.getElementById('cp-dlg-note-title').value.trim();
        if (!title) {
          document.getElementById('cp-dlg-note-title').focus();
          return null;
        }
        return {
          title: title,
          type: document.getElementById('cp-dlg-note-type').value,
          format: document.getElementById('cp-dlg-note-format').value
        };
      }
    });
  }

  /**
   * "Rename" dialog with a pre-filled input.
   * @param {string} currentName
   * @param {string} itemType - 'class' or 'note'
   * @returns {Promise<{name:string}|null>}
   */
  function renameDialog(currentName, itemType) {
    const body = '' +
      '<div class="cp-dialog__field">' +
      '  <label class="cp-dialog__label" for="cp-dlg-rename">New name for this ' + itemType + ':</label>' +
      '  <input class="cp-dialog__input" type="text" id="cp-dlg-rename" value="' + _escapeAttr(currentName) + '" maxlength="100">' +
      '</div>';

    const promise = _open({
      title: 'Rename ' + itemType.charAt(0).toUpperCase() + itemType.slice(1),
      body: body,
      onSubmit: function () {
        const name = document.getElementById('cp-dlg-rename').value.trim();
        if (!name) {
          document.getElementById('cp-dlg-rename').focus();
          return null;
        }
        return { name: name };
      }
    });

    // Select the text in the input
    setTimeout(function () {
      const input = document.getElementById('cp-dlg-rename');
      if (input) input.select();
    }, 100);

    return promise;
  }

  /**
   * "Confirm Delete" dialog with warning.
   * @param {string} itemName
   * @param {string} itemType - 'class' or 'note'
   * @param {string} [extraWarning] - Additional warning text
   * @returns {Promise<boolean>}
   */
  function confirmDeleteDialog(itemName, itemType, extraWarning) {
    const warning = extraWarning
      ? '<div class="cp-dialog__warning">' +
        '  <svg class="cp-dialog__warning-icon"><use href="#icon-warning"/></svg>' +
        '  <span>' + extraWarning + '</span>' +
        '</div>'
      : '';

    const body = warning +
      '<p style="font-size:11px;line-height:1.5">Are you sure you want to delete the ' + itemType +
      ' <strong>"' + _escapeHtml(itemName) + '"</strong>?</p>' +
      '<p style="font-size:11px;color:#808080;margin-top:6px">This action cannot be undone.</p>';

    return _open({
      title: 'Confirm Delete',
      body: body,
      okText: 'Delete',
      onSubmit: function () {
        return true;
      }
    });
  }

  /**
   * "Add Question" dialog.
   * @returns {Promise<{question:string}|null>}
   */
  function addQuestionDialog() {
    const body = '' +
      '<div class="cp-dialog__field">' +
      '  <label class="cp-dialog__label" for="cp-dlg-question">Question:</label>' +
      '  <input class="cp-dialog__input" type="text" id="cp-dlg-question" placeholder="e.g., What is the time complexity of quicksort?" maxlength="500" style="height:auto;padding:6px">' +
      '</div>';

    return _open({
      title: 'Add Study Question',
      body: body,
      okText: 'Add Question',
      onSubmit: function () {
        const question = document.getElementById('cp-dlg-question').value.trim();
        if (!question) {
          document.getElementById('cp-dlg-question').focus();
          return null;
        }
        return { question: question };
      }
    });
  }

  /**
   * "About" dialog with version info.
   * @returns {Promise}
   */
  function aboutDialog() {
    const body = '' +
      '<div style="text-align:center;padding:10px">' +
      '  <svg style="width:32px;height:32px;margin:0 auto 8px"><use href="#icon-app"/></svg>' +
      '  <div style="font-size:14px;font-weight:bold;color:#003C74">ClassNotes Pro</div>' +
      '  <div style="font-size:11px;color:#808080;margin-top:2px">Version 3.1 Build 2006.03.15</div>' +
      '  <div style="font-size:10px;color:#ACA899;margin-top:8px">Enterprise-Grade Academic Note Management Solution</div>' +
      '  <div style="font-size:10px;color:#ACA899;margin-top:12px">© 2006 ClassNotes Software Corp.<br>All rights reserved.</div>' +
      '</div>';

    return _open({
      title: 'About ClassNotes Pro',
      body: body,
      okText: 'OK',
      showCancel: false,
      onSubmit: function () { return true; }
    });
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
    newClassDialog: newClassDialog,
    newNoteDialog: newNoteDialog,
    renameDialog: renameDialog,
    confirmDeleteDialog: confirmDeleteDialog,
    addQuestionDialog: addQuestionDialog,
    aboutDialog: aboutDialog
  };
})();
