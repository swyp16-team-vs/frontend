// 가입과 피드에서 같은 승인본을 연다. 두 파일이 준비된 빌드에서만 링크를 노출한다.
export const policyLinks =
  process.env.NEXT_PUBLIC_POLICIES_READY === 'true'
    ? ({
        이용약관: '/legal/terms.pdf',
        '개인정보 처리방침': '/legal/privacy.pdf',
      } as const)
    : null;
