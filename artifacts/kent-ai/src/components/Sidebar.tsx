import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useLocation } from 'wouter';
import { MessageSquare, LayoutDashboard, Settings as SettingsIcon, Image as ImageIcon, Plus, X, Folder, ChevronRight, Hash } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { useListOpenaiConversations, useCreateOpenaiConversation } from '@workspace/api-client-react';

interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
}

export function Sidebar({ isOpen, setIsOpen }: SidebarProps) {
  const [location, setLocation] = useLocation();
  const { data: conversations } = useListOpenaiConversations();
  const createConversation = useCreateOpenaiConversation();

  const handleNewChat = () => {
    createConversation.mutate({ data: { title: 'New Conversation' } }, {
      onSuccess: (data) => {
        setLocation(`/chat?id=${data.id}`);
      }
    });
  };

  const navItems = [
    { href: '/chat', icon: MessageSquare, label: 'Chat' },
    { href: '/image', icon: ImageIcon, label: 'Image Gen' },
    { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { href: '/settings', icon: SettingsIcon, label: 'Settings' },
  ];

  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <motion.div
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 280, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ duration: 0.3, ease: 'easeInOut' }}
          className="border-r border-white/10 bg-zinc-950 flex flex-col shrink-0 overflow-hidden"
        >
          <div className="h-14 flex items-center justify-between px-4 border-b border-white/10 shrink-0">
            <div className="font-bold tracking-widest text-xs text-zinc-400 uppercase">KENT SYSTEM</div>
            <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)} className="text-zinc-400 hover:text-white hover:bg-white/10 w-8 h-8 rounded-full">
              <X className="w-4 h-4" />
            </Button>
          </div>

          <div className="p-4 shrink-0">
            <Button onClick={handleNewChat} className="w-full bg-white text-black hover:bg-zinc-200 justify-start gap-2 h-10 shadow-[0_0_15px_rgba(255,255,255,0.1)]">
              <Plus className="w-4 h-4" />
              New Session
            </Button>
          </div>

          <div className="px-3 pb-2 shrink-0">
            <div className="space-y-1">
              {navItems.map((item) => {
                const isActive = location.startsWith(item.href);
                return (
                  <Link key={item.href} href={item.href} className={cn(
                    "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all duration-200",
                    isActive ? "bg-white/10 text-white font-medium" : "text-zinc-400 hover:text-zinc-200 hover:bg-white/5"
                  )}>
                    <item.icon className="w-4 h-4" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="flex-1 overflow-hidden flex flex-col mt-4">
            <div className="px-6 text-xs font-semibold tracking-wider text-zinc-500 uppercase mb-2">Recent</div>
            <ScrollArea className="flex-1 px-3">
              <div className="space-y-0.5 pb-4">
                {conversations?.map((conv) => (
                  <Link key={conv.id} href={`/chat?id=${conv.id}`} className={cn(
                    "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all duration-200 group cursor-pointer",
                    location === `/chat?id=${conv.id}` ? "bg-white/5 text-white" : "text-zinc-400 hover:text-zinc-200 hover:bg-white/5"
                  )}>
                    <MessageSquare className="w-3.5 h-3.5 shrink-0 opacity-50" />
                    <span className="truncate flex-1">{conv.title || 'Untitled Session'}</span>
                  </Link>
                ))}
                {(!conversations || conversations.length === 0) && (
                  <div className="px-3 py-4 text-xs text-zinc-600 text-center">No recent sessions</div>
                )}
              </div>
            </ScrollArea>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
