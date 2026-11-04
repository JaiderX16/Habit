// src/components/SupabaseModal.tsx

import React from 'react';
import { Copy, X, Database } from 'lucide-react';

interface SupabaseModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SupabaseModal: React.FC<SupabaseModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const SUPABASE_SCHEMA_SQL = `
-- 1. Tabla de Hábitos
create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null,
  category text default 'General',
  icon text default 'Target',
  created_at timestamptz default now()
);

-- 2. Tabla de Registros Diarios (Check-ins)
create table public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  habit_id uuid references public.habits(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  completed_date date not null,
  created_at timestamptz default now(),
  unique(habit_id, completed_date)
);

-- 3. Row Level Security (RLS)
alter table public.habits enable row level security;
alter table public.habit_logs enable row level security;

create policy "Usuarios gestionan sus propios hábitos"
  on public.habits for all using (auth.uid() = user_id);

create policy "Usuarios gestionan sus propios registros"
  on public.habit_logs for all using (auth.uid() = user_id);
  `;

  const [copiedSql, setCopiedSql] = React.useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(SUPABASE_SCHEMA_SQL);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-2xl p-[20px] rounded-[36px] bg-[#0c0c0c] border border-white/15 shadow-2xl space-y-4">
        <div className="p-[16px] rounded-[16px] bg-white/[0.04] border border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-white text-black flex items-center justify-center">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">Esquema SQL Listo para Supabase</h3>
              <p className="text-xs text-neutral-400">
                Copia y pega este script en el SQL Editor de tu proyecto Supabase
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-[16px] rounded-[16px] bg-black border border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-neutral-400">
              supabase_habits_schema.sql
            </span>
            <button
              onClick={handleCopy}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 ${copiedSql ? 'bg-green-600' : 'bg-white text-black hover:bg-neutral-200'}`}
            >
              <Copy className="w-3 h-3" />
              <span>{copiedSql ? '¡Copiado!' : 'Copiar SQL'}</span>
            </button>
          </div>
          <pre className="text-xs font-mono text-neutral-300 overflow-x-auto leading-relaxed max-h-72 p-3 rounded-[12px] bg-white/[0.03] border border-white/5">
            {SUPABASE_SCHEMA_SQL}
          </pre>
        </div>
      </div>
    </div>
  );
};

export default SupabaseModal;