
import React, { useState, useEffect, useCallback } from 'react';
import { Sidebar } from './components/Sidebar';
import { ChatContainer } from './components/ChatContainer';
import { ChatSession, GeminiModel, Message, Role } from './types';
import { v4 as uuidv4 } from 'uuid';

const App: React.FC = () => {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isCompact, setIsCompact] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  useEffect(() => {
    const savedTheme = localStorage.getItem('cyber_theme') as 'dark' | 'light';
    if (savedTheme) {
      setTheme(savedTheme);
      document.body.setAttribute('data-theme', savedTheme);
    }
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    localStorage.setItem('cyber_theme', newTheme);
    document.body.setAttribute('data-theme', newTheme);
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.split('?')[1]);
    if (params.get('mode') === 'compact') {
      setIsCompact(true);
      setIsSidebarOpen(false);
    }
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem('gemini_cyber_sessions');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setSessions(parsed);
        if (parsed.length > 0) setActiveSessionId(parsed[0].id);
      } catch (e) {
        console.error("加载会话失败", e);
      }
    } else {
      createNewSession();
    }
  }, []);

  useEffect(() => {
    if (sessions.length > 0) {
      localStorage.setItem('gemini_cyber_sessions', JSON.stringify(sessions));
    }
  }, [sessions]);

  const createNewSession = useCallback(() => {
    const newSession: ChatSession = {
      id: uuidv4(),
      title: '未命名链路_' + Math.floor(Math.random() * 999),
      messages: [],
      model: GeminiModel.FLASH,
      lastActive: Date.now()
    };
    setSessions(prev => [newSession, ...prev]);
    setActiveSessionId(newSession.id);
  }, []);

  const deleteSession = useCallback((id: string) => {
    setSessions(prev => {
      const filtered = prev.filter(s => s.id !== id);
      if (activeSessionId === id) {
        setActiveSessionId(filtered.length > 0 ? filtered[0].id : null);
      }
      return filtered;
    });
  }, [activeSessionId]);

  const updateSessionMessages = useCallback((sessionId: string, messages: Message[]) => {
    setSessions(prev => prev.map(s => {
      if (s.id === sessionId) {
        const firstUserMsg = messages.find(m => m.role === Role.USER);
        const title = firstUserMsg ? (firstUserMsg.content.slice(0, 30).trim()) : s.title;
        return { ...s, messages, title, lastActive: Date.now() };
      }
      return s;
    }));
  }, []);

  const activeSession = sessions.find(s => s.id === activeSessionId) || null;

  return (
    <div className="flex h-screen w-full relative bg-transparent">
      {!isCompact && (
        <Sidebar 
          sessions={sessions} 
          activeId={activeSessionId} 
          isOpen={isSidebarOpen} 
          onToggle={() => setIsSidebarOpen(!isSidebarOpen)}
          onSelect={setActiveSessionId}
          onNew={createNewSession}
          onDelete={deleteSession}
          theme={theme}
        />
      )}

      <main className="flex-1 flex flex-col min-w-0 relative">
        <header className="h-16 flex items-center px-6 border-b border-[var(--cyber-cyan)]/10 bg-[var(--cyber-panel)]/60 backdrop-blur-md z-40 transition-all duration-400">
          {!isCompact && (
            <button onClick={() => setIsSidebarOpen(true)} className="md:hidden mr-4 text-[var(--cyber-cyan)] neon-text-cyan">
              <i className="fa-solid fa-bars-staggered"></i>
            </button>
          )}
          <div className="flex-1">
             {activeSession && (
               <div className="flex flex-col">
                 <h1 className="text-xs font-bold tracking-[0.2em] text-[var(--cyber-cyan)] uppercase neon-text-cyan">
                    会话链路: {activeSession.title}
                 </h1>
                 <span className="text-[8px] font-mono text-[var(--cyber-text-dim)] uppercase tracking-widest">模型: {activeSession.model}</span>
               </div>
             )}
          </div>
          <div className="flex items-center gap-4">
             <div className="h-6 w-[1px] bg-[var(--cyber-border)]"></div>
             <button onClick={createNewSession} className="text-[var(--cyber-cyan)] hover:text-[var(--cyber-magenta)] transition-all">
                <i className="fa-solid fa-power-off text-sm"></i>
             </button>
          </div>
        </header>

        {activeSession ? (
          <ChatContainer 
            session={activeSession} 
            onUpdateMessages={(msgs) => updateSessionMessages(activeSession.id, msgs)}
            isCompact={isCompact}
            theme={theme}
          />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-16 h-16 mb-8 border-2 border-[var(--cyber-magenta)] flex items-center justify-center shadow-[0_0_30px_rgba(255,0,255,0.3)] rotate-45 transition-all">
              <i className="fa-solid fa-bolt text-[var(--cyber-magenta)] -rotate-45 text-2xl"></i>
            </div>
            <h2 className="text-2xl font-bold mb-2 text-[var(--cyber-cyan)] neon-text-cyan uppercase tracking-[0.3em]">初始化会话</h2>
            <p className="text-[var(--cyber-text-dim)] text-xs font-mono max-w-xs mb-10 uppercase tracking-widest leading-loose">
              系统就绪。正在等待神经接口握手信号。
            </p>
            <button 
              onClick={createNewSession}
              className="px-8 py-3 bg-transparent border-2 border-[var(--cyber-cyan)] text-[var(--cyber-cyan)] font-bold uppercase tracking-[0.3em] hover:bg-[var(--cyber-cyan)] hover:text-[var(--cyber-bg)] transition-all shadow-[0_0_20px_rgba(0,243,255,0.2)] active:scale-95"
            >
              建立连接
            </button>
          </div>
        )}

        {/* 浮动设置按钮 */}
        <div className="fixed bottom-6 right-6 z-50">
          <button 
            onClick={toggleTheme}
            title={`切换到 ${theme === 'dark' ? '浅色' : '深色'} 模式`}
            className="w-10 h-10 border border-[var(--cyber-cyan)] bg-[var(--cyber-panel)] text-[var(--cyber-cyan)] flex items-center justify-center shadow-[0_0_15px_rgba(0,243,255,0.2)] hover:scale-110 active:scale-95 transition-all"
          >
            <i className={`fa-solid ${theme === 'dark' ? 'fa-sun' : 'fa-moon'} text-sm`}></i>
          </button>
        </div>
      </main>
    </div>
  );
};

export default App;
