/**
 * Admin root layout. Login stays public; signed-in screens use `(protected)/layout`.
 * This file must stay a passthrough so the protected sidebar and header are not
 * nested inside a second admin chrome.
 */

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <>{children}</>
}
