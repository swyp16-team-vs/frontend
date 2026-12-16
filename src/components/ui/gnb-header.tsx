import Link from 'next/link';
import { cookies } from 'next/headers';
import { buildKakaoStartUrl } from '@/api/auth/api';
import { getTodayVoteCount } from '@/api/poll/server';
import { MemberProfileSchema } from '@/api/member/schema';
import { serverFetchWithCookies } from '@/api/server-fetch';

async function getMeForHeader() {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join('; ');
  if (!cookieHeader) return null;
  try {
    const res = await serverFetchWithCookies<unknown>('/members/me', cookieHeader);
    return MemberProfileSchema.parse(res).data;
  } catch {
    return null;
  }
}

export async function GnbHeader() {
  const [me, todayCount] = await Promise.all([getMeForHeader(), getTodayVoteCount()]);

  return (
    <>
      {/* GNB 전용 keyframe — globals.css가 turbopack에 의해 변환될 수 있으므로 여기에 직접 정의 */}
      <style>{`
        @keyframes gnbBmIc {
          0%,38%  { opacity:1; transform:none }
          46%,92% { opacity:0; transform:translateY(-6px) scale(.8) }
          100%    { opacity:1; transform:none }
        }
        @keyframes gnbBmWm {
          0%,40%   { opacity:0; transform:translateY(6px) }
          48%,90%  { opacity:1; transform:none }
          98%,100% { opacity:0; transform:translateY(6px) }
        }
        @keyframes gnbHelpPing {
          0%        { box-shadow:0 0 0 0 color-mix(in srgb,var(--color-ink-brand) 45%,transparent) }
          70%,100%  { box-shadow:0 0 0 10px transparent }
        }
        .gnb-bm-ic  { animation:gnbBmIc  9s   ease-in-out infinite }
        .gnb-bm-wm  { animation:gnbBmWm  9s   ease-in-out infinite }
        .gnb-help-ping { position:relative }
        .gnb-help-ping::before {
          content:''; position:absolute; inset:0;
          border-radius:50%;
          animation:gnbHelpPing 2.4s ease-out infinite;
          pointer-events:none;
        }
        @media (prefers-reduced-motion:reduce) {
          .gnb-bm-ic  { opacity:0!important; animation:none!important }
          .gnb-bm-wm  { opacity:1!important; transform:none!important; animation:none!important }
          .gnb-help-ping::before { animation:none }
        }
        .gnb-wm1 { stop-color:var(--color-gnb-wm-from,#131d30) }
        .gnb-wm2 { stop-color:var(--color-gnb-wm-to,#2c405b) }
      `}</style>
      <header
        className="fixed inset-x-0 top-0 z-[16] px-3"
        style={{ paddingTop: 'max(8px, calc(env(safe-area-inset-top) + 4px))' }}
      >
        {/* glass bar */}
        <div
          className="rounded-[var(--radius-bar)] border"
          style={{
            background: 'color-mix(in srgb, var(--color-surface) 78%, transparent)',
            backdropFilter: 'blur(28px) saturate(180%)',
            WebkitBackdropFilter: 'blur(28px) saturate(180%)',
            boxShadow:
              'inset 0 1px 0 var(--color-gnb-inner-glow), 0 10px 28px -14px var(--color-gnb-outer-shadow)',
            borderColor: 'var(--color-gnb-border)',
          }}
        >
          {/* 콘텐츠 */}
          <div className="flex min-h-[36px] items-center gap-2 py-2 pr-2 pl-3">
            {/* 로고 — 아이콘 ↔ 워드마크 교차 */}
            <Link
              href="/"
              aria-label="몇대몇 홈, 피드로 가기"
              className="flex shrink-0 items-center rounded-[var(--radius-sm)]"
              style={{ minHeight: 'var(--size-hit, 44px)' }}
              prefetch={false}
            >
              {/* 54.38 × 31 그리드: 아이콘(46.375×31)과 워드마크(54×19)가 1/1 셀에 겹침 */}
              <span
                role="img"
                aria-label="몇대몇"
                className="gnb-bm"
                style={{
                  display: 'inline-grid',
                  alignItems: 'center',
                  justifyItems: 'start',
                  width: '54.38px',
                  height: '31px',
                  flexShrink: 0,
                }}
              >
                {/* 아이콘 (캐릭터) */}
                <svg
                  className="gnb-bm-ic"
                  viewBox="0 0 46.375 31"
                  aria-hidden="true"
                  fill="none"
                  style={{ gridArea: '1/1', height: '31px', width: 'auto', display: 'block' }}
                >
                  <path
                    d="M3.59513 5.68735L19.4736 0.394537C22.3363 -0.604108 24.3003 0.294672 25.3656 3.09087L30.0592 18.0705C31.1243 21.2662 30.1256 23.5298 27.0632 24.8613L10.7854 30.3539C7.856 31.419 5.89201 30.4871 4.89336 27.5577L0.399457 13.4768C-0.665761 9.61533 0.399458 7.01888 3.59513 5.68735Z"
                    fill="url(#gnbIcLO)"
                  />
                  <circle cx="11.7386" cy="13.6986" r="2.9663" fill="white" />
                  <circle cx="19.3824" cy="12.5578" r="2.9663" fill="white" />
                  <circle cx="13.0876" cy="13.7632" r="1.097" fill="#172442" />
                  <circle cx="20.7052" cy="12.737" r="1.097" fill="#172442" />
                  <path
                    d="M14.6799 19.0607C15.8968 20.5819 17.1898 20.5058 18.5589 18.8326"
                    strokeWidth="0.9127"
                    strokeLinecap="round"
                    stroke="#172442"
                  />
                  <path
                    d="M28.5613 2.82648C29.2936 1.961 30.2923 1.69469 31.5573 2.02757L42.7421 5.22323C45.4051 6.02214 46.5037 7.68656 46.0377 10.2164L40.9444 26.3944C40.2788 29.3237 38.6477 30.4223 36.0512 29.69L27.0634 27.0935C31.5241 25.4292 33.1884 22.6662 32.0565 18.8048L28.1618 6.22188C27.5626 4.82378 27.6958 3.69198 28.5613 2.82648Z"
                    fill="url(#gnbIcLV)"
                  />
                  <path
                    d="M32.2564 11.4795H36.9502C36.9502 12.102 36.703 12.6989 36.2628 13.139C35.8226 13.5791 35.2257 13.8263 34.6032 13.8263C33.981 13.8263 33.384 13.5791 32.9439 13.139C32.5037 12.6989 32.2564 12.102 32.2564 11.4795ZM37.8489 11.4795H42.5425C42.5425 12.102 42.2952 12.6989 41.8551 13.139C41.4151 13.5791 40.8182 13.8263 40.1957 13.8263C39.5732 13.8263 38.9763 13.5791 38.5364 13.139C38.0962 12.6989 37.8489 12.102 37.8489 11.4795Z"
                    fill="white"
                  />
                  <path
                    d="M32.456 11.4795H34.2538C34.3274 11.6318 34.3614 11.8002 34.352 11.9692C34.3428 12.1381 34.291 12.3019 34.2012 12.4452C34.1112 12.5885 33.9864 12.7067 33.8384 12.7886C33.6906 12.8705 33.5242 12.9135 33.355 12.9135C33.1856 12.9135 33.0195 12.8705 32.8714 12.7886C32.7234 12.7067 32.5986 12.5885 32.5089 12.4452C32.4189 12.3019 32.367 12.1381 32.3578 11.9692C32.3487 11.8002 32.3824 11.6318 32.456 11.4795ZM38.0486 11.4795H39.846C39.9199 11.6318 39.9537 11.8002 39.9445 11.9692C39.9353 12.1381 39.8832 12.3019 39.7935 12.4452C39.7037 12.5885 39.579 12.7067 39.4309 12.7886C39.2828 12.8705 39.1164 12.9135 38.9473 12.9135C38.7782 12.9135 38.6118 12.8705 38.4637 12.7886C38.3157 12.7067 38.1909 12.5885 38.1012 12.4452C38.0114 12.3019 37.9593 12.1381 37.9501 11.9692C37.9409 11.8002 37.9749 11.6318 38.0486 11.4795Z"
                    fill="#172442"
                  />
                  <path
                    d="M32.3564 11.4795H36.8503M37.9486 11.4795H42.4425"
                    strokeWidth="0.699"
                    strokeLinecap="round"
                    stroke="#172442"
                  />
                  <defs>
                    <linearGradient
                      id="gnbIcLO"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="30.78"
                      gradientUnits="userSpaceOnUse"
                    >
                      <stop stopColor="#FF8E4D" />
                      <stop offset="1" stopColor="#FF7A45" />
                    </linearGradient>
                    <linearGradient
                      id="gnbIcLV"
                      x1="27.0634"
                      y1="1.889"
                      x2="27.0634"
                      y2="29.91"
                      gradientUnits="userSpaceOnUse"
                    >
                      <stop stopColor="#8BA6FF" />
                      <stop offset="0.5817" stopColor="#5F8BFF" />
                      <stop offset="1" stopColor="#5F8BFF" />
                    </linearGradient>
                  </defs>
                </svg>

                {/* 워드마크 (텍스트 로고) */}
                <svg
                  className="gnb-bm-wm"
                  viewBox="0 0 312 109"
                  aria-hidden="true"
                  style={{
                    gridArea: '1/1',
                    height: '19px',
                    width: '54.38px',
                    display: 'block',
                    opacity: 0,
                  }}
                >
                  <defs>
                    <linearGradient
                      id="gnbWM"
                      x1="1"
                      y1="0"
                      x2="309"
                      y2="0"
                      gradientUnits="userSpaceOnUse"
                    >
                      <stop className="gnb-wm1" />
                      <stop className="gnb-wm2" offset="1" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M2.9362 3.3556H55.789C57.1872 3.3556 57.8863 4.05471 57.8863 5.45293V49.4969C57.8863 50.8951 57.1872 51.5942 55.789 51.5942H2.9362C1.53798 51.5942 0.838867 50.8951 0.838867 49.4969V5.45293C0.838867 4.05471 1.53798 3.3556 2.9362 3.3556ZM21.3927 19.2953V35.6545H37.7519V19.2953H21.3927ZM73.826 1.67773H93.5409C94.6595 1.67773 95.2188 2.23702 95.2188 3.3556V54.5305C95.2188 55.6491 94.6595 56.2084 93.5409 56.2084H73.826C72.7074 56.2084 72.1481 55.6491 72.1481 54.5305V44.0438H59.5642V31.0404H72.1481V23.0705H59.5642V10.0671H72.1481V3.3556C72.1481 2.23702 72.7074 1.67773 73.826 1.67773ZM46.1412 54.111H64.1783V61.2419H95.2188C96.617 61.2419 97.3161 61.9411 97.3161 63.3393V75.5038C97.3161 76.6224 96.617 77.1817 95.2188 77.1817H69.6313C77.1817 83.6135 87.1091 88.2276 99.4135 91.0241L93.9604 106.544C81.0968 104.587 68.2331 98.7143 55.3695 88.9267C44.4634 98.7143 28.9431 104.587 8.80873 106.544L3.35567 90.6046C22.0918 86.9692 34.536 82.4949 40.6882 77.1817H10.4866C9.36802 77.1817 8.80873 76.6224 8.80873 75.5038V63.3393C8.80873 61.9411 9.36802 61.2419 10.4866 61.2419H46.1412V54.111Z"
                    fillRule="evenodd"
                    clipRule="evenodd"
                    fill="url(#gnbWM)"
                  />
                  <path
                    d="M106.964 6.29186H146.813C147.932 6.29186 148.491 6.85115 148.491 7.96973V23.0705C148.491 24.1891 147.932 24.7484 146.813 24.7484H125.84V73.8259H148.491C149.889 73.8259 150.588 74.525 150.588 75.9233V90.6046C150.588 91.7232 149.889 92.2825 148.491 92.2825H106.964C105.845 92.2825 105.286 91.7232 105.286 90.6046V7.96973C105.286 6.85115 105.845 6.29186 106.964 6.29186ZM156.042 2.0972H173.24C174.358 2.0972 174.918 2.65649 174.918 3.77507V38.5908H181.21V3.3556C181.21 2.23702 181.769 1.67773 182.887 1.67773H200.086C201.204 1.67773 201.763 2.23702 201.763 3.3556V104.866C201.763 105.985 201.204 106.544 200.086 106.544H182.887C181.769 106.544 181.21 105.985 181.21 104.866V57.4668H174.918V104.447C174.918 105.566 174.358 106.125 173.24 106.125H156.042C154.923 106.125 154.364 105.566 154.364 104.447V3.77507C154.364 2.65649 154.923 2.0972 156.042 2.0972Z"
                    fill="url(#gnbWM)"
                  />
                  <path
                    d="M212.251 3.3556H265.103C266.502 3.3556 267.201 4.05471 267.201 5.45293V49.4969C267.201 50.8951 266.502 51.5942 265.103 51.5942H212.251C210.852 51.5942 210.153 50.8951 210.153 49.4969V5.45293C210.153 4.05471 210.852 3.3556 212.251 3.3556ZM230.707 19.2953V35.6545H247.066V19.2953H230.707ZM283.14 1.67773H302.855C303.974 1.67773 304.533 2.23702 304.533 3.3556V54.5305C304.533 55.6491 303.974 56.2084 302.855 56.2084H283.14C282.022 56.2084 281.463 55.6491 281.463 54.5305V44.0438H268.879V31.0404H281.463V23.0705H268.879V10.0671H281.463V3.3556C281.463 2.23702 282.022 1.67773 283.14 1.67773ZM255.456 54.111H273.493V61.2419H304.533C305.931 61.2419 306.631 61.9411 306.631 63.3393V75.5038C306.631 76.6224 305.931 77.1817 304.533 77.1817H278.946C286.496 83.6135 296.424 88.2276 308.728 91.0241L303.275 106.544C290.411 104.587 277.548 98.7143 264.684 88.9267C253.778 98.7143 238.258 104.587 218.123 106.544L212.67 90.6046C231.406 86.9692 243.85 82.4949 250.003 77.1817H219.801C218.682 77.1817 218.123 76.6224 218.123 75.5038V63.3393C218.123 61.9411 218.682 61.2419 219.801 61.2419H255.456V54.111Z"
                    fillRule="evenodd"
                    clipRule="evenodd"
                    fill="url(#gnbWM)"
                  />
                </svg>
              </span>
            </Link>

            {me ? (
              /* 로그인 상태: 로고 | spacer | [판결수 + 프로필 + ?] */
              <>
                <div className="flex-1" />
                <div className="flex shrink-0 items-center gap-2">
                  <VoteCount count={todayCount} />
                  {/* 등급 배지 */}
                  <div className="flex h-[34px] shrink-0 items-center gap-1 rounded-[var(--radius-full)] bg-[var(--color-fill-soft)] pr-3">
                    {me.profileImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={me.profileImage}
                        alt=""
                        width={34}
                        height={34}
                        className="size-[34px] shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <span className="flex size-[34px] shrink-0 items-center justify-center rounded-full bg-[var(--color-brand-a)] text-[12px] font-bold text-white">
                        {me.level}
                      </span>
                    )}
                    <span className="font-[family-name:var(--font-family-num)] text-[12px] tracking-[-0.24px] text-[var(--color-ink)]">
                      Lv.{me.level}
                    </span>
                  </div>
                  <HelpButton />
                </div>
              </>
            ) : (
              /* 비로그인 상태: 로고 | [판결수 가운데] | [?] */
              <>
                <div className="flex-1" />
                <div className="flex shrink-0 items-center gap-2">
                  <VoteCount count={todayCount} />
                  <a
                    href={buildKakaoStartUrl()}
                    className="flex h-[34px] shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-ink-brand)] px-3 text-[13px] leading-none font-extrabold tracking-[-0.325px] text-[var(--color-surface)]"
                  >
                    로그인
                  </a>
                  <HelpButton />
                </div>
              </>
            )}
          </div>
        </div>
      </header>
    </>
  );
}

function VoteCount({ count }: { count: number }) {
  return (
    <div className="flex items-center gap-1">
      <PeopleIcon />
      <span className="text-[12px] leading-none whitespace-nowrap">
        <span className="tracking-[-0.12px] text-[var(--color-text-3)]">오늘 </span>
        <span className="font-[family-name:var(--font-family-num)] tracking-[-0.24px] text-[var(--color-ink)]">
          {count.toLocaleString('ko-KR')}
        </span>
        <span className="tracking-[-0.12px] text-[var(--color-text-3)]">건 판결</span>
      </span>
    </div>
  );
}

function HelpButton() {
  return (
    <button
      type="button"
      aria-label="조작 방법 보기"
      className="gnb-help-ping flex size-[34px] shrink-0 items-center justify-center rounded-full bg-[var(--color-ink-brand)] shadow-[0_4px_10px_-4px_rgba(0,0,0,0.35)]"
    >
      <span
        aria-hidden
        className="text-[15px] leading-[1.35] font-extrabold tracking-[-0.375px] text-[var(--color-surface)]"
      >
        ?
      </span>
    </button>
  );
}

function PeopleIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0 text-[var(--color-text-3)]"
    >
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5" />
      <circle cx="17" cy="9" r="2.4" />
      <path d="M15.5 14.2c2.6-.4 4.6 1.2 5 4.8" />
    </svg>
  );
}
