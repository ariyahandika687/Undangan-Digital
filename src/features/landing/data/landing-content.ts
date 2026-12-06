/**
 * Structured content for Public Website landing page sections.
 * Clearly marks all illustrative/demo entries (testimonials, sample metrics)
 * so demo content is never misrepresented as live customer data.
 */

export interface BenefitItem {
  id: string;
  icon: "palette" | "sliders" | "smartphone" | "link" | "message-square";
  title: string;
  description: string;
}

export const WHY_CHOOSE_US_ITEMS: readonly BenefitItem[] = [
  {
    id: "premium-design",
    icon: "palette",
    title: "Desain Premium",
    description:
      "Setiap template dirancang dengan tipografi editorial, proporsi whitespace yang lapang, dan estetika modern yang tidak terlihat generik.",
  },
  {
    id: "easy-customization",
    icon: "sliders",
    title: "Mudah Dikustomisasi",
    description:
      "Atur detail acara, cerita, galeri foto, hingga susunan jadwal secara mandiri melalui alur pengisian konten yang ringkas dan terpandu.",
  },
  {
    id: "fully-responsive",
    icon: "smartphone",
    title: "Responsif di Semua Perangkat",
    description:
      "Tampil tajam dan nyaman dibaca di ponsel, tablet, maupun desktop—dirancang mobile-first mengikuti kebiasaan tamu membuka undangan.",
  },
  {
    id: "personal-url",
    icon: "link",
    title: "URL Undangan Pribadi",
    description:
      "Bagikan tautan khusus yang rapi dan mudah diingat sesuai nama acara Anda, lengkap dengan sapaan personal untuk setiap tamu.",
  },
  {
    id: "rsvp-interactive",
    icon: "message-square",
    title: "RSVP & Fitur Interaktif",
    description:
      "Lengkapi undangan dengan konfirmasi kehadiran, ucapan dan doa, hitung mundur waktu acara, serta petunjuk lokasi dalam satu halaman.",
  },
] as const;

export interface ProcessStep {
  number: string;
  title: string;
  description: string;
}

export const HOW_IT_WORKS_STEPS: readonly ProcessStep[] = [
  {
    number: "01",
    title: "Pilih Template",
    description:
      "Telusuri koleksi desain sesuai kategori acara dan lihat pratinjau langsung sebelum menentukan pilihan terbaik.",
  },
  {
    number: "02",
    title: "Isi Informasi Acara",
    description:
      "Lengkapi detail nama, tanggal, lokasi, galeri, serta fitur interaktif undangan melalui formulir terstruktur.",
  },
  {
    number: "03",
    title: "Lakukan Pembayaran",
    description:
      "Selesaikan pemesanan secara transparan sesuai paket atau kesepakatan desain custom yang Anda pilih.",
  },
  {
    number: "04",
    title: "Undangan Diterbitkan",
    description:
      "Undangan langsung aktif di URL pribadi Anda dan siap dibagikan kepada keluarga, sahabat, atau kolega.",
  },
] as const;

export const CUSTOM_INVITATION_POINTS: readonly string[] = [
  "Konsep visual, warna, dan tipografi dirancang khusus sesuai tema acara atau identitas brand.",
  "Pendampingan langsung bersama tim desain & admin dari tahap brief hingga persetujuan akhir.",
  "Cocok untuk pernikahan berkonsep khusus, gala perusahaan, peluncuran produk, maupun acara VIP.",
  "Tetap memperoleh seluruh fitur interaktif seperti RSVP, peta lokasi, dan URL pribadi.",
] as const;

export interface DemoTestimonial {
  id: string;
  name: string;
  eventLabel: string;
  quote: string;
}

/**
 * Illustrative demo testimonials — displayed with an explicit demo disclaimer.
 */
export const DEMO_TESTIMONIALS: readonly DemoTestimonial[] = [
  {
    id: "demo-testi-1",
    name: "Nadia & Raka",
    eventLabel: "Wedding · Template Atelier Ivory",
    quote:
      "Tampilannya bersih dan elegan, jauh dari kesan ramai. Keluarga yang lebih senior pun mudah membaca jadwal dan membuka peta lokasi langsung dari ponsel.",
  },
  {
    id: "demo-testi-2",
    name: "Keluarga Farhan",
    eventLabel: "Aqiqah · Template Noor Sakinah",
    quote:
      "Proses pengisian data acara terasa rapi dan cepat. Fitur ucapan doa membuat kami bisa menyimpan pesan hangat dari kerabat di luar kota.",
  },
  {
    id: "demo-testi-3",
    name: "Tim Acara Nusantara",
    eventLabel: "Corporate Event · Desain Custom",
    quote:
      "Kami membutuhkan undangan gala dengan panduan visual perusahaan. Hasil desain custom-nya konsisten, ringan, dan memudahkan pendataan RSVP tamu VIP.",
  },
] as const;

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const FAQ_ITEMS: readonly FaqItem[] = [
  {
    id: "faq-edit",
    question: "Apakah saya bisa mengisi dan mengubah konten undangan sendiri?",
    answer:
      "Ya. Setelah memilih template dan menyelesaikan pemesanan, pelanggan akan memiliki akses ke Customer Dashboard untuk mengisi teks acara, foto, jadwal, lokasi, serta memperbarui informasi jika ada perubahan.",
  },
  {
    id: "faq-categories",
    question: "Acara apa saja yang didukung selain undangan pernikahan?",
    answer:
      "Platform mendukung delapan kategori acara: Wedding, Birthday, Aqiqah, Khitanan, Graduation, Anniversary, Gathering, dan Corporate Event—masing-masing dapat disesuaikan dengan kebutuhan informasinya.",
  },
  {
    id: "faq-custom",
    question: "Bagaimana jika saya ingin desain eksklusif di luar template yang ada?",
    answer:
      "Anda dapat memilih layanan Desain Custom. Tim admin dan desainer akan membantu menyusun konsep visual khusus berdasarkan referensi warna, gaya tipografi, dan kebutuhan acara Anda.",
  },
  {
    id: "faq-rsvp",
    question: "Apakah undangan sudah dilengkapi RSVP dan nama tamu personal?",
    answer:
      "Setiap template dirancang mendukung konfirmasi kehadiran (RSVP), papan ucapan, hitung mundur waktu acara, peta lokasi, serta penyesuaian nama tamu pada tautan undangan.",
  },
  {
    id: "faq-devices",
    question: "Apakah undangan nyaman dibuka dari WhatsApp di berbagai tipe ponsel?",
    answer:
      "Ya. Semua desain dibangun dengan pendekatan mobile-first, ringan dimuat, dan tetap proporsional saat dibuka melalui peramban bawaan ponsel maupun layar komputer.",
  },
  {
    id: "faq-status",
    question: "Apakah pemesanan langsung sudah aktif di pratinjau halaman ini?",
    answer:
      "Halaman ini merupakan tahap Public Website & pratinjau katalog demo. Integrasi akun pelanggan, editor undangan, dan sistem pemesanan penuh akan diaktifkan pada tahap pengembangan berikutnya.",
  },
] as const;
