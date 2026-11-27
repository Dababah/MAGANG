import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { getStatementActionPermissions } from "@/lib/auth/statement-permissions";
import { formatJakartaDate } from "@/lib/jakarta-time";
import { BackToDashboard, PageHeading } from "@/components/statement-list";
import { StatementActions } from "@/components/statement-actions";
import { AttachmentManager } from "@/components/attachment-manager";
import { Icon } from "@/components/icon";

export const instant = false;

const statusLabels: Record<string, string> = {
  DRAFT: "Draf",
  DIAJUKAN: "Menunggu persetujuan atasan",
  DISETUJUI_ATASAN: "Menunggu verifikasi TI",
  DISETUJUI_TI: "Disetujui TI",
  SELESAI: "Selesai",
  DITOLAK: "Ditolak",
};

const statusTones: Record<string, string> = {
  DRAFT: "red",
  DIAJUKAN: "amber",
  DISETUJUI_ATASAN: "blue",
  DISETUJUI_TI: "blue",
  SELESAI: "green",
  DITOLAK: "red",
};

export default async function StatementDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id: rawId } = await params;
  const statementId = Number(rawId);
  if (!Number.isSafeInteger(statementId) || statementId < 1) notFound();

  const statement = await prisma.statement.findUnique({
    where: { id: statementId },
    include: {
      pekerja: {
        select: {
          namaLengkap: true,
          nipp: true,
          jabatan: true,
          atasanId: true,
          businessArea: { select: { nama: true } },
        },
      },
      formVersion: {
        select: { nomorDokumen: true, versi: true, tanggalTerbit: true },
      },
      approvals: {
        include: { approver: { select: { namaLengkap: true, nipp: true } } },
        orderBy: { tahap: "asc" },
      },
    },
  });

  if (!statement) notFound();

  const permissions = getStatementActionPermissions(
    { role: user.role, employeeId: user.employeeId },
    {
      pekerjaId: statement.pekerjaId,
      atasanId: statement.pekerja.atasanId,
      status: statement.status,
      noRef: statement.noRef,
    },
  );

  if (!permissions.canView) redirect("/statements");

  const label = statement.noRef ?? `Draf #${statement.id}`;

  return (
    <main className="data-page">
      <BackToDashboard />
      <PageHeading
        eyebrow="DETAIL DOKUMEN"
        title={label}
        description={`${statement.pekerja.namaLengkap} · ${statement.pekerja.businessArea.nama}`}
        action={
          <StatementActions
            statementId={statement.id}
            label={label}
            permissions={permissions}
            context="detail"
          />
        }
      />

      <section className="detail-grid">
        <article className="detail-panel">
          <h2>Informasi pernyataan</h2>
          <dl className="detail-list">
            <div>
              <dt>Status</dt>
              <dd>
                <span
                  className={`status ${statusTones[statement.status] ?? "amber"}`}>
                  <i />
                  {statusLabels[statement.status] ?? statement.status}
                </span>
              </dd>
            </div>
            <div>
              <dt>No. Ref</dt>
              <dd>{statement.noRef ?? "Terbit setelah pengajuan"}</dd>
            </div>
            <div>
              <dt>Tanggal</dt>
              <dd>
                {formatJakartaDate(statement.tanggal, {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </dd>
            </div>
            <div>
              <dt>Diajukan</dt>
              <dd>
                {statement.submittedAt
                  ? formatJakartaDate(statement.submittedAt, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })
                  : "Belum diajukan"}
              </dd>
            </div>
            <div>
              <dt>Formulir</dt>
              <dd>
                {statement.formVersion.nomorDokumen} · v
                {statement.formVersion.versi}
              </dd>
            </div>
          </dl>

          <h2>Data pekerja</h2>
          <dl className="detail-list">
            <div>
              <dt>Nama lengkap</dt>
              <dd>{statement.namaLengkap}</dd>
            </div>
            <div>
              <dt>NIPP</dt>
              <dd>{statement.nipp}</dd>
            </div>
            <div>
              <dt>Jabatan</dt>
              <dd>{statement.jabatan}</dd>
            </div>
            <div>
              <dt>Tempat kedudukan</dt>
              <dd>{statement.tempatKedudukan}</dd>
            </div>
            <div>
              <dt>Business area</dt>
              <dd>{statement.businessArea}</dd>
            </div>
          </dl>

          <h2>Alasan pernyataan</h2>
          <p className="detail-reason">{statement.alasan}</p>
        </article>

        <aside className="detail-panel">
          <h2>Riwayat persetujuan</h2>
          {statement.approvals.length ? (
            <ol className="detail-timeline">
              {statement.approvals.map((approval) => (
                <li key={approval.id}>
                  <span
                    className={`detail-timeline-dot ${
                      approval.keputusan === "SETUJU"
                        ? "is-approved"
                        : "is-rejected"
                    }`}
                  />
                  <div>
                    <strong>
                      {approval.keputusan === "SETUJU"
                        ? "Disetujui"
                        : "Ditolak"}{" "}
                      · Tahap {approval.tahap}
                    </strong>
                    <span>
                      {approval.approver.namaLengkap} ·{" "}
                      {formatJakartaDate(approval.waktu, {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </span>
                    {approval.catatan && <p>{approval.catatan}</p>}
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="detail-empty">Menunggu persetujuan atasan...</p>
          )}

          <h2>Lampiran pendukung</h2>
          <AttachmentManager statementId={statement.id} readOnly />

          <div className="detail-actions">
            {permissions.canEdit && (
              <Link
                className="primary-button"
                href={`/statements/${statement.id}/edit`}>
                Ubah pernyataan
              </Link>
            )}
            {permissions.canDownload && (
              <>
                <a
                  className="ghost-button"
                  href={`/api/statements/${statement.id}/pdf`}>
                  <Icon name="download" size={16} />
                  Unduh PDF
                </a>
                <button
                  className="ghost-button"
                  onClick={() => window.print()}
                  type="button">
                  <Icon name="print" size={16} />
                  Cetak
                </button>
              </>
            )}
          </div>
        </aside>
      </section>
    </main>
  );
}
