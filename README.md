# Undangan Digital

Platform undangan digital (Wedding, Birthday, Aqiqah, Khitanan, Graduation, Anniversary, Gathering, Corporate Event) dengan tiga area: Public Website, Customer Dashboard, dan Admin Dashboard.

> **Status:** Tahap 1 — fondasi proyek. Belum ada integrasi Supabase, Cloudflare R2, autentikasi, atau pembayaran.

## Tech Stack

- Next.js 16 (App Router, Turbopack, Cache Components) + React 19 + TypeScript
- Tailwind CSS v4
- Motion for React (`motion/react`) — animasi
- Lucide React — ikon
- Font self-hosted via Fontsource + `next/font/local` (Plus Jakarta Sans & Cormorant Garamond)
- _Direncanakan:_ shadcn/ui, Supabase (PostgreSQL + Auth), Cloudflare R2, Vercel

## Menjalankan

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck  # pemeriksaan TypeScript
npm run lint       # ESLint
npm run build      # production build
npm start          # menjalankan hasil build
```

## Struktur Folder

```
src/
├─ app/                  # Routing (App Router). Route group dibuat per tahap:
│                        #   (public)/, dashboard/ (customer), admin/
├─ components/
│  ├─ ui/                # Primitive UI (shadcn/ui akan ditempatkan di sini)
│  ├─ layout/            # Header, footer, sidebar, shell
│  ├─ shared/            # Komponen reusable lintas fitur
│  ├─ motion/            # Wrapper animasi (Reveal, dll.)
│  └─ providers/         # Context/provider client (MotionProvider)
├─ features/             # Modul domain: UI + logic spesifik fitur
│  ├─ templates/  invitations/  orders/  auth/  admin/
├─ hooks/                # Custom React hooks
├─ services/             # Akses data / business logic (server-side)
├─ lib/                  # Utilitas: fonts, motion presets, supabase/, storage/
├─ config/               # Konfigurasi statis (site, categories)
└─ types/                # Tipe domain TypeScript
```

## Prinsip

- Server Components secara default; `"use client"` hanya bila perlu.
- Secret hanya di environment variable server — tidak pernah di kode client.
- Animasi menghormati `prefers-reduced-motion` (`MotionConfig reducedMotion="user"`).
