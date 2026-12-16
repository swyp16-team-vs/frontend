import Link from 'next/link';
import '@/components/poll/poll-browse.css';

export default function PollNotFound() {
  return (
    <main className="poll-browse-shell poll-browse-flow">
      <h1 className="poll-browse-title">사연을 찾을 수 없어요</h1>
      <p>주소를 다시 확인하거나 피드에서 다른 사연을 찾아보세요.</p>
      <Link className="poll-browse-link" href="/">
        피드로 돌아가기
      </Link>
    </main>
  );
}
