/**
 * Single source of truth for page layout: consistent horizontal padding, max
 * width, and vertical rhythm across every route. Pages set only `size`.
 * `default` suits forms/single-column tools; `wide` suits multi-column views
 * (dashboard, audit).
 */
export function PageContainer({
  children,
  size = "default",
}: {
  children: React.ReactNode;
  size?: "default" | "wide";
}) {
  const maxW = size === "wide" ? "max-w-6xl" : "max-w-4xl";
  return (
    <main className="overflow-x-hidden px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
      <div className={`mx-auto w-full min-w-0 space-y-5 sm:space-y-6 ${maxW}`}>{children}</div>
    </main>
  );
}
