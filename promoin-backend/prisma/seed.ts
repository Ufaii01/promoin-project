/**
 * Seed data contoh untuk pengembangan lokal.
 * PERHATIAN: menghapus semua data lalu mengisinya ulang. Jangan dijalankan ke database produksi.
 * Semua brand di sini fiktif.
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { pathToFileURL } from "node:url";
import type { Prisma, PrismaClient } from "../src/generated/prisma/client";

const DAY = 24 * 60 * 60 * 1000;

/** Tanggal relatif dari sekarang, dibulatkan ke jam tertentu. */
const hoursFromNow = (hours: number) => new Date(Date.now() + hours * 60 * 60 * 1000);

function daysFromNow(days: number, hour = 0): Date {
  const d = new Date(Date.now() + days * DAY);
  d.setHours(hour, 0, 0, 0);
  return d;
}

const ALL_DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"] as const;
const WEEKDAYS = ["MON", "TUE", "WED", "THU", "FRI"] as const;
const WEEKEND = ["SAT", "SUN"] as const;

export async function seedDatabase(prisma: PrismaClient) {
  // Urutan hapus mengikuti relasi.
  await prisma.notification.deleteMany();
  await prisma.promoReport.deleteMany();
  await prisma.promoVote.deleteMany();
  await prisma.savedPromo.deleteMany();
  await prisma.brandReminder.deleteMany();
  await prisma.promoPaymentMethod.deleteMany();
  await prisma.promoBranch.deleteMany();
  await prisma.promo.deleteMany();
  await prisma.branch.deleteMany();
  await prisma.brandSource.deleteMany();
  await prisma.brand.deleteMany();
  await prisma.paymentMethod.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();

  const categoryList = [
    { name: "Makanan", slug: "makanan" },
    { name: "Minuman", slug: "minuman" },
    { name: "Pakaian", slug: "pakaian" },
    { name: "Aksesoris", slug: "aksesoris" },
    { name: "Furniture", slug: "furniture" },
  ];
  const categories: Record<string, number> = {};
  for (const [i, c] of categoryList.entries()) {
    categories[c.slug] = (await prisma.category.create({ data: { ...c, sortOrder: i + 1 } })).id;
  }

  const paymentList: Prisma.PaymentMethodCreateInput[] = [
    { name: "GoPay", slug: "gopay", type: "EWALLET" },
    { name: "OVO", slug: "ovo", type: "EWALLET" },
    { name: "DANA", slug: "dana", type: "EWALLET" },
    { name: "ShopeePay", slug: "shopeepay", type: "EWALLET" },
    { name: "QRIS", slug: "qris", type: "OTHER" },
    { name: "Debit BCA", slug: "debit-bca", type: "DEBIT_CARD" },
    { name: "Debit Mandiri", slug: "debit-mandiri", type: "DEBIT_CARD" },
    { name: "Kartu Kredit BCA", slug: "kredit-bca", type: "CREDIT_CARD" },
    { name: "Kartu Kredit BNI", slug: "kredit-bni", type: "CREDIT_CARD" },
    { name: "Tunai", slug: "tunai", type: "CASH" },
  ];
  const pay: Record<string, number> = {};
  for (const p of paymentList) pay[p.slug] = (await prisma.paymentMethod.create({ data: p })).id;

  const brandList = [
    {
      slug: "kopi-senja", name: "Kopi Senja", category: "minuman",
      description: "Kedai kopi susu gula aren dengan suasana hangat untuk nongkrong sore.",
      tags: ["kopi", "nongkrong"], ig: "kopisenja.id",
      branches: [
        { name: "Kopi Senja Kemang", address: "Jl. Kemang Raya No. 12", city: "Jakarta Selatan", latitude: -6.2607, longitude: 106.8133, openTime: "08:00", closeTime: "22:00" },
        { name: "Kopi Senja Dago", address: "Jl. Ir. H. Juanda No. 88", city: "Bandung", latitude: -6.8898, longitude: 107.6131, openTime: "09:00", closeTime: "23:00" },
      ],
    },
    {
      slug: "bakar-nusantara", name: "Bakar Nusantara", category: "makanan",
      description: "All you can eat grill dan shabu dengan bumbu khas Nusantara.",
      tags: ["ayce", "grill"], ig: "bakarnusantara",
      branches: [
        { name: "Bakar Nusantara Senayan", address: "Mall Senayan Lt. 3", city: "Jakarta Pusat", latitude: -6.2253, longitude: 106.7993, openTime: "11:00", closeTime: "22:00" },
        { name: "Bakar Nusantara BSD", address: "Jl. BSD Grand Boulevard", city: "Tangerang", latitude: -6.3017, longitude: 106.6527, openTime: "11:00", closeTime: "22:00" },
      ],
    },
    {
      slug: "ramen-kumo", name: "Ramen Kumo", category: "makanan",
      description: "Ramen kuah kaldu ayam 12 jam dengan mi buatan sendiri.",
      tags: ["ramen", "jepang"], ig: "ramenkumo",
      branches: [
        { name: "Ramen Kumo Blok M", address: "Jl. Melawai No. 5", city: "Jakarta Selatan", latitude: -6.2443, longitude: 106.8007, openTime: "11:00", closeTime: "21:30" },
      ],
    },
    {
      slug: "teh-taman", name: "Teh Taman", category: "minuman",
      description: "Teh buah segar dan boba dengan pilihan gula rendah.",
      tags: ["teh", "boba"], ig: "tehtaman",
      branches: [
        { name: "Teh Taman Tebet", address: "Jl. Tebet Raya No. 30", city: "Jakarta Selatan", latitude: -6.2265, longitude: 106.8558, openTime: "10:00", closeTime: "22:00" },
        { name: "Teh Taman Margonda", address: "Jl. Margonda Raya No. 100", city: "Depok", latitude: -6.3700, longitude: 106.8320, openTime: "10:00", closeTime: "22:00" },
      ],
    },
    {
      slug: "lini-kain", name: "Lini Kain", category: "pakaian",
      description: "Pakaian kasual berbahan katun dan linen lokal.",
      tags: ["kasual", "lokal"], ig: "linikain",
      branches: [
        { name: "Lini Kain Gandaria", address: "Gandaria City Lt. 1", city: "Jakarta Selatan", latitude: -6.2442, longitude: 106.7834, openTime: "10:00", closeTime: "22:00" },
      ],
    },
    {
      slug: "kilau-aksesori", name: "Kilau Aksesori", category: "aksesoris",
      description: "Perhiasan perak dan aksesori rambut buatan tangan.",
      tags: ["perak", "handmade"], ig: "kilauaksesori",
      branches: [
        { name: "Kilau Aksesori Kota Kasablanka", address: "Kota Kasablanka Lt. 2", city: "Jakarta Selatan", latitude: -6.2244, longitude: 106.8426, openTime: "10:00", closeTime: "22:00" },
      ],
    },
    {
      slug: "ruang-kayu", name: "Ruang Kayu", category: "furniture",
      description: "Furnitur kayu jati minimalis untuk rumah dan kos.",
      tags: ["kayu", "minimalis"], ig: "ruangkayu",
      branches: [
        { name: "Ruang Kayu Alam Sutera", address: "Jl. Alam Sutera Boulevard No. 21", city: "Tangerang Selatan", latitude: -6.2236, longitude: 106.6527, openTime: "09:00", closeTime: "21:00" },
      ],
    },
  ];

  const brands: Record<string, { id: number; categoryId: number; branchIds: number[] }> = {};
  for (const b of brandList) {
    const brand = await prisma.brand.create({
      data: {
        slug: b.slug, name: b.name, description: b.description, tags: b.tags,
        categoryId: categories[b.category]!,
        sources: { create: [{ type: "INSTAGRAM", handleOrUrl: b.ig }] },
        branches: { create: b.branches },
      },
      include: { branches: true },
    });
    brands[b.slug] = { id: brand.id, categoryId: brand.categoryId, branchIds: brand.branches.map((br) => br.id) };
  }

  type PromoSeed = Omit<Prisma.PromoUncheckedCreateInput, "brandId" | "categoryId"> & {
    brand: string;
    payments?: string[];
    branchIndexes?: number[];
  };

  const promos: PromoSeed[] = [
    {
      brand: "kopi-senja", title: "Diskon 30% Kopi Susu Gula Aren", headline: "Hemat 30% bayar pakai GoPay",
      type: "PERCENT_DISCOUNT", status: "PUBLISHED", discountPercent: 30, normalPrice: 28000, promoPrice: 19600,
      startsAt: daysFromNow(-3), endsAt: daysFromNow(4, 23), validDays: [...ALL_DAYS],
      terms: ["Berlaku untuk menu kopi susu gula aren ukuran regular", "Maksimal 2 cup per transaksi"],
      exclusions: ["Tidak berlaku untuk pemesanan lewat aplikasi ojek online"],
      channel: "DINE_IN", payments: ["gopay"], sourceType: "INSTAGRAM", sourceUrl: "https://www.instagram.com/p/contoh-kopi-senja-1/",
      sourcePostedAt: daysFromNow(-4), aiConfidence: 93, checkedAt: daysFromNow(-1),
    },
    {
      brand: "kopi-senja", title: "Beli 1 Gratis 1 Hari Jumat", headline: "B1G1 semua kopi setiap Jumat",
      type: "BUY_X_GET_Y", status: "PUBLISHED", buyQuantity: 1, freeQuantity: 1, normalPrice: 30000,
      startsAt: daysFromNow(-10), endsAt: daysFromNow(20, 23), validDays: ["FRI"], dailyStartTime: "14:00", dailyEndTime: "17:00",
      terms: ["Berlaku setiap hari Jumat pukul 14.00–17.00", "Gratis menu dengan harga sama atau lebih rendah"],
      exclusions: [], channel: "ALL", allBranches: true, payments: ["qris", "tunai", "ovo"],
      sourceType: "INSTAGRAM", sourceUrl: "https://www.instagram.com/p/contoh-kopi-senja-2/", aiConfidence: 88,
    },
    {
      brand: "bakar-nusantara", title: "AYCE Berempat Rp119 Ribu per Orang", headline: "Makan sepuasnya 90 menit, minimal 4 orang",
      type: "SPECIAL_PRICE", status: "PUBLISHED", normalPrice: 159000, promoPrice: 119000, minPeople: 4,
      startsAt: daysFromNow(-5), endsAt: daysFromNow(1, 22), validDays: [...WEEKDAYS],
      terms: ["Minimal 4 orang dalam satu meja", "Durasi makan 90 menit", "Berlaku Senin–Jumat"],
      exclusions: ["Tidak berlaku saat hari libur nasional"], channel: "DINE_IN",
      payments: ["kredit-bca", "debit-bca"], allBranches: false, branchIndexes: [0],
      sourceType: "INSTAGRAM", sourceUrl: "https://www.instagram.com/p/contoh-bakar-nusantara-1/", aiConfidence: 90,
    },
    {
      brand: "bakar-nusantara", title: "Cashback 20% Akhir Pekan", headline: "Cashback hingga Rp50 ribu pakai ShopeePay",
      type: "CASHBACK", status: "PUBLISHED", cashbackPercent: 20, maxCashback: 50000, normalPrice: 159000, minPurchase: 200000,
      startsAt: daysFromNow(-2), endsAt: daysFromNow(12, 22), validDays: [...WEEKEND],
      terms: ["Minimal transaksi Rp200.000", "Cashback maksimal Rp50.000 per akun"], exclusions: [],
      channel: "DINE_IN", payments: ["shopeepay"], sourceType: "WEBSITE", sourceUrl: "https://bakarnusantara.example.com/promo", aiConfidence: 85,
    },
    {
      brand: "ramen-kumo", title: "Paket Ramen + Ocha Rp45 Ribu", headline: "Paket makan siang hemat",
      type: "SPECIAL_PRICE", status: "PUBLISHED", normalPrice: 62000, promoPrice: 45000,
      startsAt: daysFromNow(-1), endsAt: daysFromNow(6, 21), validDays: [...WEEKDAYS], dailyStartTime: "11:00", dailyEndTime: "15:00",
      terms: ["Berlaku 11.00–15.00", "Pilihan ramen shoyu atau miso"], exclusions: ["Tidak bisa digabung promo lain"],
      channel: "ALL", payments: ["gopay", "ovo", "dana", "qris"], sourceType: "INSTAGRAM",
      sourceUrl: "https://www.instagram.com/p/contoh-ramen-kumo-1/", aiConfidence: 82,
    },
    {
      brand: "ramen-kumo", title: "Diskon 15% Pengguna Debit Mandiri", headline: "Potongan 15% semua menu",
      type: "PERCENT_DISCOUNT", status: "PUBLISHED", discountPercent: 15, normalPrice: 58000,
      startsAt: daysFromNow(3), endsAt: daysFromNow(17, 21), validDays: [...ALL_DAYS],
      terms: ["Berlaku dengan kartu debit Mandiri", "Minimal transaksi Rp100.000"], minPurchase: 100000, exclusions: [],
      channel: "DINE_IN", payments: ["debit-mandiri"], sourceType: "BANK_EWALLET", sourceUrl: "https://bank.example.com/promo/ramen-kumo", aiConfidence: 95,
    },
    {
      brand: "teh-taman", title: "Buy 2 Get 1 Teh Buah", headline: "Beli 2 gratis 1 semua varian teh buah",
      type: "BUY_X_GET_Y", status: "PUBLISHED", buyQuantity: 2, freeQuantity: 1, normalPrice: 22000,
      startsAt: daysFromNow(-6), endsAt: hoursFromNow(20), validDays: [...ALL_DAYS],
      terms: ["Gratis varian dengan harga terendah"], exclusions: ["Tidak berlaku untuk topping tambahan"],
      channel: "TAKE_AWAY", payments: ["dana", "gopay"], sourceType: "INSTAGRAM",
      sourceUrl: "https://www.instagram.com/p/contoh-teh-taman-1/", aiConfidence: 91,
    },
    {
      brand: "teh-taman", title: "Harga Spesial Boba Rp10 Ribu", headline: "Boba brown sugar cuma Rp10 ribu",
      type: "SPECIAL_PRICE", status: "PUBLISHED", normalPrice: 18000, promoPrice: 10000,
      startsAt: daysFromNow(-30), endsAt: daysFromNow(-2, 22), validDays: [...ALL_DAYS],
      terms: ["Selama persediaan masih ada"], exclusions: [], channel: "ALL", payments: ["qris"],
      sourceType: "INSTAGRAM", sourceUrl: "https://www.instagram.com/p/contoh-teh-taman-2/", aiConfidence: 87,
    },
    {
      brand: "lini-kain", title: "Diskon 40% Koleksi Linen", headline: "Potongan 40% kemeja dan celana linen",
      type: "PERCENT_DISCOUNT", status: "PUBLISHED", discountPercent: 40, normalPrice: 349000, promoPrice: 209400,
      startsAt: daysFromNow(-4), endsAt: daysFromNow(9, 22), validDays: [...ALL_DAYS],
      terms: ["Berlaku untuk koleksi linen bertanda khusus"], exclusions: ["Tidak berlaku untuk koleksi terbaru"],
      channel: "ALL", payments: ["kredit-bca", "kredit-bni", "debit-bca", "tunai"], sourceType: "WEBSITE",
      sourceUrl: "https://linikain.example.com/sale", aiConfidence: 89,
    },
    {
      brand: "kilau-aksesori", title: "Cashback 10% Pakai OVO", headline: "Cashback hingga Rp30 ribu",
      type: "CASHBACK", status: "PUBLISHED", cashbackPercent: 10, maxCashback: 30000, normalPrice: 250000,
      startsAt: daysFromNow(-1), endsAt: daysFromNow(25, 22), validDays: [...ALL_DAYS],
      terms: ["Cashback dalam bentuk poin OVO"], exclusions: [], channel: "ALL", payments: ["ovo"],
      sourceType: "INSTAGRAM", sourceUrl: "https://www.instagram.com/p/contoh-kilau-1/", aiConfidence: 84,
    },
    {
      brand: "ruang-kayu", title: "Diskon 25% Meja Kerja Jati", headline: "Meja kerja jati mulai Rp1,4 juta",
      type: "PERCENT_DISCOUNT", status: "PUBLISHED", discountPercent: 25, normalPrice: 1890000, promoPrice: 1417500,
      startsAt: daysFromNow(-7), endsAt: daysFromNow(14, 21), validDays: [...ALL_DAYS],
      terms: ["Gratis ongkir area Jabodetabek"], exclusions: ["Tidak berlaku untuk pesanan custom"],
      channel: "ALL", payments: ["kredit-bca", "kredit-bni", "debit-mandiri"], sourceType: "WEBSITE",
      sourceUrl: "https://ruangkayu.example.com/promo", aiConfidence: 92,
    },
    {
      brand: "lini-kain", title: "Beli 2 Kaos Gratis 1", headline: "Kaos katun beli 2 gratis 1",
      type: "BUY_X_GET_Y", status: "DRAFT", buyQuantity: 2, freeQuantity: 1, normalPrice: 129000,
      startsAt: daysFromNow(2), endsAt: daysFromNow(16, 22), validDays: [...ALL_DAYS],
      terms: ["Berlaku untuk kaos katun basic"], exclusions: [], channel: "ALL", payments: [],
      sourceType: "INSTAGRAM", sourceUrl: "https://www.instagram.com/p/contoh-lini-kain-2/",
      aiConfidence: 62, aiIssues: ["endsAt", "paymentMethods"],
    },
    {
      brand: "kopi-senja", title: "Promo Ulang Tahun Kopi Senja", headline: "Semua minuman Rp15 ribu",
      type: "SPECIAL_PRICE", status: "ARCHIVED", normalPrice: 28000, promoPrice: 15000,
      startsAt: daysFromNow(-60), endsAt: daysFromNow(-45, 22), validDays: [...ALL_DAYS],
      terms: ["Berlaku satu hari"], exclusions: [], channel: "ALL", payments: ["tunai"], sourceType: "MANUAL",
    },
  ];

  for (const { brand: slug, payments = [], branchIndexes, ...data } of promos) {
    const brand = brands[slug]!;
    const branchIds = branchIndexes ? branchIndexes.map((i) => brand.branchIds[i]!) : [];
    await prisma.promo.create({
      data: {
        ...data,
        brandId: brand.id,
        categoryId: brand.categoryId,
        allBranches: branchIndexes ? false : (data.allBranches ?? true),
        paymentMethods: { create: payments.map((s) => ({ paymentMethodId: pay[s]! })) },
        branches: { create: branchIds.map((branchId) => ({ branchId })) },
      },
    });
  }

  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "admin12345";
  await prisma.user.create({
    data: { email: "admin@promoin.local", name: "Admin Promoin", role: "ADMIN", passwordHash: await bcrypt.hash(adminPassword, 10) },
  });
  await prisma.user.create({
    data: { email: "user@promoin.local", name: "Pengguna Demo", passwordHash: await bcrypt.hash("user12345", 10) },
  });

  return { categories: categoryList.length, paymentMethods: paymentList.length, brands: brandList.length, promos: promos.length };
}

// Dijalankan langsung lewat `npm run db:seed`.
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const { prisma } = await import("../src/lib/prisma");
  try {
    const result = await seedDatabase(prisma);
    console.log("Seed selesai:", result);
    console.log("Akun admin: admin@promoin.local | Akun demo: user@promoin.local / user12345");
  } finally {
    await prisma.$disconnect();
  }
}
