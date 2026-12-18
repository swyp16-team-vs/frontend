'use client';

import { type CSSProperties, useRef, useState } from 'react';
import { useMe } from '@/api/member/queries';
import { Character } from '@/components/member/character';
import { MOTIONS, type Motion, playMotion, showFace } from '@/components/member/character-motion';
import { GuestDialog, GuestPrompt } from '@/components/member/guest-prompt';
import { ProfileRing, ProfileTile } from '@/components/member/profile-avatar';
import {
  CHARACTERS,
  IMAGE_IDS,
  type ImageId,
  LEVELS,
  levelProgress,
} from '@/components/member/profile-constants';
import { ProfileEditor } from '@/components/member/profile-editor';
import { Button } from '@/components/ui/button';
import './profile-example.css';

const MOTION_NAMES: Record<Motion, string> = {
  blink: '깜빡',
  look: '두리번',
  peek: '좌우 살피기',
  roll: '눈 굴리기',
  talk: '말하기',
  grin: '씩 웃기',
  hop: '폴짝',
  bounce: '두 번 폴짝',
  nod: '끄덕',
  tilt: '갸웃',
  stretch: '기지개',
  swap: '표정 바꾸기',
  shuffle: '옆걸음',
};

const SAMPLE = { nickname: '공정한 햄스터', imgProfile: 3, level: 2, totalPoints: 160 };

function MotionSection() {
  const [image, setImage] = useState<ImageId>(1);
  const stage = useRef<HTMLDivElement>(null);
  const svg = () => stage.current?.querySelector<SVGSVGElement>('svg.character');

  return (
    <section>
      <h2>움직임과 표정</h2>
      <p>
        캐릭터마다 표정 5개가 있고, 움직임 13가지가 무작위로 나와요. 캐릭터를 누르면 크게 뛰어요.
        기기에서 모션 줄이기를 켜면 저절로 움직이지 않아요.
      </p>
      <div className="example-row" role="group" aria-label="캐릭터 고르기">
        {IMAGE_IDS.map((id) => (
          <Button
            key={id}
            variant={id === image ? 'primary' : 'secondary'}
            aria-pressed={id === image}
            onClick={() => setImage(id)}
          >
            {CHARACTERS[id].name}
          </Button>
        ))}
      </div>
      <div
        ref={stage}
        className="example-stage"
        style={{ '--avatar-bg': CHARACTERS[image].background } as CSSProperties}
      >
        <Character key={image} image={image} />
      </div>
      <h3>표정</h3>
      <div className="example-row">
        {[0, 1, 2, 3, 4].map((face) => (
          <Button
            key={face}
            variant="secondary"
            onClick={() => {
              const target = svg();
              if (target) showFace(target, face);
            }}
          >
            {face ? face + 1 : '기본'}
          </Button>
        ))}
      </div>
      <h3>움직임</h3>
      <div className="example-row">
        {MOTIONS.map((motion) => (
          <Button
            key={motion}
            variant="secondary"
            onClick={() => {
              const target = svg();
              if (target) playMotion(target, motion);
            }}
          >
            {MOTION_NAMES[motion]}
          </Button>
        ))}
      </div>
    </section>
  );
}

export function ProfileExample() {
  const me = useMe();
  const [dialog, setDialog] = useState<'guest' | 'editor' | null>(null);
  const close = () => setDialog(null);

  return (
    <main className="example-page">
      <h1>프로필 확인</h1>

      <section>
        <h2>레벨별 왕관</h2>
        <div className="example-scroll" tabIndex={0} role="region" aria-label="레벨별 왕관 표">
          <table>
            <thead>
              <tr>
                <th scope="col">캐릭터</th>
                {LEVELS.map(({ name }, i) => (
                  <th key={name} scope="col">
                    Lv.{i + 1}
                    <br />
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {IMAGE_IDS.map((id) => (
                <tr key={id}>
                  <th scope="row">
                    {id}. {CHARACTERS[id].name}
                  </th>
                  {LEVELS.map(({ name }, i) => (
                    <td key={name}>
                      <ProfileTile image={id} level={i + 1} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2>헤더 크기</h2>
        {IMAGE_IDS.map((id) => (
          <div key={id} className="example-row" role="group" aria-label={CHARACTERS[id].name}>
            {LEVELS.map(({ name, points }, i) => {
              const { percent } = levelProgress({ level: i + 1, totalPoints: points + 80 });
              return (
                <span key={name} className="example-ring">
                  <ProfileRing image={id} level={i + 1} percent={percent} />
                  Lv.{i + 1}
                </span>
              );
            })}
          </div>
        ))}
      </section>

      <MotionSection />

      <section>
        <h2>비로그인 안내</h2>
        <p>비회원이 하단 「마이」를 누르면 모달로, 주소로 바로 들어오면 화면 안에 나와요.</p>
        <Button onClick={() => setDialog('guest')}>모달로 보기</Button>
        <div className="example-frame">
          <GuestPrompt />
        </div>
      </section>

      <section>
        <h2>프로필 바꾸기</h2>
        <p>
          {me.data
            ? '저장하면 로그인한 계정의 닉네임과 캐릭터가 실제로 바뀌어요.'
            : '로그인하지 않아 예시 프로필로 열려요. 다시 뽑기와 저장은 실패해요.'}
        </p>
        <Button onClick={() => setDialog('editor')}>모달로 보기</Button>
      </section>

      <GuestDialog open={dialog === 'guest'} onClose={close} />
      {dialog === 'editor' && (
        <ProfileEditor
          profile={me.data?.data ?? { ...SAMPLE, levelName: LEVELS[SAMPLE.level - 1].name }}
          onClose={close}
        />
      )}
    </main>
  );
}
