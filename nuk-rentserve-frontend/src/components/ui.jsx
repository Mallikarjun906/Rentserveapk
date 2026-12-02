import { Link } from 'react-router-dom';
import { ArrowRight, AlertTriangle, Inbox } from 'lucide-react';

export function SectionHeader({ eyebrow, title, subtitle, actionText, actionTo, onAction, className = '' }) {
  return (
    <div className={`flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 ${className}`}>
      <div>
        {eyebrow && (
          <span className="inline-block text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#c51d37] mb-1.5">
            {eyebrow}
          </span>
        )}
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 leading-tight">
          {title}
        </h2>
        {subtitle && (
          <p className="text-sm text-slate-500 font-medium mt-1 max-w-2xl">
            {subtitle}
          </p>
        )}
      </div>

      {(actionTo || onAction) && (
        actionTo ? (
          <Link
            to={actionTo}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#c51d37] hover:text-[#97142b] transition-colors shrink-0 group py-1"
          >
            <span>{actionText || 'View all'}</span>
            <ArrowRight size={15} className="group-hover:translate-x-0.5 transition-transform" />
          </Link>
        ) : (
          <button
            type="button"
            onClick={onAction}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#c51d37] hover:text-[#97142b] transition-colors shrink-0 group py-1"
          >
            <span>{actionText || 'View all'}</span>
            <ArrowRight size={15} className="group-hover:translate-x-0.5 transition-transform" />
          </button>
        )
      )}
    </div>
  );
}

export function PrimaryBtn({ children, onClick, type = 'button', className = '', disabled = false }) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 bg-[#c51d37] hover:bg-[#97142b] text-white font-bold rounded-xl px-5 py-2.5 text-sm shadow-sm hover:shadow transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
    >
      {children}
    </button>
  );
}

export function OutlineBtn({ children, onClick, type = 'button', className = '', disabled = false }) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 bg-white text-[#c51d37] font-bold rounded-xl border border-[#c51d37]/40 hover:border-[#c51d37] hover:bg-[#fff0f2] px-5 py-2.5 text-sm transition-all active:scale-[0.98] disabled:opacity-50 ${className}`}
    >
      {children}
    </button>
  );
}

export function Chip({ children, active, onClick, className = '' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`border rounded-full px-4 py-2 font-semibold text-xs sm:text-sm transition-all inline-flex items-center gap-1.5 whitespace-nowrap active:scale-95 ${
        active
          ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400 hover:bg-slate-50'
      } ${className}`}
    >
      {children}
    </button>
  );
}

export function EmptyState({ title = 'No results found', description, onReset, actionText = 'Reset filters', icon }) {
  return (
    <div className="text-center py-12 px-6 rounded-3xl border border-dashed border-slate-200 bg-white my-4">
      <div className="w-14 h-14 rounded-2xl bg-[#fff0f2] text-[#c51d37] flex items-center justify-center mx-auto mb-3">
        {icon || <Inbox size={26} strokeWidth={1.6} />}
      </div>
      <h3 className="font-bold text-slate-900 text-base mb-1">{title}</h3>
      {description && (
        <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto mb-4 leading-relaxed">
          {description}
        </p>
      )}
      {onReset && (
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#fff0f2] text-xs font-bold text-[#c51d37] hover:bg-[#ffe1e5] transition-colors"
        >
          {actionText}
        </button>
      )}
    </div>
  );
}

export function SpinnerOverlay({ label = 'Loading live marketplace data…' }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-3">
      <div className="w-10 h-10 rounded-full border-[3px] border-rose-100 border-t-[#c51d37] animate-spin" />
      <span className="text-xs font-semibold text-slate-500">{label}</span>
    </div>
  );
}

export function ErrorBox({ message }) {
  return (
    <div
      role="alert"
      className="bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-4 my-4 text-xs sm:text-sm font-medium flex items-center gap-2.5"
    >
      <AlertTriangle size={18} className="shrink-0 text-[#c51d37]" />
      <span>{message}</span>
    </div>
  );
}

export const rupee = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
