import type { ServicePackage } from "@/types/order";

/**
 * Structured demo service packages layered on top of a chosen template.
 * All prices are illustrative demo data and not linked to real payments.
 */
export const SERVICE_PACKAGES: readonly ServicePackage[] = [
  {
    id: "essential",
    name: "Essential",
    tagline: "Semua fitur inti untuk undangan digital yang bersih dan siap dibagikan.",
    additionalPrice: 0,
    activeDurationLabel: "Aktif 6 bulan (demo)",
    features: [
      "Akses kustomisasi teks, jadwal, dan peta lokasi",
      "URL undangan pribadi & nama tamu personal",
      "Konfirmasi kehadiran (RSVP) & papan ucapan",
      "Galeri hingga 8 foto pilihan",
    ],
  },
  {
    id: "signature",
    name: "Signature",
    tagline: "Pilihan paling seimbang dengan galeri ekstra, musik latar, dan prioritas bantuan.",
    additionalPrice: 50000,
    activeDurationLabel: "Aktif 12 bulan (demo)",
    recommended: true,
    features: [
      "Seluruh fitur paket Essential",
      "Musik latar opsional & galeri hingga 20 foto",
      "Hitung mundur & blok linimasa cerita acara",
      "Dukungan revisi tata letak prioritas",
    ],
  },
  {
    id: "concierge",
    name: "Concierge",
    tagline: "Pendampingan penuh oleh tim admin untuk pengisian konten dan penyempurnaan visual.",
    additionalPrice: 120000,
    activeDurationLabel: "Aktif permanen / arsip (demo)",
    features: [
      "Seluruh fitur paket Signature",
      "Bantuan input konten & kurasi foto oleh tim admin",
      "Penyesuaian aksen warna minor sesuai tema acara",
      "Pendampingan hingga undangan resmi diterbitkan",
    ],
  },
] as const;
