"use client";
/**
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
import * as React from "react";
import { cn } from "@/lib/utils";
import { OverlayClose, overlaySurface, renderTrigger, useModal, useOpenState } from "@/components/ui/dialog";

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
