const icons = {
  우정: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3.5 19c.5-3.2 2.7-5 5.5-5s5 1.8 5.5 5" />
      <circle cx="17" cy="9" r="2.4" />
      <path d="M16 14.2c2.5-.3 4.2 1.3 4.6 4.8" />
    </>
  ),
  연애: (
    <>
      <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
    </>
  ),
  가족: (
    <>
      <path d="M4 11l8-6 8 6" />
      <path d="M6 10v9h12v-9" />
      <path d="M10 19v-5h4v5" />
    </>
  ),
  학교: (
    <>
      <path d="M2.5 9.5L12 5l9.5 4.5L12 14z" />
      <path d="M6.5 11.5V16c1.5 1.5 3.5 2 5.5 2s4-.5 5.5-2v-4.5" />
    </>
  ),
  직장: (
    <>
      <rect x="3.5" y="7.5" width="17" height="12" rx="2" />
      <path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5M3.5 12.5h17" />
    </>
  ),
  일상: (
    <>
      <path d="M5 10h12v4a6 6 0 0 1-6 6h0a6 6 0 0 1-6-6z" />
      <path d="M17 11.5h1.5a2.5 2.5 0 0 1 0 5H16" />
      <path d="M8.5 3.5v3M12 3.5v3" />
    </>
  ),
  취미: (
    <>
      <path d="M12 4a8 8 0 1 0 0 16c1.3 0 1.9-.9 1.5-2-.5-1.4.3-2.5 1.7-2.5H17a3 3 0 0 0 3-3C20 7.5 16.5 4 12 4z" />
      <path d="M8 12v.01M10 8.3v.01M14.5 8.3v.01" />
    </>
  ),
  유머: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M8 13c.6 2.3 2.1 3.5 4 3.5s3.4-1.2 4-3.5zM8.5 9.5v.01M15.5 9.5v.01" />
    </>
  ),
  기타: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M8 12v.01M12 12v.01M16 12v.01" strokeWidth="2.8" />
    </>
  ),
} as const;
export function TopicIcon({ name }: { name: string }) {
  if (!Object.hasOwn(icons, name)) return null;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {icons[name as keyof typeof icons]}
    </svg>
  );
}
