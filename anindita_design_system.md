---
name: "ANINDITA Creative Studio"
description: "Bright, fun, and creative light-mode design system featuring vibrant blue-to-white gradients and geometric sans-serif typography for ANINDITA's creative production studio."
---

## Overview

ANINDITA adalah studio kreatif multidisiplin yang berfokus pada **Edit Video**, **Edit Feed**, **Videographer**, **Photographer**, **Edit 3D Animasi Logo**, dan **3D Text Animasi**. Sistem desain ini menggunakan tema cerah yang **fun, segar, dan kreatif** dengan dominasi warna biru cerah yang bergradasi lembut ke putih bersih (`#FFFFFF`).

Nuansa yang dihadirkan adalah **enerjik, modern, ramah, dan penuh ide**—cocok untuk brand, kreator konten, dan bisnis yang menginginkan visual kreatif yang menonjol.

## Colors

Palet warna menggunakan latar putih bersih dan biru langit lembut dengan gradasi biru-ke-putih yang segar, dipadukan dengan warna biru utama yang cerah (`#0053DB`) dan aksen biru sian (`#006591`) untuk tombol CTA, badge, serta sorotan interaktif.

- **Primary (`#0053DB`):** Biru kreatif yang cerah dan berenergi untuk tombol utama, tautan aktif, dan penanda paket populer.
- **Surface (`#FFFFFF` - `#DBEAFE`):** Kanvas putih bersih hingga biru pastel cerah untuk menciptakan gradasi biru-ke-putih yang ringan.
- **On-Surface (`#0F172A` & `#334155`):** Teks utama biru-slate gelap dengan kontras tinggi di atas latar putih maupun biru muda.

```yaml
colors:
  primary: "#0053DB"
  on-primary: "#FFFFFF"
  primary-container: "#DBEAFE"
  on-primary-container: "#00174B"
  secondary: "#006591"
  on-secondary: "#FFFFFF"
  surface: "#FFFFFF"
  surface-container-low: "#F5F9FF"
  surface-container: "#EEF4FF"
  surface-container-high: "#DBEAFE"
  surface-container-highest: "#C7DCFF"
  on-surface: "#0F172A"
  on-surface-variant: "#334155"
  outline: "#475569"
  outline-variant: "#CBD5E1"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
```

## Typography

Sistem tipografi memadukan **Red Hat Text** untuk judul geometris yang tegas dan berwibawa, **Instrument Sans** untuk teks isi yang bersih dan mudah dipindai, serta **Spline Sans Mono** untuk label teknis, durasi, atau metadata proyek.

```yaml
typography:
  display-lg:
    fontFamily: "Red Hat Text"
    fontSize: 72px
    fontWeight: 700
    lineHeight: 78px
    letterSpacing: -1.5px
  display-lg-mobile:
    fontFamily: "Red Hat Text"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.5px
  display-md:
    fontFamily: "Red Hat Text"
    fontSize: 48px
    fontWeight: 700
    lineHeight: 54px
    letterSpacing: -0.75px
  display-md-mobile:
    fontFamily: "Red Hat Text"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Red Hat Text"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 42px
    letterSpacing: -0.5px
  headline-lg-mobile:
    fontFamily: "Red Hat Text"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Red Hat Text"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Red Hat Text"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.25px
  label-md:
    fontFamily: "Spline Sans Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.5px
  label-sm:
    fontFamily: "Spline Sans Mono"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.5px
```

## Layout & Spacing

Tata letak menggunakan **Fixed-Max-Width Grid (1280px)** dengan 12 kolom pada desktop dan **Fluid Grid** satu kolom pada perangkat mobile. Jarak antar-bagian terasa lapang (`64px`–`96px`) untuk mempertahankan ritme editorial yang lega dan memberi ruang bernapas pada setiap karya visual.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 64px
  section-lg: 96px
  page-margin: 24px
```

## Elevation & Depth

Hierarki visual dibangun melalui **Tonal Layers** (perbedaan tingkat gelap antara `surface`, `surface-container`, dan `surface-container-high`) serta garis tepi halus (`outline-variant`) beropasitas rendah. Hindari bayangan tebal atau efek neon/glow yang berlebihan; kedalaman tercipta dari kontras foto, scrim gelap pada banner, dan pemisahan ruang negatif yang tegas.

## Shapes

Bentuk elemen menggunakan sudut membulat yang tajam dan terkendali (`6px` untuk tombol dan kartu kecil, `12px` untuk kartu portofolio, dan `9999px` khusus untuk pill navigasi dan badge).

```yaml
rounded:
  sm: 4px
  DEFAULT: 6px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Transisi bersifat cepat, presisi, dan halus—hanya menganimasikan `transform`, `opacity`, dan `color`. Elemen interaktif merespons dalam `150ms` agar terasa responsif, sementara perpindahan panel atau kartu menggunakan kurva deselerasi yang lembut.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 300ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Gaya Bahasa:** Bahasa Indonesia yang profesional, ringkas, percaya diri, dan lugas tanpa istilah klise yang berlebihan.
- **Kapitalisasi:** Sentence case untuk isi paragraf dan label formulir; Title Case atau UPPERCASE tegas untuk headline hero utama.
- **Label Aksi:** Gunakan kata kerja yang jelas dan spesifik (`Lihat Portofolio`, `Konsultasi Proyek`, `Kirim Pesan`) alih-alih kata generik seperti `Submit` atau `OK`.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
