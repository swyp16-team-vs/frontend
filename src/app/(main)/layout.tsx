import { GnbHeader } from '@/components/ui/gnb-header';

export default function MainLayout({ children }: LayoutProps<'/'>) {
  return (
    <>
      <GnbHeader />
      <div style={{ paddingTop: 'calc(60px + env(safe-area-inset-top))' }}>{children}</div>
    </>
  );
}
