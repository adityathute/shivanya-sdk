"use client";

import type { ModalProps } from "./Modal.types";
import { useEffect } from "react";
import { forwardRef } from "react";
import { IconButton } from "../../foundation/IconButton/IconButton";
import { CloseIcon } from "../../../icons/icons/CloseIcon";

export const Modal = forwardRef<HTMLDivElement, ModalProps>(function Modal(
  {
    open = false,
    title,
    headerContent,
    footer,
    closable = true,
    centered = true,
    closeOnOverlayClick = true,
    closeOnEscape = true,
    size = "md",
    radius = "md",
    onClose,
    children,
    className,
    ...props
  },
  ref,
) {
  useEffect(() => {
    if (!open) return;

    const body = document.body;
    const html = document.documentElement;

    const previousBodyOverflow = body.style.overflow;
    const previousHtmlOverflow = html.style.overflow;
    const previousBodyPaddingRight = body.style.paddingRight;

    const scrollbarWidth = window.innerWidth - html.clientWidth;

    if (scrollbarWidth > 0) {
      body.style.paddingRight = `${scrollbarWidth}px`;
    }

    body.style.overflow = "hidden";
    html.style.overflow = "hidden";

    return () => {
      body.style.overflow = previousBodyOverflow;
      html.style.overflow = previousHtmlOverflow;
      body.style.paddingRight = previousBodyPaddingRight;
    };
  }, [open]);

  useEffect(() => {
    if (!open || !closeOnEscape) return;

    const handle = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose?.();
      }
    };

    document.addEventListener("keydown", handle);

    return () => {
      document.removeEventListener("keydown", handle);
    };
  }, [open, closeOnEscape, onClose]);

  if (!open) return null;

  const classes = [
    "shivanya-modal",
    `shivanya-modal-${size}`,
    `shivanya-modal-radius-${radius}`,
    centered ? "is-centered" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className="shivanya-modal-overlay"
      onMouseDown={(event) => {
        if (closeOnOverlayClick && event.target === event.currentTarget) {
          onClose?.();
        }
      }}
    >
      <div
        ref={ref}
        {...props}
        className={classes}
        role="dialog"
        aria-modal="true"
      >
        {(title || headerContent || closable) && (
          <div className="shivanya-modal-header">
            {title && <h2 className="shivanya-modal-title">{title}</h2>}
            {headerContent}

            {closable && (
              <IconButton
                size="md"
                variant="ghost"
                iconRotateOnHover
                iconHoverColor="var(--shivanya-color-danger)"
                className="shivanya-modal-close"
                onClick={() => onClose?.()}
                aria-label="Close modal"
              >
                <CloseIcon />
              </IconButton>
            )}
          </div>
        )}

        <div className="shivanya-modal-body">{children}</div>

        {footer && <div className="shivanya-modal-footer">{footer}</div>}
      </div>
    </div>
  );
});

Modal.displayName = "Modal";
