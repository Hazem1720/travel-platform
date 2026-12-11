import type { Metadata } from "next";
import Link from "next/link";
import { Users } from "lucide-react";

import {
  AccountActions,
  ProviderToggle,
} from "@/components/admin/account-actions";
import { EmptyState } from "@/components/common/empty-state";
import { FormField } from "@/components/common/form-field";
import { NativeSelect } from "@/components/common/native-select";
import { PageHeader } from "@/components/common/page-header";
import { Pagination } from "@/components/common/pagination";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api/errors";
import { serverApi } from "@/lib/api/server";
import type { Role } from "@/lib/api/types";
import { requireUser } from "@/lib/auth/session";
import { ROLE_LABELS } from "@/lib/auth/roles";
import { postDate } from "@/lib/blog";

// Rendering: Dynamic SSR (session).
export const metadata: Metadata = { title: "Users" };

const tile =
  "h-11 rounded-xl border-transparent bg-muted px-4 font-semibold shadow-none dark:bg-muted";
const ROLES = [
  "user",
  "hotel_moderator",
  "airline_moderator",
  "admin",
] as const;
const STATUSES = ["active", "suspended", "deactivated"] as const;
const STATUS_BADGE = {
  active: { label: "Active", variant: "success" },
  suspended: { label: "Suspended", variant: "warning" },
  deactivated: { label: "Deactivated", variant: "secondary" },
} as const;

type Provider = { name: string; active: boolean };

function one(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}

/**
 * ACC-07a, ACC-13 to ACC-16: every account, searchable by name or email and
 * filterable by role and status; suspend or reactivate, reset a password,
 * and for moderators turn their hotel or airline off or on.
 */
export default async function UsersPage({
  searchParams,
}: PageProps<"/admin/users">) {
  await requireUser(["admin"]);
  const params = await searchParams;
  const search = one(params.search);
  const role = (ROLES as readonly string[]).includes(one(params.role))
    ? (one(params.role) as Role)
    : undefined;
  const status = (STATUSES as readonly string[]).includes(one(params.status))
    ? (one(params.status) as (typeof STATUSES)[number])
    : undefined;
  const page = Math.max(1, Number(one(params.page)) || 1);

  const api = await serverApi();
  const { data, error, response } = await api.GET("/api/admin/accounts", {
    params: {
      query: { search: search || undefined, role, status, page, limit: 10 },
    },
  });
  const apiError = response.ok ? null : new ApiError(response.status, error);
  const accounts = data?.data ?? [];

  // The hotel or airline of each moderator on this page, with whether it is
  // listed. A deactivated hotel is not served publicly, so it reads as off.
  const providers = new Map<string, Provider>();
  await Promise.all(
    accounts
      .filter((a) => a.assignedProviderId)
      .map(async (a) => {
        const id = a.assignedProviderId!;
        if (a.role === "airline_moderator") {
          const { data: al } = await api.GET("/api/airlines/{id}", {
            params: { path: { id } },
          });
          if (al) providers.set(id, { name: al.name, active: al.isActive });
        } else {
          const { data: h } = await api.GET("/api/hotels/{id}", {
            params: { path: { id } },
          });
          providers.set(
            id,
            h
              ? { name: h.name, active: h.isActive }
              : { name: "Its hotel", active: false },
          );
        }
      }),
  );

  const filtered = Boolean(search || role || status);
  const href = (p: number) => {
    const q = new URLSearchParams();
    if (search) q.set("search", search);
    if (role) q.set("role", role);
    if (status) q.set("status", status);
    if (p > 1) q.set("page", String(p));
    const s = q.toString();
    return `/admin/users${s ? `?${s}` : ""}`;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users"
        description="Every account on Wayfare. Suspended people cannot log in; their bookings stay valid."
        actions={
          <Button asChild>
            <Link href="/admin#new-moderator">Create a moderator</Link>
          </Button>
        }
      />

      <form
        method="get"
        role="search"
        className="grid grid-cols-2 gap-x-3 gap-y-4 rounded-[20px] border bg-card p-4 sm:p-5 lg:grid-cols-[1.6fr_1fr_1fr_auto_auto] lg:items-end lg:gap-4"
      >
        <FormField
          label="Search"
          htmlFor="search"
          className="col-span-2 lg:col-span-1"
        >
          <Input
            id="search"
            name="search"
            type="search"
            defaultValue={search}
            placeholder="Name or email"
            className={tile}
          />
        </FormField>
        <FormField label="Role" htmlFor="role">
          <NativeSelect
            id="role"
            name="role"
            defaultValue={role ?? ""}
            className={tile}
          >
            <option value="">All roles</option>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Status" htmlFor="status">
          <NativeSelect
            id="status"
            name="status"
            defaultValue={status ?? ""}
            className={tile}
          >
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_BADGE[s].label}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <Button type="submit" className="h-11 rounded-xl px-5 font-bold">
          Search
        </Button>
        {filtered && (
          <Button variant="ghost" asChild className="h-11">
            <Link href="/admin/users">Clear</Link>
          </Button>
        )}
      </form>

      {apiError && (
        <Alert variant="destructive">
          <AlertTitle>{apiError.message}</AlertTitle>
        </Alert>
      )}

      {data &&
        (accounts.length ? (
          <section aria-label="Accounts" className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {data.meta.total} account{data.meta.total === 1 ? "" : "s"}
              {filtered ? " match" : ""}.
            </p>
            <ul className="divide-y divide-dashed rounded-[20px] border bg-card text-card-foreground">
              {accounts.map((a) => {
                const s = STATUS_BADGE[a.status];
                const provider = a.assignedProviderId
                  ? providers.get(a.assignedProviderId)
                  : undefined;
                return (
                  <li
                    key={a._id}
                    className="grid gap-3 px-5 py-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1.6fr)] lg:items-start"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold">{a.name}</p>
                      <a
                        href={`mailto:${a.email}`}
                        className="block truncate text-sm text-muted-foreground hover:text-foreground hover:underline"
                      >
                        {a.email}
                      </a>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <Badge variant="outline">{ROLE_LABELS[a.role]}</Badge>
                      <Badge variant={s.variant}>{s.label}</Badge>
                      <span className="font-mono text-xs text-muted-foreground">
                        Joined {postDate(a.createdAt)}
                      </span>
                      {/* F31: the hotel or airline and its own switch sit
                          together, apart from the person's account actions. */}
                      {provider && a.assignedProviderId && (
                        <span className="flex basis-full flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-dashed px-3 py-1.5 text-muted-foreground">
                          <span className="min-w-0">
                            {a.role === "hotel_moderator" ? "Hotel" : "Airline"}
                            :{" "}
                            <span className="font-semibold text-foreground">
                              {provider.name}
                            </span>
                            {!provider.active && " (deactivated)"}
                          </span>
                          <span className="ml-auto">
                            <ProviderToggle
                              type={
                                a.role === "hotel_moderator"
                                  ? "hotel"
                                  : "airline"
                              }
                              id={a.assignedProviderId}
                              name={provider.name}
                              active={provider.active}
                            />
                          </span>
                        </span>
                      )}
                    </div>
                    <div className="grid justify-items-end gap-2">
                      <AccountActions account={a} />
                    </div>
                  </li>
                );
              })}
            </ul>
            <Pagination
              page={data.meta.page}
              totalPages={data.meta.totalPages}
              href={href}
            />
          </section>
        ) : (
          <EmptyState
            icon={Users}
            title={filtered ? "No accounts match" : "No accounts yet"}
            description={
              filtered ? "Try another name, role or status." : undefined
            }
          />
        ))}
    </div>
  );
}
