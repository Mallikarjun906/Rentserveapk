import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, AlertTriangle, Inbox } from 'lucide-react';
import { getRateLimitRemainingMs, subscribeRateLimit } from '../services/api';

export function SectionHeader({ eyebrow, title, subtitle, actionText, actionTo, onAction, className = '' }) {
  return (
    <div className={`flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 ${className}`}>
      <div>
        {eyebrow && (
          <span className="inline-block text-[11px] font-bold uppercase tracking-[0.12em] text-[#C8102E] mb-1.5">
            {eyebrow}
          </span>
        )}
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827] leading-tight">
          {title}
        </h2>
        {subtitle && (
          <p className="text-base text-[#4B5563] font-normal mt-1.5 max-w-2xl leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>

      {(actionTo || onAction) && (
        actionTo ? (
          <Link
            to={actionTo}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#C8102E] hover:text-[#9E0B22] transition-colors shrink-0 group py-1"
          >
            <span>{actionText || 'View all'}</span>
            <ArrowRight size={15} className="group-hover:translate-x-0.5 transition-transform" />
          </Link>
        ) : (
          <button
            type="button"
            onClick={onAction}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#C8102E] hover:text-[#9E0B22] transition-colors shrink-0 group py-1"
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
      className={`inline-flex items-center justify-center gap-2 bg-[#C8102E] hover:bg-[#9E0B22] active:scale-[0.99] text-white font-semibold rounded-lg px-5 py-2.5 min-h-[42px] text-sm shadow-card transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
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
      className={`inline-flex items-center justify-center gap-2 bg-white text-[#111827] hover:text-[#C8102E] font-semibold rounded-lg border border-[#E5E7EB] hover:border-[#C8102E]/40 hover:bg-[#FFFAF5] active:scale-[0.99] px-5 py-2.5 min-h-[42px] text-sm transition-all duration-150 disabled:opacity-50 ${className}`}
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
      className={`border rounded-lg px-3.5 py-1.5 font-medium text-xs sm:text-sm transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
        active
          ? 'bg-[#111827] text-white border-[#111827]'
          : 'bg-white border-[#E5E7EB] text-[#111827] hover:border-slate-300 hover:bg-[#F8FAFC]'
      } ${className}`}
    >
      {children}
    </button>
  );
}

export function EmptyState({
  title = 'No results found',
  description,
  onReset,
  actionText = 'Reset filters',
  secondaryTo,
  secondaryText,
  icon,
  headingLevel = 'h2'
}) {
  const Heading = headingLevel;
  return (
    <div className="text-center py-12 px-6 rounded-xl border border-[#E5E7EB] bg-white shadow-card my-4">
      <div className="w-12 h-12 rounded-lg bg-[#FDF2F4] text-[#C8102E] flex items-center justify-center mx-auto mb-3.5">
        {icon || <Inbox size={24} strokeWidth={1.75} />}
      </div>
      <Heading className="font-bold text-[#111827] text-lg mb-1.5">{title}</Heading>
      {description && (
        <p className="text-sm sm:text-base text-[#4B5563] max-w-md mx-auto mb-5 leading-relaxed">
          {description}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        {onReset && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C8102E] hover:bg-[#9E0B22] text-xs font-semibold text-white transition-colors"
          >
            {actionText}
          </button>
        )}
        {secondaryTo && secondaryText && (
          <Link
            to={secondaryTo}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#111827] transition-colors"
          >
            {secondaryText}
          </Link>
        )}
      </div>
    </div>
  );
}

export function SpinnerOverlay({ label = 'Loading marketplace listings…' }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-3" role="status" aria-live="polite">
      <div className="w-9 h-9 rounded-full border-[3px] border-slate-200 border-t-[#C8102E] animate-spin" />
      <span className="text-xs font-medium text-[#4B5563]">{label}</span>
    </div>
  );
}

export function ErrorBox({ message, onRetry, retryPath = '' }) {
  const [waitSec, setWaitSec] = useState(() =>
    Math.ceil(getRateLimitRemainingMs(retryPath) / 1000)
  );

  useEffect(() => {
    const sync = () => {
      setWaitSec(Math.ceil(getRateLimitRemainingMs(retryPath) / 1000));
    };
    sync();
    const unsub = subscribeRateLimit(sync);
    const interval = setInterval(sync, 1000);
    return () => {
      unsub();
      clearInterval(interval);
    };
  }, [retryPath, message]);

  return (
    <div
      role="alert"
      className="bg-red-50 border border-red-200 text-[#991B1B] rounded-xl p-4 my-4 text-sm font-medium flex flex-wrap items-center justify-between gap-3"
    >
      <div className="flex items-center gap-2.5">
        <AlertTriangle size={18} className="shrink-0 text-[#DC2626]" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          disabled={waitSec > 0}
          className="px-3.5 py-2 rounded-lg bg-white border border-red-200 text-xs font-semibold text-[#C8102E] hover:bg-red-50 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {waitSec > 0 ? `Wait ${waitSec}s` : 'Retry'}
        </button>
      )}
    </div>
  );
}

export const rupee = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
