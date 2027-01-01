/** The signed-out learning screens (sign in, confirm sign-in): one calm column on paper. */
export function AuthScreen({ title, subtitle, children }: { title: string; subtitle: React.ReactNode; children: React.ReactNode }) {
  return (
    <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[34rem] px-4 pb-20 pt-12 outline-none sm:pt-20">
      <h1 className="text-display-sm">{title}</h1>
      <div className="mt-3 text-[16px] leading-relaxed text-fg-muted">{subtitle}</div>
      <div className="mt-8">{children}</div>
    </main>
  );
}
