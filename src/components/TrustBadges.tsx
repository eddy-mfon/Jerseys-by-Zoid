import { Icon, type IconName } from './Icons';

const ITEMS: ReadonlyArray<[IconName, string, string]> = [
  ['t', 'Nationwide delivery', 'We deliver across Nigeria'],
  ['c', 'Easy ordering', 'Send it on WhatsApp'],
  ['k', 'Pay by transfer', 'Send proof in the chat'],
];

export function TrustBadges({ className = '' }: { className?: string }) {
  return (
    <div className={`flex flex-wrap gap-[22px] ${className}`}>
      {ITEMS.map(([icon, title, desc]) => (
        <div key={title} className="flex items-center gap-[10px] text-[11px] text-mut">
          <Icon name={icon} size={26} />
          <span>
            <b className="block font-medium text-ink">{title}</b>
            {desc}
          </span>
        </div>
      ))}
    </div>
  );
}
