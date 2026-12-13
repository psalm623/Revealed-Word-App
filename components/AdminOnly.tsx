import { ReactNode } from 'react';
import { Empty, Screen } from './ui';
import { useAuth } from '@/lib/auth';

// UI guard only — the real protection is the RLS policies in supabase/schema.sql.
export default function AdminOnly({ children }: { children: ReactNode }) {
  const { isAdmin } = useAuth();
  if (!isAdmin) return <Screen><Empty text="This area is for church administrators only." /></Screen>;
  return <>{children}</>;
}
