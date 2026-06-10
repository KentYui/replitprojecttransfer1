import React from 'react';
import { motion } from 'framer-motion';
import { useGetDashboardStats } from '@workspace/api-client-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MessageSquare, LayoutTemplate, Activity, Zap } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

export default function Dashboard() {
  const { data: stats, isLoading } = useGetDashboardStats({
    query: {
      queryKey: ['dashboardStats']
    }
  });

  return (
    <div className="p-8 h-full overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-5xl mx-auto space-y-8"
      >
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-zinc-400 mt-1">Platform metrics and system status.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Total Conversations"
            value={stats?.totalConversations}
            icon={MessageSquare}
            isLoading={isLoading}
          />
          <StatCard
            title="Total Messages"
            value={stats?.totalMessages}
            icon={Activity}
            isLoading={isLoading}
          />
          <StatCard
            title="Messages this Week"
            value={stats?.messagesThisWeek}
            icon={Zap}
            isLoading={isLoading}
          />
          <StatCard
            title="Folders"
            value={stats?.totalFolders}
            icon={LayoutTemplate}
            isLoading={isLoading}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Card className="bg-zinc-950/50 border-white/10 shadow-2xl">
            <CardHeader>
              <CardTitle className="text-lg">System Insights</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between items-center py-2 border-b border-white/5">
                  <span className="text-zinc-400">Most Used Model</span>
                  <span className="font-medium text-white bg-white/10 px-2 py-1 rounded text-sm">
                    {isLoading ? <Skeleton className="w-16 h-4" /> : (stats?.mostUsedModel || 'gpt-4o')}
                  </span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-white/5">
                  <span className="text-zinc-400">Preferred Mode</span>
                  <span className="font-medium text-white bg-white/10 px-2 py-1 rounded text-sm">
                    {isLoading ? <Skeleton className="w-16 h-4" /> : (stats?.mostUsedMode || 'Default')}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </motion.div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, isLoading }: any) {
  return (
    <Card className="bg-zinc-950/50 border-white/10 shadow-xl overflow-hidden relative group">
      <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
      <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
        <CardTitle className="text-sm font-medium text-zinc-400">{title}</CardTitle>
        <Icon className="w-4 h-4 text-zinc-500" />
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-8 w-16" />
        ) : (
          <div className="text-3xl font-bold tracking-tight text-white">{value || 0}</div>
        )}
      </CardContent>
    </Card>
  );
}
