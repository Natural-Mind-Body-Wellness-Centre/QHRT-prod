'use client';

import Link from 'next/link';
import { Typography } from '@heroui/react';
import { useSession } from '@/hooks/useSession';
import {
  OUTLINE_MODULES,
  PUBLIC_REVIEW,
  THROUGH_QHRT,
} from '@/lib/marketing/programOutline';

function ModuleOutline() {
  const { session } = useSession();
  const signedIn = session !== null;

  return (
    <div className="flex flex-col gap-8">
      <Link href={PUBLIC_REVIEW.href} className="text-brand hover:opacity-80">
        <Typography type="body">{PUBLIC_REVIEW.title}</Typography>
      </Link>

      <div className="flex flex-col gap-3">
        <Typography type="h4" weight="normal">
          Modules
        </Typography>
        <Typography type="body-sm" color="muted">
          You can look through the titles here. Create an account to open a module.
        </Typography>
      </div>

      <ol className="flex flex-col gap-10">
        {OUTLINE_MODULES.map((item) => {
          const href = signedIn ? item.href : '/signup';
          return (
            <li key={item.module} className="flex flex-col gap-4">
              <Link href={href} className="hover:opacity-80">
                <Typography type="body">
                  Module {item.module} {item.title}
                </Typography>
              </Link>
              <ol className="flex flex-col gap-4 border-l border-border pl-5">
                {item.chapters.map((chapter) => (
                  <li key={`${item.module}-${chapter.chapter}`} className="flex flex-col gap-1">
                    <Typography type="body-sm">
                      Chapter {chapter.chapter} {chapter.title}
                    </Typography>
                    {chapter.kicker ? (
                      <Typography type="body-sm" color="muted">
                        {chapter.kicker}
                      </Typography>
                    ) : null}
                    {chapter.summary ? (
                      <Typography type="body-sm" color="muted">
                        {chapter.summary}
                      </Typography>
                    ) : null}
                  </li>
                ))}
              </ol>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="flex scroll-mt-[var(--app-navbar-height)] flex-col gap-16 py-24">
      <div className="flex max-w-xl flex-col gap-5">
        <Typography type="h4" weight="normal">
          How it works
        </Typography>
        <Typography type="body">Through QHRT, you can:</Typography>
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
      </div>

      <div id="contents" className="flex scroll-mt-[var(--app-navbar-height)] max-w-xl flex-col gap-8">
        <ModuleOutline />
      </div>
    </section>
  );
}
