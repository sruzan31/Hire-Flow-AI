import { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Bot,
  User,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { api } from '@/services/api';
import { AssistantResponse } from '@/types';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  data?: any;
  suggestions?: string[];
  timestamp: string;
}

interface AiAssistantModalProps {
  open: boolean;
  onClose: () => void;
}

export function AiAssistantModal({ open, onClose }: AiAssistantModalProps) {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'm-welcome',
      sender: 'assistant',
      text: '👋 Hello! I am your **HireFlow AI Recruiting Copilot**.\n\nI answer natural-language recruitment questions grounded in authorized workspace database records.\n\nTry asking me a question or click a prompt below!',
      suggestions: [
        'How many applications did we receive this month?',
        'Which candidates have the highest skill match?',
        'Show candidates for the React developer position',
        'How many candidates are awaiting interviews?',
        'Summarize the hiring funnel',
        'Show applications requiring manual review',
      ],
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open]);

  const handleSend = async (queryText: string) => {
    const q = queryText.trim();
    if (!q || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: q,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await api.post('/assistant/query', { query: q });
      if (res.data.success) {
        const resp: AssistantResponse = res.data.data;
        const botMsg: ChatMessage = {
          id: `b-${Date.now()}`,
          sender: 'assistant',
          text: resp.message,
          data: resp.data,
          suggestions: resp.suggestions,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, botMsg]);
      }
    } catch (err: any) {
      const errorMsg: ChatMessage = {
        id: `e-${Date.now()}`,
        sender: 'assistant',
        text:
          err.response?.data?.message ||
          'Sorry, I encountered an issue processing your query. Please try again.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="HireFlow AI Recruiting Copilot"
      description="Ask natural-language questions about candidates, hiring funnels, screening scores, and interview pipelines."
      maxWidth="xl"
    >
      <div className="flex flex-col h-[560px] -mx-6 -mb-6 bg-[#020108] rounded-b-2xl overflow-hidden border-t border-[#292532]">
        {/* Security & Grounding Banner */}
        <div className="bg-[#17141F] px-4 py-2 border-b border-[#292532] flex items-center justify-between text-xs text-[#77717F]">
          <div className="flex items-center gap-1.5 text-emerald-400 font-medium">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Read-Only Query Mode Active</span>
          </div>
          <span className="text-[11px]">Grounded in verified workspace database records</span>
        </div>

        {/* Chat Messages Feed */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex gap-3 ${
                m.sender === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              {m.sender === 'assistant' && (
                <div className="w-8 h-8 rounded-xl bg-[#FF6B02] text-[#020108] flex items-center justify-center shrink-0 font-bold shadow-md shadow-[#FF6B02]/20">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div
                className={`max-w-[85%] rounded-2xl p-4 text-xs leading-relaxed ${
                  m.sender === 'user'
                    ? 'bg-[#FF6B02] text-[#020108] font-semibold'
                    : 'bg-[#17141F] border border-[#292532] text-[#F5F3F7]'
                }`}
              >
                {/* Message Text formatted with line breaks and markdown basics */}
                <div className="whitespace-pre-wrap">{m.text}</div>

                {/* Suggestion Chips */}
                {m.suggestions && m.suggestions.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-[#292532]/60 flex flex-wrap gap-1.5">
                    <span className="w-full text-[10px] text-[#77717F] font-semibold mb-1">
                      Suggested follow-ups:
                    </span>
                    {m.suggestions.map((sug, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSend(sug)}
                        className="px-2.5 py-1 rounded-lg bg-[#0D0B14] hover:bg-[#020108] text-[#FF6B02] hover:text-[#FFA35C] border border-[#292532] text-[11px] font-medium transition text-left"
                      >
                        {sug}
                      </button>
                    ))}
                  </div>
                )}

                <div
                  className={`text-[10px] mt-1.5 ${
                    m.sender === 'user' ? 'text-[#020108]/70 text-right' : 'text-[#77717F]'
                  }`}
                >
                  {m.timestamp}
                </div>
              </div>

              {m.sender === 'user' && (
                <div className="w-8 h-8 rounded-xl bg-[#292532] text-[#F5F3F7] flex items-center justify-center shrink-0">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex gap-3 justify-start">
              <div className="w-8 h-8 rounded-xl bg-[#FF6B02] text-[#020108] flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4 animate-spin" />
              </div>
              <div className="bg-[#17141F] border border-[#292532] rounded-2xl p-3 text-xs text-[#77717F] flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-[#FF6B02] animate-pulse" />
                <span>Analyzing workspace records & synthesizing response...</span>
              </div>
            </div>
          )}

          <div ref={chatBottomRef} />
        </div>

        {/* Quick Prompts Carousel Bar */}
        <div className="bg-[#17141F] px-4 py-2 border-t border-[#292532] flex items-center gap-2 overflow-x-auto text-[11px]">
          <span className="text-[#77717F] font-semibold shrink-0">Quick prompts:</span>
          {[
            'How many applications did we receive this month?',
            'Which candidates have the highest skill match?',
            'Show candidates for the React developer position',
            'How many candidates are awaiting interviews?',
            'Summarize the hiring funnel',
            'Show applications requiring manual review',
          ].map((qp, i) => (
            <button
              key={i}
              onClick={() => handleSend(qp)}
              className="px-2.5 py-1 rounded-md bg-[#0D0B14] border border-[#292532] text-[#F5F3F7] hover:border-[#FF6B02]/50 hover:text-[#FF6B02] shrink-0 transition"
            >
              {qp}
            </button>
          ))}
        </div>

        {/* Chat Input Bar */}
        <div className="p-3 bg-[#0D0B14] border-t border-[#292532] flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSend(input);
            }}
            placeholder="Ask anything about your pipeline (e.g. 'Show candidates for React developer position')..."
            className="flex-1 rounded-xl bg-[#17141F] border border-[#292532] px-3 py-2 text-xs text-[#F5F3F7] placeholder-[#77717F] focus:outline-none focus:border-[#FF6B02]"
          />
          <Button
            size="sm"
            onClick={() => handleSend(input)}
            disabled={loading || !input.trim()}
            className="bg-[#FF6B02] hover:brightness-110 text-[#020108] font-bold text-xs px-3"
          >
            <Send className="w-3.5 h-3.5 mr-1" />
            Ask
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
