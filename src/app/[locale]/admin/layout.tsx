import Link from 'next/link';

export const dynamic = 'force-dynamic';

interface AdminLayoutProps {
  children: React.ReactNode;
  params: { locale: string };
}

export default function AdminLayout({ children, params: { locale } }: AdminLayoutProps) {
  return (
    <div className="min-h-screen bg-primary-50">
      {/* Admin Navigation */}
      <nav className="bg-black text-white">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <Link href={`/${locale}/admin`} className="font-display text-xl">
            AboLila Admin
          </Link>
          <div className="flex items-center gap-6 text-sm">
            <Link href={`/${locale}/admin/translations`} className="hover:text-primary-300 transition-colors">
              Translations
            </Link>
            <Link href={`/${locale}/admin/attribute-templates`} className="hover:text-primary-300 transition-colors">
              Attributes
            </Link>
            <Link href={`/${locale}/admin/product-attributes`} className="hover:text-primary-300 transition-colors">
              Product values
            </Link>
            <Link href={`/${locale}`} className="hover:text-primary-300 transition-colors">
              View Store →
            </Link>
          </div>
        </div>
      </nav>
      
      {children}
    </div>
  );
}
