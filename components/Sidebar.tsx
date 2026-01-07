
import React from 'react';
import { ChatSession } from '../types';

interface SidebarProps {
  sessions: ChatSession[];
  activeId: string | null;
  isOpen: boolean;
  onToggle: () => void;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  theme: 'dark' | 'light';
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  sessions, activeId, isOpen, onToggle, onSelect, onNew, onDelete 
}) => {
  return (
    <>
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/80 z-40 md:hidden"
          onClick={onToggle}
        />
      )}
      
      <aside className={`
        fixed md:static inset-y-0 left-0 z-50
        flex flex-col w-64 bg-[var(--cyber-panel)] border-r border-[var(--cyber-cyan)]/20
        transition-all duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full md:hidden'}
      `}>
        <div className="h-16 flex items-center justify-between px-5 border-b border-[var(--cyber-cyan)]/10">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 border border-[var(--cyber-cyan)] flex items-center justify-center animate-pulse transition-all">
              <div className="w-2 h-2 bg-[var(--cyber-magenta)]"></div>
            </div>
            <span className="font-bold text-sm tracking-[0.2em] text-[var(--cyber-cyan)] neon-text-cyan">GEMINI_03</span>
          </div>
          <button onClick={onToggle} className="md:hidden text-[var(--cyber-cyan)]">
            <i className="fa-solid fa-chevron-left"></i>
          </button>
        </div>

        <div className="px-4 mt-6 mb-4">
          <button 
            onClick={onNew}
            className="w-full flex items-center justify-between px-4 py-2 bg-transparent hover:bg-[var(--cyber-cyan)]/5 text-[var(--cyber-cyan)] border border-[var(--cyber-cyan)]/40 transition-all hover:shadow-[0_0_15px_rgba(0,243,255,0.2)] active:scale-95"
          >
            <span className="text-xs font-bold tracking-widest uppercase">新会话_Session</span>
            <i className="fa-solid fa-plus text-[10px]"></i>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-2 space-y-2 custom-scrollbar mt-4">
          <p className="px-3 text-[9px] font-bold text-[var(--cyber-text-dim)] uppercase tracking-[0.3em]">数据_历史记录</p>
          {sessions.map(session => (
            <div 
              key={session.id}
              className={`group relative flex items-center gap-3 px-3 py-3 cursor-pointer transition-all border-l-2 ${
                activeId === session.id 
                ? 'bg-[var(--cyber-cyan)]/5 border-[var(--cyber-magenta)] text-[var(--cyber-cyan)]' 
                : 'border-transparent text-[var(--cyber-text-dim)] hover:text-[var(--cyber-text)]'
              }`}
              onClick={() => onSelect(session.id)}
            >
              <span className="flex-1 truncate text-xs font-mono lowercase tracking-tight">
                {activeId === session.id && '> '}{session.title}
              </span>
              <button 
                onClick={(e) => { e.stopPropagation(); onDelete(session.id); }}
                className="opacity-0 group-hover:opacity-100 text-[var(--cyber-text-dim)] hover:text-[var(--cyber-magenta)]"
              >
                <i className="fa-solid fa-trash-can text-[10px]"></i>
              </button>
            </div>
          ))}
        </div>

        <div className="p-6 border-t border-[var(--cyber-cyan)]/10 bg-black/10">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-none border border-[var(--cyber-magenta)]/40 flex items-center justify-center bg-black/20">
              <i className="fa-solid fa-skull text-[10px] text-[var(--cyber-magenta)]"></i>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-bold text-[var(--cyber-cyan)] tracking-widest">网络操作员</p>
              <div className="flex items-center gap-1">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                <p className="text-[8px] text-[var(--cyber-text-dim)] uppercase">状态: 在线</p>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
