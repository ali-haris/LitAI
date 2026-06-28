import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useToast } from '../../components/ui/Toast';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Hourglass, UserCheck, Loader2 } from 'lucide-react';

export const Pending: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [profile, setProfile] = useState<any>(null);
  const [teachers, setTeachers] = useState<{id: string, name: string, institution: string}[]>([]);
  const [selectedTeacher, setSelectedTeacher] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  const checkStatus = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/users/me`, {
        headers: {
          'Authorization': `Bearer ${session.access_token}`
        }
      });
      
      if (res.ok) {
        const profileData = await res.json();
        setProfile(profileData);
        if (profileData.status === 'approved') {
          showToast('Account Approved!', 'You can now access the platform.', 'success');
          navigate('/student/dashboard');
        } else if (profileData.status === 'rejected') {
          navigate('/rejected');
        }
      }
    } catch (err) {
      console.error("Status check failed", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkStatus(); // initial check
    // Poll every 30 seconds
    const interval = setInterval(checkStatus, 30000);
    return () => clearInterval(interval);
  }, [navigate, showToast]);

  useEffect(() => {
    if (profile && !profile.teacher_id) {
      const fetchTeachers = async () => {
        try {
          const res = await fetch(`${import.meta.env.VITE_API_URL}/users/teachers`);
          if (res.ok) {
            const data = await res.json();
            setTeachers(data);
          }
        } catch (error) {
          console.error("Failed to fetch teachers", error);
        }
      };
      fetchTeachers();
    }
  }, [profile]);

  const handleRequestApproval = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeacher) {
      showToast('Please select a teacher', undefined, 'error');
      return;
    }
    
    setIsSubmitting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      
      const res = await fetch(`${import.meta.env.VITE_API_URL}/users/student/teacher`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify({ teacher_id: selectedTeacher })
      });
      
      if (res.ok) {
        const updatedProfile = await res.json();
        setProfile(updatedProfile);
        showToast('Request Sent', 'Approval request sent to the selected teacher!', 'success');
      } else {
        const errData = await res.json();
        showToast('Error', errData.detail || 'Failed to request approval', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Error', 'An unexpected error occurred.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate('/login');
  };

  if (loading && !profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-primary)]">
        <Loader2 className="animate-spin text-[var(--accent)] w-8 h-8" />
      </div>
    );
  }

  const noTeacher = profile && !profile.teacher_id;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-[var(--bg-primary)] relative overflow-hidden">
      {/* Animated Liquid Background Blobs */}
      <div className="liquid-bg-blobs">
        <div className="liquid-blob blob-blue top-[-100px] left-[-50px]" />
        <div className="liquid-blob blob-purple top-[30%] right-[-150px]" />
        <div className="liquid-blob blob-pink bottom-[-100px] left-[20%]" />
      </div>

      <Card variant="glass" className="w-full max-w-[440px] p-8 z-10 border-white/20 dark:border-white/5 shadow-2xl flex flex-col items-center text-center">
        {noTeacher ? (
          <UserCheck size={64} className="text-[var(--accent)] mb-6 opacity-80" />
        ) : (
          <Hourglass size={64} className="text-[var(--accent)] mb-6 opacity-80" />
        )}
        
        <h1 className="text-3xl font-bold mb-2">
          {noTeacher ? 'Select a Teacher' : "You're on the list"}
        </h1>
        
        <p className="text-[var(--text-secondary)] text-[16px] mb-6 leading-relaxed">
          {noTeacher 
            ? 'Your profile is currently not assigned to a class. Please select your teacher below to request access.'
            : "Your account is pending approval from your teacher. You'll be able to access your dashboard as soon as they approve you."}
        </p>

        {noTeacher ? (
          <form onSubmit={handleRequestApproval} className="w-full flex flex-col gap-4 mb-6">
            <div className="flex flex-col gap-1 w-full text-left">
              <select 
                className="h-[48px] rounded-[12px] px-[16px] text-[17px] bg-[var(--bg-secondary)] border border-[var(--separator)] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none w-full"
                value={selectedTeacher}
                onChange={(e) => setSelectedTeacher(e.target.value)}
                required
              >
                <option value="" disabled>Select Your Teacher</option>
                {teachers.map(t => (
                  <option key={t.id} value={t.id}>{t.name} ({t.institution})</option>
                ))}
              </select>
            </div>
            <Button type="submit" isLoading={isSubmitting} className="w-full">
              Request Approval
            </Button>
          </form>
        ) : null}

        <Button variant="secondary" onClick={handleSignOut} className="w-full">
          Sign out
        </Button>
      </Card>
    </div>
  );
};

