/**
 * Admin root layout — login is public; protected routes use `(protected)/layout`.
 */

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <>{children}</>
}