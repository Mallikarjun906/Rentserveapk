import { ChevronDown } from 'lucide-react';
import { LANDING_FAQS } from '../data/northKarnatakaData';

export default function FaqSection({ items = LANDING_FAQS, title = 'Frequently asked questions' }) {
  return (
    <div className="w-full">
      {title && (
        <h2 className="text-2xl sm:text-3xl font-extrabold text-[#111827] mb-5 tracking-tight">
          {title}
        </h2>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((item) => (
          <details
            key={item.q}
            className="group bg-white border border-[#E5E7EB] rounded-xl px-5 py-4 shadow-card transition-all open:border-[#C8102E]/40"
          >
            <summary className="font-semibold cursor-pointer text-[#111827] text-sm sm:text-base list-none flex justify-between items-center gap-3">
              <span>{item.q}</span>
              <ChevronDown
                size={18}
                className="text-[#C8102E] shrink-0 group-open:rotate-180 transition-transform duration-200"
              />
            </summary>
            <p className="mt-3 text-[#374151] text-sm leading-relaxed border-t border-[#E5E7EB] pt-3">
              {item.a}
            </p>
          </details>
        ))}
      </div>
    </div>
  );
}
