import { useSyncExternalStore } from 'react';

export type ClassItem = {
  id: string;
  name: string;
  color: string;
  createdAt: string;
  sortOrder: number;
};

export type NoteItem = {
  id: string;
  classId: string;
  title: string;
  type: 'note' | 'summary' | 'flashcard' | 'cheatsheet' | 'todo';
  content: string;
  format: 'markdown' | 'latex';
  createdAt: string;
  updatedAt: string;
  sortOrder: number;
};

export type QuestionItem = {
  id: string;
  noteId: string;
  question: string;
  answer: string;
  createdAt: string;
  answeredAt: string | null;
};

export type EditorMode = 'edit' | 'preview';

type AppData = {
  classes: ClassItem[];
  notes: NoteItem[];
  questions: QuestionItem[];
  // UI State (transient)
  selectedNoteId: string | null;
  editorMode: EditorMode;
  questionsViewOpen: boolean;
  dialog: {
    isOpen: boolean;
    type: 'newClass' | 'newNote' | 'rename' | 'confirmDelete' | 'about' | 'addQuestion' | null;
    props: any;
  };
};

const STORAGE_KEY = 'classnotes_pro_data';

const DEFAULT_DATA = {
  classes: [],
  notes: [],
  questions: []
};

let _data: AppData = typeof window !== 'undefined' 
  ? (() => {
      let parsed = DEFAULT_DATA;
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) parsed = JSON.parse(raw);
      } catch (e) {}
      return {
        classes: parsed.classes || [],
        notes: parsed.notes || [],
        questions: parsed.questions || [],
        selectedNoteId: null,
        editorMode: 'edit',
        questionsViewOpen: false,
        dialog: { isOpen: false, type: null, props: {} }
      };
    })()
  : { ...DEFAULT_DATA, selectedNoteId: null, editorMode: 'edit', questionsViewOpen: false, dialog: { isOpen: false, type: null, props: {} } };

type Listener = () => void;
let listeners: Listener[] = [];

function emitChange() {
  for (let listener of listeners) {
    listener();
  }
}

function save() {
  if (typeof window === 'undefined') return;
  try {
    const dataToSave = {
      classes: _data.classes,
      notes: _data.notes,
      questions: _data.questions
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dataToSave));
  } catch (e) {
    console.error('Storage quota exceeded');
  }
  emitChange();
}

function uuid() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function now() {
  return new Date().toISOString();
}

export const store = {
  subscribe(listener: Listener) {
    listeners = [...listeners, listener];
    return () => {
      listeners = listeners.filter(l => l !== listener);
    };
  },
  getSnapshot() {
    return _data;
  },

  // UI Actions
  selectNote(id: string | null) {
    _data = { ..._data, selectedNoteId: id, questionsViewOpen: false };
    emitChange();
  },
  setEditorMode(mode: EditorMode) {
    _data = { ..._data, editorMode: mode };
    emitChange();
  },
  toggleQuestionsView() {
    _data = { ..._data, questionsViewOpen: !_data.questionsViewOpen, selectedNoteId: null };
    emitChange();
  },
  openDialog(type: AppData['dialog']['type'], props: any = {}) {
    _data = { ..._data, dialog: { isOpen: true, type, props } };
    emitChange();
  },
  closeDialog() {
    _data = { ..._data, dialog: { isOpen: false, type: null, props: {} } };
    emitChange();
  },

  // CRUD Classes
  createClass(name: string, color?: string) {
    const cls: ClassItem = {
      id: uuid(),
      name: name.trim(),
      color: color || '#3366CC',
      createdAt: now(),
      sortOrder: _data.classes.length
    };
    _data = { ..._data, classes: [..._data.classes, cls] };
    save();
    return cls;
  },
  updateClass(id: string, updates: Partial<ClassItem>) {
    _data = { ..._data, classes: _data.classes.map(c => c.id === id ? { ...c, ...updates } : c) };
    save();
  },
  deleteClass(id: string) {
    const noteIds = _data.notes.filter(n => n.classId === id).map(n => n.id);
    _data = {
      ..._data,
      classes: _data.classes.filter(c => c.id !== id),
      notes: _data.notes.filter(n => n.classId !== id),
      questions: _data.questions.filter(q => !noteIds.includes(q.noteId)),
      selectedNoteId: _data.selectedNoteId && noteIds.includes(_data.selectedNoteId) ? null : _data.selectedNoteId
    };
    save();
  },

  // CRUD Notes
  createNote(classId: string, title: string, type: 'note' | 'summary' | 'flashcard' | 'cheatsheet' | 'todo', format: 'markdown' | 'latex') {
    const note: NoteItem = {
      id: uuid(),
      classId,
      title: title.trim(),
      type,
      content: '',
      format,
      createdAt: now(),
      updatedAt: now(),
      sortOrder: _data.notes.filter(n => n.classId === classId).length
    };
    _data = { ..._data, notes: [..._data.notes, note], selectedNoteId: note.id };
    save();
    return note;
  },
  updateNote(id: string, updates: Partial<NoteItem>) {
    _data = {
      ..._data,
      notes: _data.notes.map(n => n.id === id ? { ...n, ...updates, updatedAt: now() } : n)
    };
    save();
  },
  deleteNote(id: string) {
    _data = {
      ..._data,
      notes: _data.notes.filter(n => n.id !== id),
      questions: _data.questions.filter(q => q.noteId !== id),
      selectedNoteId: _data.selectedNoteId === id ? null : _data.selectedNoteId
    };
    save();
  },

  // CRUD Questions
  createQuestion(noteId: string, questionText: string) {
    const q: QuestionItem = {
      id: uuid(),
      noteId,
      question: questionText.trim(),
      answer: '',
      createdAt: now(),
      answeredAt: null
    };
    _data = { ..._data, questions: [..._data.questions, q] };
    save();
    return q;
  },
  updateQuestion(id: string, updates: Partial<QuestionItem>) {
    _data = {
      ..._data,
      questions: _data.questions.map(q => q.id === id ? { 
        ...q, 
        ...updates, 
        answeredAt: (updates.answer && updates.answer.trim()) ? now() : q.answeredAt 
      } : q)
    };
    save();
  },
  deleteQuestion(id: string) {
    _data = { ..._data, questions: _data.questions.filter(q => q.id !== id) };
    save();
  }
};

export function useStore() {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
}
