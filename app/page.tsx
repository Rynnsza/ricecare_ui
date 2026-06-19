"use client";
import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { 
  Upload, Leaf, Cpu, Send, Bot, Sparkles, CheckCircle, TrendingUp 
} from "lucide-react";
import axios from "axios";

// Interface untuk pesan Chat
interface Message {
  role: "user" | "bot";
  text: string;
}

export default function Home() {
  // --- 1. STATE MANAGEMENT ---
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [prediction, setPrediction] = useState<{ penyakit: string; akurasi: number } | null>(null);
  const [loading, setLoading] = useState(false);

  const [chatMessages, setChatMessages] = useState<Message[]>([]);
  const [userMessage, setUserMessage] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const API_BASE_URL = "http://127.0.0.1:8000";

  // --- 2. EFFECTS ---
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, chatLoading]);

  // --- 3. HANDLERS ---
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      setPreview(URL.createObjectURL(selectedFile));
      setPrediction(null);
      setChatMessages([]);
    }
  };

  const detectPests = async () => {
    if (!file) return;
    setLoading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await axios.post(`${API_BASE_URL}/predict`, formData);
      setPrediction(res.data);
      
      const botGreeting: Message = {
        role: "bot",
        text: `Hasil analisis menunjukkan tanaman Anda terkena **${res.data.penyakit}** dengan akurasi ${res.data.akurasi}%. Saya adalah asisten RynCode, apakah Anda ingin tahu cara penanganannya?`
      };
      setChatMessages([botGreeting]);
    } catch (err) {
      console.error("Connection Error:", err);
      alert("Gagal terhubung ke server AI. Pastikan FastAPI sudah dijalankan.");
    } finally {
      setLoading(false);
    }
  };

  const sendUserMessage = async () => {
    if (!userMessage.trim() || !prediction) return;

    const newMsg: Message = { role: "user", text: userMessage };
    setChatMessages((prev) => [...prev, newMsg]);
    setUserMessage("");
    setChatLoading(true);

    try {
      const res = await axios.post(`${API_BASE_URL}/chat`, {
        message: userMessage,
        disease: prediction.penyakit
      });
      
      const botRes: Message = {
        role: "bot",
        text: res.data.reply
      };
      setChatMessages((prev) => [...prev, botRes]);
    } catch (err) {
      console.error("Chat Error:", err);
    } finally {
      setChatLoading(false);
    }
  };

  // Helper untuk memformat teks Markdown (bold, list, dan linebreaks) secara dinamis & premium
  const formatMessageText = (text: string, isUser: boolean) => {
    if (!text) return null;
    const lines = text.split("\n");

    return (
      <div className="space-y-2">
        {lines.map((line, lineIdx) => {
          if (line.trim() === "") {
            return <div key={lineIdx} className="h-1" />;
          }

          const renderInlineStyles = (content: string) => {
            const parts = content.split(/(\*\*.*?\*\*)/g);
            return parts.map((part, partIdx) => {
              if (part.startsWith("**") && part.endsWith("**")) {
                const cleanText = part.slice(2, -2);
                if (isUser) {
                  return (
                    <strong key={partIdx} className="font-extrabold text-white underline decoration-white/30 decoration-2">
                      {cleanText}
                    </strong>
                  );
                } else {
                  return (
                    <strong 
                      key={partIdx} 
                      className="font-bold text-blue-900 bg-blue-50/80 px-1.5 py-0.5 rounded border border-blue-100/50 shadow-2xs mx-0.5 inline-block"
                    >
                      {cleanText}
                    </strong>
                  );
                }
              }
              return part;
            });
          };

          // Deteksi Numbered List (contoh: "1. **Penyemprotan...**")
          const numberedListMatch = line.match(/^(\d+)\.\s(.*)/);
          if (numberedListMatch) {
            const num = numberedListMatch[1];
            const content = numberedListMatch[2];
            return (
              <div key={lineIdx} className="flex gap-2.5 my-1.5 pl-1.5">
                <span className={`font-extrabold text-sm ${isUser ? 'text-blue-100' : 'text-blue-600'} min-w-[18px]`}>
                  {num}.
                </span>
                <div className={`text-sm leading-relaxed flex-1 ${isUser ? 'text-blue-50' : 'text-slate-700'}`}>
                  {renderInlineStyles(content)}
                </div>
              </div>
            );
          }

          // Deteksi Bullet List (contoh: "- **Penyemprotan...**" atau "* **Penyemprotan...**")
          const bulletListMatch = line.match(/^([*\-])\s(.*)/);
          if (bulletListMatch) {
            const content = bulletListMatch[2];
            return (
              <div key={lineIdx} className="flex gap-2.5 my-1.5 pl-1.5">
                <span className={`font-extrabold text-sm ${isUser ? 'text-blue-100' : 'text-blue-600'} min-w-[18px]`}>
                  •
                </span>
                <div className={`text-sm leading-relaxed flex-1 ${isUser ? 'text-blue-50' : 'text-slate-700'}`}>
                  {renderInlineStyles(content)}
                </div>
              </div>
            );
          }

          return (
            <p key={lineIdx} className={`text-sm leading-relaxed ${isUser ? 'text-white' : 'text-slate-700'}`}>
              {renderInlineStyles(line)}
            </p>
          );
        })}
      </div>
    );
  };

  // --- 4. RENDER TAMPILAN ---
  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 pb-12">
      {/* Header Navigation */}
      <nav className="bg-white/80 backdrop-blur-md sticky top-0 z-10 border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-blue-600 p-1.5 rounded-lg">
              <Leaf className="text-white w-5 h-5" />
            </div>
            <span className="font-bold text-xl tracking-tight text-blue-900">RiceCare<span className="text-blue-500">AI</span></span>
          </div>
          <span className="text-xs font-semibold bg-slate-100 text-slate-500 px-3 py-1 rounded-full uppercase tracking-wider">Vision Transformer v1.0</span>
        </div>
      </nav>

      {/* Konten Utama */}
      <main className="max-w-6xl mx-auto px-6 py-8 grid lg:grid-cols-12 gap-8 items-start">
        
        {/* Kolom Kiri: Form Upload */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Upload className="w-5 h-5 text-blue-600" /> Unggah Foto Daun
            </h2>
            
            <div className={`relative border-2 border-dashed rounded-2xl p-4 transition-all flex flex-col items-center justify-center min-h-[250px] ${preview ? 'border-blue-400 bg-blue-50/30' : 'border-slate-300 bg-slate-50'}`}>
              {preview ? (
                <div className="relative w-full h-60">
                   <Image src={preview} alt="Preview Daun" fill className="rounded-xl object-cover shadow-md" unoptimized />
                </div>
              ) : (
                <div className="text-center p-6">
                  <div className="bg-white w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3 shadow-sm">
                    <TrendingUp className="text-slate-400 w-6 h-6" />
                  </div>
                  <p className="text-sm text-slate-500 font-medium">Pilih foto daun padi untuk dianalisis</p>
                </div>
              )}
              <input type="file" title="Upload foto daun" onChange={handleImageChange} className="absolute inset-0 opacity-0 cursor-pointer" />
            </div>

            <button 
              onClick={detectPests}
              disabled={!file || loading}
              className="w-full mt-4 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold py-4 rounded-xl shadow-lg transition-all flex items-center justify-center gap-2"
            >
              {loading ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Cpu className="w-5 h-5" />}
              Mulai Analisis AI
            </button>
          </div>
        </div>

        {/* Kolom Kanan: Hasil & Chatbot */}
        <div className="lg:col-span-7 space-y-6">
          {prediction ? (
            <div className="flex flex-col h-[600px] bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden">
              <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Bot className="w-5 h-5 text-blue-600" />
                  <span className="font-bold text-slate-700 font-sans">Asisten Penyuluh Digital</span>
                </div>
                <div className="flex items-center gap-2 text-xs font-bold text-green-600 bg-green-50 px-3 py-1 rounded-full">
                  <CheckCircle className="w-3 h-3" /> Akurasi {prediction.akurasi}%
                </div>
              </div>

              {/* Area Pesan Chat */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/50">
                {chatMessages.map((msg, idx) => (
                  <div key={idx} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[85%] p-4 rounded-2xl ${msg.role === "user" ? "bg-blue-600 text-white rounded-tr-none" : "bg-white text-slate-700 shadow-sm border border-slate-200 rounded-tl-none"}`}>
                      {formatMessageText(msg.text, msg.role === "user")}
                    </div>
                  </div>
                ))}
                {chatLoading && (
                  <div className="flex justify-start">
                    <div className="bg-white p-4 rounded-2xl rounded-tl-none shadow-sm border border-slate-200">
                      <div className="flex gap-1">
                        <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" />
                        <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce [animation-delay:0.2s]" />
                        <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce [animation-delay:0.4s]" />
                      </div>
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Input Chat */}
              <div className="p-4 bg-white border-t border-slate-200">
                <div className="relative flex gap-2">
                  <input 
                    type="text" 
                    value={userMessage}
                    onChange={(e) => setUserMessage(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && sendUserMessage()}
                    placeholder="Tanyakan penanganan lebih lanjut..."
                    className="flex-1 pl-4 pr-4 py-3 bg-slate-100 border-none rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                  />
                  <button 
                    title="Kirim pesan"
                    onClick={sendUserMessage}
                    className="p-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-[400px] flex flex-col items-center justify-center text-center p-12 border-2 border-dashed border-slate-200 rounded-3xl bg-white/50">
              <Sparkles className="text-blue-200 w-16 h-16 mb-4 animate-pulse" />
              <h3 className="text-lg font-bold text-slate-400">Menunggu Analisis</h3>
              <p className="text-sm text-slate-400 max-w-xs">Hasil deteksi ViT dan chatbot penyuluh akan muncul secara otomatis setelah analisis gambar selesai.</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}