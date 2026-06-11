import React, { useState } from 'react';
import { Sidebar } from './Sidebar';
import { Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <div className="flex h-[100dvh] bg-white text-zinc-900 overflow-hidden">
      <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
      <div className="flex-1 flex flex-col min-w-0 relative">
        <header className="h-14 border-b border-zinc-200 flex items-center px-3 md:px-4 shrink-0 bg-white z-10">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSidebarOpen(v => !v)}
            className="mr-2 text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 w-8 h-8 rounded-lg shrink-0"
          >
            <Menu className="w-4 h-4" />
          </Button>
          <div className="font-bold tracking-[0.15em] text-[11px] text-zinc-400 uppercase">KENT AI</div>
        </header>
        <main className="flex-1 overflow-hidden relative bg-white">
          {children}
        </main>
      </div>
    </div>
  );
}
