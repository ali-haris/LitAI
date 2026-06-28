import React from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { Home, BookOpen, MessageSquare, TrendingUp, LogOut } from 'lucide-react';
import { supabase } from '../../lib/supabase';

export const StudentLayout: React.FC = () => {
  const navigate = useNavigate();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/login');
  };

  return (
    <div className="flex flex-col min-h-screen bg-[var(--bg-primary)] relative overflow-hidden">
      {/* Drifting Background Blobs for context */}
      <div className="liquid-bg-blobs">
        <div className="liquid-blob blob-blue top-[-100px] left-[-50px]" />
        <div className="liquid-blob blob-purple top-[40%] right-[-150px]" />
        <div className="liquid-blob blob-pink bottom-[-100px] left-[20%]" />
      </div>

      {/* Floating Glass Top Nav */}
      <header className="h-[50px] flex items-center justify-between px-6 sticky top-0 glass-panel border-x-0 border-t-0 z-40">
        <span className="font-bold text-[18px] tracking-tight bg-gradient-to-r from-[#007AFF] to-[#AF52DE] bg-clip-text text-transparent">
          LitAI
        </span>
        <button 
          onClick={handleLogout}
          className="flex items-center gap-1.5 font-semibold text-[13px] text-[var(--accent-red)] py-1 px-2.5 rounded-[8px] hover:bg-[var(--accent-red)]/10 transition-colors"
        >
          <LogOut size={16} />
          <span>Logout</span>
        </button>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 pb-[90px] relative z-10">
        <Outlet />
      </main>

      {/* Frosted Glass Bottom Tab Bar */}
      <nav className="h-[80px] fixed bottom-0 left-0 right-0 glass-panel border-x-0 border-b-0 pb-safe flex justify-around items-start pt-2 z-50">
        <NavLink 
          to="/student/dashboard" 
          className={({isActive}) => `flex flex-col items-center gap-1 w-16 transition-all duration-200 ${isActive ? 'text-[var(--accent)] scale-105 font-semibold' : 'text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]'}`}
        >
          <Home size={22} className="transition-transform duration-200" />
          <span className="text-[11px] font-medium">Home</span>
        </NavLink>
        <NavLink 
          to="/student/quizzes" 
          className={({isActive}) => `flex flex-col items-center gap-1 w-16 transition-all duration-200 ${isActive ? 'text-[var(--accent)] scale-105 font-semibold' : 'text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]'}`}
        >
          <BookOpen size={22} className="transition-transform duration-200" />
          <span className="text-[11px] font-medium">Quizzes</span>
        </NavLink>
        <NavLink 
          to="/student/prompt-lab" 
          className={({isActive}) => `flex flex-col items-center gap-1 w-16 transition-all duration-200 ${isActive ? 'text-[var(--accent)] scale-105 font-semibold' : 'text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]'}`}
        >
          <MessageSquare size={22} className="transition-transform duration-200" />
          <span className="text-[11px] font-medium">Prompt Lab</span>
        </NavLink>
        <NavLink 
          to="/student/progress" 
          className={({isActive}) => `flex flex-col items-center gap-1 w-16 transition-all duration-200 ${isActive ? 'text-[var(--accent)] scale-105 font-semibold' : 'text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]'}`}
        >
          <TrendingUp size={22} className="transition-transform duration-200" />
          <span className="text-[11px] font-medium">Progress</span>
        </NavLink>
      </nav>
    </div>
  );
};
