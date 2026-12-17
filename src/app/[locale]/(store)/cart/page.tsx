import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ShoppingBag, Trash2, Plus, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface CartPageProps {
  params: Promise<{ locale: string }>;
}

export default async function CartPage({ params }: CartPageProps) {
  const { locale } = await params;
  const t = await getTranslations();

  const isEmpty = true;

  if (isEmpty) {
    return (
      <div className="container-store py-16">
        <div className="mx-auto max-w-md text-center">
          <ShoppingBag className="mx-auto mb-4 h-16 w-16 text-gray-300" />
          <h1 className="mb-2 text-fib-xl font-bold">{t("cart.title")}</h1>
          <p className="mb-8 text-gray-500">{t("cart.empty")}</p>
          <Link href={`/${locale}/products`}>
            <Button>{t("cart.continueShopping")}</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container-store py-8">
      <h1 className="mb-8 text-fib-xl font-bold">{t("cart.title")}</h1>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card>
            <CardContent className="divide-y p-0">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex gap-4 p-4">
                  <div className="h-24 w-24 shrink-0 bg-gray-100 rounded" />
                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <h3 className="font-medium">Product Name</h3>
                      <p className="text-sm text-gray-500">Size: M | Color: Black</p>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Button variant="outline" size="icon" className="h-8 w-8">
                          <Minus className="h-4 w-4" />
                        </Button>
                        <span className="w-8 text-center">1</span>
                        <Button variant="outline" size="icon" className="h-8 w-8">
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                      <span className="font-bold">₪149</span>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="shrink-0 text-gray-400 hover:text-red-500">
                    <Trash2 className="h-5 w-5" />
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <div>
          <Card>
            <CardContent className="p-6">
              <h2 className="mb-4 text-lg font-semibold">{t("cart.title")}</h2>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">{t("cart.subtotal")}</span>
                  <span>₪447</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">{t("cart.shipping")}</span>
                  <span>₪25</span>
                </div>
                <div className="border-t pt-2">
                  <div className="flex justify-between font-bold">
                    <span>{t("cart.total")}</span>
                    <span>₪472</span>
                  </div>
                </div>
              </div>
              <Link href={`/${locale}/checkout`} className="mt-6 block">
                <Button className="w-full">{t("cart.checkout")}</Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
