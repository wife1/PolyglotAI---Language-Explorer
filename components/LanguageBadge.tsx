
import React from 'react';
import { Language } from '../types';

interface LanguageBadgeProps {
  language: Language;
  onClick?: () => void;
  selected?: boolean;
}

export const LanguageBadge: React.FC<LanguageBadgeProps> = ({ language, onClick, selected }) => {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-3 px-4 py-2 rounded-lg border transition-all duration-200 text-left w-full
        ${selected 
          ? 'bg-blue-600 border-blue-600 text-white shadow-md' 
          : 'bg-white border-slate-200 text-slate-700 hover:border-blue-300 hover:bg-blue-50'}`}
    >
      <div className={`flex items-center justify-center w-8 h-8 rounded-full text-[10px] font-bold tracking-tighter
        ${selected ? 'bg-white text-blue-600' : 'bg-slate-100 text-slate-500'}`}>
        {language.flag}
      </div>
      <div>
        <div className="text-sm font-semibold leading-tight">{language.name}</div>
        <div className={`text-xs ${selected ? 'text-blue-100' : 'text-slate-400'}`}>{language.nativeName}</div>
      </div>
    </button>
  );
};
