import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Card } from '../../components/ui/Card';
import { useToast } from '../../components/ui/Toast';
import { User, Lock, Building, ChevronLeft } from 'lucide-react';

export const ProfileSettings: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [institution, setInstitution] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      
      const { data: user } = await supabase.auth.getUser();
      if (user.user) {
        setEmail(user.user.email || '');
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single();
      
      if (profile) {
        setName(profile.name || '');
        setInstitution(profile.institution || '');
      }
    };
    fetchProfile();
  }, []);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSavingProfile(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      // 1. Update profiles table
      const { error: dbError } = await supabase
        .from('profiles')
        .update({ name })
        .eq('id', session.user.id);

      if (dbError) throw dbError;

      // 2. Update user metadata in Auth
      const { error: authError } = await supabase.auth.updateUser({
        data: { name }
      });

      if (authError) throw authError;

      showToast('Profile Updated', 'Your profile details have been saved successfully.', 'success');
    } catch (err: any) {
      showToast('Update Failed', err.message || 'Failed to update profile.', 'error');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return;

    if (password !== confirmPassword) {
      showToast('Password Mismatch', 'Passwords do not match.', 'error');
      return;
    }

    setIsSavingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: password
      });

      if (error) throw error;

      showToast('Password Updated', 'Your password has been changed successfully.', 'success');
      setPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      showToast('Update Failed', err.message || 'Failed to update password.', 'error');
    } finally {
      setIsSavingPassword(false);
    }
  };

  return (
    <div className="p-4 md:p-8 max-w-2xl mx-auto min-h-screen pb-32">
      <button onClick={() => navigate('/teacher/dashboard')} className="flex items-center text-[var(--accent)] mb-4">
        <ChevronLeft size={20} /> <span className="text-[17px]">Back to Dashboard</span>
      </button>

      <div className="flex flex-col gap-1 mb-8">
        <h1 className="text-[34px] font-bold">Profile Settings</h1>
        <p className="text-[16px] text-[var(--text-secondary)]">Manage your account information and password.</p>
      </div>

      <div className="flex flex-col gap-8">
        {/* Profile Card */}
        <Card variant="glass" className="p-6">
          <h2 className="text-[20px] font-bold mb-4 flex items-center gap-2">
            <User size={20} className="text-[var(--accent)]" />
            Personal Info
          </h2>
          <form onSubmit={handleUpdateProfile} className="flex flex-col gap-4">
            <Input 
              label="Full Name" 
              value={name} 
              onChange={e => setName(e.target.value)} 
              required 
            />
            <div className="flex flex-col gap-1.5">
              <label className="text-[15px] font-medium text-[var(--text-secondary)]">Email Address (Read-only)</label>
              <div className="h-[48px] rounded-[12px] px-[16px] text-[17px] bg-[var(--bg-secondary)] border border-[var(--separator)] text-[var(--text-tertiary)] flex items-center select-none opacity-70">
                {email}
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[15px] font-medium text-[var(--text-secondary)] flex items-center gap-1">
                <Building size={16} /> Institution Name (Read-only)
              </label>
              <div className="h-[48px] rounded-[12px] px-[16px] text-[17px] bg-[var(--bg-secondary)] border border-[var(--separator)] text-[var(--text-tertiary)] flex items-center select-none opacity-70">
                {institution}
              </div>
            </div>
            <Button type="submit" isLoading={isSavingProfile} className="mt-2 self-start px-6 w-auto">
              Save Profile
            </Button>
          </form>
        </Card>

        {/* Password Card */}
        <Card variant="glass" className="p-6 border-red-500/10">
          <h2 className="text-[20px] font-bold mb-4 flex items-center gap-2">
            <Lock size={20} className="text-[var(--accent-purple)]" />
            Security & Password
          </h2>
          <form onSubmit={handleUpdatePassword} className="flex flex-col gap-4">
            <Input 
              type="password" 
              label="New Password" 
              placeholder="Min 6 characters"
              value={password} 
              onChange={e => setPassword(e.target.value)} 
              required 
              minLength={6}
            />
            <Input 
              type="password" 
              label="Confirm New Password" 
              placeholder="Re-enter password"
              value={confirmPassword} 
              onChange={e => setConfirmPassword(e.target.value)} 
              required 
              minLength={6}
            />
            <Button type="submit" isLoading={isSavingPassword} className="mt-2 self-start px-6 w-auto">
              Update Password
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
};
export default ProfileSettings;
