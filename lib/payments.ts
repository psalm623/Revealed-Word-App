import { supabase } from './supabase';

export const naira = (kobo: number) =>
  '₦' + (kobo / 100).toLocaleString('en-NG', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

export type BankAccount = {
  id: string; kind: 'giving' | 'books'; purpose: string; bank_name: string; account_name: string;
  account_number: string; note: string | null; sort: number;
};

export const loadAccounts = async (kind: 'giving' | 'books') =>
  ((await supabase.from('giving_accounts').select('*').eq('kind', kind).order('sort')).data ?? []) as BankAccount[];
