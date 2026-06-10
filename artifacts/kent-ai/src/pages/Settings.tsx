import React from 'react';
import { motion } from 'framer-motion';
import { useGetSettings, useUpdateSettings } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { Loader2 } from 'lucide-react';

export default function Settings() {
  const { toast } = useToast();
  const { data: settings, isLoading } = useGetSettings({ query: { queryKey: ['settings'] } });
  const updateSettings = useUpdateSettings();

  const [formData, setFormData] = React.useState({
    defaultModel: 'gpt-4o',
    defaultMode: 'Default',
    customInstructions: '',
  });

  React.useEffect(() => {
    if (settings) {
      setFormData({
        defaultModel: settings.defaultModel || 'gpt-4o',
        defaultMode: settings.defaultMode || 'Default',
        customInstructions: settings.customInstructions || '',
      });
    }
  }, [settings]);

  const handleSave = () => {
    updateSettings.mutate({
      data: formData
    }, {
      onSuccess: () => {
        toast({ title: 'Settings saved', description: 'Your preferences have been updated.' });
      }
    });
  };

  return (
    <div className="p-8 h-full overflow-y-auto bg-zinc-950">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-2xl mx-auto space-y-8"
      >
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Preferences</h1>
          <p className="text-zinc-400 mt-1">Configure behavior and default parameters.</p>
        </div>

        {isLoading ? (
          <div className="space-y-6">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        ) : (
          <div className="space-y-8 bg-zinc-900/50 backdrop-blur border border-white/10 p-8 rounded-3xl shadow-xl">
            <div className="space-y-3">
              <Label className="text-zinc-300">Default Model</Label>
              <Select value={formData.defaultModel} onValueChange={(v) => setFormData(prev => ({ ...prev, defaultModel: v }))}>
                <SelectTrigger className="w-full bg-zinc-950 border-white/10">
                  <SelectValue placeholder="Select model" />
                </SelectTrigger>
                <SelectContent className="bg-zinc-950 border-white/10">
                  <SelectItem value="gpt-4o">GPT-4o</SelectItem>
                  <SelectItem value="gpt-4o-mini">GPT-4o Mini</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-3">
              <Label className="text-zinc-300">Default Mode</Label>
              <Select value={formData.defaultMode} onValueChange={(v) => setFormData(prev => ({ ...prev, defaultMode: v }))}>
                <SelectTrigger className="w-full bg-zinc-950 border-white/10">
                  <SelectValue placeholder="Select mode" />
                </SelectTrigger>
                <SelectContent className="bg-zinc-950 border-white/10">
                  <SelectItem value="Default">Default</SelectItem>
                  <SelectItem value="Reasoning">Reasoning</SelectItem>
                  <SelectItem value="Coding">Coding</SelectItem>
                  <SelectItem value="Creative">Creative</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-3">
              <Label className="text-zinc-300">Custom System Instructions</Label>
              <Textarea 
                value={formData.customInstructions}
                onChange={(e) => setFormData(prev => ({ ...prev, customInstructions: e.target.value }))}
                placeholder="How should Kent AI behave?"
                className="min-h-[150px] bg-zinc-950 border-white/10 resize-none"
              />
            </div>

            <div className="pt-4 border-t border-white/5 flex justify-end">
              <Button 
                onClick={handleSave} 
                disabled={updateSettings.isPending}
                className="bg-white text-black hover:bg-zinc-200 px-8 rounded-full"
              >
                {updateSettings.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Save Changes
              </Button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
