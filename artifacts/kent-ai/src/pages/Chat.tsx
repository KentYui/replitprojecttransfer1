import React, { useState, useEffect, useRef } from 'react';
import { Send, Mic, Bot, User, Sparkles, ChevronDown, RotateCcw, Hash, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { useGetOpenaiConversation } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { getListOpenaiConversationsQueryKey, getGetOpenaiConversationQueryKey } from '@workspace/api-client-react';
import { useLocation } from 'wouter';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export const KENT_MODELS = [
  { id: 'gpt-4o',        label: 'Kent Apex',   description: 'Most powerful, best for complex tasks' },
  { id: 'gpt-4o-mini',   label: 'Kent Swift',  description: 'Fast and efficient for everyday tasks' },
  { id: 'o1-mini',       label: 'Kent Reason', description: 'Deep reasoning for hard problems' },
  { id: 'gpt-3.5-turbo', label: 'Kent Flash',  description: 'Ultra-fast, great for quick answers' },
] as const;

export const KENT_MODES = [
  { id: 'default',   label: 'Default' },
  { id: 'research',  label: 'Research' },
  { id: 'reasoning', label: 'Reasoning' },
  { id: 'coding',    label: 'Coding' },
  { id: 'study',     label: 'Study' },
  { id: 'creative',  label: 'Creative' },
  { id: 'business',  label: 'Business' },
] as const;

const QUESTION_TYPES = [
  { id: 'explain',    label: 'Explain',    template: 'Explain this in simple terms: ' },
  { id: 'summarize',  label: 'Summarize',  template: 'Summarize the following: ' },
  { id: 'debug',      label: 'Debug',      template: 'Find and fix the bug in this code:\n\n' },
  { id: 'brainstorm', label: 'Brainstorm', template: 'Brainstorm ideas for: ' },
  { id: 'compare',    label: 'Compare',    template: 'Compare and contrast: ' },
  { id: 'translate',  label: 'Translate',  template: 'Translate the following to English: ' },
  { id: 'write',      label: 'Write',      template: 'Write a ' },
  { id: 'analyze',    label: 'Analyze',    template: 'Analyze the following and give insights: ' },
];

export default function Chat() {
  const [, setLocation] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  const idParam = searchParams.get('id');
  const conversationId = idParam ? parseInt(idParam, 10) : null;

  const queryClient = useQueryClient();
  const { data: conversation } = useGetOpenaiConversation(conversationId!, {
    query: { enabled: !!conversationId }
  });

  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<any[]>([]);
  const [streamingContent, setStreamingContent] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [selectedModel, setSelectedModel] = useState('gpt-4o');
  const [selectedMode, setSelectedMode] = useState('default');
  const [showModelMenu, setShowModelMenu] = useState(false);
  const [showQTypes, setShowQTypes] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const isFirstMessage = useRef(true);
  const skipResetRef = useRef(false);

  useEffect(() => {
    if (skipResetRef.current) {
      skipResetRef.current = false;
      return;
    }
    setMessages([]);
    setStreamingContent('');
    isFirstMessage.current = true;
    if (conversationId) {
      fetch(`${import.meta.env.BASE_URL}api/openai/conversations/${conversationId}/messages`)
        .then(r => r.json())
        .then(msgs => {
          if (Array.isArray(msgs)) {
            setMessages(msgs.sort((a: any, b: any) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()));
            isFirstMessage.current = msgs.length === 0;
          }
        })
        .catch(() => {});
    }
  }, [conversationId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streamingContent]);

  const applyQuestionType = (template: string) => {
    setInput(template);
    setShowQTypes(false);
    setTimeout(() => {
      textareaRef.current?.focus();
      const len = template.length;
      textareaRef.current?.setSelectionRange(len, len);
    }, 0);
  };

  const sendMessageToConversation = async (convId: number, userMsg: string) => {
    setIsStreaming(true);
    setStreamingContent('');

    try {
      const response = await fetch(
        `${import.meta.env.BASE_URL}api/openai/conversations/${convId}/messages`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: userMsg, model: selectedModel, mode: selectedMode })
        }
      );

      if (!response.ok || !response.body) {
        throw new Error(`Request failed: ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullContent = '';
      let errorMessage = '';
      let buf = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const lines = buf.split('\n');
        buf = lines.pop() ?? '';
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.content) {
                fullContent += data.content;
                setStreamingContent(fullContent);
              }
              if (data.error) {
                errorMessage = data.error;
              }
              if (data.done) {
                if (isFirstMessage.current) {
                  isFirstMessage.current = false;
                  setTimeout(() => {
                    queryClient.invalidateQueries({ queryKey: getListOpenaiConversationsQueryKey() });
                    queryClient.invalidateQueries({ queryKey: getGetOpenaiConversationQueryKey(convId) });
                  }, 500);
                }
              }
            } catch {}
          }
        }
      }

      if (errorMessage) {
        setMessages(prev => [...prev, {
          id: Date.now() + 1,
          role: 'assistant',
          content: errorMessage,
          isError: true,
          createdAt: new Date().toISOString()
        }]);
      } else {
        setMessages(prev => [...prev, {
          id: Date.now() + 1,
          role: 'assistant',
          content: fullContent || '(empty response)',
          createdAt: new Date().toISOString()
        }]);
      }
      setStreamingContent('');
    } catch (error: any) {
      const msg = error?.message?.includes('quota')
        ? 'API quota exceeded. Please add credits to your OpenAI account.'
        : 'Something went wrong. Please try again.';
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        role: 'assistant',
        content: msg,
        isError: true,
        createdAt: new Date().toISOString()
      }]);
    } finally {
      setIsStreaming(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isStreaming) return;

    const userMsg = input.trim();
    setInput('');

    setMessages(prev => [...prev, {
      id: Date.now(),
      role: 'user',
      content: userMsg,
      createdAt: new Date().toISOString()
    }]);

    let activeConvId = conversationId;

    if (!activeConvId) {
      try {
        const r = await fetch(`${import.meta.env.BASE_URL}api/openai/conversations`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: 'New Session' })
        });
        const conv = await r.json();
        activeConvId = conv.id;
        skipResetRef.current = true;
        isFirstMessage.current = true;
        setLocation(`/chat?id=${activeConvId}`);
        queryClient.invalidateQueries({ queryKey: getListOpenaiConversationsQueryKey() });
      } catch {
        setMessages(prev => [...prev, {
          id: Date.now() + 1,
          role: 'assistant',
          content: 'Failed to create a new session. Please try again.',
          isError: true,
          createdAt: new Date().toISOString()
        }]);
        return;
      }
    }

    await sendMessageToConversation(activeConvId, userMsg);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e as any);
    }
  };

  const currentModelLabel = KENT_MODELS.find(m => m.id === selectedModel)?.label ?? 'Kent Apex';
  const showWelcome = !conversationId && messages.length === 0 && !isStreaming;

  return (
    <div className="h-full flex flex-col bg-white relative" onClick={() => { setShowModelMenu(false); setShowQTypes(false); }}>
      {/* Top bar */}
      <div className="h-12 border-b border-zinc-100 flex items-center justify-between px-3 md:px-6 shrink-0 bg-white z-10">
        <div className="text-sm font-medium text-zinc-700 truncate max-w-[160px] md:max-w-xs">
          {conversation?.title || (conversationId ? 'New Session' : 'Kent AI')}
        </div>
        <div className="flex items-center gap-2">
          {/* Mode pills — desktop */}
          <div className="hidden md:flex gap-1">
            {KENT_MODES.map(mode => (
              <button
                key={mode.id}
                onClick={e => { e.stopPropagation(); setSelectedMode(mode.id); }}
                className={cn(
                  "text-xs px-2.5 py-1 rounded-full transition-all",
                  selectedMode === mode.id
                    ? "bg-zinc-900 text-white font-semibold"
                    : "text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100"
                )}
              >
                {mode.label}
              </button>
            ))}
          </div>

          {/* Model selector */}
          <div className="relative" onClick={e => e.stopPropagation()}>
            <button
              onClick={() => setShowModelMenu(v => !v)}
              className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 transition-all"
            >
              {currentModelLabel}
              <ChevronDown className="w-3 h-3" />
            </button>
            {showModelMenu && (
              <div className="absolute right-0 top-9 bg-white border border-zinc-200 rounded-xl shadow-lg w-60 z-50 overflow-hidden">
                {KENT_MODELS.map(model => (
                  <button
                    key={model.id}
                    onClick={() => { setSelectedModel(model.id); setShowModelMenu(false); }}
                    className={cn(
                      "w-full text-left px-4 py-3 hover:bg-zinc-50 transition-colors",
                      selectedModel === model.id ? "bg-zinc-50" : ""
                    )}
                  >
                    <div className="text-sm font-medium text-zinc-900">{model.label}</div>
                    <div className="text-xs text-zinc-400 mt-0.5">{model.description}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile mode pills */}
      <div className="flex md:hidden gap-1 px-3 py-2 border-b border-zinc-100 overflow-x-auto scrollbar-none shrink-0">
        {KENT_MODES.map(mode => (
          <button
            key={mode.id}
            onClick={() => setSelectedMode(mode.id)}
            className={cn(
              "text-xs px-2.5 py-1 rounded-full whitespace-nowrap transition-all flex-shrink-0",
              selectedMode === mode.id
                ? "bg-zinc-900 text-white font-semibold"
                : "text-zinc-400 hover:text-zinc-700 bg-zinc-100"
            )}
          >
            {mode.label}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 md:px-6 py-6">
        <div className="max-w-3xl mx-auto space-y-6">

          {/* Welcome state — shown before first message */}
          {showWelcome && (
            <div className="flex flex-col items-center justify-center text-center py-16 px-4">
              <div className="w-14 h-14 bg-zinc-100 rounded-2xl flex items-center justify-center mb-5 border border-zinc-200">
                <Sparkles className="w-7 h-7 text-zinc-600" />
              </div>
              <h2 className="text-xl font-semibold text-zinc-900 mb-2">What can I help you with?</h2>
              <p className="text-sm text-zinc-400 max-w-xs mb-6">
                Ask anything — just type below and Kent AI will answer instantly.
              </p>
              <div className="flex flex-wrap gap-2 justify-center max-w-sm">
                {['Explain a concept', 'Write some code', 'Summarize an article', 'Brainstorm ideas'].map(s => (
                  <button
                    key={s}
                    onClick={() => { setInput(s + ': '); setTimeout(() => textareaRef.current?.focus(), 0); }}
                    className="text-xs px-3 py-2 rounded-full border border-zinc-200 text-zinc-500 hover:bg-zinc-50 hover:text-zinc-700 hover:border-zinc-300 transition-all"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div key={msg.id} className={cn("flex gap-3", msg.role === 'user' ? "flex-row-reverse" : "")}>
              <div className={cn(
                "w-7 h-7 md:w-8 md:h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 border",
                msg.role === 'user'
                  ? "bg-zinc-900 text-white border-zinc-900"
                  : msg.isError
                    ? "bg-red-50 text-red-500 border-red-200"
                    : "bg-white text-zinc-600 border-zinc-200"
              )}>
                {msg.role === 'user'
                  ? <User className="w-3.5 h-3.5 md:w-4 md:h-4" />
                  : msg.isError
                    ? <AlertCircle className="w-3.5 h-3.5 md:w-4 md:h-4" />
                    : <Bot className="w-3.5 h-3.5 md:w-4 md:h-4" />}
              </div>
              <div className={cn(
                "px-4 py-3 rounded-2xl max-w-[85%] text-[14px] md:text-[15px] leading-relaxed",
                msg.role === 'user'
                  ? "bg-zinc-900 text-white rounded-tr-sm"
                  : msg.isError
                    ? "bg-red-50 border border-red-200 text-red-700 rounded-tl-sm"
                    : "bg-zinc-50 border border-zinc-100 text-zinc-800 rounded-tl-sm"
              )}>
                {msg.role === 'assistant' && !msg.isError ? (
                  <div className="prose prose-zinc prose-sm md:prose-base prose-p:leading-relaxed prose-pre:bg-zinc-100 prose-pre:border prose-pre:border-zinc-200 max-w-none prose-headings:text-zinc-900 prose-a:text-zinc-700 prose-strong:text-zinc-900 prose-code:text-zinc-800 prose-code:bg-zinc-100 prose-code:px-1 prose-code:rounded">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                  </div>
                ) : (
                  <div className="whitespace-pre-wrap">{msg.content}</div>
                )}
              </div>
            </div>
          ))}

          {isStreaming && (
            <div className="flex gap-3">
              <div className="w-7 h-7 md:w-8 md:h-8 rounded-full bg-white border border-zinc-200 text-zinc-600 flex items-center justify-center shrink-0 mt-0.5">
                <Bot className="w-3.5 h-3.5 md:w-4 md:h-4" />
              </div>
              <div className="px-4 py-3 rounded-2xl rounded-tl-sm max-w-[85%] text-[14px] md:text-[15px] leading-relaxed bg-zinc-50 border border-zinc-100 text-zinc-800">
                {streamingContent ? (
                  <div className="prose prose-zinc prose-sm md:prose-base prose-p:leading-relaxed prose-pre:bg-zinc-100 prose-pre:border prose-pre:border-zinc-200 max-w-none prose-code:text-zinc-800 prose-code:bg-zinc-100 prose-code:px-1 prose-code:rounded">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{streamingContent}</ReactMarkdown>
                  </div>
                ) : (
                  <div className="flex gap-1 mt-1">
                    <span className="w-1.5 h-1.5 bg-zinc-300 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-1.5 h-1.5 bg-zinc-300 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-1.5 h-1.5 bg-zinc-300 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                )}
                {streamingContent && (
                  <span className="inline-block w-0.5 h-4 bg-zinc-400 ml-0.5 animate-pulse align-middle rounded-full" />
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Input area */}
      <div className="shrink-0 bg-white border-t border-zinc-100 px-3 md:px-6 py-3">
        <div className="max-w-3xl mx-auto">

          {/* Question type picker popup */}
          {showQTypes && (
            <div
              className="mb-2 p-2 bg-white border border-zinc-200 rounded-xl shadow-lg grid grid-cols-4 gap-1"
              onClick={e => e.stopPropagation()}
            >
              {QUESTION_TYPES.map(qt => (
                <button
                  key={qt.id}
                  onClick={() => applyQuestionType(qt.template)}
                  className="text-xs px-2 py-2 rounded-lg text-zinc-600 hover:bg-zinc-900 hover:text-white transition-all text-center font-medium border border-transparent hover:border-zinc-900"
                >
                  {qt.label}
                </button>
              ))}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="relative flex items-end gap-2 bg-white border border-zinc-200 rounded-2xl p-2 shadow-sm focus-within:border-zinc-400 focus-within:shadow-md transition-all"
            onClick={e => e.stopPropagation()}
          >
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setShowQTypes(v => !v)}
              title="Question type"
              className={cn(
                "shrink-0 h-9 w-9 rounded-xl mb-0.5 transition-all",
                showQTypes
                  ? "bg-zinc-900 text-white"
                  : "text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100"
              )}
            >
              <Hash className="w-4 h-4" />
            </Button>

            <Textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Message Kent AI..."
              className="min-h-[40px] max-h-[160px] border-0 focus-visible:ring-0 resize-none bg-transparent py-2.5 px-1 text-[14px] md:text-[15px] text-zinc-900 placeholder-zinc-400"
              rows={1}
            />

            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="shrink-0 h-9 w-9 rounded-xl text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 mb-0.5"
            >
              <Mic className="w-4 h-4" />
            </Button>

            <Button
              type="submit"
              disabled={!input.trim() || isStreaming}
              size="icon"
              className="shrink-0 h-9 w-9 rounded-xl bg-zinc-900 text-white hover:bg-zinc-700 disabled:opacity-30 disabled:bg-zinc-200 disabled:text-zinc-400 mb-0.5 transition-all"
            >
              {isStreaming ? <RotateCcw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </Button>
          </form>

          <div className="text-center mt-2 text-[10px] text-zinc-400 tracking-wide">
            Kent AI can make mistakes. Verify important information.
          </div>
        </div>
      </div>
    </div>
  );
}
