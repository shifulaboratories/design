"use client";
/**
 * Dialog: a modal window with a title, description, body and footer, plus ConfirmDialog for
 * "are you sure?" prompts. Traps Tab, closes on Escape or backdrop click, locks page scroll
 * and returns focus to whatever opened it. Also exports the hooks Drawer and CommandDialog use.
 *
 * Use when: a task needs the person's full attention before they go on, like editing a record,
 * inviting a teammate or confirming a delete.
 *
 * Usage:
 * ```tsx
 * <Dialog
 *   trigger={<Button>Invite</Button>}
 *   title="Invite a teammate"
 *   description="They get an email with a link to join."
 *   footer={(close) => <Button onClick={close}>Send invite</Button>}
 * >
 *   <Input type="email" aria-label="Email" />
 * </Dialog>
 *
 * <ConfirmDialog open={open} onOpenChange={setOpen} title="Delete project?" tone="danger" confirmLabel="Delete" onConfirm={remove} />
 * ```
 */
import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";


const FOCUSABLE =
  'a[href], area[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), iframe, summary, [contenteditable="true"], [tabindex]:not([tabindex="-1"])';

/** Visible, tabbable elements inside `root`, in tab order. */
export function getFocusable(root: HTMLElement | null): HTMLElement[] {
  if (!root) return [];
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (el) => !el.closest("[hidden], [inert]") && el.getClientRects().length > 0,
  );
}

/** Open state that works controlled (`open` + `onOpenChange`) or uncontrolled (`defaultOpen`). */
export function useOpenState(open: boolean | undefined, defaultOpen: boolean | undefined, onOpenChange?: (open: boolean) => void) {
  const [inner, setInner] = React.useState(defaultOpen ?? false);
  const current = open ?? inner;
  const set = React.useCallback(
    (next: boolean) => {
      setInner(next);
      onOpenChange?.(next);
    },
    [onOpenChange],
  );
  return [current, set] as const;
}

/**
 * Modal focus handling for a panel: moves focus in on open, traps Tab, closes on Escape,
 * locks body scroll and puts focus back on close. Spread `onKeyDown` on the panel.
 * `contained` overlays (inside a preview frame) skip the scroll lock and don't steal focus
 * when they start open, so a page that shows one doesn't jump to it on load.
 */
export function useModal({
  open,
  onClose,
  panelRef,
  initialFocusRef,
  returnFocusRef,
  contained = false,
}: {
  open: boolean;
  onClose: () => void;
  panelRef: React.RefObject<HTMLElement | null>;
  initialFocusRef?: React.RefObject<HTMLElement | null>;
  returnFocusRef?: React.RefObject<HTMLElement | null>;
  contained?: boolean;
}) {
  const openedAtMount = React.useRef(open);

  React.useEffect(() => {
    if (!open) {
      openedAtMount.current = false;
      return;
    }
    const panel = panelRef.current;
    if (!panel) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!(contained && openedAtMount.current)) {
      const target = initialFocusRef?.current ?? panel.querySelector<HTMLElement>("[data-autofocus]") ?? getFocusable(panel)[0] ?? panel;
      target.focus({ preventScroll: contained });
    }
    openedAtMount.current = false;

    let restoreOverflow: (() => void) | undefined;
    if (!contained) {
      const before = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      restoreOverflow = () => {
        document.body.style.overflow = before;
      };
    }
    return () => {
      restoreOverflow?.();
      // Only pull focus back if it was inside the panel (now gone) and fell to <body>.
      const active = document.activeElement;
      if (active && active !== document.body && !panel.contains(active)) return;
      // Read at close time on purpose: the trigger that opened it is recorded on click.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      const back = returnFocusRef?.current ?? (previous && previous !== document.body ? previous : null);
      if (back?.isConnected) back.focus({ preventScroll: contained });
    };
  }, [open, contained, panelRef, initialFocusRef, returnFocusRef]);

  const onKeyDown = React.useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key !== "Tab") return;
      const items = getFocusable(panelRef.current);
      if (!items.length) {
        e.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === panelRef.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    },
    [onClose, panelRef],
  );

  return { onKeyDown };
}

type TriggerProps = { onClick?: (e: React.MouseEvent<HTMLElement>) => void };

/** Clones a trigger element so clicking it opens the overlay and focus returns to it on close. */
export function renderTrigger(
  trigger: React.ReactElement<TriggerProps> | undefined,
  open: boolean,
  onOpen: () => void,
  returnFocusRef: React.RefObject<HTMLElement | null>,
  popup: "dialog" | "menu" = "dialog",
) {
  if (!trigger) return null;
  return React.cloneElement(trigger, {
    "aria-haspopup": popup,
    "aria-expanded": open,
    onClick: (e: React.MouseEvent<HTMLElement>) => {
      trigger.props.onClick?.(e);
      returnFocusRef.current = e.currentTarget;
      onOpen();
    },
  } as TriggerProps);
}

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/**
 * Surface colour laid over the page background, so overlays stay opaque in themes whose
 * surface is translucent (Glass) and text keeps its contrast over the dimmed page.
 */
export const overlaySurface = "[background:linear-gradient(var(--surface),var(--surface)),var(--background)]";

/** The round "×" used by Dialog and Drawer. */
export function OverlayClose({ onClick, className }: { onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Close"
      className={cn(
        "grid size-8 shrink-0 place-items-center rounded-control text-muted transition-colors hover:bg-surface-2 hover:text-foreground",
        focusRing,
        className,
      )}
    >
      <X className="size-4" aria-hidden />
    </button>
  );
}

export type DialogProps = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** An element (usually a button) that opens the dialog. Optional when you control `open`. */
  trigger?: React.ReactElement<TriggerProps>;
  title: React.ReactNode;
  description?: React.ReactNode;
  children?: React.ReactNode;
  /** Buttons along the bottom. A function gets `close`. */
  footer?: React.ReactNode | ((close: () => void) => React.ReactNode);
  size?: "sm" | "md" | "lg";
  /** "alertdialog" for confirmations that interrupt. */
  role?: "dialog" | "alertdialog";
  /** Backdrop click and the × button close it. Escape always closes. Default true. */
  dismissible?: boolean;
  /** Position inside the nearest `relative` parent instead of the viewport, for previews and docs. */
  contained?: boolean;
  /** Element to focus on open. Defaults to the first `[data-autofocus]`, then the first focusable element. */
  initialFocusRef?: React.RefObject<HTMLElement | null>;
  className?: string;
};

const sizes = { sm: "max-w-sm", md: "max-w-md", lg: "max-w-2xl" };

export function Dialog({
  open: openProp,
  defaultOpen,
  onOpenChange,
  trigger,
  title,
  description,
  children,
  footer,
  size = "md",
  role = "dialog",
  dismissible = true,
  contained = false,
  initialFocusRef,
  className,
}: DialogProps) {
  const [open, setOpen] = useOpenState(openProp, defaultOpen, onOpenChange);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const returnFocusRef = React.useRef<HTMLElement | null>(null);
  const id = React.useId();
  const close = React.useCallback(() => setOpen(false), [setOpen]);
  const { onKeyDown } = useModal({ open, onClose: close, panelRef, initialFocusRef, returnFocusRef, contained });

  return (
    <>
      {renderTrigger(trigger, open, () => setOpen(true), returnFocusRef)}
      {open && (
        <div className={cn(contained ? "absolute" : "fixed", "inset-0 z-50 grid place-items-center p-4")}>
          <div
            aria-hidden
            onClick={dismissible ? close : undefined}
            className="absolute inset-0 bg-black/45 backdrop-blur-[2px] transition-opacity duration-150 starting:opacity-0 motion-reduce:transition-none"
          />
          <div
            ref={panelRef}
            role={role}
            aria-modal={contained ? undefined : true}
            aria-labelledby={`${id}-title`}
            aria-describedby={description ? `${id}-desc` : undefined}
            tabIndex={-1}
            onKeyDown={onKeyDown}
            className={cn(
              "relative flex max-h-full w-full flex-col overflow-hidden rounded-ui border border-border text-foreground shadow-2xl outline-none",
              overlaySurface,
              "transition-[opacity,transform] duration-150 starting:translate-y-1 starting:scale-[0.98] starting:opacity-0 motion-reduce:transition-none",
              sizes[size],
              className,
            )}
          >
            <div className="flex items-start gap-3 px-5 pt-5">
              <div className="min-w-0 flex-1">
                <h2 id={`${id}-title`} className="text-base font-semibold text-foreground">
                  {title}
                </h2>
                {description && (
                  <p id={`${id}-desc`} className="mt-1 text-sm text-muted">
                    {description}
                  </p>
                )}
              </div>
              {dismissible && <OverlayClose onClick={close} className="-mr-1.5 -mt-1.5" />}
            </div>
            {children && <div className="min-h-0 overflow-y-auto px-5 pt-4 text-sm">{children}</div>}
            {footer ? (
              <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-border bg-surface-2/60 px-5 py-3">
                {typeof footer === "function" ? footer(close) : footer}
              </div>
            ) : (
              <div className="h-5" />
            )}
          </div>
        </div>
      )}
    </>
  );
}

export type ConfirmDialogProps = Omit<DialogProps, "footer" | "role" | "children" | "initialFocusRef"> & {
  children?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** "danger" paints the confirm button red, for deletes and other things you can't undo. */
  tone?: "default" | "danger";
  /** May return a promise; the button shows a busy state until it settles, then the dialog closes. */
  onConfirm?: () => void | Promise<void>;
};

export function ConfirmDialog({
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "default",
  onConfirm,
  open: openProp,
  defaultOpen,
  onOpenChange,
  ...props
}: ConfirmDialogProps) {
  const [open, setOpen] = useOpenState(openProp, defaultOpen, onOpenChange);
  const [busy, setBusy] = React.useState(false);
  const cancelRef = React.useRef<HTMLButtonElement>(null);
  const confirm = async () => {
    setBusy(true);
    try {
      await onConfirm?.();
      setOpen(false);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog
      {...props}
      size={props.size ?? "sm"}
      role="alertdialog"
      open={open}
      onOpenChange={setOpen}
      // Destructive prompts start on Cancel so a stray Enter can't delete anything.
      initialFocusRef={tone === "danger" ? cancelRef : undefined}
      footer={(close) => (
        <>
          <button ref={cancelRef} type="button" onClick={close} className={buttonVariants({ variant: "outline", size: "sm" })}>
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={confirm}
            disabled={busy}
            aria-busy={busy || undefined}
            className={buttonVariants({
              variant: "primary",
              size: "sm",
              className: tone === "danger" ? "bg-danger text-background" : undefined,
            })}
          >
            {busy ? "Working…" : confirmLabel}
          </button>
        </>
      )}
    />
  );
}

/*
 * Drawer: a panel that slides in from the left, right or bottom edge over a dimmed page, with a
 * header, scrolling body and sticky footer. Modal: traps Tab, closes on Escape or backdrop click
 * and returns focus to its trigger.
 *
 * Use when: a side task should keep the page in view behind it, like a record's details, filters,
 * a mobile nav menu or a create form that is too long for a dialog.
 *
 * Usage:
 * ```tsx
 * <Drawer
 *   trigger={<Button variant="outline">Filters</Button>}
 *   side="right"
 *   title="Filters"
 *   footer={(close) => <Button onClick={close}>Apply</Button>}
 * >
 *   …form fields…
 * </Drawer>
 * ```
 */
export type DrawerProps = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** An element that opens the drawer. Optional when you control `open`. */
  trigger?: React.ReactElement<{ onClick?: (e: React.MouseEvent<HTMLElement>) => void }>;
  side?: "left" | "right" | "bottom";
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Hide the header (title stays as the accessible name). Handy for nav menus that bring their own. */
  hideHeader?: boolean;
  children?: React.ReactNode;
  footer?: React.ReactNode | ((close: () => void) => React.ReactNode);
  /** Panel width for left and right drawers, as a CSS length. Default 24rem. */
  width?: string;
  /** Position inside the nearest `relative` parent instead of the viewport, for previews and docs. */
  contained?: boolean;
  initialFocusRef?: React.RefObject<HTMLElement | null>;
  className?: string;
};

const placement = {
  right: "inset-y-0 right-0 h-full w-[min(var(--drawer-w),calc(100%_-_2.5rem))] border-l starting:translate-x-full",
  left: "inset-y-0 left-0 h-full w-[min(var(--drawer-w),calc(100%_-_2.5rem))] border-r starting:-translate-x-full",
  bottom: "inset-x-0 bottom-0 max-h-[85%] w-full rounded-t-ui border-t starting:translate-y-full",
};

export function Drawer({
  open: openProp,
  defaultOpen,
  onOpenChange,
  trigger,
  side = "right",
  title,
  description,
  hideHeader = false,
  children,
  footer,
  width = "24rem",
  contained = false,
  initialFocusRef,
  className,
}: DrawerProps) {
  const [open, setOpen] = useOpenState(openProp, defaultOpen, onOpenChange);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const returnFocusRef = React.useRef<HTMLElement | null>(null);
  const id = React.useId();
  const close = React.useCallback(() => setOpen(false), [setOpen]);
  const { onKeyDown } = useModal({ open, onClose: close, panelRef, initialFocusRef, returnFocusRef, contained });

  return (
    <>
      {renderTrigger(trigger, open, () => setOpen(true), returnFocusRef)}
      {open && (
        <div className={cn(contained ? "absolute" : "fixed", "inset-0 z-50 overflow-hidden")}>
          <div
            aria-hidden
            onClick={close}
            className="absolute inset-0 bg-black/45 transition-opacity duration-200 starting:opacity-0 motion-reduce:transition-none"
          />
          <div
            ref={panelRef}
            role="dialog"
            aria-modal={contained ? undefined : true}
            aria-labelledby={`${id}-title`}
            aria-describedby={description ? `${id}-desc` : undefined}
            tabIndex={-1}
            onKeyDown={onKeyDown}
            style={{ "--drawer-w": width } as React.CSSProperties}
            className={cn(
              "absolute flex flex-col border-border text-foreground shadow-2xl outline-none",
              overlaySurface,
              "transition-transform duration-200 ease-out motion-reduce:transition-none",
              placement[side],
              className,
            )}
          >
            {side === "bottom" && <div aria-hidden className="mx-auto mt-2 h-1 w-10 rounded-pill bg-border" />}
            <div className={cn("flex items-start gap-3 border-b border-border px-5 py-4", hideHeader && "sr-only")}>
              <div className="min-w-0 flex-1">
                <h2 id={`${id}-title`} className="text-base font-semibold">
                  {title}
                </h2>
                {description && (
                  <p id={`${id}-desc`} className="mt-1 text-sm text-muted">
                    {description}
                  </p>
                )}
              </div>
              {!hideHeader && <OverlayClose onClick={close} className="-mr-1.5" />}
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 text-sm">{children}</div>
            {footer && (
              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border bg-surface-2/60 px-5 py-3">
                {typeof footer === "function" ? footer(close) : footer}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
