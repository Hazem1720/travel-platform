import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/common/page-header";
import { PLATFORM_CURRENCY_NAME } from "@/lib/money";

// Rendering: Static.
export const metadata: Metadata = { title: "Terms and privacy" };

// The terms describe how Wayfare actually works (DESIGN: honest, no invented
// claims). Update the date when the text changes.
const UPDATED = "10 December 2026";

const SECTIONS = [
  { id: "about", title: "What Wayfare is" },
  { id: "account", title: "Your account" },
  { id: "bookings", title: "Bookings and payments" },
  { id: "content", title: "What you share" },
  { id: "data", title: "What we keep about you" },
  { id: "cookies", title: "Cookies" },
  { id: "leaving", title: "Leaving Wayfare" },
] as const;

/**
 * ACC-01: the terms and privacy policy people accept when they register.
 * A reading page: one column at a comfortable measure, with a short list
 * of contents on wide screens.
 */
export default function TermsAndPrivacyPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Terms and privacy"
        description={`What you agree to when you use Wayfare, and what happens to your data. Last updated ${UPDATED}.`}
      />

      <div className="grid gap-10 lg:grid-cols-[220px_minmax(0,1fr)] lg:items-start">
        <nav
          aria-label="On this page"
          className="rounded-[20px] border bg-card p-5 text-card-foreground lg:sticky lg:top-24"
        >
          <p className="font-mono text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            On this page
          </p>
          <ol className="mt-3 grid gap-1.5 text-sm">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className="font-semibold text-muted-foreground transition-colors duration-150 hover:text-foreground"
                >
                  {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <article className="max-w-[68ch] space-y-10 text-lg leading-relaxed text-pretty [&_h2]:scroll-mt-24 [&_h2]:font-sans [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:tracking-normal [&_li]:pl-1 [&_p+p]:mt-4 [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6">
          <section aria-labelledby="about" className="space-y-4">
            <h2 id="about">What Wayfare is</h2>
            <p>
              Wayfare lets you search and book flights and hotel rooms, plan a
              trip day by day with a budget, and share trips and travel stories.
              It is a student project built for the GIU Software Project I
              course (Winter 2026).
            </p>
            <p className="rounded-xl bg-secondary px-4 py-3 text-base text-secondary-foreground">
              Payments run in Stripe&apos;s test mode. No real money is taken
              and no real tickets or rooms are reserved. Use only Stripe&apos;s
              test cards, never a real card.
            </p>
          </section>

          <section aria-labelledby="account" className="space-y-4">
            <h2 id="account">Your account</h2>
            <p>
              You register with your name, an email address and a password of at
              least 8 characters with a letter and a digit. Keep it to yourself:
              you are responsible for what is done with your account.
            </p>
            <p>
              A session ends after 30 minutes without activity, and logging out
              ends it straight away. An admin may suspend an account that breaks
              these terms, for example for abusive content; a suspended account
              cannot log in, and its bookings stay valid.
            </p>
          </section>

          <section aria-labelledby="bookings" className="space-y-4">
            <h2 id="bookings">Bookings and payments</h2>
            <p>
              When you continue to payment, the seats or rooms are held for you
              for 10 minutes. If you do not pay in that time, the hold ends and
              they are released.
            </p>
            <ul>
              <li>
                Before paying you see and accept the airline&apos;s or
                hotel&apos;s policies: cancellation, baggage, and check-in and
                check-out times. We record when you accepted them.
              </li>
              <li>
                Card details go straight to Stripe. They never reach
                Wayfare&apos;s servers; we keep only the payment&apos;s id,
                amount, currency and status.
              </li>
              <li>
                Prices are in {PLATFORM_CURRENCY_NAME}. A booking is confirmed
                only once Stripe tells us the payment succeeded.
              </li>
              <li>
                If you cancel, the refund follows the provider&apos;s
                cancellation tiers and is shown before you confirm. If the
                airline cancels a flight, you get a full refund.
              </li>
            </ul>
          </section>

          <section aria-labelledby="content" className="space-y-4">
            <h2 id="content">What you share</h2>
            <p>
              Stories, comments, reviews and trips you make public can be read
              by anyone. Keep them honest and kind: no abuse, no one else&apos;s
              personal details, and nothing you do not have the right to post.
            </p>
            <p>
              Photos must be JPG or PNG, up to 5 MB each. Anyone can report
              content they think breaks these rules. An admin may then hide it
              (only you and admins still see it) or delete it.
            </p>
          </section>

          <section aria-labelledby="data" className="space-y-4">
            <h2 id="data">What we keep about you</h2>
            <ul>
              <li>Your name, email address and preferred currency.</li>
              <li>
                Your bookings, including the passengers&apos; names, dates of
                birth and passport numbers, which airlines need on the passenger
                list.
              </li>
              <li>Your trips, stories, comments, reviews and photos.</li>
              <li>
                Your password, stored only as a secure hash that cannot be
                turned back into the password.
              </li>
            </ul>
            <p>
              We use this to run the service: to show your bookings and trips,
              to let airlines and hotels see who is travelling with them, and to
              send you in-app notifications about your bookings. We do not sell
              it or use it for advertising.
            </p>
          </section>

          <section aria-labelledby="cookies" className="space-y-4">
            <h2 id="cookies">Cookies</h2>
            <p>
              Wayfare uses cookies only to keep you logged in. They are set so
              that scripts on the page cannot read them, and are only sent over
              secure connections. There are no advertising or tracking cookies.
              Your choice of light or dark mode is remembered in your browser.
            </p>
          </section>

          <section aria-labelledby="leaving" className="space-y-4">
            <h2 id="leaving">Leaving Wayfare</h2>
            <p>
              You can deactivate your account from your{" "}
              <Link
                href="/account"
                className="font-semibold text-primary underline-offset-4 hover:underline"
              >
                account page
              </Link>
              , unless you still have an upcoming confirmed booking. After that
              you cannot log in, your stories and public trips are hidden, and
              your comments and reviews show as &ldquo;Deleted user&rdquo;.
            </p>
          </section>
        </article>
      </div>
    </div>
  );
}
