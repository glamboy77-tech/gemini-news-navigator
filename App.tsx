
import React, { useState, useRef, useEffect } from 'react';
import { fetchNewsWithGemini } from './geminiService';
import { ChatMessage, NewsArticle } from './types';
import NewsCard from './components/NewsCard';

const PRESET_TOPICS = [
  "최신 IT 뉴스",
  "삼성전자 주가 현황",
  "AI 인공지능 트렌드",
  "오늘의 글로벌 경제",
  "스포츠 주요 소식"
];

const App: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: "안녕하세요! Gemini 기반의 뉴스 네비게이터입니다. 궁금하신 최신 뉴스나 트렌드에 대해 물어보시면 실시간으로 검색하여 알려드릴게요."
    }
  ]);
  const [input, setInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  const [savedNews, setSavedNews] = useState<NewsArticle[]>([]);
  const [showSidebar, setShowSidebar] = useState(true);
  const [activeTab, setActiveTab] = useState<'history' | 'saved'>('history');

  const scrollRef = useRef<HTMLDivElement>(null);

  // 로컬 스토리지 데이터 로드
  useEffect(() => {
    const savedH = localStorage.getItem('news_history');
    if (savedH) setSearchHistory(JSON.parse(savedH));
    
    const savedN = localStorage.getItem('news_saved');
    if (savedN) setSavedNews(JSON.parse(savedN));
    
    // 모바일에서는 초기 사이드바 숨김
    if (window.innerWidth < 1024) setShowSidebar(false);
  }, []);

  // 데이터 변경 시 로컬 스토리지 업데이트
  useEffect(() => {
    localStorage.setItem('news_history', JSON.stringify(searchHistory));
  }, [searchHistory]);

  useEffect(() => {
    localStorage.setItem('news_saved', JSON.stringify(savedNews));
  }, [savedNews]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async (query: string = input) => {
    if (!query.trim() || isProcessing) return;

    const userMessage: ChatMessage = { role: 'user', content: query, timestamp: Date.now() };
    const loadingMessage: ChatMessage = { role: 'assistant', content: '', isLoading: true };

    // 히스토리에 추가 (중복 제거 및 최상단)
    setSearchHistory(prev => [query, ...prev.filter(h => h !== query)].slice(0, 15));
    
    setMessages(prev => [...prev, userMessage, loadingMessage]);
    setInput('');
    setIsProcessing(true);

    // 모바일에서 검색 시작 시 사이드바 닫기
    if (window.innerWidth < 1024) setShowSidebar(false);

    try {
      const result = await fetchNewsWithGemini(query);
      
      setMessages(prev => {
        const updated = [...prev];
        updated[updated.length - 1] = {
          role: 'assistant',
          content: result.text,
          sources: result.sources,
          isLoading: false,
          timestamp: Date.now()
        };
        return updated;
      });
    } catch (error) {
      setMessages(prev => {
        const updated = [...prev];
        updated[updated.length - 1] = {
          role: 'assistant',
          content: "죄송합니다. 뉴스를 가져오는 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.",
          isLoading: false
        };
        return updated;
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const saveNews = (article: NewsArticle) => {
    if (savedNews.find(s => s.content === article.content)) return;
    setSavedNews(prev => [article, ...prev]);
  };

  const deleteSavedNews = (id: string) => {
    setSavedNews(prev => prev.filter(s => s.id !== id));
  };

  const clearHistory = () => {
    if(window.confirm("모든 검색 기록을 삭제하시겠습니까?")) {
      setSearchHistory([]);
    }
  };

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 overflow-hidden font-sans">
      {/* Sidebar overlay for mobile */}
      {showSidebar && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden" 
          onClick={() => setShowSidebar(false)}
        ></div>
      )}

      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-72 bg-slate-900 border-r border-slate-800 transition-transform duration-300 transform ${showSidebar ? 'translate-x-0' : '-translate-x-full'} lg:relative lg:translate-x-0 shadow-2xl`}>
        <div className="flex flex-col h-full">
          <div className="p-6 border-b border-slate-800 flex items-center justify-between">
            <h2 className="text-lg font-bold flex items-center space-x-2">
              <span className="w-2 h-6 bg-blue-500 rounded-full"></span>
              <span>뉴스 대시보드</span>
            </h2>
            <button onClick={() => setShowSidebar(false)} className="lg:hidden text-slate-500 hover:text-white">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
          
          <div className="flex border-b border-slate-800">
            <button 
              onClick={() => setActiveTab('history')}
              className={`flex-1 py-3 text-xs font-bold transition-all ${activeTab === 'history' ? 'text-blue-400 border-b-2 border-blue-400 bg-blue-400/5' : 'text-slate-500 hover:text-slate-300'}`}
            >
              검색 기록
            </button>
            <button 
              onClick={() => setActiveTab('saved')}
              className={`flex-1 py-3 text-xs font-bold transition-all ${activeTab === 'saved' ? 'text-yellow-400 border-b-2 border-yellow-400 bg-yellow-400/5' : 'text-slate-500 hover:text-slate-300'}`}
            >
              저장됨 ({savedNews.length})
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
            {activeTab === 'history' ? (
              <div className="space-y-1">
                {searchHistory.length > 0 ? (
                  <>
                    {searchHistory.map((item, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSend(item)}
                        className="w-full text-left px-3 py-2.5 text-sm text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-all truncate flex items-center group"
                      >
                        <svg className="w-3.5 h-3.5 mr-2 text-slate-600 group-hover:text-blue-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                        <span className="truncate">{item}</span>
                      </button>
                    ))}
                    <button onClick={clearHistory} className="w-full mt-4 text-[10px] text-slate-600 hover:text-red-400 font-bold uppercase tracking-widest py-2 transition-colors">기록 모두 삭제</button>
                  </>
                ) : (
                  <p className="text-center text-slate-600 text-xs py-10">최근 검색 기록이 없습니다.</p>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {savedNews.length > 0 ? (
                  savedNews.map((item) => (
                    <div key={item.id} className="p-3 bg-slate-800/50 rounded-xl border border-slate-700/50 hover:border-slate-600 transition-all group">
                      <p className="text-xs text-slate-300 line-clamp-2 mb-2 leading-relaxed">{item.content.replace(/[#*]/g, '')}</p>
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] text-slate-500 font-medium">{new Date(item.timestamp).toLocaleDateString()}</span>
                        <div className="flex space-x-2">
                          <button 
                            onClick={() => {
                              setMessages([{ role: 'assistant', content: item.content, sources: item.sources }]);
                              if(window.innerWidth < 1024) setShowSidebar(false);
                            }}
                            className="text-[10px] text-blue-400 hover:text-blue-300 font-bold px-2 py-1 bg-blue-400/10 rounded"
                          >
                            보기
                          </button>
                          <button 
                            onClick={() => deleteSavedNews(item.id)}
                            className="text-[10px] text-red-400 hover:text-red-300 font-bold px-2 py-1 bg-red-400/10 rounded"
                          >
                            삭제
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-center text-slate-600 text-xs py-10">저장된 뉴스가 없습니다.</p>
                )}
              </div>
            )}
          </div>
          
          <div className="p-4 border-t border-slate-800 bg-slate-900/50">
             <div className="flex items-center justify-between p-3 bg-blue-600/10 rounded-xl border border-blue-500/20">
                <div className="flex items-center">
                   <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse mr-2"></div>
                   <span className="text-[11px] font-bold text-blue-400 uppercase tracking-tighter">Gemini Online</span>
                </div>
                <span className="text-[10px] text-slate-500">v3.0.4</span>
             </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col relative min-w-0">
        {/* Mobile Navbar Toggle */}
        {!showSidebar && (
          <button 
            onClick={() => setShowSidebar(true)}
            className="lg:hidden absolute top-5 left-5 z-40 p-2.5 bg-slate-800/80 backdrop-blur-md rounded-xl text-slate-300 border border-slate-700 shadow-2xl"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
          </button>
        )}

        <div className="flex flex-col h-full max-w-4xl mx-auto w-full px-4 md:px-6 py-4 md:py-6">
          {/* Header */}
          <header className="flex items-center justify-between mb-8 pb-4 border-b border-slate-800/50">
            <div className="flex items-center space-x-3 ml-14 lg:ml-0">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg transform rotate-3 hover:rotate-0 transition-all duration-300">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" /></svg>
              </div>
              <div>
                <h1 className="text-xl font-black bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400 tracking-tight">
                  Gemini 뉴스 네비게이터
                </h1>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-[0.2em]">KOREAN INSIGHT ENGINE</p>
              </div>
            </div>
            <div className="hidden sm:block">
               <button 
                onClick={() => setMessages([{ role: 'assistant', content: "대화가 초기화되었습니다. 어떤 뉴스를 찾아드릴까요?" }])}
                className="text-xs text-slate-500 hover:text-slate-300 font-bold uppercase tracking-widest px-3 py-2 border border-slate-800 rounded-lg hover:bg-slate-900 transition-all"
               >
                 새 대화
               </button>
            </div>
          </header>

          {/* Chat Container */}
          <div 
            ref={scrollRef}
            className="flex-1 overflow-y-auto pr-2 space-y-4 custom-scrollbar"
          >
            {messages.map((msg, index) => (
              <NewsCard 
                key={index} 
                message={msg} 
                onSave={saveNews}
                isSaved={savedNews.some(s => s.content === msg.content)}
              />
            ))}
            
            {messages.length === 1 && (
              <div className="flex flex-col items-center justify-center py-10 space-y-6 animate-fade-in">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full max-w-lg">
                  {PRESET_TOPICS.map((topic, i) => (
                    <button
                      key={i}
                      onClick={() => handleSend(topic)}
                      disabled={isProcessing}
                      className="px-4 py-3 bg-slate-900/50 hover:bg-slate-800 text-slate-300 text-sm rounded-xl border border-slate-800 hover:border-blue-500/50 transition-all active:scale-95 text-left flex items-center group"
                    >
                      <span className="w-1.5 h-1.5 bg-blue-500 rounded-full mr-3 opacity-50 group-hover:opacity-100 transition-opacity"></span>
                      {topic}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Input Area */}
          <footer className="mt-6 pt-4 border-t border-slate-800/50">
            <form 
              onSubmit={(e) => { e.preventDefault(); handleSend(); }}
              className="relative flex items-center bg-slate-900/80 backdrop-blur-md rounded-2xl p-2 border border-slate-800 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10 transition-all shadow-2xl"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="검색할 뉴스 주제를 입력하세요..."
                className="flex-1 bg-transparent border-none focus:ring-0 text-slate-100 px-4 py-4 placeholder-slate-600 outline-none text-base"
                disabled={isProcessing}
              />
              <button
                type="submit"
                disabled={!input.trim() || isProcessing}
                className={`p-4 rounded-xl transition-all duration-300 ${
                  !input.trim() || isProcessing 
                    ? 'text-slate-700 bg-slate-800 cursor-not-allowed opacity-50' 
                    : 'text-white bg-blue-600 hover:bg-blue-500 shadow-xl shadow-blue-500/20 active:scale-90'
                }`}
              >
                {isProcessing ? (
                  <svg className="animate-spin h-6 w-6 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                ) : (
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                )}
              </button>
            </form>
            <p className="text-[9px] text-center text-slate-600 mt-4 uppercase tracking-[0.3em] font-medium">
              Powered by Google Gemini 3 Flash • Real-time Grounding Enabled
            </p>
          </footer>
        </div>
      </main>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #334155; }
        @keyframes fade-in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fade-in { animation: fade-in 0.6s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
      `}</style>
    </div>
  );
};

export default App;
