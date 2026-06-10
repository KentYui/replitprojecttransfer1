import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ImageIcon, Download, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export default function ImageGen() {
  const [prompt, setPrompt] = useState('');
  const [size, setSize] = useState('1024x1024');
  const [isGenerating, setIsGenerating] = useState(false);
  const [images, setImages] = useState<string[]>([]);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);

    try {
      const response = await fetch(`${import.meta.env.BASE_URL}api/openai/generate-image`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, size })
      });

      if (!response.ok) throw new Error('Generation failed');

      const data = await response.json();
      if (data.b64_json) {
        setImages(prev => [`data:image/png;base64,${data.b64_json}`, ...prev]);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="h-full flex flex-col items-center pt-16 px-4 md:px-8 pb-8 bg-zinc-950 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-4xl space-y-8"
      >
        <div className="text-center space-y-2">
          <div className="w-16 h-16 bg-white/5 rounded-2xl mx-auto flex items-center justify-center mb-6 shadow-2xl border border-white/10">
            <ImageIcon className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight">Image Studio</h1>
          <p className="text-zinc-400">Generate breathtaking visuals from text.</p>
        </div>

        <div className="bg-zinc-900/50 backdrop-blur border border-white/10 rounded-3xl p-4 shadow-2xl space-y-4">
          <Textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe the image you want to see..."
            className="min-h-[100px] bg-transparent border-0 focus-visible:ring-0 text-lg resize-none placeholder:text-zinc-600"
          />
          <div className="flex items-center justify-between pt-2 border-t border-white/5">
            <div className="flex items-center gap-4">
              <Select value={size} onValueChange={setSize}>
                <SelectTrigger className="w-[140px] bg-zinc-950 border-white/10 h-10 rounded-xl">
                  <SelectValue placeholder="Size" />
                </SelectTrigger>
                <SelectContent className="bg-zinc-950 border-white/10 text-white">
                  <SelectItem value="1024x1024">Square (1:1)</SelectItem>
                  <SelectItem value="1792x1024">Landscape</SelectItem>
                  <SelectItem value="1024x1792">Portrait</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button
              onClick={handleGenerate}
              disabled={!prompt.trim() || isGenerating}
              className="bg-white text-black hover:bg-zinc-200 h-10 px-6 rounded-xl font-semibold shadow-[0_0_20px_rgba(255,255,255,0.1)] transition-all"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Generating
                </>
              ) : (
                'Generate'
              )}
            </Button>
          </div>
        </div>

        {images.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-8">
            {images.map((src, i) => (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                key={i}
                className="group relative aspect-square rounded-2xl overflow-hidden bg-zinc-900 border border-white/10"
              >
                <img src={src} alt={`Generated ${i}`} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <a href={src} download={`kent-ai-img-${i}.png`}>
                    <Button variant="secondary" size="icon" className="rounded-full w-12 h-12 bg-white text-black hover:bg-zinc-200">
                      <Download className="w-5 h-5" />
                    </Button>
                  </a>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}
