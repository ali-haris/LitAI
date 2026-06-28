import React from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { BookOpen, Users, LayoutDashboard, User, LogOut } from 'lucide-react';
import { supabase } from '../../lib/supabase';

export const TeacherLayout: React.FC = () => {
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
      <header className="h-[60px] flex items-center justify-between px-6 sticky top-0 glass-panel border-x-0 border-t-0 z-40">
        <span className="font-bold text-[20px] tracking-tight bg-gradient-to-r from-[#007AFF] to-[#AF52DE] bg-clip-text text-transparent">
          LitAI <span className="text-[var(--accent)] text-[14px] font-semibold select-none">Teacher</span>
        </span>
        
        <nav className="flex items-center gap-4">
          <NavLink 
            to="/teacher/dashboard" 
            className={({isActive}) => `flex items-center gap-2 font-semibold text-[15px] transition-colors py-1.5 px-3 rounded-[10px] ${isActive ? 'bg-[var(--accent)]/10 text-[var(--accent)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--fill-secondary)]'}`}
          >
            <LayoutDashboard size={18} />
            <span>Dashboard</span>
          </NavLink>
          <NavLink 
            to="/teacher/topics" 
            className={({isActive}) => `flex items-center gap-2 font-semibold text-[15px] transition-colors py-1.5 px-3 rounded-[10px] ${isActive ? 'bg-[var(--accent)]/10 text-[var(--accent)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--fill-secondary)]'}`}
          >
            <BookOpen size={18} />
            <span>Topics & Quizzes</span>
          </NavLink>
          <NavLink 
            to="/teacher/students" 
            className={({isActive}) => `flex items-center gap-2 font-semibold text-[15px] transition-colors py-1.5 px-3 rounded-[10px] ${isActive ? 'bg-[var(--accent)]/10 text-[var(--accent)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--fill-secondary)]'}`}
          >
            <Users size={18} />
            <span>Students</span>
          </NavLink>
          <NavLink 
            to="/teacher/profile" 
            className={({isActive}) => `flex items-center gap-2 font-semibold text-[15px] transition-colors py-1.5 px-3 rounded-[10px] ${isActive ? 'bg-[var(--accent)]/10 text-[var(--accent)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--fill-secondary)]'}`}
          >
            <User size={18} />
            <span>Profile</span>
          </NavLink>
          <button 
            onClick={handleLogout}
            className="flex items-center gap-2 font-semibold text-[15px] transition-colors py-1.5 px-3 rounded-[10px] text-[var(--accent-red)] hover:bg-[var(--accent-red)]/10"
          >
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </nav>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 relative z-10">
        <Outlet />
      </main>
    </div>
  );
};
