"use client";

import { useStore } from '../lib/store';

export default function StatusBar() {
  const { notes, questions, selectedNoteId } = useStore();

  const unansweredCount = questions.filter(q => !q.answer || q.answer.trim() === '').length;
  
  const currentNote = selectedNoteId ? notes.find(n => n.id === selectedNoteId) : null;
  const wordCount = currentNote && currentNote.content ? currentNote.content.trim().split(/\s+/).length : 0;
  
  const savedStatus = currentNote ? 'Ready' : 'Ready';

  return (
    <div id="cp-statusbar">
      <div className="cp-statusbar__panel cp-statusbar__panel--main" id="cp-statusbar-questions">
        <svg className="cp-statusbar__panel-icon"><use href="#icon-clipboard"/></svg>
        <span id="cp-statusbar-questions-text">{unansweredCount} questions unanswered</span>
      </div>
      <div className="cp-statusbar__panel" id="cp-statusbar-words" style={{width: '120px'}}>
        <span id="cp-statusbar-words-text">{wordCount} words</span>
      </div>
      <div className="cp-statusbar__panel" id="cp-statusbar-saved" style={{width: '160px'}}>
        <span id="cp-statusbar-saved-text">{savedStatus}</span>
      </div>
    </div>
  );
}
