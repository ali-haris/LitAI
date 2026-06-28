import React from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Button } from '../../components/ui/Button';

export const Rejected: React.FC = () => {
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-[var(--bg-primary)]">
      <h1 className="text-3xl font-bold mb-2">Access Not Approved</h1>
      <p className="text-[var(--text-secondary)] text-[17px] text-center max-w-md mb-8">
        Your teacher has not approved your account. Please contact them directly for more information.
      </p>
      <Button variant="primary" onClick={handleSignOut}>
        Sign Out
      </Button>
    </div>
  );
};
