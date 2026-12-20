import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

// V22 (mandat kecepatan 2026-12-20): log ['query'] dihapus — mode dev
// mencetak SETIAP kueri Prisma ke console → tee → disk; dengan rute
// berpayload jutaan byte + polsa 60 dtk, derau IO ini memperlambat
// jawaban nyata. Kueri tak lagi diomongkan; kerjanya tetap sama.
export const db =
  globalForPrisma.prisma ??
  new PrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db