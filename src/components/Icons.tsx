import { LOGOP } from '../data/catalog';

export type IconName =
  | 's'
  | 'u'
  | 'b'
  | 'h'
  | 't'
  | 'r'
  | 'l'
  | 'k'
  | 'c'
  | 'ok'
  | 'd'
  | 'up'
  | 'wa'
  | 'dn'
  | 'x'
  | 'n';

interface IconProps {
  name: IconName;
  size?: number;
  className?: string;
}

export function Icon({ name, size = 20, className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {name === 's' && (
        <>
          <path d="m21 21-4.3-4.3" />
          <circle cx="11" cy="11" r="8" />
        </>
      )}
      {name === 'u' && (
        <>
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </>
      )}
      {name === 'b' && (
        <>
          <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4zM3 6h18M16 10a4 4 0 0 1-8 0" />
        </>
      )}
      {name === 'h' && (
        <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z" />
      )}
      {name === 't' && (
        <>
          <path d="M1 3h15v13H1zM16 8h4l3 3v5h-7z" />
          <circle cx="5.5" cy="18.5" r="2" />
          <circle cx="18.5" cy="18.5" r="2" />
        </>
      )}
      {name === 'r' && <path d="M5 12h14M12 5l7 7-7 7" />}
      {name === 'l' && <path d="M19 12H5M12 5l-7 7 7 7" />}
      {name === 'k' && <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />}
      {name === 'c' && (
        <path d="M23 4v6h-6M1 20v-6h6M3.5 9a9 9 0 0 1 14.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0 0 20.5 15" />
      )}
      {name === 'ok' && <path d="M20 6 9 17l-5-5" />}
      {name === 'd' && <path d="m6 9 6 6 6-6" />}
      {name === 'up' && <path d="m18 15-6-6-6 6" />}
      {name === 'wa' && (
        <>
          <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
          <g transform="translate(7.3 7.3) scale(.4)" strokeWidth={3.4}>
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
          </g>
        </>
      )}
      {name === 'dn' && <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />}
      {name === 'x' && <path d="M18 6 6 18M6 6l12 12" />}
      {name === 'n' && <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />}
    </svg>
  );
}

export function ZoidLogoMark({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 69 72" aria-hidden="true">
      <path fill="currentColor" fillRule="evenodd" d={LOGOP} />
    </svg>
  );
}
