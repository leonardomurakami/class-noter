"use client";

import { useState, useEffect } from 'react';
import { useStore, store } from '../lib/store';

const CLASS_COLORS = [
  '#3366CC', '#DC3912', '#FF9900', '#109618', '#990099',
  '#0099C6', '#DD4477', '#66AA00', '#B82E2E', '#316395',
  '#994499', '#22AA99', '#AAAA11', '#6633CC', '#E67300'
];

export default function Dialogs() {
  const { dialog, classes } = useStore();
  const { isOpen, type, props } = dialog;

  const [inputVal, setInputVal] = useState('');
  const [selectedColor, setSelectedColor] = useState(CLASS_COLORS[0]);
  const [selectVal, setSelectVal] = useState('note');
  const [formatVal, setFormatVal] = useState('markdown');

  // Reset local state when dialog opens
  useEffect(() => {
    if (isOpen) {
      setInputVal(props?.defaultName || '');
      setSelectedColor(CLASS_COLORS[0]);
      setSelectVal('note');
      setFormatVal('markdown');
    }
  }, [isOpen, props]);

  if (!isOpen) return null;

  const close = () => store.closeDialog();

  const handleSubmit = () => {
    if (type === 'newClass') {
      if (!inputVal.trim()) return;
      store.createClass(inputVal, selectedColor);
    } else if (type === 'newNote') {
      if (!inputVal.trim()) return;
      // Default to first class if none specified
      const classId = props.classId || (classes.length > 0 ? classes[0].id : null);
      if (classId) {
        store.createNote(classId, inputVal, selectVal as any, formatVal as any);
      }
    } else if (type === 'rename') {
      if (!inputVal.trim()) return;
      if (props.itemType === 'class') {
        store.updateClass(props.id, { name: inputVal });
      } else {
        store.updateNote(props.id, { title: inputVal });
      }
    } else if (type === 'confirmDelete') {
      if (props.noteId) store.deleteNote(props.noteId);
      if (props.classId) store.deleteClass(props.classId);
    } else if (type === 'addQuestion') {
      if (!inputVal.trim()) return;
      store.createQuestion(props.noteId, inputVal);
    }
    
    close();
  };

  let title = 'Dialog';
  let body = null;
  let okText = 'OK';
  let showCancel = true;

  if (type === 'newClass') {
    title = 'New Class';
    body = (
      <>
        <div className="cp-dialog__field">
          <label className="cp-dialog__label">Class Name:</label>
          <input className="cp-dialog__input" type="text" placeholder="e.g., CS 210 - Data Structures" value={inputVal} onChange={e => setInputVal(e.target.value)} autoFocus />
        </div>
        <div className="cp-dialog__field">
          <label className="cp-dialog__label">Color:</label>
          <div className="cp-dialog__colors">
            {CLASS_COLORS.map(c => (
              <div 
                key={c}
                className={`cp-dialog__color-swatch ${c === selectedColor ? 'cp-dialog__color-swatch--selected' : ''}`}
                style={{ background: c }}
                onClick={() => setSelectedColor(c)}
              />
            ))}
          </div>
        </div>
      </>
    );
  } else if (type === 'newNote') {
    title = 'New Note';
    body = (
      <>
        <div className="cp-dialog__field">
          <label className="cp-dialog__label">Note Title:</label>
          <input className="cp-dialog__input" type="text" placeholder="e.g., Week 3 - Array Lists" value={inputVal} onChange={e => setInputVal(e.target.value)} autoFocus />
        </div>
        <div className="cp-dialog__field">
          <label className="cp-dialog__label">Type:</label>
          <select className="cp-dialog__select" value={selectVal} onChange={e => setSelectVal(e.target.value)}>
            <option value="note">📄 Class Note</option>
            <option value="summary">📝 Test Summary</option>
          </select>
        </div>
        <div className="cp-dialog__field">
          <label className="cp-dialog__label">Format:</label>
          <select className="cp-dialog__select" value={formatVal} onChange={e => setFormatVal(e.target.value)}>
            <option value="markdown">Markdown</option>
            <option value="latex">LaTeX</option>
          </select>
        </div>
      </>
    );
  } else if (type === 'rename') {
    title = 'Rename';
    body = (
      <div className="cp-dialog__field">
        <label className="cp-dialog__label">New name:</label>
        <input className="cp-dialog__input" type="text" value={inputVal} onChange={e => setInputVal(e.target.value)} autoFocus />
      </div>
    );
  } else if (type === 'confirmDelete') {
    title = 'Confirm Delete';
    okText = 'Delete';
    body = (
      <p style={{fontSize:'11px',lineHeight:'1.5'}}>
        Are you sure you want to delete this {props.classId ? 'class' : 'note'}?
        <br/><br/>
        This action cannot be undone.
      </p>
    );
  } else if (type === 'addQuestion') {
    title = 'Add Study Question';
    okText = 'Add Question';
    body = (
      <div className="cp-dialog__field">
        <label className="cp-dialog__label">Question:</label>
        <input className="cp-dialog__input" type="text" placeholder="e.g., What is the time complexity of quicksort?" value={inputVal} onChange={e => setInputVal(e.target.value)} autoFocus />
      </div>
    );
  } else if (type === 'about') {
    title = 'About ClassNotes Pro';
    showCancel = false;
    body = (
      <div style={{textAlign:'center',padding:'10px'}}>
        <svg style={{width:'32px',height:'32px',margin:'0 auto 8px'}}><use href="#icon-app"/></svg>
        <div style={{fontSize:'14px',fontWeight:'bold',color:'#003C74'}}>ClassNotes Pro</div>
        <div style={{fontSize:'11px',color:'#808080',marginTop:'2px'}}>Version 3.1 Build 2006.03.15</div>
        <div style={{fontSize:'10px',color:'#ACA899',marginTop:'8px'}}>Enterprise-Grade Academic Note Management Solution</div>
        <div style={{fontSize:'10px',color:'#ACA899',marginTop:'12px'}}>© 2006 ClassNotes Software Corp. (Next.js Edition)</div>
      </div>
    );
  }

  return (
    <div className="cp-dialog-overlay cp-dialog--open">
      <div className="cp-dialog" role="dialog" aria-modal="true">
        <div className="cp-dialog__titlebar">
          <svg className="cp-dialog__titlebar-icon"><use href="#icon-app"/></svg>
          <span className="cp-dialog__titlebar-text">{title}</span>
          <button className="cp-dialog__close" title="Close" onClick={close}>✕</button>
        </div>
        <div className="cp-dialog__body">
          {body}
        </div>
        <div className="cp-dialog__footer">
          <button className="cp-btn" onClick={handleSubmit}>{okText}</button>
          {showCancel && <button className="cp-btn" onClick={close}>Cancel</button>}
        </div>
      </div>
    </div>
  );
}
