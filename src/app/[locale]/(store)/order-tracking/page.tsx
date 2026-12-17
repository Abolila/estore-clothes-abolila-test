import { getTranslations } from "next-intl/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Package, Truck, CheckCircle, Clock } from "lucide-react";

interface OrderTrackingPageProps {
  params: Promise<{ locale: string }>;
}

export default async function OrderTrackingPage({ params }: OrderTrackingPageProps) {
  const { locale } = await params;
  const t = await getTranslations();

  return (
    <div className="container-store py-8">
      <div className="mx-auto max-w-2xl">
        <h1 className="mb-8 text-center text-fib-xl font-bold">
          {t("orderTracking.title")}
        </h1>

        <Card className="mb-8">
          <CardContent className="p-6">
            <form className="space-y-4">
              <Input
                label={t("orderTracking.enterOrderNumber")}
                placeholder="AB-XXXXXX-XXXX"
                required
              />
              <Input
                label={t("orderTracking.enterPhone")}
                type="tel"
                placeholder="+970 or +972"
                required
              />
              <Button className="w-full gap-2">
                <Search className="h-5 w-5" />
                {t("orderTracking.track")}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              {locale === "ar"
                ? "حالة الطلب"
                : locale === "he"
                ? "סטטוס הזמנה"
                : "Order Status"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="relative">
              {[
                {
                  status: "pending",
                  icon: Clock,
                  date: "2024-01-15 10:00",
                  completed: true,
                },
                {
                  status: "confirmed",
                  icon: CheckCircle,
                  date: "2024-01-15 10:30",
                  completed: true,
                },
                {
                  status: "processing",
                  icon: Package,
                  date: "2024-01-15 14:00",
                  completed: true,
                },
                {
                  status: "shipped",
                  icon: Truck,
                  date: null,
                  completed: false,
                },
                {
                  status: "delivered",
                  icon: CheckCircle,
                  date: null,
                  completed: false,
                },
              ].map((step, index, arr) => {
                const Icon = step.icon;
                const isLast = index === arr.length - 1;

                return (
                  <div key={step.status} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-full ${
                          step.completed
                            ? "bg-black text-white"
                            : "bg-gray-200 text-gray-400"
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      {!isLast && (
                        <div
                          className={`h-12 w-0.5 ${
                            step.completed ? "bg-black" : "bg-gray-200"
                          }`}
                        />
                      )}
                    </div>
                    <div className="pb-8">
                      <p
                        className={`font-medium ${
                          step.completed ? "text-black" : "text-gray-400"
                        }`}
                      >
                        {t(`orderTracking.status.${step.status}`)}
                      </p>
                      {step.date && (
                        <p className="text-sm text-gray-500">{step.date}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
