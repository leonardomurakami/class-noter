"use client";

import { useState, useRef, useEffect } from "react";
import { store, useStore } from "../lib/store";

export default function MenuBar() {
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const { selectedNoteId } = useStore();

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setActiveMenu(null);
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  const handleMenuClick = (menu: string) => {
    setActiveMenu(prev => prev === menu ? null : menu);
  };

  const handleMouseEnter = (menu: string) => {
    if (activeMenu) {
      setActiveMenu(menu);
    }
  };

  const handleAction = (action: string) => {
    setActiveMenu(null);
    switch (action) {
      case "new-class":
        store.openDialog("newClass");
        break;
      case "new-note":
        store.openDialog("newNote");
        break;
      case 'toggle-edit':
        store.setEditorMode(store.getSnapshot().editorMode === 'edit' ? 'preview' : 'edit');
        break;
      case 'about':
        store.openDialog("about");
        break;
      // You can implement the rest of the actions mapped strictly to the store!
    }
  };

  return (
    <div id="cp-menubar" ref={menuRef}>
      <div 
        className={`cp-menu-item ${activeMenu === 'file' ? 'cp-menu-item--active' : ''}`}
        onClick={() => handleMenuClick('file')}
        onMouseEnter={() => handleMouseEnter('file')}
      >
        File
        <div className={`cp-dropdown ${activeMenu === 'file' ? 'cp-dropdown--open' : ''}`}>
          <div className="cp-dropdown__item" onClick={() => handleAction("new-class")}>
            New Class<span className="cp-dropdown__shortcut">Ctrl+Shift+N</span>
          </div>
          <div className="cp-dropdown__item" onClick={() => handleAction("new-note")}>
            New Note<span className="cp-dropdown__shortcut">Ctrl+N</span>
          </div>
          <div className="cp-dropdown__separator"></div>
          <div className="cp-dropdown__item" onClick={() => handleAction("save")}>
            Save<span className="cp-dropdown__shortcut">Ctrl+S</span>
          </div>
        </div>
      </div>
      
      <div 
        className={`cp-menu-item ${activeMenu === 'edit' ? 'cp-menu-item--active' : ''}`}
        onClick={() => handleMenuClick('edit')}
        onMouseEnter={() => handleMouseEnter('edit')}
      >
        Edit
        <div className={`cp-dropdown ${activeMenu === 'edit' ? 'cp-dropdown--open' : ''}`}>
          <div className="cp-dropdown__item cp-dropdown__item--disabled">
            Undo<span className="cp-dropdown__shortcut">Ctrl+Z</span>
          </div>
        </div>
      </div>

      <div 
        className={`cp-menu-item ${activeMenu === 'view' ? 'cp-menu-item--active' : ''}`}
        onClick={() => handleMenuClick('view')}
        onMouseEnter={() => handleMouseEnter('view')}
      >
        View
        <div className={`cp-dropdown ${activeMenu === 'view' ? 'cp-dropdown--open' : ''}`}>
          <div className="cp-dropdown__item" onClick={() => handleAction("toggle-edit")}>
            Toggle Edit/Preview<span className="cp-dropdown__shortcut">Ctrl+E</span>
          </div>
        </div>
      </div>

      <div 
        className={`cp-menu-item ${activeMenu === 'help' ? 'cp-menu-item--active' : ''}`}
        onClick={() => handleMenuClick('help')}
        onMouseEnter={() => handleMouseEnter('help')}
      >
        Help
        <div className={`cp-dropdown ${activeMenu === 'help' ? 'cp-dropdown--open' : ''}`}>
          <div className="cp-dropdown__item" onClick={() => handleAction("about")}>
            About ClassNotes Pro
          </div>
        </div>
      </div>
    </div>
  );
}
