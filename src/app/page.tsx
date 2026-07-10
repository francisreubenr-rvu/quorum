import type { Metadata } from 'next';
import QuorumLanding from '@/components/landing/quorum-landing';

export const metadata: Metadata = {
  title: 'Quorum: a board that argues back',
  description:
    'Quorum assembles a panel of AI advisors built from sharply different frameworks. They debate in structured rounds, disagree on the record, and hand you a verdict.',
};

export default function LandingPage() {
  return <QuorumLanding />;
}
