import { useState, MouseEvent } from 'react';
import { useStore, store } from '../lib/store';

export default function Sidebar() {
  const { classes, notes, questions, selectedNoteId } = useStore();
  const [expandedClasses, setExpandedClasses] = useState<Record<string, boolean>>({});

  const toggleClass = (classId: string) => {
    setExpandedClasses(prev => ({ ...prev, [classId]: !prev[classId] }));
  };

  const handleNoteSelect = (noteId: string) => {
    store.selectNote(noteId);
  };

  // Context Menu State
  const [contextMenu, setContextMenu] = useState<{ x: number, y: number, classId: string } | null>(null);

  const handleContextMenu = (e: MouseEvent, classId: string) => {
    e.preventDefault();
    setContextMenu({ x: e.pageX, y: e.pageY, classId });
  };

  // Hide context menu on click anywhere
  if (typeof window !== 'undefined') {
    window.onclick = () => setContextMenu(null);
  }

  // Helper for badges
  const getUnansweredCount = (noteIds: string[]) => {
    return questions.filter(q => noteIds.includes(q.noteId) && (!q.answer || q.answer.trim() === '')).length;
  };

  return (
    <div id="cp-sidebar">
      <div id="cp-sidebar__header">
        <svg><use href="#icon-repository"/></svg>
        Repository
      </div>
      <div id="cp-sidebar__tree">
        <div className="cp-tree" id="cp-tree-root">
          {classes.length === 0 ? (
            <div className="cp-tree__empty" id="cp-tree-empty">
              No classes yet.<br/>Click <strong>New Class</strong> to begin.
            </div>
          ) : (
            classes.sort((a, b) => a.sortOrder - b.sortOrder).map(cls => {
              const isExpanded = expandedClasses[cls.id];
              const classNotes = notes.filter(n => n.classId === cls.id).sort((a, b) => a.sortOrder - b.sortOrder);

              return (
                <div key={cls.id} className={`cp-tree__node ${isExpanded ? 'cp-tree__node--expanded' : ''}`}>
                  <div 
                    className="cp-tree__item" 
                    onClick={() => toggleClass(cls.id)}
                    onContextMenu={(e) => handleContextMenu(e, cls.id)}
                  >
                    <span className="cp-tree__toggle"></span>
                    <div className="cp-tree__color" style={{ background: cls.color }}></div>
                    <svg className="cp-tree__icon"><use href={`#icon-folder-${isExpanded ? 'open' : 'closed'}`}/></svg>
                    <span className="cp-tree__label" title={cls.name}>{cls.name}</span>
                    {(() => {
                      const noteIds = classNotes.map(n => n.id);
                      const count = getUnansweredCount(noteIds);
                      return count > 0 ? (
                        <span className="cp-tree__badge" style={{ backgroundColor: '#DC3912', color: 'white', marginLeft: 'auto' }}>
                          {count}
                        </span>
                      ) : null;
                    })()}
                  </div>

                  {isExpanded && (
                    <div className="cp-tree__children">
                      {classNotes.length === 0 ? (
                        <div className="cp-tree__empty" style={{ paddingLeft: '32px', fontSize: '10px' }}>
                          No notes in this class
                        </div>
                      ) : (
                        classNotes.map(note => {
                          const isSelected = note.id === selectedNoteId;
                          const icon = note.type === 'summary' ? 'summary' : note.type === 'flashcard' ? 'new-class' : note.type === 'todo' ? 'checklist' : 'document';
                          const count = getUnansweredCount([note.id]);

                          return (
                            <div key={note.id} className="cp-tree__node">
                              <div 
                                className={`cp-tree__item ${isSelected ? 'cp-tree__item--selected' : ''}`}
                                onClick={() => handleNoteSelect(note.id)}
                              >
                                <svg className="cp-tree__icon"><use href={`#icon-${icon}`}/></svg>
                                <span className="cp-tree__label" title={note.title}>{note.title}</span>
                                {count > 0 && (
                                  <span className="cp-tree__badge" style={{ backgroundColor: '#DC3912', color: 'white' }}>
                                    {count}
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
      {/* Render Custom Context Menu */}
      {contextMenu && (
        <div 
          className="cp-context-menu cp-context-menu--open"
          style={{ left: contextMenu.x, top: contextMenu.y, zIndex: 9999 }}
        >
          <div 
            className="cp-context-menu__item cp-context-menu__item--danger" 
            onClick={() => {
              store.openDialog('confirmDelete', { classId: contextMenu.classId });
              setContextMenu(null);
            }}
          >
            🗑️ Delete Class
          </div>
        </div>
      )}
    </div>
  );
}
