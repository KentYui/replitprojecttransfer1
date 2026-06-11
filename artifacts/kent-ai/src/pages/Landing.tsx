import React from 'react';
import { motion } from 'framer-motion';
import { Link, useLocation } from 'wouter';
import { Button } from '@/components/ui/button';

export default function Landing() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-[100dvh] bg-black text-white selection:bg-white selection:text-black">
      <header className="fixed top-0 w-full z-40 bg-black/50 backdrop-blur-xl border-b border-white/10 transition-all duration-300">
        <div className="container mx-auto px-6 h-16 flex items-center justify-between">
          <div className="font-bold text-xl tracking-tight">KENT AI</div>
          <div className="flex items-center gap-4">
            <Link href="/sign-in" className="text-sm font-medium text-zinc-400 hover:text-white transition-colors">Sign In</Link>
            <Button onClick={() => setLocation('/sign-up')} className="rounded-full px-6 font-semibold bg-white text-black hover:bg-zinc-200">
              Get Started
            </Button>
          </div>
        </div>
      </header>

      <main>
        <section className="relative pt-32 pb-20 md:pt-48 md:pb-32 overflow-hidden flex flex-col items-center justify-center min-h-[90vh]">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-zinc-800/40 via-black to-black -z-10" />
          
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: 'easeOut' }}
            className="container mx-auto px-6 text-center max-w-4xl"
          >
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold tracking-tighter leading-tight mb-8">
              Intelligence,<br />
              <span className="text-zinc-500">Refined.</span>
            </h1>
            <p className="text-xl md:text-2xl text-zinc-400 font-light mb-12 max-w-2xl mx-auto leading-relaxed">
              Experience the next generation of artificial intelligence. Designed with precision, built for power.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button size="lg" onClick={() => setLocation('/sign-up')} className="w-full sm:w-auto rounded-full h-14 px-8 text-lg bg-white text-black hover:bg-zinc-200 transition-all shadow-[0_0_40px_rgba(255,255,255,0.3)] hover:shadow-[0_0_60px_rgba(255,255,255,0.5)]">
                Launch Platform
              </Button>
            </div>
          </motion.div>
        </section>

        <section className="py-32 bg-zinc-950 border-t border-white/5">
          <div className="container mx-auto px-6">
            <div className="grid md:grid-cols-3 gap-8">
              {[
                { title: 'Chat & Reasoning', desc: 'Engage with the most advanced models in a distraction-free interface.' },
                { title: 'Image Generation', desc: 'Create breathtaking visuals with simple text prompts.' },
                { title: 'Voice Interaction', desc: 'Speak naturally, and let Kent AI handle the rest.' }
              ].map((feature, i) => (
                <motion.div 
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.2, duration: 0.8 }}
                  className="p-8 rounded-3xl bg-zinc-900/50 border border-white/10 hover:border-white/20 transition-colors"
                >
                  <h3 className="text-2xl font-semibold mb-4">{feature.title}</h3>
                  <p className="text-zinc-400 leading-relaxed">{feature.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="py-12 border-t border-white/10 bg-black text-center">
        <div className="text-2xl font-bold tracking-tighter mb-4">KENT AI</div>
        <div className="text-zinc-600 font-serif italic">The Future of Intelligence</div>
      </footer>
    </div>
  );
}
