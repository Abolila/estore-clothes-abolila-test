import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import ProductCard from '@/components/product/ProductCard';
import CategoryCard from '@/components/category/CategoryCard';

export const dynamic = 'force-dynamic';

async function getFeaturedProducts(locale: string) {
  return prisma.product.findMany({
    where: { featured: true, active: true },
    include: {
      translations: { where: { locale } },
      images: { orderBy: { position: 'asc' }, take: 2 },
      variants: true,
    },
    take: 8,
  });
}

async function getCategories(locale: string) {
  return prisma.category.findMany({
    where: { parentId: null },
    include: {
      translations: { where: { locale } },
      _count: { select: { products: true } },
    },
  });
}

interface Props {
  params: { locale: string };
}

export default async function HomePage({ params: { locale } }: Props) {
  const [products, categories] = await Promise.all([
    getFeaturedProducts(locale),
    getCategories(locale),
  ]);

  return (
    <div className="animate-fade-in">
      {/* Hero Section */}
      <section className="relative h-[70vh] min-h-[500px] bg-primary-900 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-black/70 to-black/30" />
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url('https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1920')" }}
        />
        <div className="relative h-full flex items-center">
          <div className="container mx-auto px-4">
            <div className="max-w-xl text-white">
              <h1 className="font-display text-5xl md:text-7xl mb-6 animate-slide-up">
                ABOLILA
              </h1>
              <p className="text-lg md:text-xl text-primary-200 mb-8 animate-slide-up [animation-delay:100ms]">
                Premium Fashion Collection
              </p>
              <Link
                href={`/${locale}/category/all`}
                className="btn btn-primary text-lg animate-slide-up [animation-delay:200ms]"
              >
                Shop Now
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      {categories.length > 0 && (
        <section className="py-16 md:py-24">
          <div className="container mx-auto px-4">
            <h2 className="font-display text-3xl md:text-4xl text-center mb-12">
              Shop by Category
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 md:gap-6">
              {categories.map((category, index) => (
                <CategoryCard
                  key={category.id}
                  category={category}
                  locale={locale}
                  animationDelay={index * 50}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Featured Products Section */}
      {products.length > 0 && (
        <section className="py-16 md:py-24 bg-primary-50">
          <div className="container mx-auto px-4">
            <div className="flex items-center justify-between mb-12">
              <h2 className="font-display text-3xl md:text-4xl">Featured Products</h2>
              <Link
                href={`/${locale}/category/all`}
                className="link-underline text-sm uppercase tracking-wider"
              >
                View All
              </Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
              {products.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  locale={locale}
                  animationDelay={index * 50}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Empty State */}
      {products.length === 0 && categories.length === 0 && (
        <section className="py-24">
          <div className="container mx-auto px-4 text-center">
            <h2 className="font-display text-3xl mb-4">Welcome to ABOLILA</h2>
            <p className="text-primary-500 mb-8">
              Our store is being set up. Check back soon for amazing products!
            </p>
          </div>
        </section>
      )}

      {/* Newsletter Section */}
      <section className="py-16 md:py-24 bg-black text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="font-display text-3xl md:text-4xl mb-4">Stay Updated</h2>
          <p className="text-primary-400 mb-8 max-w-md mx-auto">
            Subscribe to our newsletter for exclusive offers and new arrivals
          </p>
          <form className="flex flex-col sm:flex-row gap-4 max-w-md mx-auto">
            <input
              type="email"
              placeholder="Enter your email"
              className="flex-1 px-4 py-3 bg-white/10 border border-white/20 rounded text-white placeholder:text-primary-500 focus:outline-none focus:border-white"
            />
            <button type="submit" className="btn bg-white text-black hover:bg-primary-200">
              Subscribe
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
