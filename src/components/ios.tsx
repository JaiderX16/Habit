// Piezas de lista estilo iOS compartidas por las vistas.
import React from 'react';
import { Check } from 'lucide-react';

// Sección de lista agrupada: encabezado, tarjeta y nota al pie.
export function Section({ title, footer, children, className = '' }: { title?: React.ReactNode; footer?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={className}>
      {title && <h2 className="ios-section-header">{title}</h2>}
      <div className="ios-group">{children}</div>
      {footer && <p className="ios-section-footer">{footer}</p>}
    </section>
  );
}

// Métricas en columnas, como los resúmenes de Salud/Fitness.
export function Tiles({ items, className = '' }: { items: { label: string; value: React.ReactNode; note: React.ReactNode; noteClass?: string }[]; className?: string }) {
  return (
    <div className={`grid grid-cols-3 divide-x divide-separator ${className}`}>
      {items.map(({ label, value, note, noteClass = 'text-label-2' }) => (
        <div key={label} className="flex min-w-0 flex-col gap-0.5 px-4 py-4">
          <span className="truncate text-footnote text-label-2">{label}</span>
          <span className="text-title-2 tabular-nums">{value}</span>
          <span className={`truncate text-caption ${noteClass}`}>{note}</span>
        </div>
      ))}
    </div>
  );
}

// Círculo de completado (estilo Recordatorios): 28pt visibles, 44pt táctiles.
export function CheckCircle({ done, label, onClick }: { done: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation(); // la fila también marca; evita doble toggle
        onClick();
      }}
      aria-pressed={done}
      aria-label={label}
      className="-m-2 grid size-11 shrink-0 place-items-center rounded-full transition-transform active:scale-90"
    >
      <span
        className={`grid size-7 place-items-center rounded-full transition-colors ${
          done ? 'bg-accent text-white' : 'border-2 border-label-3'
        }`}
      >
        {done && <Check className="size-4" strokeWidth={3} />}
      </span>
    </button>
  );
}
