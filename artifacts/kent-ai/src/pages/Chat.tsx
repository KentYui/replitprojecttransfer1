import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'wouter';
import { Send, Mic, Bot, User, Sparkles, Command } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { useGetOpenaiConversation, useListOpenaiMessages } from '@workspace/api-client-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export default function Chat() {
  const [location] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  const idParam = searchParams.get('id');
  const conversationId = idParam ? parseInt(idParam, 10) : null;

  const { data: conversation } = useGetOpenaiConversation(conversationId!, {
    query: { enabled: !!conversationId }
  });
  const { data: initialMessages } = useListOpenaiMessages(conversationId!, {
    query: { enabled: !!conversationId }
  });

  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<any[]>([]);
  const [streamingContent, setStreamingContent] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialMessages) {
      setMessages(initialMessages.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()));
    }
  }, [initialMessages]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streamingContent]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !conversationId || isStreaming) return;

    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { id: Date.now(), role: 'user', content: userMsg, createdAt: new Date().toISOString() }]);
    
    setIsStreaming(true);
    setStreamingContent('');

    try {
      const response = await fetch(`${import.meta.env.BASE_URL}api/openai/conversations/${conversationId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: userMsg })
      });

      if (!response.ok) throw new Error('Stream failed');

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (reader) {
        let fullContent = '';
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          
          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');
          
          for (const line of lines) {
            if (line.startsWith('data: ') && line !== 'data: [DONE]') {
              try {
                const data = JSON.parse(line.slice(6));
                if (data.content) {
                  fullContent += data.content;
                  setStreamingContent(fullContent);
                }
              } catch (e) {
                // ignore parse errors for partial chunks
              }
            }
          }
        }
        
        setMessages(prev => [...prev, { id: Date.now() + 1, role: 'assistant', content: fullContent, createdAt: new Date().toISOString() }]);
        setStreamingContent('');
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsStreaming(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  if (!conversationId) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center p-6">
        <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mb-6 shadow-[0_0_30px_rgba(255,255,255,0.05)]">
          <Sparkles className="w-10 h-10 text-white" />
        </div>
        <h2 className="text-3xl font-semibold tracking-tight mb-2">Welcome to Kent AI</h2>
        <p className="text-zinc-500 max-w-md">Select a conversation from the sidebar or start a new session to begin.</p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-zinc-950">
      <div className="h-14 border-b border-white/10 flex items-center justify-center px-4 shrink-0 bg-black/40 backdrop-blur-sm absolute top-0 w-full z-10">
        <div className="text-sm font-medium text-zinc-300">{conversation?.title || 'Chat'}</div>
      </div>
      
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto pt-20 pb-32 px-4 md:px-8 scroll-smooth"
      >
        <div className="max-w-3xl mx-auto space-y-8">
          {messages.map((msg, i) => (
            <div key={msg.id} className={cn("flex gap-4", msg.role === 'user' ? "flex-row-reverse" : "")}>
              <div className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-1",
                msg.role === 'user' ? "bg-white text-black" : "bg-zinc-800 text-white border border-white/10"
              )}>
                {msg.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>
              <div className={cn(
                "px-5 py-3.5 rounded-2xl max-w-[85%] text-[15px] leading-relaxed",
                msg.role === 'user' 
                  ? "bg-zinc-900 border border-white/10 text-white rounded-tr-sm" 
                  : "bg-transparent text-zinc-300"
              )}>
                {msg.role === 'assistant' ? (
                  <div className="prose prose-invert prose-p:leading-relaxed prose-pre:bg-zinc-900 prose-pre:border prose-pre:border-white/10 max-w-none">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                  </div>
                ) : (
                  <div className="whitespace-pre-wrap">{msg.content}</div>
                )}
              </div>
            </div>
          ))}
          
          {isStreaming && streamingContent && (
            <div className="flex gap-4">
              <div className="w-8 h-8 rounded-full bg-zinc-800 border border-white/10 text-white flex items-center justify-center shrink-0 mt-1">
                <Bot className="w-4 h-4" />
              </div>
              <div className="px-5 py-3.5 rounded-2xl max-w-[85%] text-[15px] leading-relaxed bg-transparent text-zinc-300">
                <div className="prose prose-invert prose-p:leading-relaxed prose-pre:bg-zinc-900 prose-pre:border prose-pre:border-white/10 max-w-none">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{streamingContent}</ReactMarkdown>
                </div>
                <span className="inline-block w-2 h-4 bg-white ml-1 animate-pulse align-middle" />
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="absolute bottom-0 w-full bg-gradient-to-t from-black via-black/80 to-transparent pt-12 pb-6 px-4 md:px-8 pointer-events-none">
        <div className="max-w-3xl mx-auto relative pointer-events-auto">
          <form onSubmit={handleSubmit} className="relative flex items-end gap-2 bg-zinc-900/80 backdrop-blur-xl border border-white/15 rounded-3xl p-2 shadow-2xl focus-within:ring-1 focus-within:ring-white/30 transition-all">
            <Button type="button" variant="ghost" size="icon" className="shrink-0 h-10 w-10 rounded-full text-zinc-400 hover:text-white hover:bg-white/10 mb-0.5">
              <Mic className="w-5 h-5" />
            </Button>
            <Textarea 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Message Kent AI..."
              className="min-h-[44px] max-h-[200px] border-0 focus-visible:ring-0 resize-none bg-transparent p-3 text-[15px]"
              rows={1}
            />
            <Button 
              type="submit" 
              disabled={!input.trim() || isStreaming}
              size="icon"
              className="shrink-0 h-10 w-10 rounded-full bg-white text-black hover:bg-zinc-200 disabled:opacity-50 disabled:bg-zinc-800 disabled:text-zinc-500 mb-0.5"
            >
              <Send className="w-4 h-4" />
            </Button>
          </form>
          <div className="text-center mt-3 text-xs text-zinc-600 font-medium tracking-wide">
            Kent AI can make mistakes. Consider verifying important information.
          </div>
        </div>
      </div>
    </div>
  );
}
