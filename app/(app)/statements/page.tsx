import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import {
  getStatementVisibilityScope,
  getApprovalQueueScope,
} from "@/lib/auth/scope";
import { statementStatusSchema } from "@/lib/validators/statement";
import {
  StatementList,
  PageHeading,
  BackToDashboard,
} from "@/components/statement-list";
import { ApprovalQueue } from "@/components/approval-queue";
import { formatJakartaDate } from "@/lib/jakarta-time";
import Link from "next/link";

export const instant = false;

type SearchParams = Promise<{
  search?: string;
  status?: string;
  tab?: string;
}>;

export default async function StatementsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const tab = params.tab ?? (user.role !== "PEKERJA" ? "pending" : "all");
  const search = params.search?.trim() ?? "";
  const parsedStatus = params.status
    ? statementStatusSchema.safeParse(params.status)
    : null;
  const status = parsedStatus?.success ? parsedStatus.data : undefined;

  const [statements, pendingStatements] = await Promise.all([
    prisma.statement.findMany({
      where: {
        AND: [
          getStatementVisibilityScope(user),
          ...(status ? [{ status }] : []),
          ...(search
            ? [
                {
                  OR: [
                    { noRef: { contains: search } },
                    { alasan: { contains: search } },
                    { pekerja: { namaLengkap: { contains: search } } },
                  ],
                },
              ]
            : []),
        ],
      },
      include: {
        pekerja: {
          select: {
            namaLengkap: true,
            nipp: true,
            atasanId: true,
            businessArea: { select: { nama: true } },
          },
        },
      },
      orderBy: { updatedAt: "desc" },
      take: 100,
    }),
    user.role !== "PEKERJA"
      ? prisma.statement.findMany({
          where: getApprovalQueueScope(user),
          select: {
            id: true,
            noRef: true,
            alasan: true,
            status: true,
            updatedAt: true,
            pekerja: {
              select: {
                namaLengkap: true,
                nipp: true,
                businessArea: { select: { nama: true } },
              },
            },
          },
          orderBy: { submittedAt: "asc" },
          take: 100,
        })
      : [],
  ]);

  return (
    <main className="data-page">
      <BackToDashboard />
      <PageHeading
        eyebrow="PENGELOLAAN DOKUMEN"
        title={
          user.role === "PEKERJA" ? "Pernyataan Saya" : "Kelola Pernyataan"
        }
        description="Daftar pengajuan pernyataan dalam cakupan akses Anda."
        action={
          user.role === "PEKERJA" ? (
            <Link className="primary-button" href="/statements/new">
              + Buat pernyataan
            </Link>
          ) : undefined
        }
      />

      {user.role !== "PEKERJA" && (
        <div
          className="tab-bar"
          style={{
            display: "flex",
            gap: "12px",
            marginBottom: "20px",
            borderBottom: "1px solid #e5e7ee",
            paddingBottom: "12px",
          }}>
          <Link
            href="/statements?tab=pending"
            className={`tab-item ${tab === "pending" ? "active" : ""}`}
            style={{
              padding: "8px 16px",
              borderRadius: "6px",
              fontWeight: 600,
              fontSize: "14px",
              textDecoration: "none",
              color: tab === "pending" ? "#fff" : "#17194f",
              background: tab === "pending" ? "#ee701d" : "#f5f6f9",
            }}>
            Menunggu Verifikasi ({pendingStatements.length})
          </Link>
          <Link
            href="/statements?tab=all"
            className={`tab-item ${tab === "all" ? "active" : ""}`}
            style={{
              padding: "8px 16px",
              borderRadius: "6px",
              fontWeight: 600,
              fontSize: "14px",
              textDecoration: "none",
              color: tab === "all" ? "#fff" : "#17194f",
              background: tab === "all" ? "#17194f" : "#f5f6f9",
            }}>
            Semua Pernyataan ({statements.length})
          </Link>
        </div>
      )}

      <section className="page-section">
        {user.role !== "PEKERJA" && tab === "pending" ? (
          <ApprovalQueue
            items={pendingStatements.map((statement) => ({
              id: statement.id,
              noRef: statement.noRef,
              namaLengkap: statement.pekerja.namaLengkap,
              nipp: statement.pekerja.nipp,
              businessArea: statement.pekerja.businessArea.nama,
              alasan: statement.alasan,
              status: statement.status as "DIAJUKAN" | "DISETUJUI_ATASAN",
              tanggal: formatJakartaDate(statement.updatedAt, {
                day: "numeric",
                month: "long",
                year: "numeric",
              }),
            }))}
          />
        ) : (
          <>
            <form className="filter-bar" action="/statements">
              <input type="hidden" name="tab" value={tab} />
              <label className="filter-search">
                <span className="sr-only">Cari nomor atau keterangan</span>
                <input
                  name="search"
                  defaultValue={search}
                  placeholder="Cari nomor atau judul dokumen..."
                />
              </label>
              <select
                name="status"
                defaultValue={status ?? ""}
                aria-label="Filter status">
                <option value="">Semua status</option>
                {statementStatusSchema.options.map((value) => (
                  <option value={value} key={value}>
                    {value.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
              <button type="submit">Cari</button>
              {(search || status) && (
                <Link href={`/statements?tab=${tab}`}>Hapus filter</Link>
              )}
            </form>
            <StatementList
              statements={statements}
              emptyMessage="Belum ada pernyataan yang tercatat."
              actor={{ role: user.role, employeeId: user.employeeId }}
            />
          </>
        )}
      </section>
    </main>
  );
}
