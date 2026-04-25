"use client";

import Toolbar from "../components/Toolbar";
import Sidebar from "../components/Sidebar";
import StatusBar from "../components/StatusBar";
import Editor from "../components/Editor";
import MenuBar from "../components/MenuBar";
import CalendarPane from "../components/CalendarPane";

export default function Home() {
  return (
    <>
      {/* Title Bar */}
      <div id="cp-titlebar">
        <svg id="cp-titlebar__icon"><use href="#icon-app"/></svg>
        <span id="cp-titlebar__text">ClassNotes Pro v3.1 - Managed Notes</span>
        <div id="cp-titlebar__controls">
          <button className="cp-titlebar-btn cp-titlebar-btn--minimize" title="Minimize">_</button>
          <button className="cp-titlebar-btn cp-titlebar-btn--maximize" title="Maximize">□</button>
          <button className="cp-titlebar-btn cp-titlebar-btn--close" title="Close">✕</button>
        </div>
      </div>

      {/* Menu Bar */}
      <MenuBar />

      <Toolbar />

      {/* Main Body (Sidebar + Content + Calendar) */}
      <div id="cp-body" style={{ display: 'flex' }}>
        <Sidebar />
        <Editor />
        <CalendarPane />
      </div>

      <StatusBar />
    </>
  );
}
