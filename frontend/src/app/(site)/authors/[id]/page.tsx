import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PostCard } from "@/components/blog/post-card";
import { TripCard } from "@/components/itineraries/trip-card";
import { publicApi } from "@/lib/api/server";
import { postDate, type PostSummary } from "@/lib/blog";
import { initials, tripDate } from "@/lib/itineraries/public";

// Rendering: ISR: regenerated every 5 minutes.
// Generated on the first visit, then served from the cache and regenerated
// in the background at most every 5 minutes. Nothing is prerendered at build
// time, so `next build` never needs the backend. Fetched with publicApi (no
// cookies) so the page can be cached. It shows the newest 10 of each list.
export const revalidate = 300;
export function generateStaticParams() {
  return [];
}

type Page<T> = { data: T[]; meta: { total: number } };

type Profile = {
  author: { id: string; name: string; joinedAt: string };
  posts: Page<Omit<PostSummary, "images" | "author">>;
  itineraries: Page<{
    _id: string;
    title: string;
    countries: string[];
    startDate: string;
    dayCount: number;
  }>;
};

async function loadProfile(id: string): Promise<Profile | null> {
  const { data, response } = await publicApi.GET("/api/authors/{id}", {
    params: { path: { id }, query: { page: 1, limit: 10 } },
  });
  return response.ok && data ? (data as unknown as Profile) : null;
}

export async function generateMetadata({
  params,
}: PageProps<"/authors/[id]">): Promise<Metadata> {
  const profile = await loadProfile((await params).id);
  return { title: profile?.author.name ?? "Author" };
}

/** BLG-12: an author's name, join date, published stories and public trips. */
export default async function AuthorPage({
  params,
}: PageProps<"/authors/[id]">) {
  const profile = await loadProfile((await params).id);
  if (!profile) notFound();
  const { author, posts, itineraries } = profile;

  return (
    <div className="space-y-10">
      <header className="overflow-hidden rounded-[22px] bg-chrome text-chrome-foreground">
        <div className="flex flex-wrap items-center gap-5 px-6 pt-7 pb-8 sm:px-8">
          <span
            aria-hidden
            className="grid size-20 shrink-0 place-items-center rounded-full bg-accent font-heading text-2xl font-extrabold text-accent-foreground"
          >
            {initials(author.name)}
          </span>
          <div className="min-w-0 space-y-1">
            <h1 className="text-[clamp(1.8rem,3.4vw,2.9rem)] leading-[1.05] font-extrabold text-balance">
              {author.name}
            </h1>
            <p className="font-semibold text-chrome-muted">
              Travelling with Wayfare since {postDate(author.joinedAt)}
            </p>
          </div>
          <dl className="ml-auto flex gap-6">
            {[
              { l: "Stories", v: posts.meta.total },
              { l: "Shared trips", v: itineraries.meta.total },
            ].map((s) => (
              <div key={s.l}>
                <dt className="font-mono text-[11px] font-semibold tracking-[0.12em] text-chrome-muted uppercase">
                  {s.l}
                </dt>
                <dd className="font-heading text-3xl font-extrabold tabular-nums">
                  {s.v}
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <div aria-hidden className="h-2.5 livery-band" />
      </header>

      <section aria-labelledby="stories-title" className="space-y-4">
        <h2
          id="stories-title"
          className="text-[clamp(1.5rem,2.6vw,2rem)] font-extrabold"
        >
          Stories
        </h2>
        {posts.data.length ? (
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {posts.data.map((p) => (
              <li key={p._id}>
                <PostCard post={{ ...p, images: [], author }} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground">
            {author.name} has not published a story yet.
          </p>
        )}
      </section>

      <section aria-labelledby="trips-title" className="space-y-4">
        <h2
          id="trips-title"
          className="text-[clamp(1.5rem,2.6vw,2rem)] font-extrabold"
        >
          Shared trips
        </h2>
        {itineraries.data.length ? (
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {itineraries.data.map((t, i) => (
              <li key={t._id}>
                <TripCard
                  href={`/itineraries/${t._id}`}
                  route={t.countries.join(" · ")}
                  days={t.dayCount}
                  title={t.title}
                  line={`From ${tripDate(t.startDate)}`}
                  author={author.name}
                  initials={initials(author.name)}
                  figure={`${t.dayCount} day${t.dayCount === 1 ? "" : "s"}`}
                  tone={i}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground">
            {author.name} has not shared a trip yet.
          </p>
        )}
      </section>
    </div>
  );
}
