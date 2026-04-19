import React, { useState } from "react";
import { GoogleGenAI } from "@google/genai";
import { Download, Share2, Sparkles, RefreshCw, CheckCircle2, AlertCircle, PlayCircle, Clipboard } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

// Types
interface VideoInfo {
  title: string;
  author: string;
  thumbnail: string;
  videoUrl?: string | null;
}

interface DouyinPlan {
  chineseTitle: string;
  hashtags: string[];
  recreationTips: string[];
  trendingVibe: string;
}

export default function App() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [videoInfo, setVideoInfo] = useState<VideoInfo | null>(null);
  const [douyinPlan, setDouyinPlan] = useState<DouyinPlan | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchVideoInfo = async () => {
    if (!url) return;
    setLoading(true);
    setError(null);
    setVideoInfo(null);
    setDouyinPlan(null);

    try {
      const response = await fetch("/api/tiktok-info", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });

      const data = await response.json();
      if (data.error) throw new Error(data.error);

      setVideoInfo(data);
      await generateDouyinPlan(data);
    } catch (err: any) {
      setError(err.message || "解析失败，请检查链接是否正确且公开。");
    } finally {
      setLoading(false);
    }
  };

  const generateDouyinPlan = async (info: VideoInfo) => {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const prompt = `
        You are an expert Douyin (Chinese TikTok) growth strategist. 
        I have a TikTok video with the following details:
        Title: ${info.title}
        Author: ${info.author}
        
        Task: 
        1. Translate the title into a catchy, trending Douyin title (Chinese).
        2. Provide 5-8 trending Douyin hashtags (#).
        3. Give 3 actionable "Re-creation" (二创) tips to help this video go viral on Douyin (e.g., split-screen, localized jokes, trending BGM).
        4. Identify the "Trending Vibe" (e.g., Emotional, Educational, Funny, Aesthetic).

        Return the result strictly as a JSON object with this structure:
        {
          "chineseTitle": "...",
          "hashtags": ["...", "..."],
          "recreationTips": ["...", "..."],
          "trendingVibe": "..."
        }
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: { responseMimeType: "application/json" }
      });

      const plan = JSON.parse(response.text || "{}");
      setDouyinPlan(plan);
    } catch (err) {
      console.error("Gemini Error:", err);
      setDouyinPlan({
        chineseTitle: "视频二创建议",
        hashtags: ["#抖音二创", "#热门分享"],
        recreationTips: ["添加中文字幕", "使用热门背景音乐", "在视频开头添加吸引人的封面"],
        trendingVibe: "General"
      });
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const handleDownload = () => {
    if (videoInfo?.videoUrl) {
      const a = document.createElement("a");
      a.href = videoInfo.videoUrl;
      a.download = `tiktok_video_${Date.now()}.mp4`;
      a.target = "_blank";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } else {
      alert("未获取到直链，请尝试重新解析或使用第三方下载器。");
    }
  };

  return (
    <div className="min-h-screen bg-bg font-sans text-white flex flex-col">
      {/* Header */}
      <header className="h-20 bg-gradient-to-r from-primary to-secondary flex items-center justify-between px-10 shadow-2xl z-20">
        <div className="text-2xl font-black tracking-tighter uppercase flex items-center gap-2">
          <RefreshCw className="w-8 h-8" />
          FastCreator <span className="text-sm opacity-80 mt-1">v2.0</span>
        </div>
        <div className="flex items-center gap-5">
          <div className="font-bold text-sm hidden md:block">VIP: 2026-12-31</div>
          <div className="w-10 h-10 rounded-full bg-accent shadow-lg border-2 border-white/20"></div>
        </div>
      </header>

      <div className="flex-1 grid grid-cols-[280px_1fr] gap-8 p-8 overflow-hidden h-full">
        {/* Sidebar */}
        <aside className="bg-card-bg rounded-3xl p-6 flex flex-col gap-4 border border-white/5 shadow-xl">
          <button className="flex items-center gap-3 p-4 rounded-2xl bg-primary font-bold text-sm transition-all shadow-lg shadow-primary/20">
            <Download className="w-5 h-5" /> 视频提取 (去水印)
          </button>
          <button className="flex items-center gap-3 p-4 rounded-2xl text-white/60 font-medium text-sm hover:bg-white/5 transition-all">
            <Sparkles className="w-5 h-5" /> 批量二创 (AI混剪)
          </button>
          <button className="flex items-center gap-3 p-4 rounded-2xl text-white/60 font-medium text-sm hover:bg-white/5 transition-all">
            <Share2 className="w-5 h-5" /> 自动发布 (抖音)
          </button>
          
          <div className="mt-auto bg-white/5 p-6 rounded-3xl text-center">
            <p className="text-[10px] uppercase font-bold text-white/40 mb-2">今日额度已用</p>
            <div className="text-3xl font-black text-primary italic">42 / 100</div>
          </div>
        </aside>

        {/* Content Area */}
        <div className="flex flex-col gap-8 overflow-y-auto pr-4 custom-scrollbar">
          {/* Hero Section */}
          <section className="bg-[radial-gradient(circle_at_top_right,#333,#1a1a1a)] rounded-[40px] p-10 border-2 border-secondary/30 relative overflow-hidden group">
            <div className="relative z-10 flex flex-col gap-6">
              <h2 className="text-4xl md:text-5xl font-extrabold leading-[1.1] tracking-tighter">
                一键采集 TikTok <span className="text-secondary italic">爆款</span><br />
                <span className="bg-white text-black px-2 mt-2 inline-block">自动去水印 · AI 智能二创</span>
              </h2>
              
              <div className="relative w-full max-w-2xl mt-4">
                <input
                  type="text"
                  placeholder="粘贴 TikTok 视频链接..."
                  className="w-full py-5 pl-8 pr-44 rounded-full bg-white/10 border border-white/10 outline-none text-lg focus:border-secondary transition-all"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && fetchVideoInfo()}
                />
                <button
                  onClick={fetchVideoInfo}
                  disabled={loading || !url}
                  className="absolute right-2 top-2 bottom-2 px-8 rounded-full bg-secondary text-black font-black text-sm uppercase tracking-wider hover:scale-[0.98] active:scale-95 transition-all disabled:opacity-50 flex items-center gap-2"
                >
                  {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : "立即解析"}
                </button>
              </div>
              {error && (
                <div className="flex items-center gap-2 text-primary bg-primary/10 p-4 rounded-2xl border border-primary/20 text-sm font-bold animate-pulse">
                  <AlertCircle className="w-4 h-4" />
                  {error}
                </div>
              )}
            </div>
            <div className="absolute top-0 right-0 w-64 h-64 bg-secondary/10 blur-[100px] rounded-full -mr-32 -mt-32"></div>
          </section>

          <AnimatePresence mode="wait">
            {!videoInfo ? (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="grid grid-cols-3 gap-6"
              >
                {[
                  { label: "等待处理", status: "secondary" },
                  { label: "配置发布", status: "accent" },
                  { label: "同步完成", status: "green-500" }
                ].map((item, i) => (
                  <div key={i} className="bg-card-bg rounded-3xl border border-white/5 overflow-hidden flex flex-col">
                    <div className="p-4 flex justify-between items-start">
                      <span className={`text-[10px] font-bold px-3 py-1 rounded-full border border-${item.status} text-${item.status} uppercase tracking-widest bg-black/50`}>
                        {item.label}
                      </span>
                    </div>
                    <div className="flex-1 bg-[linear-gradient(45deg,#1a1a1a_25%,#222_25%,#222_50%,#1a1a1a_50%,#1a1a1a_75%,#222_75%,#222_100%)] bg-[length:20px_20px] m-4 rounded-xl flex items-center justify-center">
                      <PlayCircle className="w-10 h-10 text-white/10" />
                    </div>
                    <div className="p-4 text-[10px] font-bold text-white/40 flex justify-between border-t border-white/5 uppercase tracking-widest">
                      <span>视频 ID: 000000...</span>
                      <span>待命</span>
                    </div>
                  </div>
                ))}
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="grid grid-cols-1 md:grid-cols-2 gap-8 pb-10"
              >
                {/* Left: Video */}
                <div className="space-y-6">
                  <div className="bg-card-bg rounded-[40px] overflow-hidden border border-white/10 shadow-2xl relative group aspect-[9/16] md:aspect-video">
                    <img
                      src={videoInfo.thumbnail}
                      alt="Thumbnail"
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <PlayCircle className="w-20 h-20 text-secondary" />
                    </div>
                    <div className="absolute top-6 left-6">
                      <span className="bg-primary text-white text-[10px] font-black px-4 py-2 rounded-xl shadow-lg uppercase tracking-tighter">
                        已解析
                      </span>
                    </div>
                    <div className="absolute bottom-6 left-6 right-6 p-6 bg-black/80 backdrop-blur-xl rounded-[24px] border border-white/10">
                      <p className="text-[10px] font-bold text-secondary uppercase mb-1">ORIGINAL AUTHOR</p>
                      <p className="text-xl font-black truncate">@{videoInfo.author}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <button 
                      onClick={handleDownload}
                      className="bg-primary text-white font-black py-5 rounded-[24px] hover:scale-105 active:scale-95 transition-all shadow-xl shadow-primary/30 flex items-center justify-center gap-3"
                    >
                      <Download className="w-6 h-6" /> 无水印下载
                    </button>
                    <button className="bg-white text-black font-black py-5 rounded-[24px] hover:scale-105 active:scale-95 transition-all shadow-xl flex items-center justify-center gap-3">
                      <Share2 className="w-6 h-6" /> 导出工程
                    </button>
                  </div>
                </div>

                {/* Right: AI Plan */}
                <div className="bg-card-bg rounded-[40px] p-8 border border-white/10 flex flex-col shadow-2xl">
                  <div className="flex items-center justify-between mb-10">
                    <div className="flex items-center gap-3">
                      <div className="bg-secondary p-2 rounded-xl">
                        <Sparkles className="w-6 h-6 text-black" />
                      </div>
                      <h3 className="font-extrabold text-xl tracking-tight">AI 智能二创策略</h3>
                    </div>
                    {douyinPlan && (
                      <span className="text-[10px] font-black bg-accent text-black px-4 py-1.5 rounded-full uppercase italic">
                        {douyinPlan.trendingVibe}
                      </span>
                    )}
                  </div>

                  {!douyinPlan ? (
                    <div className="flex-1 flex flex-col items-center justify-center gap-6">
                      <RefreshCw className="w-12 h-12 text-secondary animate-spin" />
                      <p className="text-sm font-bold text-white/40 tracking-widest uppercase">战略配置中...</p>
                    </div>
                  ) : (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-10 flex-1">
                      <div>
                        <div className="flex justify-between items-center mb-4">
                          <label className="text-[11px] font-black text-white/30 uppercase tracking-[0.2em]">建议爆款标题</label>
                          <button onClick={() => copyToClipboard(douyinPlan.chineseTitle)} className="p-2 hover:bg-white/5 rounded-xl text-secondary transition-all">
                            <Clipboard className="w-5 h-5" />
                          </button>
                        </div>
                        <p className="text-2xl font-black leading-tight bg-[linear-gradient(to_right,#fff,#aaa)] bg-clip-text text-transparent italic">
                          "{douyinPlan.chineseTitle}"
                        </p>
                      </div>

                      <div>
                        <label className="text-[11px] font-black text-white/30 uppercase tracking-[0.2em] block mb-4">热门高流量话题</label>
                        <div className="flex flex-wrap gap-2">
                          {douyinPlan.hashtags.map((tag, idx) => (
                            <span key={idx} className="bg-white/5 text-secondary px-4 py-2 rounded-xl text-xs font-bold border border-secondary/20">
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="flex-1">
                        <label className="text-[11px] font-black text-white/30 uppercase tracking-[0.2em] block mb-4">二创爆破建议</label>
                        <div className="space-y-4">
                          {douyinPlan.recreationTips.map((tip, idx) => (
                            <div key={idx} className="flex gap-4 items-start p-4 bg-white/5 rounded-2xl border border-white/5 group hover:border-secondary/30 transition-all">
                              <CheckCircle2 className="w-6 h-6 text-secondary shrink-0 mt-0.5" />
                              <p className="text-sm font-bold text-white/80 leading-relaxed italic">{tip}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Footer Stats */}
      <footer className="h-16 bg-black flex items-center justify-center gap-12 font-bold text-xs text-white/40 border-t border-white/5 uppercase tracking-[0.2em] z-20">
        <div className="flex items-center gap-2">今日下载 <span className="text-accent">128</span></div>
        <div className="flex items-center gap-2">AI 处理 <span className="text-accent">85</span></div>
        <div className="flex items-center gap-2">累计涨粉 <span className="text-accent">12.4k</span></div>
        <div className="flex items-center gap-2">存储空间 <span className="text-accent">1.2/50G</span></div>
      </footer>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 10px; }
      `}</style>
    </div>
  );
}

