
import React from 'react';

const Header: React.FC = () => {
  return (
    <header className="bg-white border-b border-slate-100 py-6 px-8 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-64 h-full bg-gradient-to-l from-indigo-50/50 to-transparent pointer-events-none"></div>
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <div className="flex items-center space-x-5">
          <div className="bg-indigo-600 p-3.5 rounded-2xl shadow-xl shadow-indigo-100 relative group transition-all hover:scale-105">
            <div className="absolute inset-0 bg-white opacity-0 group-hover:opacity-10 rounded-2xl transition-all"></div>
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tighter leading-none">MDM_130 Architect</h1>
            <p className="text-[10px] text-indigo-500 font-black uppercase tracking-[0.2em] mt-2">Precision Scheme Logic Engine</p>
          </div>
        </div>
        <div className="flex items-center space-x-8">
          <div className="text-right hidden sm:block border-r border-slate-100 pr-8">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">System Version</p>
            <p className="text-xs font-bold text-slate-900">v4.0 Enterprise Secure</p>
          </div>
          <div className="bg-emerald-50 text-emerald-600 px-5 py-2.5 rounded-2xl flex items-center space-x-2 border border-emerald-100 transition-all hover:bg-emerald-100">
            <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
            <span className="text-xs font-black uppercase tracking-widest">Active System</span>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
