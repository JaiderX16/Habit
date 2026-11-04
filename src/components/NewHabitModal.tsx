// src/components/NewHabitModal.tsx

import React from 'react';
import { Plus, Trash2 } from 'lucide-react';

interface NewHabitModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddHabit: (e: React.FormEvent) => void;
}

const NewHabitModal: React.FC<NewHabitModalProps> = ({ isOpen, onClose, onAddHabit }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-md p-[20px] rounded-[36px] bg-[#0c0c0c] border border-white/15 shadow-2xl space-y-4">
        <div className="p-[16px] rounded-[16px] bg-white/[0.04] border border-white/10 flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase tracking-widest text-neutral-400 block">
              Configuración
            </span>
            <h3 className="text-base font-semibold text-white">Añadir Nuevo Hábito</h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={onAddHabit} className="p-[16px] rounded-[16px] bg-white/[0.02] border border-white/5 space-y-4">
          {/* Aquí irían los campos de formulario */}
          <p className="text-sm text-neutral-400">
            [Formulario de Hábitos Placeholder]
          </p>
          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-xs font-medium text-neutral-300"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-full bg-white text-black hover:bg-neutral-200 text-xs font-semibold"
            >
              Guardar Hábito
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default NewHabitModal;