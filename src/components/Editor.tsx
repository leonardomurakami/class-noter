"use client";

import { useEffect, useState, useRef } from 'react';
import { useStore, store, NoteItem } from '../lib/store';
import { CPRenderer } from '../lib/renderer';

export default function Editor() {
  const { notes, selectedNoteId, editorMode, questionsViewOpen } = useStore();
  const currentNote = selectedNoteId ? notes.find(n => n.id === selectedNoteId) : null;

  const [textContent, setTextContent] = useState('');
  const [renderedContent, setRenderedContent] = useState('');
  
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Load active note dynamically
  useEffect(() => {
    if (currentNote) {
      setTextContent(currentNote.content);
    } else {
      setTextContent('');
    }
  }, [selectedNoteId]);

  // Handle format parsing update when format or textContent changed
  useEffect(() => {
    if (currentNote && editorMode === 'preview') {
      const html = CPRenderer.render(textContent, currentNote.format);
      setRenderedContent(html);
    }
  }, [textContent, editorMode, currentNote?.format]);

  // Auto-Save
  useEffect(() => {
    if (!currentNote) return;
    const saveTimer = setTimeout(() => {
      if (textContent !== currentNote.content) {
        store.updateNote(currentNote.id, { content: textContent });
      }
    }, 1000);
    return () => clearTimeout(saveTimer);
  }, [textContent, currentNote]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.target as HTMLTextAreaElement;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const value = target.value;
      const newText = value.substring(0, start) + '    ' + value.substring(end);
      setTextContent(newText);
      setTimeout(() => {
        target.selectionStart = target.selectionEnd = start + 4;
      }, 0);
    }
  };

  const lineCount = textContent.split('\n').length;
  const lineNumbers = Array.from({ length: lineCount }, (_, i) => i + 1);

  if (!currentNote) {
    return (
      <div id="cp-content">
        <div id="cp-content__header">
          <span id="cp-content__title">Select a note to view</span>
          <span id="cp-content__meta"></span>
        </div>
        <div id="cp-content__body">
          <div id="cp-content__empty">
            <svg id="cp-content__empty-icon" style={{width: '48px', height: '48px'}}><use href="#icon-document"/></svg>
            <div id="cp-content__empty-title">No Note Selected</div>
            <div id="cp-content__empty-text">
              Select a note from the Repository panel,<br/>
              or click <strong>New Note</strong> to create one.
            </div>
          </div>
        </div>
      </div>
    );
  }

  const handleFormatChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    store.updateNote(currentNote.id, { format: e.target.value as 'markdown' | 'latex' });
  };

  return (
    <div id="cp-content">
      {/* Content Header */}
      <div id="cp-content__header">
        <span id="cp-content__title" title={currentNote.title}>{currentNote.title}</span>
        <span id="cp-content__meta">
          {currentNote.updatedAt && `Last Modified: ${new Date(currentNote.updatedAt).toLocaleString()}`}
        </span>
      </div>

      {/* Editor Controls */}
      <div id="cp-content__controls">
        <span id="cp-content__controls-label">Mode:</span>
        <div className="cp-segmented" id="cp-mode-toggle">
          <button 
            className={`cp-btn ${editorMode === 'edit' ? 'cp-btn--active' : ''}`} 
            onClick={() => store.setEditorMode('edit')}
          >
            <svg className="cp-btn__icon" style={{width: '14px', height: '14px'}}><use href="#icon-edit"/></svg>
            <span className="cp-btn__label">Edit</span>
          </button>
          <button 
            className={`cp-btn ${editorMode === 'preview' ? 'cp-btn--active' : ''}`} 
            onClick={() => store.setEditorMode('preview')}
          >
            <svg className="cp-btn__icon" style={{width: '14px', height: '14px'}}><use href="#icon-preview"/></svg>
            <span className="cp-btn__label">Preview</span>
          </button>
        </div>
        <span className="cp-separator"></span>
        <span id="cp-content__controls-label">Format:</span>
        <select className="cp-select" id="cp-format-select" value={currentNote.format} onChange={handleFormatChange}>
          <option value="markdown">Markdown</option>
          <option value="latex">LaTeX</option>
        </select>
      </div>

      {/* Content Body */}
      <div id="cp-content__body">
        <div id="cp-editor" style={{ display: editorMode === 'edit' ? 'flex' : 'none' }}>
          <div id="cp-editor__gutter">
            {lineNumbers.map(n => <span key={n} className="cp-editor__line-num">{n}</span>)}
          </div>
          <textarea 
            ref={textareaRef}
            id="cp-editor__textarea" 
            placeholder="Start writing your notes here..." 
            spellCheck="false"
            value={textContent}
            onChange={(e) => setTextContent(e.target.value)}
            onKeyDown={handleKeyDown}
          />
        </div>

        <div id="cp-preview" className={editorMode === 'preview' ? 'cp-preview--active' : ''} style={{ display: editorMode === 'preview' ? 'block' : 'none' }}>
          <div className="cp-rendered" dangerouslySetInnerHTML={{ __html: renderedContent }}></div>
        </div>
      </div>
    </div>
  );
}
