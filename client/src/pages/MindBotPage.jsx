import { useState, useRef, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { useApp } from '../context/AppContext';
import Navbar from '../components/common/Navbar';
import Sidebar from '../components/common/Sidebar';
import CrisisAlert from '../components/common/CrisisAlert';
import ConfirmationModal from '../components/common/ConfirmationModal';
import { chatHistoryAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useOmniscient } from '../context/OmniscientContext';
import {
  Send as SendIcon, Loader, Trash2, Bot, User,
  AlertTriangle, ChevronDown, Zap, BookOpen,
  Calendar, Heart, BrainCircuit, Activity,
  ChevronUp, FileText, Shield, MessageCircle, X, Sparkles,
  Info
} from 'lucide-react';

/* ── Design Tokens ────────────────────────────────────────────── */
const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';
const TRANSITION_SNAP = '160ms ' + EASE_OUT;
const TRANSITION_SMOOTH = '300ms ' + EASE_OUT;

const SUGGESTIONS = [
  { icon: Zap,       label: "Stress",       color: 'text-amber-500' },
  { icon: Heart,     label: "Loneliness",   color: 'text-rose-500' },
  { icon: BookOpen,  label: "Academics",    color: 'text-blue-500' },
  { icon: Calendar,  label: "Self-care",    color: 'text-emerald-500' },
];

const ACTION_BUTTONS = {
  book_counselor: { label: 'Book Counselor', path: '/appointments', color: 'bg-blue-600', icon: Calendar },
  show_resources: { label: 'View Resources', path: '/resources', color: 'bg-orange-600', icon: BookOpen },
  start_breathing: { label: 'Breathing Exercise', path: '/wellness', color: 'bg-teal-600', icon: WindIcon },
  open_journal: { label: 'Open Journal', path: '/journal', color: 'bg-purple-600', icon: FileText },
  take_quiz: { label: 'Take Assessment', path: '/quiz', color: 'bg-indigo-600', icon: Activity },
};

function WindIcon(props) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2" />
      <path d="M9.6 4.6A2 2 0 1 1 11 8H2" />
      <path d="M12.6 19.4A2 2 0 1 0 14 16H2" />
    </svg>
  );
}

const TIER_CONFIG = [
  { key: 'tier1_mood_pulse', label: 'Mood Pulse', icon: Activity, color: 'text-amber-500' },
  { key: 'tier2_clinical', label: 'Clinical', icon: Shield, color: 'text-red-400' },
  { key: 'tier3_journal', label: 'Journal', icon: FileText, color: 'text-purple-500' },
  { key: 'tier4_forum', label: 'Forum', icon: MessageCircle, color: 'text-blue-400' },
  { key: 'tier5_appointments', label: 'Appointments', icon: Calendar, color: 'text-emerald-500' },
];

export default function MindBotPage() {
  const { user } = useApp();
  const toast = useToast();
  const navigate = useNavigate();
  const { liveContext, loading: contextLoading, contextReady, setActiveModule, refreshContext, getTimeOnPage } = useOmniscient();

  const [messages, setMessages] = useState([
    {
      role: 'model',
      content: "Hey! I'm **MindBot**. I'm here to listen and help you navigate tough moments.\n\n**How can I help you today?**",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [showCrisis, setShowCrisis] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const [suggestedAction, setSuggestedAction] = useState(null);
  const [dynamicSuggestions, setDynamicSuggestions] = useState([]);
  const [showContextDrawer, setShowContextDrawer] = useState(false);

  const messagesEndRef = useRef(null);
  const chatContainerRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => { setActiveModule('mindbot'); }, [setActiveModule]);

  const scrollToBottom = useCallback((behavior = 'smooth') => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  }, []);

  useEffect(() => { scrollToBottom(); }, [messages, scrollToBottom]);

  const handleScroll = () => {
    if (!chatContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = chatContainerRef.current;
    setShowScrollBtn(scrollHeight - scrollTop - clientHeight > 100);
  };

  useEffect(() => {
    if (user?._id && !user._id.startsWith('temp-')) { loadChatHistory(); }
    else { setHistoryLoaded(true); }
  }, [user]);

  const loadChatHistory = async () => {
    try {
      const { data } = await chatHistoryAPI.get(user._id);
      if (data?.length > 0) {
        setMessages(data.map((m) => ({
          role: m.role === 'assistant' ? 'model' : m.role,
          content: m.content,
          timestamp: new Date(m.timestamp),
        })));
      }
    } catch (e) { console.error('Error loading history:', e); }
    finally { setHistoryLoaded(true); }
  };

  const saveMessage = async (role, content) => {
    if (!user?._id || user._id.startsWith('temp-')) return;
    try { await chatHistoryAPI.add(user._id, role, content); }
    catch (e) { console.error('Error saving message:', e); }
  };

  const clearChat = async () => {
    try {
      await chatHistoryAPI.clear(user._id);
      setMessages([{
        role: 'model',
        content: "Chat cleared. How can I help you today?",
        timestamp: new Date(),
      }]);
      setSuggestedAction(null);
      toast.success('Chat history cleared');
      setShowClearConfirm(false);
    } catch (e) { console.error('Error clearing chat:', e); }
  };

  const handleSend = async (overrideText) => {
    const text = (overrideText || input).trim();
    if (!text || loading) return;

    const userMsg = { role: 'user', content: text, timestamp: new Date() };
    setMessages((p) => [...p, userMsg]);
    setInput('');
    setSuggestedAction(null);
    setDynamicSuggestions([]);
    saveMessage('user', text);
    inputRef.current?.focus();

    setLoading(true);
    const botMsgId = Date.now();
    let fullBotContent = '';

    setMessages(p => [...p, {
      id: botMsgId,
      role: 'model',
      content: '',
      timestamp: new Date(),
      isStreaming: true,
    }]);

    try {
      const history = messages.slice(-20).map((m) => ({
        role: m.role === 'model' ? 'assistant' : m.role,
        content: m.content,
      }));

      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          conversationHistory: history,
          userId: user?._id,
          activeModule: 'mindbot',
          timeOnPage: getTimeOnPage(),
          stream: true,
        }),
      });

      if (!response.ok) throw new Error('Failed to fetch');

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let isCrisis = false;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const dataStr = line.slice(6).trim();
            if (dataStr === '[DONE]') continue;

            try {
              const data = JSON.parse(dataStr);
              if (data.done) {
                isCrisis = isCrisis || data.isCrisis;
                if (data.suggestedAction && ACTION_BUTTONS[data.suggestedAction]) {
                  setSuggestedAction(data.suggestedAction);
                }
                if (Array.isArray(data.suggestions) && data.suggestions.length > 0) {
                  setDynamicSuggestions(data.suggestions.slice(0, 3));
                }
                continue;
              }

              if (data.content) {
                fullBotContent += data.content;
                isCrisis = isCrisis || data.isCrisis;
                setMessages(prev => prev.map(m =>
                  m.id === botMsgId ? { ...m, content: fullBotContent, isCrisis } : m
                ));
              }
            } catch (e) { /* skip */ }
          }
        }
      }

      setMessages(prev => prev.map(m =>
        m.id === botMsgId ? { ...m, isStreaming: false } : m
      ));
      saveMessage('assistant', fullBotContent);

      if (isCrisis) {
        setShowCrisis(true);
        toast.warning('Crisis support activated');
      }
      refreshContext();

    } catch (error) {
      console.error('Chat error:', error);
      toast.error('Unable to get a response.');
      setMessages(prev => prev.filter(m => m.id !== botMsgId));
    } finally {
      setLoading(false);
    }
  };

  const mdComponents = {
    p: ({ children }) => <p className="mb-2 last:mb-0 leading-relaxed text-sm md:text-base">{children}</p>,
    ul: ({ children }) => <ul className="list-disc ml-4 mb-2 space-y-1">{children}</ul>,
    li: ({ children }) => <li className="leading-relaxed text-sm md:text-base">{children}</li>,
    strong: ({ children }) => <span className="font-bold text-gray-900 dark:text-white">{children}</span>,
    a: (props) => (
      <Link to={props.href} className="text-primary-light dark:text-primary-dark underline decoration-primary-light/30 hover:decoration-primary-light transition-colors font-bold">
        {props.children}
      </Link>
    ),
  };

  return (
    <div className="min-h-screen bg-white dark:bg-background-dark transition-colors duration-500 font-sans antialiased text-gray-900 dark:text-gray-100">
      <Navbar />
      <div className="flex">
        <Sidebar />

        <main className="flex-1 lg:ml-64 flex flex-col h-[calc(100vh-4rem)] relative overflow-hidden bg-white dark:bg-background-dark">
          {/* Header */}
          <header className="px-5 py-3 border-b border-gray-100 dark:border-white/5 flex items-center justify-between sticky top-0 bg-white/80 dark:bg-background-dark/80 backdrop-blur-xl z-30 transition-all">
            <div className="flex items-center gap-3">
              <div className="relative group">
                <div className="w-9 h-9 rounded-xl bg-primary-light flex items-center justify-center shadow-lg shadow-primary-light/20 transition-transform group-hover:scale-105 active:scale-95 duration-200">
                  <Bot className="w-5 h-5 text-white" />
                </div>
                <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 rounded-full border-2 border-white dark:border-background-dark shadow-sm" />
              </div>
              <div>
                <h1 className="text-sm font-black tracking-tight leading-none mb-0.5">MindBot</h1>
                {contextLoading ? (
                  <div className="flex items-center gap-1 animate-pulse">
                    <Sparkles className="w-2.5 h-2.5 text-primary-light" />
                    <span className="text-[9px] font-black uppercase tracking-widest text-primary-light">Syncing...</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1">
                    <div className="w-1 h-1 rounded-full bg-emerald-500" />
                    <span className="text-[9px] font-bold uppercase tracking-widest text-gray-400">Live</span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {contextReady && (
                <button
                  onClick={() => setShowContextDrawer(!showContextDrawer)}
                  aria-label={showContextDrawer ? "Close insights" : "View emotional insights"}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-xl transition-all active:scale-95 border ${
                    showContextDrawer 
                      ? 'bg-primary-light text-white border-transparent' 
                      : 'bg-gray-50 dark:bg-white/5 text-primary-light border-primary-light/10 hover:border-primary-light/30'
                  }`}
                >
                  <BrainCircuit className={`w-3.5 h-3.5 ${!showContextDrawer && 'animate-pulse'}`} />
                  <span className="text-[10px] font-black uppercase tracking-widest">Insights</span>
                  <ChevronDown className={`w-3 h-3 transition-transform duration-300 ${showContextDrawer ? 'rotate-180' : ''}`} />
                </button>
              )}
              {user?._id && !user._id.startsWith('temp-') && messages.length > 1 && (
                <button
                  onClick={() => setShowClearConfirm(true)}
                  aria-label="Clear chat"
                  className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-all active:scale-95 duration-150"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </header>

          {/* Chat Canvas */}
          <div 
            ref={chatContainerRef} 
            onScroll={handleScroll} 
            className="flex-1 overflow-y-auto custom-scrollbar relative"
            aria-live="polite"
          >
            {/* Context Drawer (Polished) */}
            {showContextDrawer && (
              <div className="absolute top-2 right-4 z-50 animate-in fade-in zoom-in-95 slide-in-from-top-2 duration-200">
                <div className="w-72 bg-white/95 dark:bg-gray-900/95 backdrop-blur-2xl border border-gray-100 dark:border-white/10 rounded-2xl shadow-2xl overflow-hidden ring-1 ring-black/5">
                  <div className="px-4 py-3 border-b border-gray-100 dark:border-white/5 flex items-center justify-between bg-gray-50/50 dark:bg-white/5">
                    <span className="text-[10px] font-black uppercase tracking-widest text-gray-500 dark:text-gray-400">Soul Snapshot</span>
                    <button onClick={() => setShowContextDrawer(false)} className="p-1 hover:bg-gray-100 dark:hover:bg-white/10 rounded-full transition-colors">
                      <X className="w-3.5 h-3.5 text-gray-400" />
                    </button>
                  </div>
                  
                  <div className="p-4 space-y-4 overflow-y-auto max-h-[50vh] custom-scrollbar">
                    {TIER_CONFIG.map(tier => {
                      const data = liveContext[tier.key];
                      if (!data) return null;

                      let detail = '';
                      let statusClass = '';

                      if (tier.key === 'tier1_mood_pulse' && data.avg !== null) {
                        detail = `${data.trend} • Avg ${data.avg}`;
                        statusClass = data.trend === 'Improving' ? 'text-emerald-500 bg-emerald-500/10' : 'text-amber-500 bg-amber-500/10';
                      } else if (tier.key === 'tier2_clinical') {
                        detail = data.level?.toUpperCase();
                        statusClass = data.level === 'critical' ? 'text-red-500 bg-red-500/10' : 'text-blue-500 bg-blue-500/10';
                      } else if (tier.key === 'tier3_journal') {
                        detail = data.dominantEmotion || 'Reflecting...';
                        statusClass = 'text-purple-500 bg-purple-500/10';
                      } else if (tier.key === 'tier4_forum' && data.length > 0) {
                        detail = data[0].psychologicalTheme;
                        statusClass = 'text-blue-400 bg-blue-400/10';
                      } else if (tier.key === 'tier5_appointments') {
                        detail = data.upcoming ? 'Scheduled' : 'None';
                        statusClass = 'text-emerald-500 bg-emerald-500/10';
                      }

                      if (!detail) return null;

                      return (
                        <div key={tier.key} className="flex items-start gap-3">
                          <div className={`p-2 rounded-xl bg-white dark:bg-gray-800 shadow-sm border border-gray-100 dark:border-white/5 ${tier.color}`}>
                            {(() => {
                              const TierIcon = tier.icon;
                              return <TierIcon className="w-4 h-4" />;
                            })()}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-0.5">
                              <span className="text-[9px] font-black uppercase tracking-widest text-gray-400">{tier.label}</span>
                              <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-black tracking-tighter ${statusClass}`}>{detail.split(' • ')[0]}</span>
                            </div>
                            <div className="text-xs font-bold text-gray-700 dark:text-gray-200 truncate">
                              {tier.key === 'tier1_mood_pulse' ? detail.split(' • ')[1] : detail}
                            </div>
                          </div>
                        </div>
                      );
                    })}

                    {liveContext.tier7_narrative?.narrativeSummary && (
                      <div className="mt-1 p-3.5 rounded-xl bg-primary-light/5 border border-primary-light/10">
                        <div className="text-[9px] font-black uppercase tracking-widest text-primary-light mb-1.5">Narrative Arc</div>
                        <div className="text-[11px] leading-relaxed text-gray-600 dark:text-gray-400 font-medium italic">
                          "{liveContext.tier7_narrative.narrativeSummary.substring(0, 140)}..."
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="max-w-2xl mx-auto py-6 px-4 space-y-4">
              {messages.map((msg, i) => {
                const isUser = msg.role === 'user';
                return (
                  <div key={i} className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'} animate-in fade-in slide-in-from-bottom-1 duration-300`}>
                    <div className={`flex-shrink-0 w-8 h-8 rounded-xl flex items-center justify-center text-white shadow-md transition-transform active:scale-95 ${
                      isUser ? 'bg-primary-light' : msg.isCrisis ? 'bg-red-500' : 'bg-accent'
                    }`}>
                      {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                    </div>

                    <div className={`relative max-w-[85%] rounded-2xl px-4 py-2.5 transition-all ${
                      isUser
                        ? 'bg-primary-light text-white shadow-md rounded-tr-none'
                        : 'bg-gray-50 dark:bg-white/5 text-gray-800 dark:text-gray-100 border border-gray-100 dark:border-white/5 shadow-sm rounded-tl-none'
                    }`}>
                      {msg.isCrisis && (
                        <div className="flex items-center gap-1.5 text-red-600 dark:text-red-400 text-[9px] font-black uppercase tracking-widest mb-1.5">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Crisis Support
                        </div>
                      )}
                      <div className={`prose prose-sm md:prose-base max-w-none ${isUser ? 'prose-invert' : 'dark:prose-invert'}`}>
                        <ReactMarkdown components={mdComponents}>{msg.content}</ReactMarkdown>
                      </div>
                      
                      {msg.isStreaming && !msg.content && (
                        <div className="flex items-center gap-1.5 py-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-primary-light/50 animate-bounce [animation-delay:-0.3s]" />
                          <span className="w-1.5 h-1.5 rounded-full bg-primary-light/50 animate-bounce [animation-delay:-0.15s]" />
                          <span className="w-1.5 h-1.5 rounded-full bg-primary-light/50 animate-bounce" />
                        </div>
                      )}
                      
                      <div className={`text-[9px] mt-1.5 font-black uppercase tracking-widest opacity-30 ${isUser ? 'text-right' : ''}`}>
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Suggestions */}
              {dynamicSuggestions.length > 0 && !loading && (
                <div className="flex flex-wrap gap-2 justify-center py-2 animate-in fade-in slide-in-from-bottom-2 duration-500">
                  {dynamicSuggestions.map((s, i) => (
                    <button
                      key={i}
                      onClick={() => handleSend(s)}
                      className="px-4 py-2 bg-white dark:bg-white/5 border border-primary-light/10 rounded-full text-[10px] font-black uppercase tracking-widest text-primary-light hover:bg-primary-light hover:text-white transition-all active:scale-95 duration-200 shadow-sm"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}

              {/* Actions */}
              {suggestedAction && ACTION_BUTTONS[suggestedAction] && (() => {
                const action = ACTION_BUTTONS[suggestedAction];
                const ActionIcon = action.icon;
                return (
                  <div className="flex justify-center py-2 animate-in zoom-in duration-300">
                    <button
                      onClick={() => { navigate(action.path); setSuggestedAction(null); }}
                      className={`${action.color} text-white px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg hover:shadow-xl transition-all active:scale-95 duration-200 flex items-center gap-2`}
                    >
                      {ActionIcon && <ActionIcon className="w-4 h-4" />}
                      {action.label}
                    </button>
                  </div>
                );
              })()}

              <div ref={messagesEndRef} />
            </div>
          </div>

          {/* Input Area */}
          <footer className="px-5 py-5 border-t border-gray-100 dark:border-white/5 bg-white dark:bg-background-dark/80 backdrop-blur-xl">
            <div className="max-w-2xl mx-auto space-y-4">
              {messages.length <= 2 && !loading && (
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 px-1">
                  {SUGGESTIONS.map((s, i) => {
                    const SuggestionIcon = s.icon;
                    return (
                      <button
                        key={i}
                        onClick={() => handleSend(s.label)}
                        className="flex-shrink-0 flex items-center gap-2 px-4 py-2 bg-gray-50 dark:bg-white/5 border border-transparent rounded-xl text-[10px] font-black uppercase tracking-widest text-gray-500 dark:text-gray-400 hover:bg-white dark:hover:bg-white/10 hover:shadow-sm transition-all active:scale-95 duration-200"
                      >
                        <SuggestionIcon className={`w-3.5 h-3.5 ${s.color}`} />
                        {s.label}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="relative group">
                <div className="flex items-end gap-2 bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-2xl p-2 pl-4 transition-all focus-within:bg-white dark:focus-within:bg-gray-900 focus-within:ring-2 focus-within:ring-primary-light/10 focus-within:border-primary-light/30 shadow-sm">
                  <textarea
                    ref={inputRef}
                    value={input}
                    onChange={(e) => {
                      setInput(e.target.value);
                      e.target.style.height = 'auto';
                      e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                    placeholder="Message..."
                    rows={1}
                    className="flex-1 py-2 bg-transparent text-sm md:text-base text-gray-800 dark:text-white placeholder:text-gray-400 focus:outline-none resize-none leading-relaxed"
                    style={{ minHeight: '28px', maxHeight: '120px' }}
                    aria-label="Message MindBot"
                  />
                  <button
                    onClick={() => handleSend()}
                    disabled={!input.trim() || loading}
                    aria-label="Send"
                    className="w-10 h-10 rounded-xl bg-primary-light text-white flex items-center justify-center hover:bg-teal-600 disabled:opacity-20 transition-all active:scale-90 duration-200 flex-shrink-0"
                  >
                    {loading ? <Loader className="w-4 h-4 animate-spin" /> : <SendIcon className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <div className="flex justify-between items-center px-1 text-[9px] font-black uppercase tracking-widest text-gray-400">
                <span className="flex items-center gap-1">
                  <Shield className="w-2.5 h-2.5 text-emerald-500/50" />
                  Secure
                </span>
                <button onClick={() => setShowCrisis(true)} className="text-red-400 hover:text-red-500 transition-colors">
                  Urgent Support
                </button>
              </div>
            </div>
          </footer>
        </main>
      </div>

      {showCrisis && <CrisisAlert onClose={() => setShowCrisis(false)} />}

      <ConfirmationModal
        isOpen={showClearConfirm}
        onClose={() => setShowClearConfirm(false)}
        onConfirm={clearChat}
        title="Clear Conversation"
        message="This will delete your entire chat history with MindBot."
        confirmText="Clear All"
        variant="danger"
      />

      {showScrollBtn && (
        <button
          onClick={() => scrollToBottom()}
          aria-label="Scroll to bottom"
          className="fixed bottom-32 right-8 lg:right-12 z-40 w-10 h-10 rounded-xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-white/10 shadow-xl flex items-center justify-center text-primary-light hover:bg-primary-light hover:text-white transition-all active:scale-90 animate-bounce duration-1000"
        >
          <ChevronDown className="w-5 h-5" />
        </button>
      )}

      <style>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.05); border-radius: 10px; }
        .dark .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.05); }
      `}
      </style>
    </div>
  );
}
