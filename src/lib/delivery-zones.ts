export interface DeliveryZone {
  id: string;
  nameAr: string;
  nameHe: string;
  nameEn: string;
  cities: Array<{
    id: string;
    nameAr: string;
    nameHe: string;
    nameEn: string;
  }>;
  shippingCost: number;
  estimatedDays: number;
  estimatedDaysMax: number;
}

export const deliveryZones: DeliveryZone[] = [
  {
    id: "west-bank",
    nameAr: "الضفة الغربية",
    nameHe: "הגדה המערבית",
    nameEn: "West Bank",
    shippingCost: 25,
    estimatedDays: 2,
    estimatedDaysMax: 4,
    cities: [
      { id: "ramallah", nameAr: "رام الله", nameHe: "רמאללה", nameEn: "Ramallah" },
      { id: "nablus", nameAr: "نابلس", nameHe: "שכם", nameEn: "Nablus" },
      { id: "bethlehem", nameAr: "بيت لحم", nameHe: "בית לחם", nameEn: "Bethlehem" },
      { id: "hebron", nameAr: "الخليل", nameHe: "חברון", nameEn: "Hebron" },
      { id: "jenin", nameAr: "جنين", nameHe: "ג'נין", nameEn: "Jenin" },
      { id: "tulkarm", nameAr: "طولكرم", nameHe: "טול כרם", nameEn: "Tulkarm" },
      { id: "qalqilya", nameAr: "قلقيلية", nameHe: "קלקיליה", nameEn: "Qalqilya" },
      { id: "jericho", nameAr: "أريحا", nameHe: "יריחו", nameEn: "Jericho" },
      { id: "salfit", nameAr: "سلفيت", nameHe: "סלפית", nameEn: "Salfit" },
      { id: "tubas", nameAr: "طوباس", nameHe: "טובאס", nameEn: "Tubas" },
    ],
  },
  {
    id: "jerusalem",
    nameAr: "القدس",
    nameHe: "ירושלים",
    nameEn: "Jerusalem",
    shippingCost: 30,
    estimatedDays: 1,
    estimatedDaysMax: 3,
    cities: [
      { id: "jerusalem-city", nameAr: "القدس", nameHe: "ירושלים", nameEn: "Jerusalem" },
      { id: "abu-dis", nameAr: "أبو ديس", nameHe: "אבו דיס", nameEn: "Abu Dis" },
      { id: "al-eizariya", nameAr: "العيزرية", nameHe: "אל-עזריה", nameEn: "Al-Eizariya" },
      { id: "beit-hanina", nameAr: "بيت حنينا", nameHe: "בית חנינא", nameEn: "Beit Hanina" },
      { id: "shuafat", nameAr: "شعفاط", nameHe: "שועפאט", nameEn: "Shuafat" },
    ],
  },
  {
    id: "israel",
    nameAr: "إسرائيل",
    nameHe: "ישראל",
    nameEn: "Israel",
    shippingCost: 35,
    estimatedDays: 2,
    estimatedDaysMax: 5,
    cities: [
      { id: "tel-aviv", nameAr: "تل أبيب", nameHe: "תל אביב", nameEn: "Tel Aviv" },
      { id: "haifa", nameAr: "حيفا", nameHe: "חיפה", nameEn: "Haifa" },
      { id: "nazareth", nameAr: "الناصرة", nameHe: "נצרת", nameEn: "Nazareth" },
      { id: "acre", nameAr: "عكا", nameHe: "עכו", nameEn: "Acre" },
      { id: "jaffa", nameAr: "يافا", nameHe: "יפו", nameEn: "Jaffa" },
      { id: "umm-al-fahm", nameAr: "أم الفحم", nameHe: "אום אל-פחם", nameEn: "Umm al-Fahm" },
      { id: "rahat", nameAr: "رهط", nameHe: "רהט", nameEn: "Rahat" },
      { id: "baqa-al-gharbiyye", nameAr: "باقة الغربية", nameHe: "באקה אל-גרביה", nameEn: "Baqa al-Gharbiyye" },
      { id: "tamra", nameAr: "طمرة", nameHe: "טמרה", nameEn: "Tamra" },
      { id: "sakhnin", nameAr: "سخنين", nameHe: "סכנין", nameEn: "Sakhnin" },
    ],
  },
];

export function getZoneById(zoneId: string): DeliveryZone | undefined {
  return deliveryZones.find((z) => z.id === zoneId);
}

export function getZoneName(zone: DeliveryZone, locale: string): string {
  if (locale === "ar") return zone.nameAr;
  if (locale === "he") return zone.nameHe;
  return zone.nameEn;
}

export function getCityName(
  city: DeliveryZone["cities"][0],
  locale: string
): string {
  if (locale === "ar") return city.nameAr;
  if (locale === "he") return city.nameHe;
  return city.nameEn;
}

export function getEstimatedDeliveryDate(
  zone: DeliveryZone
): { min: Date; max: Date } {
  const now = new Date();
  const min = new Date(now);
  min.setDate(min.getDate() + zone.estimatedDays);
  const max = new Date(now);
  max.setDate(max.getDate() + zone.estimatedDaysMax);
  return { min, max };
}

export function formatDeliveryEstimate(
  zone: DeliveryZone,
  locale: string
): string {
  const { min, max } = getEstimatedDeliveryDate(zone);
  const dateOptions: Intl.DateTimeFormatOptions = {
    weekday: "long",
    month: "short",
    day: "numeric",
  };

  const minStr = min.toLocaleDateString(
    locale === "ar" ? "ar-SA" : locale === "he" ? "he-IL" : "en-US",
    dateOptions
  );
  const maxStr = max.toLocaleDateString(
    locale === "ar" ? "ar-SA" : locale === "he" ? "he-IL" : "en-US",
    dateOptions
  );

  if (zone.estimatedDays === zone.estimatedDaysMax) {
    return minStr;
  }
  return `${minStr} - ${maxStr}`;
}
