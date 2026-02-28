/* eslint-disable @next/next/no-img-element */
'use client';

import { useState, useRef, useEffect } from 'react';
import { Sparkles, ArrowRight, Activity, UploadCloud, Image as ImageIcon, Search, Tag, LoaderCircle, Wand2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

type Mode = 'image-to-prompt' | 'etsy-seo' | 'etsy-niches' | 'text-to-image';

const SYSTEM_PROMPTS = {
  'image-to-prompt': `You are an expert AI image prompt engineer. The user has provided an image of a digital product or art. Your job is to act as a reverse-prompting tool. Give a single, highly detailed, precise prompt that would generate this exact image in an AI generator like Midjourney or DALL-E. Include lighting, style, medium, and subject details. Do not include any other conversational text.`,
  'etsy-seo': `You are an expert Etsy SEO specialist. The user has provided a digital product (either via image, text, or both). Generate a fully optimized Etsy listing for it.
Please include:
1. **Title**: SEO optimized, utilizing long-tail keywords. (Max 140 chars)
2. **Description**: Compelling, includes product details, instructions (if applicable), and clear value proposition.
3. **Tags**: 13 comma-separated highly relevant Etsy tags.
Make it professional and ready to copy-paste.`,
  'etsy-niches': `You are an expert Etsy market researcher. The user wants profitable digital product niches for Etsy. 
If the user provided a topic, find niches related to it. If not, provide generally trending digital product niches.
For each niche provide:
- **Niche Name**
- **Target Audience**
- **3 Digital Product Ideas**
- **Why it's profitable**
Format clearly with headings.`
};

export default function Home() {
  const [mode, setMode] = useState<Mode>('image-to-prompt');
  const [text, setText] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<string>('');
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Shift the glow blob color per mode
  useEffect(() => {
    const colors: Record<Mode, string> = {
      'image-to-prompt': 'rgba(59, 130, 246, 0.08)',
      'etsy-seo': 'rgba(139, 92, 246, 0.08)',
      'etsy-niches': 'rgba(16, 185, 129, 0.08)',
      'text-to-image': 'rgba(249, 115, 22, 0.08)',
    };
    document.documentElement.style.setProperty('--glow-color', colors[mode]);
  }, [mode]);

  const switchMode = (newMode: Mode) => {
    if (mode === newMode) return;
    setMode(newMode);
    setText('');
    setImageUri(null);
    setAnalysis('');
    setGeneratedImage(null);
    setError(null);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) { setError("Image must be less than 4MB."); return; }
    const reader = new FileReader();
    reader.onload = (event) => setImageUri(event.target?.result as string);
    reader.readAsDataURL(file);
  };

  const handleAnalyze = async () => {
    if (!text.trim() && !imageUri && mode !== 'etsy-niches') {
      setError("Please provide some input before generating.");
      return;
    }

    // @ts-expect-error - puter loaded via external script
    if (typeof window === "undefined" || !window.puter) {
      setError("Puter AI is still loading. Please wait a moment and retry.");
      return;
    }

    setLoading(true);
    setError(null);
    setAnalysis('');
    setGeneratedImage(null);

    // @ts-expect-error - puter loaded via external script
    const puter = window.puter;

    try {
      // ─── TEXT-TO-IMAGE mode ────────────────────────────────────────────────
      if (mode === 'text-to-image') {
        const imgElement = await puter.ai.txt2img(text.trim(), {
          model: 'gemini-2.5-flash-image-preview',
        });
        // The returned element's src is a data URL we can display directly
        setGeneratedImage(imgElement.src);
        return;
      }

      // ─── ALL CHAT MODES ────────────────────────────────────────────────────
      const systemPrompt = SYSTEM_PROMPTS[mode as keyof typeof SYSTEM_PROMPTS];
      const userPrompt = text.trim() || "Please generate based on your expertise.";
      const combinedPrompt = `SYSTEM DIRECTIVES:\n${systemPrompt}\n\nUSER REQUEST:\n${userPrompt}`;

      let responseStream;
      if (imageUri) {
        responseStream = await puter.ai.chat(combinedPrompt, imageUri, {
          model: 'gemini-3.1-pro-preview',
          stream: true,
        });
      } else {
        responseStream = await puter.ai.chat(combinedPrompt, {
          model: 'gemini-3.1-pro-preview',
          stream: true,
        });
      }

      for await (const part of responseStream) {
        if (part?.text) setAnalysis((prev) => prev + part.text);
      }

    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Per-mode styling helpers
  const getModeClass = () => {
    const map: Record<Mode, string> = {
      'image-to-prompt': 'mode-1',
      'etsy-seo': 'mode-2',
      'etsy-niches': 'mode-3',
      'text-to-image': 'mode-4',
    };
    return map[mode];
  };

  const workspaceDetails: Record<Mode, { title: string; desc: string; icon: React.ReactNode; bg: string; btnText: string }> = {
    'image-to-prompt': {
      title: 'Analyze & Reverse Prompt',
      desc: 'Upload an artwork or product image — AI will reverse-engineer a reusable text prompt.',
      icon: <ImageIcon size={28} color="#60a5fa" />,
      bg: 'rgba(59, 130, 246, 0.12)',
      btnText: 'Generate Deep Prompt',
    },
    'etsy-seo': {
      title: 'Listing SEO Generator',
      desc: 'Describe your product or add an image. Get a perfect Etsy title, description, and 13 tags.',
      icon: <Tag size={28} color="#a78bfa" />,
      bg: 'rgba(139, 92, 246, 0.12)',
      btnText: 'Build Perfect Listing',
    },
    'etsy-niches': {
      title: 'Niche Market Research',
      desc: 'Type a broad category or leave blank to reveal top-selling digital product niches right now.',
      icon: <Search size={28} color="#34d399" />,
      bg: 'rgba(16, 185, 129, 0.12)',
      btnText: 'Discover Markets',
    },
    'text-to-image': {
      title: 'AI Image Generator',
      desc: 'Type a detailed prompt and the AI will generate a stunning image you can download or use directly.',
      icon: <Wand2 size={28} color="#fb923c" />,
      bg: 'rgba(249, 115, 22, 0.12)',
      btnText: 'Generate Image',
    },
  };

  const ws = workspaceDetails[mode];

  return (
    <main className="container">
      <div className="glow-blob" />

      <section className="hero">
        <h1 className="hero-title">Etsy AI Pro</h1>
        <p className="hero-subtitle">
          Your creative co-pilot — reverse-prompt images, build SEO listings, discover niches, or generate artwork instantly.
        </p>

        <div className="mode-selector">
          <button className={`mode-btn ${mode === 'image-to-prompt' ? 'active mode-1' : ''}`} onClick={() => switchMode('image-to-prompt')}>
            <ImageIcon size={15} /> Reverse Prompt
          </button>
          <button className={`mode-btn ${mode === 'etsy-seo' ? 'active mode-2' : ''}`} onClick={() => switchMode('etsy-seo')}>
            <Tag size={15} /> Etsy SEO
          </button>
          <button className={`mode-btn ${mode === 'etsy-niches' ? 'active mode-3' : ''}`} onClick={() => switchMode('etsy-niches')}>
            <Search size={15} /> Find Niches
          </button>
          <button className={`mode-btn ${mode === 'text-to-image' ? 'active mode-4' : ''}`} onClick={() => switchMode('text-to-image')}>
            <Wand2 size={15} /> Generate Image
          </button>
        </div>
      </section>

      <section className="workspace-card">
        <div className="workspace-header">
          <div className="workspace-header-icon" style={{ background: ws.bg }}>
            {ws.icon}
          </div>
          <div>
            <h2 className="workspace-title">{ws.title}</h2>
            <p className="workspace-description">{ws.desc}</p>
          </div>
        </div>

        <div className="input-group">
          {/* Reverse Prompt — large image upload */}
          {mode === 'image-to-prompt' && (
            <div className="upload-wrapper" onClick={() => fileInputRef.current?.click()}>
              <input type="file" accept="image/*" ref={fileInputRef} style={{ display: 'none' }} onChange={handleImageUpload} disabled={loading} />
              {imageUri ? (
                <div className="image-preview"><img src={imageUri} alt="Reference" /><div className="upload-overlay">Change Image</div></div>
              ) : (
                <div className="upload-placeholder">
                  <UploadCloud size={36} color="#60a5fa" />
                  <p>Click to upload a reference image</p>
                  <span>PNG, JPEG, WEBP — max 4MB</span>
                </div>
              )}
            </div>
          )}

          {/* Textarea for all modes */}
          <textarea
            className="idea-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={loading}
            style={{ minHeight: mode === 'text-to-image' ? '140px' : mode === 'image-to-prompt' ? '80px' : '160px' }}
            placeholder={
              mode === 'image-to-prompt' ? 'Optional — add stylistic notes or constraints...' :
                mode === 'etsy-seo' ? 'Describe your digital product (e.g. a 50-page Notion planner for ADHD students)...' :
                  mode === 'etsy-niches' ? 'What segment? (e.g. Wedding, Notion, Budgeting) — or leave blank for top trends' :
                    'Describe what you want to generate (e.g. a serene Japanese garden at sunset, digital art, ultra-detailed)...'
            }
          />

          {/* SEO Builder — compact optional image */}
          {mode === 'etsy-seo' && (
            <div className="upload-wrapper small" onClick={() => fileInputRef.current?.click()}>
              <input type="file" accept="image/*" ref={fileInputRef} style={{ display: 'none' }} onChange={handleImageUpload} disabled={loading} />
              {imageUri ? (
                <div className="image-preview"><img src={imageUri} alt="Product" /><div className="upload-overlay">Change Image</div></div>
              ) : (
                <div className="upload-placeholder">
                  <UploadCloud size={22} color="#a78bfa" />
                  <p style={{ fontSize: '0.9rem' }}>Attach a product image for deeper analysis (optional)</p>
                </div>
              )}
            </div>
          )}
        </div>

        {error && (
          <div style={{ color: '#f87171', marginTop: '1.5rem', background: 'rgba(248,113,113,0.08)', padding: '1rem', borderRadius: '0.75rem', border: '1px solid rgba(248,113,113,0.2)', fontSize: '0.9rem' }}>
            <Activity size={15} style={{ display: 'inline', marginRight: '0.5rem', verticalAlign: '-3px' }} />
            {error}
          </div>
        )}

        <div className="submit-container">
          <button
            className={`submit-button ${getModeClass()}`}
            onClick={handleAnalyze}
            disabled={loading || (!text.trim() && !imageUri && mode !== 'etsy-niches')}
          >
            {loading ? (
              <><LoaderCircle size={18} style={{ animation: 'spin 1s linear infinite' }} /> Working magic...</>
            ) : (
              <><Sparkles size={17} /> {ws.btnText} <ArrowRight size={17} /></>
            )}
          </button>
        </div>
      </section>

      {/* Text output (chat modes) */}
      {analysis && (
        <section className="response-card">
          <div className="markdown-body">
            <ReactMarkdown>{analysis}</ReactMarkdown>
          </div>
        </section>
      )}

      {/* Generated image output */}
      {generatedImage && (
        <section className="response-card image-result-card">
          <div className="generated-image-wrapper">
            <img src={generatedImage} alt="AI Generated" className="generated-image" />
          </div>
          <div className="image-actions">
            <a href={generatedImage} download="etsy-ai-generated.png" className={`download-btn ${getModeClass()}`}>
              ⬇ Download Image
            </a>
          </div>
        </section>
      )}

      <footer>
        <p style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
          <Sparkles size={13} /> © {new Date().getFullYear()} Etsy AI Pro — Powered by Gemini & Puter.js
        </p>
      </footer>
    </main>
  );
}
