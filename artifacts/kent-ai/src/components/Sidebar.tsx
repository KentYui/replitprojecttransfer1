import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useLocation } from 'wouter';
import { MessageSquare, LayoutDashboard, Settings as SettingsIcon, Image as ImageIcon, Plus, X, LogOut, User, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { useListOpenaiConversations, useCreateOpenaiConversation, useDeleteOpenaiConversation } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { getListOpenaiConversationsQueryKey } from '@workspace/api-client-react';
import { useUser, useClerk } from '@clerk/react';

interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
}

export function Sidebar({ isOpen, setIsOpen }: SidebarProps) {
  const [location, setLocation] = useLocation();
  const [search, setSearch] = useState('');
  const { user } = useUser();
  const { signOut } = useClerk();
  const queryClient = useQueryClient();

  const { data: conversations } = useListOpenaiConversations();
  const createConversation = useCreateOpenaiConversation();
  const deleteConversation = useDeleteOpenaiConversation();

  const handleNewChat = () => {
    createConversation.mutate({ data: { title: 'New Session' } }, {
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: getListOpenaiConversationsQueryKey() });
        setLocation(`/chat?id=${data.id}`);
        if (window.innerWidth < 768) setIsOpen(false);
      }
    });
  };

  const handleDelete = (e: React.MouseEvent, id: number) => {
    e.preventDefault();
    e.stopPropagation();
    deleteConversation.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListOpenaiConversationsQueryKey() });
        if (location.includes(`id=${id}`)) setLocation('/chat');
      }
    });
  };

  const filtered = conversations?.filter(c =>
    !search || c.title?.toLowerCase().includes(search.toLowerCase())
  ) ?? [];

  const navItems = [
    { href: '/chat', icon: MessageSquare, label: 'Chat' },
    { href: '/image', icon: ImageIcon, label: 'Image Gen' },
    { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { href: '/settings', icon: SettingsIcon, label: 'Settings' },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="h-14 flex items-center justify-between px-4 border-b border-zinc-100 shrink-0">
        <div className="font-bold tracking-widest text-[11px] text-zinc-400 uppercase">Kent AI</div>
        <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)} className="text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 w-7 h-7 rounded-lg">
          <X className="w-4 h-4" />
        </Button>
      </div>

      {/* New Session button */}
      <div className="p-3 shrink-0">
        <Button
          onClick={handleNewChat}
          disabled={createConversation.isPending}
          className="w-full bg-zinc-900 text-white hover:bg-zinc-700 justify-start gap-2 h-9 text-sm font-medium rounded-lg"
        >
          <Plus className="w-4 h-4" />
          New Session
        </Button>
      </div>

      {/* Nav links */}
      <div className="px-2 pb-2 shrink-0">
        {navItems.map((item) => {
          const isActive = location.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => { if (window.innerWidth < 768) setIsOpen(false); }}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all",
                isActive
                  ? "bg-zinc-100 text-zinc-900 font-medium"
                  : "text-zinc-500 hover:text-zinc-800 hover:bg-zinc-50"
              )}
            >
              <item.icon className="w-4 h-4" />
              {item.label}
            </Link>
          );
        })}
      </div>

      <div className="border-t border-zinc-100 mx-3 mb-2" />

      {/* Search */}
      <div className="px-3 pb-2 shrink-0">
        <div className="flex items-center gap-2 bg-zinc-50 rounded-lg px-3 py-2 border border-zinc-200">
          <Search className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search sessions..."
            className="bg-transparent text-xs text-zinc-700 placeholder-zinc-400 outline-none w-full"
          />
        </div>
      </div>

      {/* Conversations list */}
      <div className="flex-1 min-h-0">
        <div className="px-4 text-[10px] font-semibold tracking-wider text-zinc-400 uppercase mb-1">Recent</div>
        <ScrollArea className="h-full px-2">
          <div className="space-y-0.5 pb-2">
            {filtered.map((conv) => {
              const isActive = location === `/chat?id=${conv.id}`;
              return (
                <Link
                  key={conv.id}
                  href={`/chat?id=${conv.id}`}
                  onClick={() => { if (window.innerWidth < 768) setIsOpen(false); }}
                  className={cn(
                    "flex items-center gap-2 px-2.5 py-2 rounded-lg text-sm transition-all group cursor-pointer",
                    isActive
                      ? "bg-zinc-100 text-zinc-900"
                      : "text-zinc-500 hover:text-zinc-800 hover:bg-zinc-50"
                  )}
                >
                  <MessageSquare className="w-3.5 h-3.5 shrink-0 opacity-50" />
                  <span className="truncate flex-1 text-xs">{conv.title || 'New Session'}</span>
                  <button
                    onClick={(e) => handleDelete(e, conv.id)}
                    className="opacity-0 group-hover:opacity-100 text-zinc-400 hover:text-zinc-700 transition-all p-0.5 rounded"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </Link>
              );
            })}
            {filtered.length === 0 && (
              <div className="px-3 py-6 text-[11px] text-zinc-400 text-center">
                {search ? 'No matching sessions' : 'No sessions yet'}
              </div>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* User profile */}
      <div className="border-t border-zinc-100 p-3 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full bg-zinc-100 border border-zinc-200 flex items-center justify-center overflow-hidden shrink-0">
            {user?.imageUrl ? (
              <img src={user.imageUrl} alt="" className="w-full h-full object-cover" />
            ) : (
              <User className="w-3.5 h-3.5 text-zinc-500" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-medium text-zinc-800 truncate">
              {user?.fullName || user?.primaryEmailAddress?.emailAddress?.split('@')[0] || 'User'}
            </div>
            <div className="text-[10px] text-zinc-400 truncate">
              {user?.primaryEmailAddress?.emailAddress}
            </div>
          </div>
          <button
            onClick={() => signOut({ redirectUrl: '/' })}
            className="text-zinc-400 hover:text-zinc-700 p-1 rounded-lg hover:bg-zinc-100 transition-all"
            title="Sign out"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 260, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeInOut' }}
            className="hidden md:flex border-r border-zinc-200 bg-white flex-col shrink-0 overflow-hidden"
          >
            {sidebarContent}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile sidebar overlay */}
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="md:hidden fixed inset-0 bg-black/20 backdrop-blur-sm z-40"
              onClick={() => setIsOpen(false)}
            />
            <motion.div
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: 0.22, ease: 'easeInOut' }}
              className="md:hidden fixed left-0 top-0 h-full w-72 bg-white border-r border-zinc-200 z-50 flex flex-col"
            >
              {sidebarContent}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
