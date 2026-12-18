'use client';

/**
 * The app's bottom sheet, on Base UI's Drawer: swipe down to dismiss (by
 * distance or by a fast flick), Escape, backdrop tap, a focus trap, and focus
 * back on whatever opened it. Content is kept while it slides out, so it
 * never empties mid-animation.
 */

import { useEffect, useState, type ReactNode } from 'react';
import { Drawer } from '@base-ui/react/drawer';

export function Sheet<T>({
  item, onClose, title, aside, description, children, closeLabel,
}: {
  /** What the sheet shows; null closes it. */
  item: T | null;
  onClose: () => void;
  title: (item: T) => ReactNode;
  aside?: (item: T) => ReactNode;
  description?: (item: T) => ReactNode;
  children: (item: T) => ReactNode;
  closeLabel: string;
}) {
  const [shown, setShown] = useState<T | null>(item);
  useEffect(() => { if (item !== null) setShown(item); }, [item]);
  const v = item ?? shown;
  return (
    <Drawer.Root open={item !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
      <Drawer.Portal>
        <Drawer.Backdrop className="sheet-backdrop" />
        <Drawer.Viewport className="sheet-viewport">
          <Drawer.Popup className="sheet">
            <div className="sheet-handle" aria-hidden="true" />
            {v !== null && (
              <Drawer.Content className="sheet-content">
                <div className="sheet-head">
                  <Drawer.Title className="sheet-title">{title(v)}</Drawer.Title>
                  {aside?.(v)}
                </div>
                {description && <Drawer.Description className="sheet-basis">{description(v)}</Drawer.Description>}
                {children(v)}
                <Drawer.Close className="sheet-close">{closeLabel}</Drawer.Close>
              </Drawer.Content>
            )}
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
