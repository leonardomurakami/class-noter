/**
 * ClassNotes Pro v3.1 — Data Store
 * localStorage-backed persistence layer with CRUD operations
 * for classes, notes, and questions.
 *
 * @module store
 */

/* global */

const CPStore = (function () {
  'use strict';

  const STORAGE_KEY = 'classnotes_pro_data';

  /**
   * Default data structure used when no stored data exists.
   * @type {Object}
   */
  const DEFAULT_DATA = {
    classes: [],
    notes: [],
    questions: []
  };

  /**
   * In-memory copy of the persisted data.
   * @type {Object}
   */
  let _data = null;

  /**
   * Event listeners registered via on().
   * @type {Object<string, Function[]>}
   */
  const _listeners = {};

  /* ────────────────────────────────────────────
     UTILITIES
     ──────────────────────────────────────────── */

  /**
   * Generate a UUID v4-like identifier.
   * @returns {string}
   */
  function uuid() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  /**
   * Get current ISO timestamp.
   * @returns {string}
   */
  function now() {
    return new Date().toISOString();
  }

  /* ────────────────────────────────────────────
     PERSISTENCE
     ──────────────────────────────────────────── */

  /**
   * Load data from localStorage into memory.
   * Initialises with DEFAULT_DATA if nothing is stored.
   */
  function _load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        _data = JSON.parse(raw);
        // Ensure all keys exist (forward-compat)
        if (!_data.classes) _data.classes = [];
        if (!_data.notes) _data.notes = [];
        if (!_data.questions) _data.questions = [];
      } else {
        _data = JSON.parse(JSON.stringify(DEFAULT_DATA));
      }
    } catch (e) {
      console.error('[CPStore] Failed to load data:', e);
      _data = JSON.parse(JSON.stringify(DEFAULT_DATA));
    }
  }

  /**
   * Persist in-memory data to localStorage.
   * @throws Will log an error and show toast on quota exceeded.
   */
  function _save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(_data));
    } catch (e) {
      console.error('[CPStore] Failed to save data:', e);
      if (e.name === 'QuotaExceededError' || e.code === 22) {
        _emit('error', { message: 'Storage quota exceeded. Please export and clear some data.' });
      }
    }
  }

  /* ────────────────────────────────────────────
     EVENT EMITTER
     ──────────────────────────────────────────── */

  /**
   * Register a listener for a store event.
   * @param {string} event - Event name (e.g. 'change', 'error')
   * @param {Function} fn - Callback
   */
  function on(event, fn) {
    if (!_listeners[event]) _listeners[event] = [];
    _listeners[event].push(fn);
  }

  /**
   * Remove a listener.
   * @param {string} event
   * @param {Function} fn
   */
  function off(event, fn) {
    if (!_listeners[event]) return;
    _listeners[event] = _listeners[event].filter(function (f) { return f !== fn; });
  }

  /**
   * Emit an event to all registered listeners.
   * @param {string} event
   * @param {*} data
   */
  function _emit(event, data) {
    if (!_listeners[event]) return;
    _listeners[event].forEach(function (fn) {
      try {
        fn(data);
      } catch (e) {
        console.error('[CPStore] Listener error:', e);
      }
    });
  }

  /* ────────────────────────────────────────────
     CLASS CRUD
     ──────────────────────────────────────────── */

  /**
   * Get all classes, sorted by sortOrder.
   * @returns {Object[]}
   */
  function getClasses() {
    return _data.classes.slice().sort(function (a, b) { return a.sortOrder - b.sortOrder; });
  }

  /**
   * Get a single class by ID.
   * @param {string} id
   * @returns {Object|null}
   */
  function getClass(id) {
    return _data.classes.find(function (c) { return c.id === id; }) || null;
  }

  /**
   * Create a new class.
   * @param {string} name
   * @param {string} color - Hex color string
   * @returns {Object} The created class
   */
  function createClass(name, color) {
    const cls = {
      id: uuid(),
      name: name.trim(),
      color: color || '#3366CC',
      createdAt: now(),
      sortOrder: _data.classes.length
    };
    _data.classes.push(cls);
    _save();
    _emit('change', { type: 'class-created', data: cls });
    return cls;
  }

  /**
   * Update a class.
   * @param {string} id
   * @param {Object} updates - Fields to merge
   * @returns {Object|null}
   */
  function updateClass(id, updates) {
    const cls = _data.classes.find(function (c) { return c.id === id; });
    if (!cls) return null;
    Object.assign(cls, updates);
    _save();
    _emit('change', { type: 'class-updated', data: cls });
    return cls;
  }

  /**
   * Delete a class and all its child notes and questions.
   * @param {string} id
   * @returns {boolean}
   */
  function deleteClass(id) {
    const idx = _data.classes.findIndex(function (c) { return c.id === id; });
    if (idx === -1) return false;

    // Cascade: delete child notes and their questions
    const noteIds = _data.notes
      .filter(function (n) { return n.classId === id; })
      .map(function (n) { return n.id; });

    _data.questions = _data.questions.filter(function (q) {
      return noteIds.indexOf(q.noteId) === -1;
    });
    _data.notes = _data.notes.filter(function (n) { return n.classId !== id; });
    _data.classes.splice(idx, 1);
    _save();
    _emit('change', { type: 'class-deleted', data: { id: id, noteIds: noteIds } });
    return true;
  }

  /* ────────────────────────────────────────────
     NOTE CRUD
     ──────────────────────────────────────────── */

  /**
   * Get all notes for a class, sorted by sortOrder.
   * @param {string} classId
   * @returns {Object[]}
   */
  function getNotesByClass(classId) {
    return _data.notes
      .filter(function (n) { return n.classId === classId; })
      .sort(function (a, b) { return a.sortOrder - b.sortOrder; });
  }

  /**
   * Get a single note by ID.
   * @param {string} id
   * @returns {Object|null}
   */
  function getNote(id) {
    return _data.notes.find(function (n) { return n.id === id; }) || null;
  }

  /**
   * Get all notes across all classes.
   * @returns {Object[]}
   */
  function getAllNotes() {
    return _data.notes.slice();
  }

  /**
   * Create a new note within a class.
   * @param {string} classId
   * @param {string} title
   * @param {string} type - 'note' or 'summary'
   * @param {string} format - 'markdown' or 'latex'
   * @returns {Object} The created note
   */
  function createNote(classId, title, type, format) {
    const note = {
      id: uuid(),
      classId: classId,
      title: title.trim(),
      type: type || 'note',
      content: '',
      format: format || 'markdown',
      createdAt: now(),
      updatedAt: now(),
      sortOrder: _data.notes.filter(function (n) { return n.classId === classId; }).length
    };
    _data.notes.push(note);
    _save();
    _emit('change', { type: 'note-created', data: note });
    return note;
  }

  /**
   * Update a note's fields.
   * @param {string} id
   * @param {Object} updates
   * @returns {Object|null}
   */
  function updateNote(id, updates) {
    const note = _data.notes.find(function (n) { return n.id === id; });
    if (!note) return null;
    Object.assign(note, updates);
    note.updatedAt = now();
    _save();
    _emit('change', { type: 'note-updated', data: note });
    return note;
  }

  /**
   * Delete a note and all its questions.
   * @param {string} id
   * @returns {boolean}
   */
  function deleteNote(id) {
    const idx = _data.notes.findIndex(function (n) { return n.id === id; });
    if (idx === -1) return false;
    _data.questions = _data.questions.filter(function (q) { return q.noteId !== id; });
    _data.notes.splice(idx, 1);
    _save();
    _emit('change', { type: 'note-deleted', data: { id: id } });
    return true;
  }

  /* ────────────────────────────────────────────
     QUESTION CRUD
     ──────────────────────────────────────────── */

  /**
   * Get all questions for a note.
   * @param {string} noteId
   * @returns {Object[]}
   */
  function getQuestionsByNote(noteId) {
    return _data.questions.filter(function (q) { return q.noteId === noteId; });
  }

  /**
   * Get all questions across all notes.
   * @returns {Object[]}
   */
  function getAllQuestions() {
    return _data.questions.slice();
  }

  /**
   * Get the count of unanswered questions across all notes.
   * @returns {number}
   */
  function getUnansweredCount() {
    return _data.questions.filter(function (q) { return !q.answer || q.answer.trim() === ''; }).length;
  }

  /**
   * Create a new question on a note.
   * @param {string} noteId
   * @param {string} questionText
   * @returns {Object}
   */
  function createQuestion(noteId, questionText) {
    const q = {
      id: uuid(),
      noteId: noteId,
      question: questionText.trim(),
      answer: '',
      createdAt: now(),
      answeredAt: null
    };
    _data.questions.push(q);
    _save();
    _emit('change', { type: 'question-created', data: q });
    return q;
  }

  /**
   * Update a question (typically to add/edit an answer).
   * @param {string} id
   * @param {Object} updates
   * @returns {Object|null}
   */
  function updateQuestion(id, updates) {
    const q = _data.questions.find(function (question) { return question.id === id; });
    if (!q) return null;
    Object.assign(q, updates);
    if (updates.answer && updates.answer.trim() !== '') {
      q.answeredAt = now();
    }
    _save();
    _emit('change', { type: 'question-updated', data: q });
    return q;
  }

  /**
   * Delete a question.
   * @param {string} id
   * @returns {boolean}
   */
  function deleteQuestion(id) {
    const idx = _data.questions.findIndex(function (q) { return q.id === id; });
    if (idx === -1) return false;
    _data.questions.splice(idx, 1);
    _save();
    _emit('change', { type: 'question-deleted', data: { id: id } });
    return true;
  }

  /* ────────────────────────────────────────────
     DATA EXPORT / IMPORT
     ──────────────────────────────────────────── */

  /**
   * Export all data as a JSON string.
   * @returns {string}
   */
  function exportData() {
    return JSON.stringify(_data, null, 2);
  }

  /**
   * Import data from a JSON string, replacing all current data.
   * @param {string} jsonString
   * @returns {boolean}
   */
  function importData(jsonString) {
    try {
      const imported = JSON.parse(jsonString);
      if (!imported.classes || !imported.notes) {
        throw new Error('Invalid data format: missing classes or notes array');
      }
      if (!imported.questions) imported.questions = [];
      _data = imported;
      _save();
      _emit('change', { type: 'data-imported' });
      return true;
    } catch (e) {
      console.error('[CPStore] Import failed:', e);
      _emit('error', { message: 'Import failed: ' + e.message });
      return false;
    }
  }

  /* ────────────────────────────────────────────
     INITIALIZATION
     ──────────────────────────────────────────── */

  /**
   * Initialize the store. Must be called once at app startup.
   */
  function init() {
    _load();
    console.log('[CPStore] Initialized with', _data.classes.length, 'classes,', _data.notes.length, 'notes,', _data.questions.length, 'questions');
  }

  /* ────────────────────────────────────────────
     PUBLIC API
     ──────────────────────────────────────────── */

  return {
    init: init,
    on: on,
    off: off,

    // Classes
    getClasses: getClasses,
    getClass: getClass,
    createClass: createClass,
    updateClass: updateClass,
    deleteClass: deleteClass,

    // Notes
    getNotesByClass: getNotesByClass,
    getNote: getNote,
    getAllNotes: getAllNotes,
    createNote: createNote,
    updateNote: updateNote,
    deleteNote: deleteNote,

    // Questions
    getQuestionsByNote: getQuestionsByNote,
    getAllQuestions: getAllQuestions,
    getUnansweredCount: getUnansweredCount,
    createQuestion: createQuestion,
    updateQuestion: updateQuestion,
    deleteQuestion: deleteQuestion,

    // Import / Export
    exportData: exportData,
    importData: importData
  };
})();
