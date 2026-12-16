import Link from 'next/link';
import './service.css';

const destinations = [
  ['피드', '/', 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'],
  [
    '판결',
    '/polls/new?practice=1',
    'M13.5 3.5l5 5M11 6l5 5M8.5 8.5l5-5 5 5-5 5zM10.5 11.5L4 18M3 21h8',
  ],
  [
    '마이',
    '/polls/new?mine=1',
    'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M8 14q4 5 8 0M9 9v1m6-1v1',
  ],
] as const;

export function Navigation({ active }: { active: (typeof destinations)[number][0] }) {
  return (
    <nav className="service-nav" aria-label="주요 메뉴">
      {destinations.map(([label, href, d]) => (
        <Link key={href} href={href} aria-current={active === label ? 'page' : undefined}>
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d={d} />
          </svg>
          {label}
        </Link>
      ))}
    </nav>
  );
}
