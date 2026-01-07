
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ChatSession, Message, Role, GeminiModel } from '../types';
import { geminiService } from '../services/geminiService';
import { v4 as uuidv4 } from 'uuid';

interface ChatContainerProps {
  session: ChatSession;
  onUpdateMessages: (messages: Message[]) => void;
  isCompact?: boolean;
  theme: 'dark' | 'light';
}

export const ChatContainer: React.FC<ChatContainerProps> = ({ session, onUpdateMessages, isCompact, theme }) => {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [useSearch, setUseSearch] = useState(false);
  const [useImage, setUseImage] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = useCallback(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [session.messages, isLoading, scrollToBottom]);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: uuidv4(),
      role: Role.USER,
      content: input,
      timestamp: Date.now()
    };

    const updatedMessages = [...session.messages, userMessage];
    onUpdateMessages(updatedMessages);
    const currentInput = input;
    setInput('');
    setIsLoading(true);

    try {
      const assistantMessageId = uuidv4();
      
      if (useImage) {
        const imageUrl = await geminiService.generateImage(currentInput);
        onUpdateMessages([
          ...updatedMessages,
          {
            id: assistantMessageId,
            role: Role.MODEL,
            content: "已根据您的指令生成图像。",
            imageUrl,
            timestamp: Date.now()
          }
        ]);
      } else {
        let assistantContent = '';
        let groundingUrls: { uri: string; title: string }[] = [];
        
        const stream = geminiService.streamChat(
          session.model,
          currentInput,
          useSearch
        );

        for await (const chunk of stream) {
          assistantContent += chunk.text || '';
          if (chunk.grounding) {
            groundingUrls = [...groundingUrls, ...chunk.grounding];
          }
          onUpdateMessages([
            ...updatedMessages,
            {
              id: assistantMessageId,
              role: Role.MODEL,
              content: assistantContent,
              groundingUrls: groundingUrls.length > 0 ? Array.from(new Set(groundingUrls.map(a => JSON.stringify(a)))).map(a => JSON.parse(a)) : undefined,
              timestamp: Date.now()
            }
          ]);
        }
      }
    } catch (error) {
      console.error("聊天错误:", error);
      onUpdateMessages([
        ...updatedMessages,
        {
          id: uuidv4(),
          role: Role.MODEL,
          content: "错误_连接失败: 链路中断或 API 限制。请检查网络连接。",
          timestamp: Date.now()
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="flex flex-col flex-1 h-full relative overflow-hidden transition-all duration-400">
      {/* 消息列表 */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-4 md:px-0 scroll-smooth pb-40"
      >
        <div className="max-w-3xl mx-auto pt-12 space-y-12">
          {session.messages.map((msg, idx) => (
            <div key={msg.id} className="group flex gap-6 animate-in slide-in-from-bottom-2 duration-500 fill-mode-both" style={{ animationDelay: `${idx * 50}ms` }}>
              <div className={`w-10 h-10 flex-shrink-0 flex items-center justify-center border ${msg.role === Role.USER ? 'border-[var(--cyber-magenta)]/50 bg-[var(--cyber-magenta)]/5' : 'border-[var(--cyber-cyan)]/50 bg-[var(--cyber-cyan)]/5'} mt-1 transition-all`}>
                {msg.role === Role.USER ? (
                  <i className="fa-solid fa-terminal text-[12px] text-[var(--cyber-magenta)]"></i>
                ) : (
                  <i className="fa-solid fa-microchip text-[12px] text-[var(--cyber-cyan)] animate-pulse"></i>
                )}
              </div>
              <div className="flex-1 min-w-0 space-y-3">
                <div className="flex items-center gap-3">
                   <p className={`text-[10px] font-bold uppercase tracking-[0.2em] ${msg.role === Role.USER ? 'text-[var(--cyber-magenta)]' : 'text-[var(--cyber-cyan)]'}`}>
                    {msg.role === Role.USER ? '用户输入_Input' : 'Gemini输出_Output'}
                  </p>
                  <span className="h-[1px] flex-1 bg-[var(--cyber-border)]"></span>
                </div>
                <div className={`text-[14px] leading-relaxed font-mono ${msg.role === Role.USER ? 'text-[var(--cyber-text-dim)]' : 'text-[var(--cyber-text)] neon-text-cyan'}`}>
                  {msg.content}
                </div>
                {msg.imageUrl && (
                  <div className="mt-4 cyber-border p-1 bg-black/40 overflow-hidden">
                    <img src={msg.imageUrl} alt="生成的图像" className="w-full h-auto object-cover" />
                  </div>
                )}
                {msg.groundingUrls && msg.groundingUrls.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-[var(--cyber-cyan)]/10">
                    <p className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest mb-2">来源节点_Sources:</p>
                    <div className="flex flex-wrap gap-2">
                      {msg.groundingUrls.map((url, i) => (
                        <a key={i} href={url.uri} target="_blank" rel="noreferrer" className="text-[10px] font-mono text-[var(--cyber-cyan)] hover:text-[var(--cyber-magenta)] border border-[var(--cyber-cyan)]/20 px-2 py-1 bg-[var(--cyber-cyan)]/5 transition-all">
                          [{i+1}] {url.title || url.uri}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
          
          {isLoading && !session.messages.some(m => m.role === Role.MODEL && m.timestamp >= session.messages[session.messages.length-1].timestamp) && (
            <div className="flex gap-6 animate-pulse">
              <div className="w-10 h-10 border border-[var(--cyber-cyan)]/20 bg-black flex items-center justify-center transition-all">
                <i className="fa-solid fa-spinner fa-spin text-[10px] text-[var(--cyber-cyan)]"></i>
              </div>
              <div className="flex-1 pt-4">
                <div className="h-0.5 w-24 bg-[var(--cyber-cyan)]/30"></div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 赛博朋克输入区 */}
      <div className="absolute bottom-0 left-0 right-0 z-40 px-4 md:px-0 flex justify-center pb-8 pt-20 bg-gradient-to-t from-[var(--cyber-bg)] via-[var(--cyber-bg)]/90 to-transparent transition-all duration-400">
        <div className="w-full max-w-3xl">
          <div className="cyber-border bg-[var(--cyber-panel)]/95 backdrop-blur-xl">
            <form onSubmit={handleSubmit} className="relative flex flex-col">
              <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-[var(--cyber-cyan)] to-transparent opacity-50"></div>
              
              <div className="flex items-center px-4 pt-2 gap-4">
                <span className="text-[9px] font-bold text-[var(--cyber-cyan)]/40 tracking-[0.2em]">流式链路_UPLINK</span>
                <div className="flex items-center gap-3">
                  <button 
                    type="button" 
                    onClick={() => { setUseSearch(!useSearch); setUseImage(false); }}
                    className={`flex items-center gap-1.5 px-2 py-0.5 border text-[9px] font-bold tracking-widest uppercase transition-all ${useSearch ? 'border-[var(--cyber-cyan)] text-[var(--cyber-cyan)] shadow-[0_0_10px_rgba(0,243,255,0.3)] bg-[var(--cyber-cyan)]/10' : 'border-zinc-800 text-zinc-600'}`}
                  >
                    <i className="fa-solid fa-globe"></i> 联网搜索
                  </button>
                  <button 
                    type="button" 
                    onClick={() => { setUseImage(!useImage); setUseSearch(false); }}
                    className={`flex items-center gap-1.5 px-2 py-0.5 border text-[9px] font-bold tracking-widest uppercase transition-all ${useImage ? 'border-[var(--cyber-magenta)] text-[var(--cyber-magenta)] shadow-[0_0_10px_rgba(255,0,255,0.3)] bg-[var(--cyber-magenta)]/10' : 'border-zinc-800 text-zinc-600'}`}
                  >
                    <i className="fa-solid fa-wand-magic-sparkles"></i> 图片生成
                  </button>
                </div>
              </div>

              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={useImage ? "描述您想要生成的图像..." : "在此输入数据指令..."}
                className="w-full bg-transparent px-6 py-4 text-sm font-mono text-[var(--cyber-text)] placeholder-[var(--cyber-text-dim)] resize-none max-h-48 min-h-[70px] outline-none"
                rows={1}
              />

              <div className="flex items-center justify-between px-6 pb-4 pt-2 border-t border-[var(--cyber-cyan)]/10">
                <div className="flex items-center gap-6">
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] font-bold text-[var(--cyber-text-dim)] uppercase tracking-widest">协议_Protocol</span>
                    <select 
                      value={session.model}
                      onChange={() => {}}
                      className="bg-transparent text-[10px] font-bold text-[var(--cyber-cyan)] hover:text-[var(--cyber-magenta)] outline-none cursor-pointer uppercase transition-all"
                    >
                      <option value={GeminiModel.FLASH}>Flash_3.0</option>
                      <option value={GeminiModel.PRO}>Pro_3.0</option>
                    </select>
                  </div>
                </div>
                
                <button 
                  type="submit"
                  disabled={!input.trim() || isLoading}
                  className={`relative flex items-center justify-center px-6 py-2 transition-all overflow-hidden ${
                    input.trim() && !isLoading 
                    ? `text-[var(--cyber-bg)] ${useImage ? 'bg-[var(--cyber-magenta)] shadow-[0_0_20px_rgba(255,0,255,0.4)]' : 'bg-[var(--cyber-cyan)] shadow-[0_0_20px_rgba(0,243,255,0.4)]'} font-bold tracking-[0.2em]` 
                    : 'text-[var(--cyber-cyan)]/20 bg-zinc-900 cursor-not-allowed'
                  }`}
                >
                  <span className="text-[10px] relative z-10">{isLoading ? '处理中...' : (useImage ? '生成图像' : '执行指令')}</span>
                </button>
              </div>
            </form>
          </div>
          <div className="mt-4 flex justify-between items-center px-2">
            <div className="flex gap-4">
              <span className="text-[8px] uppercase tracking-[0.3em] font-bold text-[var(--cyber-text-dim)]">标识: {session.id.slice(0,8)}</span>
              <span className="text-[8px] uppercase tracking-[0.3em] font-bold text-[var(--cyber-text-dim)]">加密链路: AES-256</span>
            </div>
            <span className="text-[8px] uppercase tracking-[0.3em] font-bold text-[var(--cyber-magenta)]/60 animate-pulse">系统运行正常</span>
          </div>
        </div>
      </div>
    </div>
  );
};
