import { Toaster as SonnerToaster, toast } from "sonner";
import type { ComponentProps } from "react";

export { toast };

/**
 * Dark ink toast, as in the design system: white text, muted description.
 * Replace the plain `<Toaster />` in App.tsx with this when the shell moves over.
 */
export const Toaster = (props: ComponentProps<typeof SonnerToaster>) => (
  <SonnerToaster
    position="top-right"
    closeButton
    toastOptions={{
      classNames: {
        toast: "rounded-card border border-ui-ink bg-ui-ink font-sans text-sm text-white shadow-dialog",
        title: "text-sm font-medium text-white",
        description: "text-xs text-white/70",
        closeButton: "border-white/20 bg-ui-ink text-white hover:bg-white/10",
        actionButton: "rounded-control bg-ui-action px-2 py-1 text-xs font-medium text-white",
        cancelButton: "rounded-control bg-white/10 px-2 py-1 text-xs font-medium text-white",
        icon: "text-ui-leaf",
      },
    }}
    {...props}
  />
);
