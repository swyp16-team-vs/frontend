import { Bars, Skeleton } from '../ui/skeleton';
import { CardDeck } from './court/court';
import './service.css';

export function FeedLoading() {
  return (
    <Skeleton label="사연을 불러오는 중이에요.">
      <div className="service-grid feed-loading">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="service-card">
            <Bars widths={[50]} />
            <Bars widths={[100, 70]} tall />
            <div className="matchup">
              <Bars widths={[100]} />
            </div>
            <Bars widths={[80]} />
          </div>
        ))}
      </div>
    </Skeleton>
  );
}

export function CourtLoading({ label = '사연을 불러오는 중이에요.' }: { label?: string }) {
  return (
    <section
      // 아래 버튼 자리를 비워 두어 사연이 뜰 때 카드 높이가 튀지 않게 한다.
      className="court-loading mt-3 flex flex-1 flex-col pb-35"
    >
      <Skeleton label={label}>
        <CardDeck>
          <div className="court-loading-card">
            <Bars widths={[30]} />
            <Bars widths={[90, 70]} tall />
            <div className="court-loading-sides">
              <Bars widths={[60, 100, 90, 80]} />
              <Bars widths={[60, 100, 90, 70]} />
            </div>
            <Bars widths={[100, 95, 60]} />
          </div>
        </CardDeck>
      </Skeleton>
    </section>
  );
}
