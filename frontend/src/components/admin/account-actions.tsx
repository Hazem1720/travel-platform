"use client";

import { useState } from "react";
import { KeyRound, Loader2, Power, ShieldOff } from "lucide-react";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { FormField } from "@/components/common/form-field";
import { Reveal } from "@/components/itineraries/reveal";
import { useMutate } from "@/components/itineraries/use-mutate";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, unwrap } from "@/lib/api/client";

const tile =
  "h-10 rounded-xl border-transparent bg-muted px-3 font-semibold shadow-none dark:bg-muted";

/**
 * ACC-15 / ACC-16 / ACC-07a for one account: suspend (with an optional
 * reason the person is told) or reactivate, and set a temporary password
 * they must change at next login. Admins are not suspended from here.
 */
export function AccountActions({
  account,
}: {
  account: { _id: string; name: string; role: string; status: string };
}) {
  const { run, pending } = useMutate();
  const [reason, setReason] = useState("");
  const [resetting, setResetting] = useState(false);
  const [temp, setTemp] = useState("");
  const path = { id: account._id };
  const suspended = account.status === "suspended";

  if (account.role === "admin" || account.status === "deactivated") {
    return null;
  }

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap justify-end gap-1.5">
        {suspended ? (
          <Button
            variant="outline"
            size="sm"
            disabled={pending}
            onClick={() =>
              run(
                () =>
                  unwrap(
                    api.PATCH("/api/admin/accounts/{id}/reactivate", {
                      params: { path },
                      body: {},
                    }),
                  ),
                `${account.name} can log in again`,
              )
            }
          >
            <Power /> Reactivate
          </Button>
        ) : (
          <ConfirmDialog
            title={`Suspend ${account.name}?`}
            description={
              <span className="grid gap-3">
                <span>
                  They are logged out and cannot log in. Their bookings stay
                  valid and their content stays visible.
                </span>
                <Input
                  aria-label="Reason (optional, they are told)"
                  placeholder="Reason (optional, they are told)"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  maxLength={500}
                  className={tile}
                />
              </span>
            }
            confirmLabel="Suspend"
            onConfirm={async () => {
              await run(
                () =>
                  unwrap(
                    api.PATCH("/api/admin/accounts/{id}/suspend", {
                      params: { path },
                      body: reason.trim() ? { reason: reason.trim() } : {},
                    }),
                  ),
                `${account.name} suspended`,
              );
              setReason("");
            }}
          >
            <Button variant="ghost" size="sm" className="text-destructive">
              <ShieldOff /> Suspend
            </Button>
          </ConfirmDialog>
        )}
        <Button
          variant="ghost"
          size="sm"
          aria-expanded={resetting}
          onClick={() => setResetting((r) => !r)}
        >
          <KeyRound /> Reset password
        </Button>
      </div>
      <Reveal open={resetting}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await run(
              () =>
                unwrap(
                  api.POST("/api/admin/users/{id}/reset-password", {
                    params: { path },
                    body: { temporaryPassword: temp },
                  }),
                ),
              `Temporary password set. ${account.name} must change it at next login.`,
            );
            if (ok) {
              setTemp("");
              setResetting(false);
            }
          }}
          className="flex flex-wrap items-end justify-end gap-2"
        >
          <FormField
            label="Temporary password"
            htmlFor={`tmp-${account._id}`}
            hint="8+ characters with a letter and a digit. Tell them in person."
          >
            <Input
              id={`tmp-${account._id}`}
              type="text"
              autoComplete="off"
              value={temp}
              onChange={(e) => setTemp(e.target.value)}
              className={`${tile} w-56 font-mono`}
            />
          </FormField>
          <Button type="submit" size="sm" disabled={pending || temp.length < 8}>
            {pending && <Loader2 className="animate-spin" />}
            Set password
          </Button>
        </form>
      </Reveal>
    </div>
  );
}

/**
 * ACC-15: turn a hotel or airline off or on. Off hides its listings from
 * search and stops new bookings; confirmed bookings stay valid, and the
 * people affected are notified.
 */
export function ProviderToggle({
  type,
  id,
  name,
  active,
}: {
  type: "hotel" | "airline";
  id: string;
  name: string;
  active: boolean;
}) {
  const { run, pending } = useMutate();
  const path = { type, id };

  if (!active) {
    return (
      <Button
        variant="outline"
        size="sm"
        disabled={pending}
        onClick={() =>
          run(
            () =>
              unwrap(
                api.PATCH("/api/admin/providers/{type}/{id}/reactivate", {
                  params: { path },
                  body: {},
                }),
              ),
            `${name} is listed again`,
          )
        }
      >
        <Power /> Reactivate {type}
      </Button>
    );
  }

  return (
    <ConfirmDialog
      title={`Deactivate ${name}?`}
      description={`Its ${type === "hotel" ? "rooms" : "flights"} leave search and cannot be booked. Confirmed bookings stay valid. Its moderator and guests with bookings are notified.`}
      confirmLabel={`Deactivate ${type}`}
      onConfirm={async () => {
        await run(
          () =>
            unwrap(
              api.PATCH("/api/admin/providers/{type}/{id}/deactivate", {
                params: { path },
                body: {},
              }),
            ),
          `${name} deactivated`,
        );
      }}
    >
      {/* Not red: the row's one red action is the person's Suspend (F31). */}
      <Button variant="ghost" size="sm">
        <Power /> Deactivate {type}
      </Button>
    </ConfirmDialog>
  );
}
