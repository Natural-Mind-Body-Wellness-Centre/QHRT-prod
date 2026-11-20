'use client';

import { Modal as HeroModal, useOverlayState } from '@heroui/react';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  /** When false, `title` is only the dialog name. */
  heading?: boolean;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  /** Drop the dialog’s built-in padding so content can sit on the edges. */
  bleed?: boolean;
}

const sizeMap = {
  sm: 'sm',
  md: 'md',
  lg: 'lg',
  xl: 'lg',
} as const;

export default function Modal({
  isOpen,
  onClose,
  title,
  heading = true,
  children,
  size = 'md',
  className,
  bleed = false,
}: ModalProps) {
  const state = useOverlayState({
    isOpen,
    onOpenChange: (open) => {
      if (!open) onClose();
    },
  });

  return (
    <HeroModal state={state}>
      <HeroModal.Backdrop variant="blur">
        <HeroModal.Container size={sizeMap[size]} placement="center">
          <HeroModal.Dialog
            aria-label={title}
            className={className}
            style={bleed ? { padding: 0 } : undefined}
          >
            <HeroModal.CloseTrigger />
            {title && heading ? (
              <HeroModal.Header>
                <HeroModal.Heading>{title}</HeroModal.Heading>
              </HeroModal.Header>
            ) : null}
            <HeroModal.Body className={bleed ? 'p-0' : undefined} style={bleed ? { padding: 0 } : undefined}>
              {children}
            </HeroModal.Body>
          </HeroModal.Dialog>
        </HeroModal.Container>
      </HeroModal.Backdrop>
    </HeroModal>
  );
}
