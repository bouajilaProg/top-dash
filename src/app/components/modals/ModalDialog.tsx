"use client";

import type { ReactNode } from "react";
import Modal from "@cloudscape-design/components/modal";

export default function ModalDialog({
  title,
  description,
  children,
  onClose,
  busy = false,
  wide = false,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  onClose: () => void;
  busy?: boolean;
  wide?: boolean;
}) {
  return (
    <Modal
      visible
      size={wide ? "large" : "medium"}
      header={title}
      closeAriaLabel={`Close ${title.toLowerCase()}`}
      onDismiss={() => {
        if (!busy) onClose();
      }}
    >
      {description && <p className="mb-3">{description}</p>}
      {children}
    </Modal>
  );
}
