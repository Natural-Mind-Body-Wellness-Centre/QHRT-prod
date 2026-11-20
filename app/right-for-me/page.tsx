import type { Metadata } from 'next';
import Link from 'next/link';
import { Typography } from '@heroui/react';
import { buttonVariants } from '@heroui/styles';
import PublicPage from '@/components/layout/PublicPage';
import { READY_TO_EXPLORE, THROUGH_QHRT } from '@/lib/marketing/programOutline';

export const metadata: Metadata = {
  title: 'Is Self-Directed QHRT Right for Me?',
};

const activities = [
  'guided self-reflection',
  'emotional and archetypal language',
  'noticing thoughts, feelings, and physical sensations',
  'breathing and settling activities',
  'structured wellness statements',
  'reflection prompts',
  'educational activities',
  'observing personal responses',
  'periods of reflection between sessions',
  'opportunities to pause, reset, and continue at your own pace',
];

const supports = [
  'personal awareness',
  'self-understanding',
  'personal growth',
  'well-being',
  'steadiness',
  'confidence',
  'quality of life',
];

export default function RightForMePage() {
  return (
    <PublicPage
      title="Is Self-Directed QHRT Right for Me?"
      intro="Review what the program involves before you create an account. You can read this page without signing up."
    >
      <div className="flex max-w-xl flex-col gap-12 pb-16">
        <section className="flex flex-col gap-4">
          <Typography type="body">
            QHRT is a self-paced, self-directed educational wellness program designed to help you
            learn more about yourself and explore new ways of approaching everyday life.
          </Typography>
          <Typography type="body" color="muted">
            You decide what feels relevant, how quickly you move through the program, and what you
            choose to explore.
          </Typography>
        </section>

        <section className="flex flex-col gap-4">
          <Typography type="h4" weight="normal">
            Through QHRT, you can:
          </Typography>
          <ul className="flex flex-col gap-2">
            {THROUGH_QHRT.map((item) => (
              <li key={item} className="flex gap-3">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
                <Typography type="body" color="muted">
                  {item}
                </Typography>
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col gap-4">
          <Typography type="h4" weight="normal">
            What to expect
          </Typography>
          <Typography type="body" color="muted">
            QHRT is a structured educational and self-directed wellness program. Activities may
            include:
          </Typography>
          <ul className="flex flex-col gap-2">
            {activities.map((item) => (
              <li key={item} className="flex gap-3">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
                <Typography type="body" color="muted">
                  {item}
                </Typography>
              </li>
            ))}
          </ul>
          <Typography type="body" color="muted">
            Some activities may bring strong or uncomfortable thoughts, feelings, memories, or
            physical sensations into your awareness. You remain in control of your participation
            and may pause or stop at any time.
          </Typography>
        </section>

        <section className="flex flex-col gap-4">
          <Typography type="h4" weight="normal">
            What QHRT is designed to support
          </Typography>
          <ul className="flex flex-col gap-2">
            {supports.map((item) => (
              <li key={item} className="flex gap-3">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
                <Typography type="body" color="muted">
                  {item}
                </Typography>
              </li>
            ))}
          </ul>
          <Typography type="body" color="muted">
            QHRT is educational coaching, not therapy, medical care, or emergency support. If you
            are in immediate danger in the United States, call 911. If you need to talk with
            someone about suicidal thoughts or emotional distress, call or text 988.
          </Typography>
        </section>

        <section className="flex flex-col gap-4">
          <Typography type="h4" weight="normal">
            {READY_TO_EXPLORE.title}
          </Typography>
          <Typography type="body" color="muted">
            {READY_TO_EXPLORE.body}
          </Typography>
          <div>
            <Link href="/signup" className={buttonVariants({ size: 'sm', variant: 'primary' })}>
              {READY_TO_EXPLORE.cta}
            </Link>
          </div>
        </section>
      </div>
    </PublicPage>
  );
}
