import Link from 'next/link';
import './service.css';

const destinations = [
  [
    '피드',
    '/',
    'M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM7 8h10M7 12h10M7 16h5',
  ],
  ['판결', '/polls/new?practice=1', 'M12 3v17M6 21h12M3 7l18-2M5 7l-4 8h8L5 7Zm14-1-4 8h8l-4-8Z'],
  ['사연 쓰기', '/polls/new', 'M4 16 16 4a3 3 0 0 1 4 4L8 20l-5 1 1-5Zm10-10 4 4M13 21h8'],
  ['내 사연', '/polls/new?mine=1', 'M4 3h16v18l-8-5-8 5zM8 8h8M8 12h5'],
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
