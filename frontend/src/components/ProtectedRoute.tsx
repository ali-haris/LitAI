import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Loader2 } from 'lucide-react';

export const ProtectedRoute = ({ children, requireRole, requireStatus }: { children: React.ReactNode, requireRole?: 'teacher' | 'student', requireStatus?: string }) => {
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [redirectPath, setRedirectPath] = useState('/login');

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        setAuthorized(false);
        setLoading(false);
        return;
      }

      // Fetch profile via API to trigger fallback auto-creation if missing
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/users/me`, {
          headers: { 'Authorization': `Bearer ${session.access_token}` }
        });
        
        if (!res.ok) {
          setAuthorized(false);
          setLoading(false);
          return;
        }
        
        const profile = await res.json();

        let isAuth = true;
        
        if (requireRole && profile.role !== requireRole) {
          isAuth = false;
          setRedirectPath(profile.role === 'teacher' ? '/teacher/dashboard' : '/student/dashboard');
        } else if (profile.role === 'student' && profile.status !== 'approved' && !requireStatus) {
          isAuth = false;
          setRedirectPath(`/${profile.status}`);
        }

        if (requireStatus && profile.status !== requireStatus) {
          isAuth = false;
          setRedirectPath(profile.status === 'approved' ? '/student/dashboard' : `/${profile.status}`);
        }

        setAuthorized(isAuth);
      } catch (e) {
        setAuthorized(false);
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, [requireRole, requireStatus]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-primary)]">
        <Loader2 className="animate-spin text-[var(--accent)] w-8 h-8" />
      </div>
    );
  }

  if (!authorized) {
    return <Navigate to={redirectPath} replace />;
  }

  return <>{children}</>;
};
