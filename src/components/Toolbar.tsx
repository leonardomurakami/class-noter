"use client";

import { store, useStore } from '../lib/store';

export default function Toolbar() {
  const { selectedNoteId } = useStore();
  const hasNote = !!selectedNoteId;

  return (
    <div id="cp-toolbar">
      <button className="cp-toolbar-btn" title="New Class (Ctrl+Shift+N)" onClick={() => store.openDialog('newClass')}>
        <svg className="cp-toolbar-btn__icon"><use href="#icon-new-class"/></svg>
        <span className="cp-toolbar-btn__label">New Class</span>
      </button>

      <button className="cp-toolbar-btn" title="New Note (Ctrl+N)" onClick={() => store.openDialog('newNote')}>
        <svg className="cp-toolbar-btn__icon"><use href="#icon-new-doc"/></svg>
        <span className="cp-toolbar-btn__label">New Note</span>
      </button>

      <span className="cp-separator"></span>

      <button 
        className={`cp-toolbar-btn ${!hasNote ? 'cp-btn--disabled' : ''}`} 
        disabled={!hasNote} 
        title="Save (Ctrl+S)"
        onClick={() => { /* In React state, it autosaves, but we could flash a toast */ }}
      >
        <svg className="cp-toolbar-btn__icon"><use href="#icon-save"/></svg>
        <span className="cp-toolbar-btn__label">Save</span>
      </button>

      <button 
        className={`cp-toolbar-btn ${!hasNote ? 'cp-btn--disabled' : ''}`} 
        disabled={!hasNote}
        title="Delete" 
        onClick={() => store.openDialog('confirmDelete', { noteId: selectedNoteId })}
      >
        <svg className="cp-toolbar-btn__icon"><use href="#icon-delete"/></svg>
        <span className="cp-toolbar-btn__label">Delete</span>
      </button>

      <span className="cp-separator"></span>

      <button 
        className={`cp-toolbar-btn ${!hasNote ? 'cp-btn--disabled' : ''}`} 
        disabled={!hasNote}
        title="Add Question" 
        onClick={() => store.openDialog('addQuestion', { noteId: selectedNoteId })}
      >
        <svg className="cp-toolbar-btn__icon"><use href="#icon-question"/></svg>
        <span className="cp-toolbar-btn__label">Add Question</span>
      </button>

      <span className="cp-separator"></span>

      <button 
        className={`cp-toolbar-btn ${!hasNote ? 'cp-btn--disabled' : ''}`} 
        disabled={!hasNote}
        title="Print" 
        onClick={() => window.print()}
      >
        <svg className="cp-toolbar-btn__icon"><use href="#icon-print"/></svg>
        <span className="cp-toolbar-btn__label">Print</span>
      </button>
    </div>
  );
}
