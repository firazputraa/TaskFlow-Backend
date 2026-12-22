# TaskFlow Backend (`backendTaskflow`)

REST API untuk aplikasi manajemen tugas dan produktivitas **TaskFlow** dengan fitur **Single-Task Focus Mode (Pomodoro Timer)**, pelacakan **Daily Streak** otomatis, manajemen **Sub-tugas**, serta penyimpanan tenggat waktu (`dueDate`) sebagai acuan pengingat notifikasi browser di sisi frontend.

Dibangun menggunakan **Express.js**, **TypeScript**, **PostgreSQL**, dan **Prisma ORM v7** dengan arsitektur **Service-Controller** serta autentikasi **JWT + bcrypt**.

---

## Fitur Utama

- **Autentikasi & Keamanan Akun:** Registrasi dan login dengan hashing password menggunakan `bcrypt`, proteksi endpoint dengan token JWT (`Bearer Token`), serta pembaruan profil dan durasi fokus bawaan (`defaultFocusMins`).
- **Manajemen Tugas & Sub-tugas:** CRUD lengkap untuk `Task` dan `Subtask` lengkap dengan prioritas (`LOW`, `MEDIUM`, `HIGH`), urutan (`position`), tenggat waktu (`dueDate`), estimasi Pomodoro (`estimatedPomodoros`), dan kalkulasi otomatis `subtaskProgress` (misalnya `2/5` selesai).
- **Mode Fokus Pomodoro:** Mencatat sesi fokus (`IN_PROGRESS`, `COMPLETED`, `INTERRUPTED`) dan otomatis menambah `completedPomodoros` pada tugas terkait saat sesi tuntas.
- **Daily Streak Atomik:** Memperbarui `currentStreak`, `longestStreak`, dan `lastFocusDate` secara aman dalam satu transaksi (`prisma.$transaction`) setiap kali sesi Pomodoro selesai.
- **Pengingat Deadline Ringan:** Backend menyimpan kolom `dueDate` pada setiap tugas; pengecekan dan notifikasi pengingat dijalankan di frontend menggunakan Browser Notification API (tanpa konfigurasi Web Push/VAPID atau cron server).

---

## Prasyarat & Versi Dependency

### Prasyarat Sistem

| Kebutuhan | Versi Minimum / Disarankan | Keterangan |
| :--- | :--- | :--- |
| **Node.js** | v20 LTS atau v22 LTS | Runtime JavaScript |
| **npm** | v10+ | Bawaan Node.js |
| **PostgreSQL** | v15 atau v16+ | Database relasional utama |

### Runtime Dependencies

| Paket | Versi Referensi | Fungsi |
| :--- | :--- | :--- |
| `express` | `^4.21.1` *(atau `5.x`)* | Framework HTTP & REST API |
| `cors` | `^2.8.5` | Mengatur akses Cross-Origin dari frontend |
| `dotenv` | `^16.4.5` | Memuat variabel environment dari `.env` |
| `bcrypt` | `^5.1.1` | Hashing & verifikasi password pengguna |
| `jsonwebtoken` | `^9.0.2` | Pembuatan & verifikasi token JWT |
| `@prisma/client` | `7.10.1` | Query builder & ORM client untuk PostgreSQL |
| `@prisma/adapter-pg` | `7.x` *(selaraskan dengan Prisma)* | Driver adapter PostgreSQL wajib di Prisma 7 |
| `pg` | `8.x` | Driver koneksi native PostgreSQL |

### Development Dependencies

| Paket | Versi Referensi | Fungsi |
| :--- | :--- | :--- |
| `prisma` | `7.10.1` | Prisma CLI (generate, migrate, studio) |
| `typescript` | `^5.6.3` | Compiler TypeScript ke JavaScript |
| `tsx` | `^4.19.2` | Menjalankan file `.ts` dengan *watch mode* (menggantikan `nodemon`) |
| `@types/node` | `^22.9.0` | Definisi tipe untuk Node.js |
| `@types/express` | `^4.17.x` *(atau `5.x` sesuai versi `express`)* | Definisi tipe untuk Express |
| `@types/cors` | `^2.8.17` | Definisi tipe untuk `cors` |
| `@types/bcrypt` | `^5.0.2` | Definisi tipe untuk `bcrypt` |
| `@types/jsonwebtoken` | `^9.0.7` | Definisi tipe untuk `jsonwebtoken` |
| `@types/pg` | `8.x` | Definisi tipe untuk `pg` |

> **Catatan Versi & Kompatibilitas:**
> - Jalankan `npm list --depth=0` untuk mencocokkan angka versi persis yang terpasang di `package.json` lokalmu.
> - Pastikan **versi mayor `express` dan `@types/express` sama** (keduanya `4.x` atau keduanya `5.x`).
> - Pastikan versi **`prisma`**, **`@prisma/client`**, dan **`@prisma/adapter-pg`** tetap selaras di lini **v7**.

---

## Struktur Proyek

```text
backendTaskflow/
├── prisma/
│   └── schema.prisma         # Skema database Prisma (format Prisma 7)
├── src/
│   ├── controllers/          # Layer penerima request & pengirim response HTTP
│   │   ├── auth-controller.ts
│   │   ├── task-controller.ts
│   │   └── pomodoro.controller.ts
│   ├── services/             # Layer logika bisnis & query Prisma
│   │   ├── auth-service.ts
│   │   ├── task-service.ts
│   │   └── pomodoro-service.ts
│   ├── middlewares/          # Autentikasi JWT & global error handler
│   │   ├── auth-middleware.ts
│   │   └── error-middleware.ts
│   ├── utils/                # Custom error classes & helper JWT
│   │   ├── errors.ts
│   │   └── jwt.ts
│   ├── lib/
│   │   └── prisma.ts         # Singleton PrismaClient + PrismaPg adapter
│   ├── routes/
│   │   └── index.ts          # Definisi seluruh endpoint API
│   └── index.ts              # Entry point server Express
├── prisma.config.ts          # Konfigurasi koneksi datasource (wajib di Prisma 7)
├── .env                      # Variabel rahasia lokal (tidak di-commit)
├── .gitignore
├── package.json
└── tsconfig.json             # Menggunakan module & moduleResolution: NodeNext
```

---

## Skema Database

Menggunakan PostgreSQL tanpa baris `url` di dalam `prisma/schema.prisma` (dipindahkan ke `prisma.config.ts`).

- **`User`:** `id`, `email`, `name`, `passwordHash`, `currentStreak`, `longestStreak`, `lastFocusDate`, `defaultFocusMins`, `createdAt`, `updatedAt`.
- **`Task`:** `id`, `title`, `description`, `isCompleted`, `priority` (`LOW` | `MEDIUM` | `HIGH`), `dueDate`, `position`, `estimatedPomodoros`, `completedPomodoros`, `userId`, `createdAt`, `updatedAt`.
- **`Subtask`:** `id`, `title`, `isCompleted`, `position`, `taskId`, `createdAt`, `updatedAt`.
- **`PomodoroSession`:** `id`, `durationMinutes`, `status` (`IN_PROGRESS` | `COMPLETED` | `INTERRUPTED`), `startedAt`, `endedAt`, `userId`, `taskId`.

---

## Cara Menjalankan Secara Lokal

### 1. Clone Repository & Masuk ke Folder Proyek

```bash
git clone <url-repository-backend>
cd backendTaskflow
```

### 2. Install Dependencies

Jika sudah memiliki `package.json`:

```bash
npm install
```

Atau jika menginstal paket dari awal:

```bash
npm install express cors dotenv bcrypt jsonwebtoken @prisma/client @prisma/adapter-pg pg
npm install -D typescript tsx prisma @types/node @types/express @types/cors @types/bcrypt @types/jsonwebtoken @types/pg
```

### 3. Buat Database PostgreSQL

Pastikan service PostgreSQL sudah berjalan di komputer, lalu buat database bernama `taskflow` (melalui `psql`, pgAdmin, atau DBeaver):

```sql
CREATE DATABASE taskflow;
```

### 4. Konfigurasi File `.env`

Buat file `.env` di root proyek (sejajar dengan `package.json`):

```env
PORT=5000
NODE_ENV=development
DATABASE_URL="postgresql://postgres:password@localhost:5432/taskflow?schema=public"
JWT_SECRET="ganti_dengan_string_rahasia_panjang_minimal_32_karakter"
```

Ganti `postgres` dan `password` sesuai kredensial PostgreSQL lokalmu. Untuk membuat `JWT_SECRET` acak yang kuat:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

> Pastikan `.env`, `node_modules/`, dan `dist/` sudah terdaftar di `.gitignore`.

### 5. Generate Prisma Client & Jalankan Migrasi Database

```bash
npx prisma generate
npx prisma migrate dev --name init
```

*(Opsional)* Untuk melihat dan mengelola isi tabel lewat antarmuka visual browser:

```bash
npx prisma studio
```

Prisma Studio akan terbuka di `http://localhost:5555`.

### 6. Jalankan Server Development

```bash
npm run dev
```

Perintah ini menjalankan `tsx watch src/index.ts` sehingga server otomatis *restart* setiap kali ada perubahan kode TypeScript (tidak memerlukan `nodemon`).

Jika berhasil, terminal akan menampilkan:

```text
Server running on http://localhost:5000
```

### 7. Verifikasi Server Berjalan

Buka browser atau jalankan perintah berikut di terminal:

```bash
curl http://localhost:5000/health
```

Respons yang diharapkan:

```json
{
  "status": "OK",
  "timestamp": "2026-12-22T05:47:00.000Z"
}
```

### 8. Build & Jalankan Mode Produksi *(Opsional)*

```bash
npm run build
npm start
```

---

## Scripts Tersedia

| Script | Perintah | Fungsi |
| :--- | :--- | :--- |
| `npm run dev` | `tsx watch src/index.ts` | Menjalankan server mode development dengan auto-restart |
| `npm run build` | `tsc` | Mengompilasi TypeScript di `src/` ke JavaScript di `dist/` |
| `npm start` | `node dist/index.js` | Menjalankan hasil build untuk produksi |
| `npm run prisma:generate` | `prisma generate` | Memperbarui `@prisma/client` sesuai `schema.prisma` |
| `npm run prisma:migrate` | `prisma migrate dev` | Membuat dan menerapkan migrasi database lokal |

---

## Daftar Endpoint API

Base URL lokal: `http://localhost:5000`

Untuk endpoint dengan auth **JWT**, sertakan header berikut pada setiap request:

```http
Authorization: Bearer <token_jwt>
```

| Method | Endpoint | Auth | Deskripsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Publik | Cek status server |
| `POST` | `/api/auth/register` | Publik | Daftar akun baru (`name`, `email`, `password`) |
| `POST` | `/api/auth/login` | Publik | Login & mendapatkan token JWT |
| `GET` | `/api/auth/me` | JWT | Ambil profil & data *daily streak* pengguna |
| `PATCH` | `/api/auth/me` | JWT | Ubah `name` atau `defaultFocusMins` |
| `GET` | `/api/tasks` | JWT | Ambil seluruh tugas beserta `subtaskProgress` |
| `GET` | `/api/tasks/:id` | JWT | Ambil detail satu tugas |
| `POST` | `/api/tasks` | JWT | Buat tugas baru (opsional array `subtasks`) |
| `PATCH` | `/api/tasks/:id` | JWT | Edit tugas, `dueDate`, prioritas, atau `isCompleted` |
| `DELETE` | `/api/tasks/:id` | JWT | Hapus tugas beserta seluruh sub-tugasnya |
| `POST` | `/api/tasks/:id/subtasks` | JWT | Tambah satu sub-tugas pada tugas tertentu |
| `PATCH` | `/api/subtasks/:subtaskId/toggle` | JWT | Ubah status centang sub-tugas |
| `DELETE` | `/api/subtasks/:subtaskId` | JWT | Hapus satu sub-tugas |
| `GET` | `/api/pomodoro/history` | JWT | Ambil 50 riwayat sesi Pomodoro terbaru |
| `POST` | `/api/pomodoro/start` | JWT | Mulai sesi fokus (`taskId`, `durationMinutes`) |
| `PATCH` | `/api/pomodoro/:sessionId/complete` | JWT | Selesaikan sesi & perbarui *daily streak* |
| `PATCH` | `/api/pomodoro/:sessionId/interrupt` | JWT | Tandai sesi terhenti saat di-*reset* |

### Contoh Payload Register (`POST /api/auth/register`)

```json
{
  "name": "Budi Santoso",
  "email": "budi@example.com",
  "password": "password123"
}
```

### Contoh Payload Buat Tugas (`POST /api/tasks`)

```json
{
  "title": "Menyusun Laporan Proyek",
  "description": "Fokus merampungkan bab implementasi API",
  "priority": "HIGH",
  "dueDate": "2026-12-25T17:00:00.000Z",
  "estimatedPomodoros": 3,
  "subtasks": [
    "Rapikan dokumentasi endpoint",
    "Uji seluruh alur di Postman"
  ]
}
```

---

## Troubleshooting Umum

- **Error `P1003` (Database does not exist):** Pastikan database `taskflow` sudah dibuat di PostgreSQL lokal dan nama database di `DATABASE_URL` sesuai.
- **Error `datasource` tanpa `url` saat menjalankan Prisma:** Pada Prisma 7, URL koneksi dikonfigurasi di `prisma.config.ts`, dan `PrismaClient` di `src/lib/prisma.ts` wajib menerima `adapter: new PrismaPg({ connectionString })`.
- **Error `TS6059` pada `prisma.config.ts`:** Pastikan `tsconfig.json` mencantumkan `"exclude": ["node_modules", "dist", "prisma.config.ts", "prisma"]`.
- **Error import modul lokal tidak ditemukan:** Karena `moduleResolution` memakai `NodeNext`, setiap import file lokal di dalam `src/` wajib menggunakan ekstensi `.js` (contoh: `import { prisma } from '../lib/prisma.js';`).
- **Error koneksi `DATABASE_URL` undefined saat server menyala:** Pastikan `import 'dotenv/config';` berada di baris paling atas `src/index.ts`.
