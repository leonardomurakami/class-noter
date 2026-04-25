"use client";

import { useState } from 'react';
import { useStore, store } from '../lib/store';

export default function CalendarPane() {
  const { notes } = useStore();
  const [currentDate, setCurrentDate] = useState(new Date());

  const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay();

  const noteDates = new Set(
    notes.map(n => new Date(n.createdAt).toLocaleDateString())
  );

  const prevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));

  const handleDayClick = (dayStr: string) => {
    // Basic implementation: filtering could just alert or expand an interface.
    // Given the architecture, perhaps we can open a dialog listing the notes?
    const notesOnDay = notes.filter(n => new Date(n.createdAt).toLocaleDateString() === dayStr);
    
    if (notesOnDay.length > 0) {
      alert(`Notes on ${dayStr}:\n` + notesOnDay.map(n => n.title).join('\n'));
    }
  };

  return (
    <div id="cp-calendar" style={{ width: '220px', backgroundColor: '#ECE9D8', borderLeft: '1px solid #ACA899', display: 'flex', flexDirection: 'column' }}>
      <div style={{ backgroundColor: '#003C74', color: '#FFF', padding: '4px 8px', fontSize: '11px', fontWeight: 'bold' }}>
        Calendar properties
      </div>
      <div style={{ padding: '8px', fontSize: '11px', fontFamily: 'Tahoma, sans-serif' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
          <button style={{ height: '20px', cursor: 'pointer' }} onClick={prevMonth}>&lt;</button>
          <strong>{currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}</strong>
          <button style={{ height: '20px', cursor: 'pointer' }} onClick={nextMonth}>&gt;</button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px', textAlign: 'center' }}>
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, index) => (
            <div key={`${d}-${index}`} style={{ color: '#003C74', borderBottom: '1px solid #ACA899' }}>{d}</div>
          ))}
          {Array.from({ length: firstDayOfMonth }).map((_, i) => <div key={`empty-${i}`} />)}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const day = i + 1;
            const absoluteDateStr = new Date(currentDate.getFullYear(), currentDate.getMonth(), day).toLocaleDateString();
            const hasNote = noteDates.has(absoluteDateStr);

            return (
              <div 
                key={day} 
                onClick={() => handleDayClick(absoluteDateStr)}
                style={{
                  padding: '4px 0',
                  cursor: hasNote ? 'pointer' : 'default',
                  backgroundColor: hasNote ? '#316395' : 'transparent',
                  color: hasNote ? 'white' : 'black',
                  borderRadius: hasNote ? '2px' : '0'
                }}
              >
                {day}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
