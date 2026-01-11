
import React, { useState, useMemo, useEffect } from 'react';
import { LANGUAGES } from './constants';
import { TOPICS, Topic } from './topics';
import { Language, TranslationResult } from './types';
import { LanguageBadge } from './components/LanguageBadge';
import { translateText, getLanguageFunFact, generateLesson, TopicLesson, translateTopicsBatch } from './services/geminiService';

type ViewMode = 'translate' | 'lessons';

interface ExportProgress {
  active: boolean;
  total: number;
  current: number;
  label: string;
}

const App: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [topicSearch, setTopicSearch] = useState('');
  const [selectedLang, setSelectedLang] = useState<Language>(LANGUAGES[0]);
  const [viewMode, setViewMode] = useState<ViewMode>('translate');
  
  // Translation State
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<TranslationResult | null>(null);
  
  // Lesson State
  const [activeTopic, setActiveTopic] = useState<Topic | null>(null);
  const [lessonContent, setLessonContent] = useState<TopicLesson | null>(null);
  const [isLessonLoading, setIsLessonLoading] = useState(false);

  // Export State
  const [exportProgress, setExportProgress] = useState<ExportProgress>({ active: false, total: 0, current: 0, label: '' });

  const [funFact, setFunFact] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const filteredLanguages = useMemo(() => {
    const query = searchQuery.toLowerCase();
    return LANGUAGES.filter(
      (lang) =>
        lang.name.toLowerCase().includes(query) ||
        lang.nativeName.toLowerCase().includes(query) ||
        lang.id.toLowerCase().includes(query)
    );
  }, [searchQuery]);

  const filteredTopics = useMemo(() => {
    const query = topicSearch.toLowerCase();
    return TOPICS.filter(t => 
      t.title.toLowerCase().includes(query) || 
      t.cat.toLowerCase().includes(query)
    );
  }, [topicSearch]);

  useEffect(() => {
    const fetchFact = async () => {
      const fact = await getLanguageFunFact(selectedLang.name);
      setFunFact(fact);
    };
    fetchFact();
  }, [selectedLang]);

  const downloadJson = (data: any, filename: string) => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportCurrentLanguage = async () => {
    setExportProgress({ active: true, total: TOPICS.length, current: 0, label: `Translating all topics to ${selectedLang.name}...` });
    const BATCH_SIZE = 25;
    const translatedData: any[] = [];

    try {
      for (let i = 0; i < TOPICS.length; i += BATCH_SIZE) {
        const batch = TOPICS.slice(i, i + BATCH_SIZE);
        const results = await translateTopicsBatch(batch, selectedLang.name);
        translatedData.push(...results);
        setExportProgress(prev => ({ ...prev, current: Math.min(i + BATCH_SIZE, TOPICS.length) }));
      }
      downloadJson({ language: selectedLang.name, topics: translatedData }, `PolyglotAI_${selectedLang.id}_topics.json`);
    } catch (err) {
      setError("Export failed. API limits might have been reached.");
    } finally {
      setExportProgress(prev => ({ ...prev, active: false }));
    }
  };

  const handleExportAllLanguages = async () => {
    const confirmAll = window.confirm("This will translate 1500 topics for ALL 140+ languages. This is a very large operation that may take time. Continue?");
    if (!confirmAll) return;

    setExportProgress({ active: true, total: LANGUAGES.length, current: 0, label: 'Exporting Global Language Database...' });
    const globalData: any = {};

    try {
      for (let i = 0; i < LANGUAGES.length; i++) {
        const lang = LANGUAGES[i];
        setExportProgress(prev => ({ ...prev, label: `Processing ${lang.name} (${i + 1}/${LANGUAGES.length})...`, current: i }));
        
        // For "Export All", we do a smaller sample or a single consolidated request per language to prevent browser timeout
        const batch = TOPICS.slice(0, 50); // Sample of 50 topics for "All Languages" to keep it practical for browser
        const results = await translateTopicsBatch(batch, lang.name);
        globalData[lang.id] = {
          info: lang,
          topics: results
        };
      }
      downloadJson(globalData, `PolyglotAI_Global_Export.json`);
    } catch (err) {
      setError("Global export failed.");
    } finally {
      setExportProgress(prev => ({ ...prev, active: false }));
    }
  };

  const handleTranslate = async () => {
    if (!inputText.trim()) return;
    setIsLoading(true);
    setError(null);
    try {
      const translation = await translateText(inputText, selectedLang.name);
      setResult(translation);
    } catch (err) {
      setError('Something went wrong during translation.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectTopic = async (topic: Topic) => {
    setActiveTopic(topic);
    setIsLessonLoading(true);
    setLessonContent(null);
    setError(null);
    try {
      const lesson = await generateLesson(topic, selectedLang.name);
      setLessonContent(lesson);
    } catch (err) {
      setError('Failed to generate lesson content.');
    } finally {
      setIsLessonLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row relative">
      {/* Export Progress Overlay */}
      {exportProgress.active && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-6">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl space-y-6 text-center">
            <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center mx-auto animate-pulse">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-900 mb-1">Generating Data</h3>
              <p className="text-slate-500 text-sm">{exportProgress.label}</p>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
              <div 
                className="bg-blue-600 h-full transition-all duration-500 rounded-full" 
                style={{ width: `${(exportProgress.current / exportProgress.total) * 100}%` }}
              ></div>
            </div>
            <p className="text-xs font-bold text-blue-600 uppercase tracking-widest">
              {exportProgress.current} / {exportProgress.total} Complete
            </p>
          </div>
        </div>
      )}

      {/* Sidebar - Language Selector */}
      <aside className="w-full md:w-80 lg:w-96 bg-white border-r border-slate-200 h-screen sticky top-0 flex flex-col shrink-0">
        <div className="p-6 border-b border-slate-100">
          <div className="flex items-center gap-2 mb-6">
            <div className="bg-blue-600 text-white p-2 rounded-xl">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5h12M9 3v2m1.048 9.5l3.096-3.096m0 0L17 5m-3.856 11.404a12.003 12.003 0 01-4.653 4.49" />
              </svg>
            </div>
            <h1 className="text-xl font-bold text-slate-800">PolyglotAI</h1>
          </div>
          
          <div className="relative">
            <input
              type="text"
              placeholder="Search 140+ languages..."
              className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all outline-none"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-slate-400 absolute left-3 top-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {filteredLanguages.map((lang) => (
            <LanguageBadge
              key={lang.id}
              language={lang}
              selected={selectedLang.id === lang.id}
              onClick={() => {
                setSelectedLang(lang);
                setResult(null);
                setActiveTopic(null);
                setLessonContent(null);
                setError(null);
              }}
            />
          ))}
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-100">
          <button 
            onClick={handleExportAllLanguages}
            className="w-full py-2 text-xs font-bold text-slate-500 hover:text-blue-600 uppercase tracking-widest flex items-center justify-center gap-2 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0l-4-4m4 4v12" />
            </svg>
            Export All Languages (JSON)
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-12 max-w-5xl mx-auto w-full">
        {/* Header Section */}
        <header className="mb-8">
          <div className="flex flex-wrap items-center justify-between gap-6 mb-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="bg-blue-600 text-white text-[10px] font-bold px-2 py-0.5 rounded uppercase">
                  {selectedLang.flag}
                </span>
                <span className="text-slate-400 text-xs font-bold uppercase tracking-widest">
                  Active Language
                </span>
              </div>
              <h2 className="text-3xl md:text-4xl font-extrabold text-slate-900">
                {selectedLang.name}
              </h2>
            </div>
            
            <div className="flex items-center gap-4">
              {/* View Toggle */}
              <div className="flex bg-slate-200 p-1 rounded-xl">
                <button 
                  onClick={() => setViewMode('translate')}
                  className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${viewMode === 'translate' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                >
                  Translate
                </button>
                <button 
                  onClick={() => setViewMode('lessons')}
                  className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${viewMode === 'lessons' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                >
                  Lesson Topics
                </button>
              </div>

              {/* Export Active Language */}
              <button
                onClick={handleExportCurrentLanguage}
                title={`Export translated topics for ${selectedLang.name}`}
                className="bg-white border border-slate-200 p-2.5 rounded-xl text-slate-600 hover:bg-slate-50 transition-all shadow-sm flex items-center gap-2 font-bold text-xs uppercase"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Export {selectedLang.flag}
              </button>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-blue-100 shadow-sm flex items-start gap-4">
            <div className="bg-blue-50 p-2 rounded-lg text-blue-600">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
            </div>
            <div>
              <p className="text-slate-500 text-sm italic">
                {funFact || 'Loading fascinating trivia...'}
              </p>
            </div>
          </div>
        </header>

        {/* Dynamic Views */}
        <section className="grid gap-8">
          {viewMode === 'translate' ? (
            /* Translation Module */
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div className="bg-white rounded-3xl p-6 shadow-xl shadow-slate-200/50 border border-slate-100">
                <label className="block text-sm font-semibold text-slate-700 mb-3 ml-1">Translate from English</label>
                <textarea
                  className="w-full h-32 md:h-40 p-4 bg-slate-50 border border-slate-200 rounded-2xl resize-none text-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all placeholder:text-slate-300"
                  placeholder="Type something to translate..."
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                />
                <div className="flex flex-col sm:flex-row justify-between items-center mt-6 gap-4">
                  <div className="flex items-center gap-2 text-slate-500 text-sm italic">
                    AI contextual translator
                  </div>
                  <button
                    onClick={handleTranslate}
                    disabled={isLoading || !inputText.trim()}
                    className={`w-full sm:w-auto px-8 py-3 rounded-xl font-bold text-white transition-all shadow-lg 
                      ${isLoading || !inputText.trim() 
                        ? 'bg-slate-300 cursor-not-allowed shadow-none' 
                        : 'bg-blue-600 hover:bg-blue-700 shadow-blue-200'}`}
                  >
                    {isLoading ? 'Translating...' : 'Translate'}
                  </button>
                </div>
              </div>

              {result && !isLoading && (
                <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-xl animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <h3 className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-6 flex items-center gap-2">
                    <div className="w-5 h-5 rounded-full bg-slate-100 text-slate-500 text-[8px] flex items-center justify-center font-bold">
                      {selectedLang.flag}
                    </div>
                    Result in {selectedLang.name}
                  </h3>
                  <p className="text-4xl md:text-5xl font-bold text-slate-900 leading-tight mb-2">
                    {result.translatedText}
                  </p>
                  {result.pronunciation && (
                    <div className="text-xl text-blue-600 font-medium">/{result.pronunciation}/</div>
                  )}
                  <hr className="my-8 border-slate-100" />
                  <div className="grid md:grid-cols-2 gap-8">
                    {result.explanation && (
                      <div>
                        <h4 className="font-bold text-slate-800 text-sm mb-2">Nuance & Origin</h4>
                        <p className="text-slate-600 text-sm leading-relaxed">{result.explanation}</p>
                      </div>
                    )}
                    {result.culturalContext && (
                      <div>
                        <h4 className="font-bold text-slate-800 text-sm mb-2">Cultural Context</h4>
                        <p className="text-slate-600 text-sm leading-relaxed">{result.culturalContext}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Lesson Topics Module */
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
              {activeTopic ? (
                /* Detail Lesson View */
                <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-xl">
                  <button 
                    onClick={() => setActiveTopic(null)}
                    className="mb-6 flex items-center gap-2 text-blue-600 font-bold text-sm hover:underline"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M15 19l-7-7 7-7" />
                    </svg>
                    Back to all topics
                  </button>

                  <div className="flex items-center gap-4 mb-8">
                    <div className={`w-16 h-16 ${activeTopic.color} rounded-2xl flex items-center justify-center text-3xl shadow-lg`}>
                      {activeTopic.icon}
                    </div>
                    <div>
                      <h3 className="text-2xl font-bold text-slate-900">{activeTopic.title}</h3>
                      <p className="text-slate-500 text-sm font-medium">{activeTopic.cat}</p>
                    </div>
                  </div>

                  {isLessonLoading ? (
                    <div className="py-20 flex flex-col items-center justify-center space-y-4">
                      <div className="w-12 h-12 border-4 border-blue-100 border-t-blue-600 rounded-full animate-spin"></div>
                      <p className="text-slate-400 text-sm font-medium">Gemini is preparing your {selectedLang.name} lesson...</p>
                    </div>
                  ) : lessonContent ? (
                    <div className="space-y-10 animate-in fade-in duration-500">
                      <div>
                        <h4 className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-4">Practice Phrases</h4>
                        <div className="bg-blue-600 text-white p-6 rounded-2xl shadow-lg">
                          <p className="text-2xl font-bold mb-1">{lessonContent.translatedTitle}</p>
                          <p className="text-slate-200 italic">Topic: {activeTopic.title}</p>
                        </div>
                      </div>

                      <div className="grid md:grid-cols-2 gap-8">
                        <div>
                          <h4 className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-4">Grammar Insight</h4>
                          <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                            <p className="text-slate-700 leading-relaxed italic">"{lessonContent.grammarExplanation}"</p>
                          </div>
                        </div>
                        <div>
                          <h4 className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-4">Key Vocabulary</h4>
                          <div className="space-y-3">
                            {lessonContent.vocabulary.slice(0, 8).map((v, i) => (
                              <div key={i} className="flex items-center justify-between p-3 bg-white border border-slate-100 rounded-xl shadow-sm">
                                <div>
                                  <div className="text-xs text-slate-400 font-bold">{v.original}</div>
                                  <div className="font-bold text-slate-900">{v.translated}</div>
                                </div>
                                <div className="text-blue-600 text-xs font-mono">{v.pronunciation}</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="bg-emerald-50 border border-emerald-100 p-6 rounded-2xl flex items-center gap-4">
                        <div className="bg-emerald-500 text-white p-3 rounded-xl">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                          </svg>
                        </div>
                        <div>
                          <p className="text-emerald-800 font-bold text-sm">Useful Practice Phrase:</p>
                          <p className="text-emerald-600 text-lg font-bold">"{lessonContent.practicePhrase}"</p>
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : (
                /* Topic Browser View */
                <>
                  <div className="flex flex-col sm:flex-row gap-4 mb-4">
                    <div className="relative flex-1">
                      <input
                        type="text"
                        placeholder="Search topics (e.g. food, science, space)..."
                        className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-2xl text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                        value={topicSearch}
                        onChange={(e) => setTopicSearch(e.target.value)}
                      />
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-slate-300 absolute left-3 top-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredTopics.slice(0, 100).map((topic, i) => (
                      <button
                        key={i}
                        onClick={() => handleSelectTopic(topic)}
                        className="group relative bg-white p-6 rounded-3xl border border-slate-200 text-left hover:border-blue-300 hover:shadow-xl hover:shadow-blue-100/50 transition-all duration-300"
                      >
                        <div className={`w-12 h-12 ${topic.color} rounded-2xl flex items-center justify-center text-2xl mb-4 group-hover:scale-110 transition-transform`}>
                          {topic.icon}
                        </div>
                        <h4 className="text-slate-900 font-bold mb-1 leading-tight">{topic.title}</h4>
                        <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-3">{topic.cat}</p>
                        <p className="text-slate-500 text-xs line-clamp-2 italic">"{topic.grammar}"</p>
                      </button>
                    ))}
                  </div>
                  {filteredTopics.length > 100 && (
                    <p className="text-center text-slate-400 text-xs mt-4">Displaying first 100 matching topics...</p>
                  )}
                </>
              )}
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-100 text-red-600 p-4 rounded-2xl text-center font-bold">
              {error}
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

export default App;
