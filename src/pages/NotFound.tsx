import { LinkButton } from "@/components/primitives";

export const NotFound = () => (
  <div className="flex min-h-screen flex-col items-center justify-center bg-ui-bg px-4 text-center">
    <p className="text-xs font-medium text-ui-muted">Error 404</p>
    <h1 className="mt-2 text-page font-semibold text-ui-text">Page not found</h1>
    <p className="mt-2 max-w-md text-sm text-ui-muted">
      The address may be wrong, or the page may have moved.
    </p>
    <LinkButton to="/" className="mt-6">
      Back to overview
    </LinkButton>
  </div>
);
