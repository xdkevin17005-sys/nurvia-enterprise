/* Hoja única de la app: cajón de Vaul en el teléfono (arrastrar para cerrar, con inercia)
   y diálogo centrado de Radix en PC, con entrada de resorte de Motion. */
import { Drawer } from 'vaul';
import { Dialog } from 'radix-ui';
import { AnimatePresence, motion } from 'motion/react';
import { useSheet, closeSheet, useMedia } from '@/lib/app-state.js';

export default function SheetHost() {
  const { open, key, render } = useSheet();
  const desk = useMedia('(min-width: 900px)');
  const onOpenChange = v => { if (!v) closeSheet(); };

  if (!desk) {
    return (
      <Drawer.Root open={open} onOpenChange={onOpenChange} repositionInputs={false}>
        <Drawer.Portal>
          <Drawer.Overlay className="sheet-overlay" />
          <Drawer.Content className="sheet-drawer" aria-describedby={undefined} aria-labelledby="sheet-title" aria-label="NURVIA">
            <div className="grabber" />
            <Drawer.Title className="sr-only">NURVIA</Drawer.Title>
            <div className="sheet-body" key={key}>{render?.()}</div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    );
  }
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div className="sheet-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount aria-describedby={undefined} aria-labelledby="sheet-title" aria-label="NURVIA">
              <motion.div
                className="sheet-dialog"
                style={{ x: '-50%', y: '-50%' }}
                initial={{ opacity: 0, scale: 0.94, filter: 'blur(8px)' }}
                animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                exit={{ opacity: 0, scale: 0.97, filter: 'blur(4px)', transition: { duration: 0.16 } }}
                transition={{ type: 'spring', bounce: 0, duration: 0.42 }}
              >
                <Dialog.Title className="sr-only">NURVIA</Dialog.Title>
                <div className="sheet-body" key={key}>{render?.()}</div>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
