import { ChevronDown } from 'lucide-react';
import { LANDING_FAQS } from '../data/northKarnatakaData';

export default function FaqSection({ items = LANDING_FAQS, title = 'Frequently asked questions' }) {
  return (
    <div className="w-full">
      {title && (
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-6 tracking-tight">
          {title}
        </h2>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {items.map((item) => (
          <details
            key={item.q}
            className="group bg-white border border-slate-200/90 rounded-2xl px-5 py-4 transition-colors open:border-[#c51d37]/40 open:shadow-sm"
          >
            <summary className="font-bold cursor-pointer text-slate-900 text-sm list-none flex justify-between items-center gap-3">
              <span>{item.q}</span>
              <ChevronDown
                size={18}
                className="text-[#c51d37] shrink-0 group-open:rotate-180 transition-transform duration-200"
              />
            </summary>
            <p className="mt-3 text-slate-600 text-xs sm:text-sm leading-relaxed border-t border-slate-100 pt-3">
              {item.a}
            </p>
          </details>
        ))}
      </div>
    </div>
  );
}
