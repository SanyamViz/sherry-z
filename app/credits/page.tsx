import credits from '../../photos-raw/credits.json'

export default function CreditsPage() {
  const entries = Object.entries(credits)
  return (
    <main className="mx-auto max-w-3xl p-6 text-[var(--ink)]">
      <h1 className="text-2xl font-bold">Photo credits</h1>
      <ul className="mt-4 space-y-4">
        {entries.map(([slug, c]: any) => (
          <li key={slug} className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-4">
            <p className="font-semibold">{slug}</p>
            <p className="text-sm text-[var(--muted)]">{c.title} by {c.creator}</p>
            <p className="text-sm text-[var(--muted)]">{c.license} {c.license_version}</p>
            <a href={c.foreign_landing_url} className="text-sm text-[var(--primary)]">Source</a>
            <p className="mt-2 text-xs text-[var(--muted)]">{c.attribution}</p>
          </li>
        ))}
      </ul>
    </main>
  )
}
