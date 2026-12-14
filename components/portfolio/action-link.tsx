"use client";

import type { ComponentProps, PointerEvent } from "react";
import { TrackedLink } from "./tracked-link";

type ActionLinkProps = Omit<
  ComponentProps<typeof TrackedLink>,
  "onPointerDown" | "onPointerUp" | "onPointerCancel" | "onPointerLeave" | "onLostPointerCapture"
> & {
  variant: "primary" | "secondary" | "tertiary";
};

function beginPress(event: PointerEvent<HTMLAnchorElement>) {
  // Touch can defer :active while the browser distinguishes a tap from a scroll.
  if (event.pointerType !== "mouse" && event.isPrimary && event.button === 0) {
    event.currentTarget.setAttribute("data-pressed", "");
  }
}

function endPress(event: PointerEvent<HTMLAnchorElement>) {
  if (event.isPrimary) event.currentTarget.removeAttribute("data-pressed");
}

export function ActionLink({ variant, className, children, ...props }: ActionLinkProps) {
  return (
    <TrackedLink
      {...props}
      className={className ? `${className} btn-${variant}` : `btn-${variant}`}
      onPointerDown={beginPress}
      onPointerUp={endPress}
      onPointerCancel={endPress}
      onPointerLeave={endPress}
      onLostPointerCapture={endPress}
    >
      {variant === "tertiary" ? children : <span>{children}</span>}
    </TrackedLink>
  );
}
