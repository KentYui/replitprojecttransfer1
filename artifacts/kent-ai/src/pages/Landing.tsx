import React from 'react';
import { motion } from 'framer-motion';
import { Link, useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { ArrowRight, Zap, Image, Mic } from 'lucide-react';

export default function Landing() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-[100dvh] bg-white text-zinc-900 selection:bg-zinc-900 selection:text-white">
      <header className="fixed top-0 w-full z-40 bg-white/80 backdrop-blur-xl border-b border-zinc-200 transition-all duration-300">
        <div className="container mx-auto px-6 h-16 flex items-center justify-between max-w-6xl">
          <div className="font-bold text-lg tracking-tight text-zinc-900">KENT AI</div>
          <div className="flex items-center gap-4">
            <Link href="/sign-in" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 transition-colors">Sign In</Link>
            <Button onClick={() => setLocation('/sign-up')} className="rounded-full px-5 font-semibold bg-zinc-900 text-white hover:bg-zinc-700 text-sm h-9">
              Get Started
            </Button>
          </div>
        </div>
      </header>

      <main>
        <section className="relative pt-36 pb-20 md:pt-52 md:pb-32 flex flex-col items-center justify-center min-h-[90vh]">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
            className="container mx-auto px-6 text-center max-w-4xl"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-zinc-200 bg-zinc-50 text-xs font-medium text-zinc-500 mb-10 tracking-wide">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Now with streaming AI
            </div>
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold tracking-tighter leading-[1.05] mb-8 text-zinc-900">
              Intelligence,<br />
              <span className="text-zinc-400">Refined.</span>
            </h1>
            <p className="text-lg md:text-xl text-zinc-500 font-light mb-12 max-w-2xl mx-auto leading-relaxed">
              Experience the next generation of AI — designed with precision, built for clarity.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Button size="lg" onClick={() => setLocation('/sign-up')} className="w-full sm:w-auto rounded-full h-12 px-8 text-base font-semibold bg-zinc-900 text-white hover:bg-zinc-700 transition-all gap-2">
                Launch Platform <ArrowRight className="w-4 h-4" />
              </Button>
              <Button size="lg" variant="outline" onClick={() => setLocation('/sign-in')} className="w-full sm:w-auto rounded-full h-12 px-8 text-base border-zinc-200 text-zinc-700 hover:bg-zinc-50">
                Sign in
              </Button>
            </div>
          </motion.div>
        </section>

        <section className="py-24 bg-zinc-50 border-t border-zinc-100">
          <div className="container mx-auto px-6 max-w-6xl">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">Everything you need</h2>
              <p className="text-zinc-500 text-lg">One platform. Multiple capabilities.</p>
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              {[
                { icon: Zap, title: 'Chat & Reasoning', desc: 'Stream responses from multiple models. Switch between Kent Apex, Swift, Reason, and Flash.' },
                { icon: Image, title: 'Image Generation', desc: 'Create high-quality visuals from text prompts using DALL·E 3.' },
                { icon: Mic, title: 'Voice Interaction', desc: 'Speak naturally and get instant, intelligent responses.' }
              ].map((feature, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1, duration: 0.6 }}
                  className="p-8 rounded-2xl bg-white border border-zinc-100 hover:border-zinc-200 transition-colors shadow-sm"
                >
                  <div className="w-10 h-10 rounded-xl bg-zinc-900 flex items-center justify-center mb-5">
                    <feature.icon className="w-5 h-5 text-white" />
                  </div>
                  <h3 className="text-lg font-semibold mb-3 text-zinc-900">{feature.title}</h3>
                  <p className="text-zinc-500 leading-relaxed text-sm">{feature.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="py-12 border-t border-zinc-100 bg-white text-center">
        <div className="text-xl font-bold tracking-tight text-zinc-900 mb-2">KENT AI</div>
        <div className="text-zinc-400 text-sm font-light">The Future of Intelligence</div>
      </footer>
    </div>
  );
}
