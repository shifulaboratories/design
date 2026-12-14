"use client";
/**
 * TeamMembers: a members card with a seat meter, an invite row (email + role + Invite), member rows with role selects and pending invites with Resend / Revoke.
 *
 * Use when: a settings page needs to list workspace members, change their roles and invite new people against a seat limit.
 *
 * Usage:
 * ```tsx
 * <TeamMembers
 *   seats={10}
 *   members={[
 *     { id: "1", name: "Priya Raman", email: "priya@acme.io", role: "Owner", lastActive: "Now", you: true },
 *     { id: "2", email: "leo@acme.io", role: "Member", pending: true, lastActive: "Invited 2d ago" },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { Check, ChevronDown, Mail, RotateCw, UserPlus, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type TeamMember = {
  id: string;
  /** Omit for pending invites; the email is shown instead. */
  name?: string;
  email: string;
  role: string;
  /** Pre-formatted, e.g. "2h ago" or "Invited 3d ago". */
  lastActive?: string;
  /** Marks the signed-in person with a "You" chip. */
  you?: boolean;
  /** An invite that has not been accepted yet. */
  pending?: boolean;
};

export type TeamMembersProps = {
  members: TeamMember[];
  /** Roles a member can be given. "Owner" is shown but never assignable. */
  roles?: string[];
  /** Seat limit for the meter. Pending invites count toward it. */
  seats?: number;
  title?: string;
  defaultInviteRole?: string;
  onInvite?: (email: string, role: string) => void;
  onRoleChange?: (member: TeamMember, role: string) => void;
  onResend?: (member: TeamMember) => void;
  onRevoke?: (member: TeamMember) => void;
  className?: string;
};

const OWNER = "Owner";

const tints = [
  "bg-accent/12 text-accent",
  "bg-success/12 text-success",
  "bg-warning/12 text-warning",
  "bg-danger/10 text-danger",
  "bg-foreground/8 text-foreground",
];

function initials(name: string) {
  return name
    .split(/[\s.@_-]+/)
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function tintFor(key: string) {
  let h = 0;
  for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return tints[h % tints.length];
}

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

function RoleSelect({
  value,
  roles,
  disabled,
  label,
  onChange,
  className,
}: {
  value: string;
  roles: string[];
  disabled?: boolean;
  label: string;
  onChange: (v: string) => void;
  className?: string;
}) {
  const options = roles.includes(value) ? roles : [value, ...roles];
  return (
    <span className={cn("relative inline-flex", className)}>
      <select
        aria-label={label}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "h-8 w-full appearance-none rounded-control border border-border bg-surface pl-2.5 pr-7 text-xs font-medium text-foreground transition-colors hover:bg-surface-2 disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-muted disabled:hover:bg-surface-2",
          focus,
        )}
      >
        {options.map((r) => (
          <option key={r} value={r} disabled={r === OWNER && value !== OWNER}>
            {r}
          </option>
        ))}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute right-2 top-1/2 size-3.5 -translate-y-1/2 text-muted" />
    </span>
  );
}

export function TeamMembers({
  members: initialMembers,
  roles = [OWNER, "Admin", "Member", "Viewer"],
  seats,
  title = "Team members",
  defaultInviteRole = "Member",
  onInvite,
  onRoleChange,
  onResend,
  onRevoke,
  className,
}: TeamMembersProps) {
  const [members, setMembers] = React.useState(initialMembers);
  const [email, setEmail] = React.useState("");
  const [inviteRole, setInviteRole] = React.useState(defaultInviteRole);
  const [resent, setResent] = React.useState<Record<string, boolean>>({});
  const [error, setError] = React.useState("");
  const errorId = React.useId();

  const assignable = roles.filter((r) => r !== OWNER);
  const used = members.length;
  const full = seats !== undefined && used >= seats;
  const pct = seats ? Math.min(100, (used / seats) * 100) : 0;
  const active = members.filter((m) => !m.pending);
  const pending = members.filter((m) => m.pending);

  function invite(e: React.FormEvent) {
    e.preventDefault();
    const value = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return setError("Enter a valid email address.");
    if (members.some((m) => m.email.toLowerCase() === value)) return setError("That person is already on the team.");
    if (full) return setError("No seats left. Add seats to invite more people.");
    setMembers((list) => [...list, { id: `invite-${Date.now()}`, email: value, role: inviteRole, pending: true, lastActive: "Invited just now" }]);
    onInvite?.(value, inviteRole);
    setEmail("");
    setError("");
  }

  function changeRole(m: TeamMember, role: string) {
    setMembers((list) => list.map((x) => (x.id === m.id ? { ...x, role } : x)));
    onRoleChange?.(m, role);
  }

  function resend(m: TeamMember) {
    setResent((r) => ({ ...r, [m.id]: true }));
    onResend?.(m);
  }

  function revoke(m: TeamMember) {
    setMembers((list) => list.filter((x) => x.id !== m.id));
    onRevoke?.(m);
  }

  const tone = pct >= 100 ? "bg-danger" : pct >= 80 ? "bg-warning" : "bg-accent";

  return (
    <section aria-label={title} className={cn("w-full rounded-[calc(var(--radius)+6px)] bg-surface-2 p-1.5", className)}>
      <header className="flex flex-wrap items-center justify-between gap-3 px-2.5 pb-2.5 pt-1.5">
        <div className="flex items-baseline gap-2">
          <h3 className="text-[14px] font-semibold tracking-tight text-foreground">{title}</h3>
          <span className="text-xs text-muted tabular-nums">{active.length} active</span>
        </div>
        {seats !== undefined && (
          <div className="flex items-center gap-2.5">
            <span className="text-xs text-muted tabular-nums">
              <span className="font-medium text-foreground">{used}</span> of {seats} seats
            </span>
            <div
              role="meter"
              aria-label="Seats used"
              aria-valuemin={0}
              aria-valuemax={seats}
              aria-valuenow={Math.min(used, seats)}
              className="flex h-1.5 w-24 gap-px overflow-hidden rounded-pill bg-foreground/8"
            >
              <span className={cn("h-full rounded-pill", tone)} style={{ width: `${pct}%` }} />
            </div>
          </div>
        )}
      </header>

      <div className="overflow-hidden rounded-ui border border-border bg-surface shadow-ui">
        <form onSubmit={invite} noValidate className="border-b border-border p-3">
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="relative min-w-0 flex-1">
              <span className="sr-only">Email address to invite</span>
              <Mail aria-hidden className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted" />
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError("");
                }}
                placeholder="name@company.com"
                aria-invalid={!!error}
                aria-describedby={error ? errorId : undefined}
                className="h-8 w-full rounded-control border border-border bg-background pl-8 pr-2.5 text-[13px] text-foreground outline-none transition-colors placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/20"
              />
            </label>
            <div className="flex gap-2">
              <RoleSelect value={inviteRole} roles={assignable} label="Role for new invite" onChange={setInviteRole} className="flex-1 sm:w-28 sm:flex-none" />
              <button
                type="submit"
                className={cn(
                  "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-control bg-primary px-3 text-[13px] font-medium text-primary-foreground ring-[3px] ring-primary/15 transition-opacity hover:opacity-90 disabled:opacity-40",
                  focus,
                )}
              >
                <UserPlus aria-hidden className="size-3.5" />
                Invite
              </button>
            </div>
          </div>
          {error && (
            <p id={errorId} role="alert" className="mt-1.5 text-xs text-danger">
              {error}
            </p>
          )}
        </form>

        <ul className="divide-y divide-border">
          {active.map((m) => {
            const name = m.name ?? m.email;
            return (
              <li key={m.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5">
                <span aria-hidden className={cn("flex size-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold", tintFor(name))}>
                  {initials(name)}
                </span>
                <div className="min-w-0 flex-1 basis-40">
                  <p className="flex items-center gap-1.5 truncate text-[13px] font-medium text-foreground">
                    <span className="truncate">{name}</span>
                    {m.you && <span className="shrink-0 rounded-pill bg-accent/12 px-1.5 py-px text-[10px] font-semibold text-accent">You</span>}
                  </p>
                  <p className="truncate text-xs text-muted">{m.email}</p>
                </div>
                {m.lastActive && <span className="hidden w-20 shrink-0 text-right text-xs text-muted tabular-nums sm:block">{m.lastActive}</span>}
                {m.role === OWNER ? (
                  <span className="ml-11 flex h-8 w-28 items-center rounded-control bg-surface-2 px-2.5 text-xs font-medium text-foreground sm:ml-0">
                    {OWNER}
                  </span>
                ) : (
                  <RoleSelect
                    value={m.role}
                    roles={roles}
                    label={`Role for ${name}`}
                    onChange={(r) => changeRole(m, r)}
                    className="ml-11 w-28 sm:ml-0"
                  />
                )}
              </li>
            );
          })}
        </ul>

        {pending.length > 0 && (
          <>
            <h4 className="border-y border-border bg-surface-2/60 px-3 py-1.5 text-[11px] font-medium text-muted">
              Pending invites <span className="tabular-nums">{pending.length}</span>
            </h4>
            <ul className="divide-y divide-border">
              {pending.map((m) => (
                <li key={m.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5">
                  <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-full border border-dashed border-border text-muted">
                    <Mail className="size-3.5" />
                  </span>
                  <div className="min-w-0 flex-1 basis-40">
                    <p className="truncate text-[13px] font-medium text-foreground">{m.email}</p>
                    <p className="truncate text-xs text-muted">
                      {m.role}
                      {m.lastActive && ` · ${m.lastActive}`}
                    </p>
                  </div>
                  <div className="ml-11 flex items-center gap-1 sm:ml-0">
                    <button
                      type="button"
                      onClick={() => resend(m)}
                      disabled={resent[m.id]}
                      aria-label={resent[m.id] ? `Invite resent to ${m.email}` : `Resend invite to ${m.email}`}
                      className={cn(
                        "inline-flex h-7 items-center gap-1 rounded-control px-2 text-xs font-medium text-foreground transition-colors hover:bg-surface-2 disabled:text-success disabled:hover:bg-transparent",
                        focus,
                      )}
                    >
                      {resent[m.id] ? <Check aria-hidden className="size-3.5" /> : <RotateCw aria-hidden className="size-3.5" />}
                      {resent[m.id] ? "Sent" : "Resend"}
                    </button>
                    <button
                      type="button"
                      onClick={() => revoke(m)}
                      aria-label={`Revoke invite for ${m.email}`}
                      className={cn("inline-flex h-7 items-center gap-1 rounded-control px-2 text-xs font-medium text-danger transition-colors hover:bg-danger/10", focus)}
                    >
                      <X aria-hidden className="size-3.5" />
                      Revoke
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
