
import React, { useMemo, useState } from 'react';
import { ChatMessage, NewsArticle } from '../types';
import { marked } from 'marked';

interface NewsCardProps {
  message: ChatMessage;
  onSave?: (article: NewsArticle) => void;
  isSaved?: boolean;
}

const NewsCard: React.FC<NewsCardProps> = ({ message, onSave, isSaved }) => {
  const isAssistant = message.role === 'assistant';
  const [copied, setCopied] = useState(false);

  const renderedContent = useMemo(() => {
    if (!message.content) return '';
    return marked.parse(message.content, { 
      breaks: true,
      gfm: true
    }) as string;
  }, [message.content]);

  const handleShare = () => {
    const textToCopy = `[Gemini 뉴스 봇 요약]\n\n${message.content}\n\n참조 출처:\n${message.sources?.map(s => `- ${s.title}: ${s.uri}`).join('\n')}`;
    navigator.clipboard.writeText(textToCopy).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleSaveClick = () => {
    if (onSave && isAssistant && !message.isLoading) {
      onSave({
        id: Math.random().toString(36).substr(2, 9),
        content: message.content,
        timestamp: Date.now(),
        sources: message.sources || [],
        topic: "뉴스 요약"
      });
    }
  };

  return (
    <div className={`flex w-full mb-6 ${isAssistant ? 'justify-start' : 'justify-end'}`}>
      <div className={`max-w-[90%] md:max-w-[85%] rounded-2xl p-5 shadow-lg border transition-all ${
        isAssistant 
          ? 'bg-slate-800 border-slate-700 text-slate-200 rounded-tl-none' 
          : 'bg-blue-600 border-blue-500 text-white rounded-tr-none'
      }`}>
        {message.isLoading ? (
          <div className="flex items-center space-x-2 py-2">
            <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
            <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
            <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
            <span className="text-sm text-slate-400 ml-2 font-medium">실시간 검색 및 분석 중...</span>
          </div>
        ) : (
          <>
            <div 
              className={`news-content prose prose-invert max-w-none leading-relaxed text-[15px] md:text-base`}
              dangerouslySetInnerHTML={{ __html: renderedContent }}
            />
            
            {message.sources && message.sources.length > 0 && (
              <div className="mt-4 pt-4 border-t border-slate-700/50">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3 flex items-center">
                  <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M12.586 4.586a2 2 0 112.828 2.828l-3 3a2 2 0 01-2.828 0 1 1 0 00-1.414 1.414 4 4 0 005.656 0l3-3a4 4 0 00-5.656-5.656l-1.5 1.5a1 1 0 101.414 1.414l1.5-1.5zm-5 5a2 2 0 012.828 0 1 1 0 101.414-1.414 4 4 0 00-5.656 0l-3 3a4 4 0 105.656 5.656l1.5-1.5a1 1 0 10-1.414-1.414l-1.5 1.5a2 2 0 11-2.828-2.828l3-3z" clipRule="evenodd" /></svg>
                  참조 출처
                </p>
                <div className="flex flex-wrap gap-2">
                  {message.sources.map((source, idx) => (
                    <a 
                      key={idx}
                      href={source.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] bg-slate-900/60 hover:bg-slate-700 text-blue-400 hover:text-blue-300 px-2.5 py-1.5 rounded-md border border-slate-700/50 transition-all truncate max-w-[180px] inline-block"
                      title={source.title}
                    >
                      {source.title}
                    </a>
                  ))}
                </div>
              </div>
            )}

            {isAssistant && (
              <div className="mt-4 flex items-center justify-end space-x-3 pt-3 border-t border-slate-700/30">
                <button 
                  onClick={handleSaveClick}
                  disabled={isSaved}
                  className={`flex items-center text-[11px] px-3 py-1.5 rounded-md transition-all ${
                    isSaved 
                      ? 'text-yellow-500 bg-yellow-500/10 border border-yellow-500/30' 
                      : 'text-slate-400 hover:text-white bg-slate-700/50 hover:bg-slate-700 border border-slate-600'
                  }`}
                >
                  <svg className={`w-3.5 h-3.5 mr-1.5 ${isSaved ? 'fill-current' : 'fill-none'}`} stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" /></svg>
                  {isSaved ? '저장됨' : '저장하기'}
                </button>
                <button 
                  onClick={handleShare}
                  className="flex items-center text-[11px] text-slate-400 hover:text-white px-3 py-1.5 rounded-md bg-slate-700/50 hover:bg-slate-700 border border-slate-600 transition-all"
                >
                  <svg className="w-3.5 h-3.5 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" /></svg>
                  {copied ? '복사됨!' : '공유하기'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
      <style>{`
        .news-content h1, .news-content h2, .news-content h3 { color: #f1f5f9; font-weight: 700; margin-top: 1.25rem; margin-bottom: 0.5rem; line-height: 1.3; }
        .news-content h1 { font-size: 1.25rem; }
        .news-content h2 { font-size: 1.15rem; border-left: 3px solid #3b82f6; padding-left: 0.75rem; margin-left: -1rem; }
        .news-content h3 { font-size: 1.05rem; color: #94a3b8; }
        .news-content p { margin-bottom: 0.85rem; }
        .news-content ul, .news-content ol { margin-left: 1.25rem; margin-bottom: 1rem; list-style-type: none; }
        .news-content li { margin-bottom: 0.4rem; position: relative; }
        .news-content ul li::before { content: "•"; color: #3b82f6; font-weight: bold; position: absolute; left: -1rem; }
        .news-content strong { font-weight: 700; color: #3b82f6; }
        .justify-end .news-content strong { color: #fff; text-decoration: underline; text-underline-offset: 2px; }
        .news-content blockquote { border-left: 4px solid #334155; padding: 0.5rem 1rem; background: rgba(15, 23, 42, 0.3); font-style: italic; color: #94a3b8; margin: 1.25rem 0; border-radius: 0 0.5rem 0.5rem 0; }
        .news-content hr { border: 0; border-top: 1px solid #334155; margin: 1.5rem 0; }
      `}</style>
    </div>
  );
};

export default NewsCard;
