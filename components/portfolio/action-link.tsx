"use client";

import type { ComponentProps, PointerEvent } from "react";
import { TrackedLink } from "./tracked-link";

type ActionLinkProps = Omit<
  ComponentProps<typeof TrackedLink>,
  | "onPointerEnter"
  | "onPointerMove"
  | "onPointerDown"
  | "onPointerUp"
  | "onPointerCancel"
  | "onPointerLeave"
  | "onLostPointerCapture"
> & {
  variant: "primary" | "secondary" | "tertiary";
};

function beginHover(event: PointerEvent<HTMLAnchorElement>) {
  if (event.pointerType === "mouse") event.currentTarget.toggleAttribute("data-hovered", true);
}

function beginPress(event: PointerEvent<HTMLAnchorElement>) {
  // Touch can defer :active while the browser distinguishes a tap from a scroll.
  if (event.pointerType !== "mouse" && event.isPrimary && event.button === 0) {
    event.currentTarget.removeAttribute("data-hovered");
    event.currentTarget.setAttribute("data-pressed", "");
  }
}

function endPress(event: PointerEvent<HTMLAnchorElement>) {
  if (event.isPrimary) event.currentTarget.removeAttribute("data-pressed");
}

function leaveAction(event: PointerEvent<HTMLAnchorElement>) {
  endPress(event);
  event.currentTarget.removeAttribute("data-hovered");
}

export function ActionLink({ variant, className, children, ...props }: ActionLinkProps) {
  const chassis = variant !== "tertiary";
  const variantClass = chassis ? `btn-${variant} chassis-cta` : "btn-tertiary";

  return (
    <TrackedLink
      {...props}
      className={className ? `${className} ${variantClass}` : variantClass}
      onPointerEnter={chassis ? beginHover : undefined}
      onPointerMove={chassis ? beginHover : undefined}
      onPointerDown={beginPress}
      onPointerUp={endPress}
      onPointerCancel={chassis ? leaveAction : endPress}
      onPointerLeave={chassis ? leaveAction : endPress}
      onLostPointerCapture={endPress}
    >
      {chassis ? <span>{children}</span> : children}
    </TrackedLink>
  );
}
