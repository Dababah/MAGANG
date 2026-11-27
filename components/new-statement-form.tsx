"use client";

import Link from "next/link";
import Image from "next/image";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import SignatureCanvas from "react-signature-canvas";
import { useRef } from "react";

type EmployeeSnapshot = {
  namaLengkap: string;
  nipp: string;
  jabatan: string;
  tempatKedudukan: string;
  businessArea: string;
};

type FormVersion = {
  id: number;
  nomorDokumen: string;
  versi: string;
  tanggalTerbit: string;
  teksKetentuan: string;
};

export function NewStatementForm({
  employee,
  formVersion,
  unavailable,
}: {
  employee: EmployeeSnapshot | null;
  formVersion: FormVersion | null;
  unavailable: boolean;
}) {
  const router = useRouter();
  const [alasan, setAlasan] = useState("");
  const [namaLengkap, setNamaLengkap] = useState(employee?.namaLengkap ?? "");
  const [nipp, setNipp] = useState(employee?.nipp ?? "");
  const [jabatan, setJabatan] = useState(employee?.jabatan ?? "");
  const [tempatKedudukan, setTempatKedudukan] = useState(
    employee?.tempatKedudukan ?? "",
  );
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [statementId, setStatementId] = useState<number | null>(null);
  const [statementNoRef, setStatementNoRef] = useState<string | null>(null);
  const sigCanvas = useRef<SignatureCanvas>(null);

  const today = new Date();
  const formattedToday = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(today);
  const dateParts = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).formatToParts(today);
  const statementDate = `${dateParts.find((part) => part.type === "day")?.value} bulan ${dateParts.find((part) => part.type === "month")?.value} tahun ${dateParts.find((part) => part.type === "year")?.value}`;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading || statementId !== null) return;
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/statements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          alasan,
          formVersionId: formVersion?.id,
          namaLengkap,
          nipp,
          jabatan,
          tempatKedudukan,
          tandaTanganBase64: sigCanvas.current?.toDataURL(),
        }),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error ?? "Pengajuan belum dapat dikirim.");

      if (
        typeof result.data?.id !== "number" ||
        typeof result.data?.noRef !== "string"
      ) {
        throw new Error("Nomor referensi pengajuan tidak berhasil dibuat.");
      }

      // Set the statement ID to show success state
      setStatementId(result.data.id);
      setStatementNoRef(result.data.noRef);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Terjadi kesalahan. Silakan coba lagi.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-8">
      <header className="mb-8 flex items-center justify-between">
        <Link className="flex items-center gap-2" href="/">
          <Image
            src="/assets/kai-logo-official.png"
            alt="KAI"
            className="h-10 w-auto"
            width={100}
            height={50}
          />
        </Link>
        <Link
          className="text-sm font-medium text-slate-600 hover:text-orange-600"
          href="/statements">
          Kembali ke pernyataan
        </Link>
      </header>
      <div className="mx-auto max-w-4xl">
        <div className="mb-6">
          <nav className="mb-2 flex gap-2 text-sm text-slate-500">
            <Link href="/" className="hover:text-orange-600">
              Ringkasan
            </Link>
            <span>/</span>
            <Link href="/statements" className="hover:text-orange-600">
              Pernyataan saya
            </Link>
            <span>/</span>
            <strong className="text-slate-900">Pengajuan baru</strong>
          </nav>
          <h1 className="text-3xl font-bold text-slate-900">Buat pernyataan</h1>
          <p className="text-slate-600">
            Periksa data dan ketentuan sebelum mengirim pengajuan.
          </p>
        </div>
        {unavailable || !employee || !formVersion ? (
          <section className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <h2 className="text-xl font-semibold text-slate-900">
              Pengajuan belum dapat dibuat
            </h2>
            <p className="mt-2 text-slate-600">
              Data pekerja, wilayah aktif, atau formulir aktif belum tersedia.
              Hubungi administrator wilayah untuk pemeriksaan data.
            </p>
            <Link
              className="mt-4 inline-block rounded-lg bg-orange-600 px-4 py-2 text-white hover:bg-orange-700"
              href="/statements">
              Kembali ke pernyataan
            </Link>
          </section>
        ) : statementId !== null ? null : (
          <form
            className="space-y-6"
            onSubmit={handleSubmit}>
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <header className="flex items-center justify-between border-b border-slate-100 bg-slate-50 p-6">
                <Image
                  src="/assets/kai-logo-official.png"
                  alt="PT Kereta Api Indonesia (Persero)"
                  width={112}
                  height={48}
                />
                <div className="text-right text-xs text-slate-600">
                  <p className="font-bold text-slate-900">
                    PT KERETA API INDONESIA (PERSERO)
                  </p>
                  <p>SISTEM INFORMASI</p>
                  <p className="font-bold text-slate-900">
                    FORMULIR SURAT PERNYATAAN PEKERJA
                  </p>
                </div>
              </header>

              <div className="grid grid-cols-2 gap-4 border-b border-slate-100 p-6 text-sm">
                <div>
                  <p className="text-slate-500">Nomor</p>
                  <p className="font-medium">{formVersion.nomorDokumen}</p>
                </div>
                <div>
                  <p className="text-slate-500">Tanggal terbit</p>
                  <p className="font-medium">{formVersion.tanggalTerbit}</p>
                </div>
                <div>
                  <p className="text-slate-500">Versi</p>
                  <p className="font-medium">{formVersion.versi}</p>
                </div>
                <div>
                  <p className="text-slate-500">No. Ref</p>
                  <p className="font-medium text-orange-600">
                    Terbit setelah pengajuan
                  </p>
                </div>
              </div>

              <div className="p-6 space-y-6">
                <p className="text-slate-700">Pada hari ini, tanggal {statementDate}.</p>
                <p className="text-slate-700">
                  Dengan ini, saya yang bertandatangan di bawah ini:
                </p>
                <div className="grid gap-4 md:grid-cols-2">
                  {[
                    { label: "Nama Lengkap", value: namaLengkap, setter: setNamaLengkap },
                    { label: "NIPP", value: nipp, setter: setNipp },
                    { label: "Jabatan", value: jabatan, setter: setJabatan },
                    { label: "Tempat Kedudukan", value: tempatKedudukan, setter: setTempatKedudukan },
                  ].map((field) => (
                    <div key={field.label}>
                      <label className="block text-xs font-medium text-slate-500">
                        {field.label}
                      </label>
                      <input
                        className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm focus:border-orange-500 focus:ring-orange-500"
                        value={field.value}
                        onChange={(e) => field.setter(e.target.value)}
                      />
                    </div>
                  ))}
                </div>
                <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-700 border border-slate-100">
                  Menyatakan tidak bersedia dilaksanakan install/uninstall
                  perangkat lunak dan bersedia menanggung segala konsekuensinya
                  baik secara finansial maupun hukum sesuai peraturan
                  perundangan yang berlaku.
                </p>
                <div>
                  <label className="block text-sm font-medium text-slate-700" htmlFor="alasan">
                    Alasan:
                  </label>
                  <textarea
                    id="alasan"
                    className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm focus:border-orange-500 focus:ring-orange-500"
                    maxLength={5000}
                    minLength={10}
                    onChange={(event) => setAlasan(event.target.value)}
                    placeholder="Tuliskan alasan pernyataan Anda..."
                    required
                    rows={5}
                    value={alasan}
                  />
                  <p className="mt-1 text-xs text-slate-500">
                    {alasan.length}/5.000 karakter
                  </p>
                </div>
                <div className="flex items-center justify-between border-t border-slate-100 pt-6">
                  <p className="text-sm text-slate-600">
                    {employee.tempatKedudukan}, {formattedToday}
                  </p>
                  <div className="text-center">
                    <p className="text-sm font-medium text-slate-900">Pekerja</p>
                    <div className="my-2 rounded-lg border border-dashed border-slate-300 bg-white p-1">
                      <SignatureCanvas
                        ref={sigCanvas}
                        canvasProps={{
                          width: 200,
                          height: 80,
                          className: "signature-canvas",
                        }}
                      />
                    </div>
                    <button
                      type="button"
                      className="text-xs text-orange-600 hover:underline"
                      onClick={() => sigCanvas.current?.clear()}>
                      Hapus Tanda Tangan
                    </button>
                    <div className="mt-2 text-sm">
                      <p className="font-bold text-slate-900">{employee.namaLengkap}</p>
                      <p className="text-slate-600">NIPP. {employee.nipp}</p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="bg-slate-50 p-6 border-t border-slate-100">
                <h3 className="text-sm font-bold text-slate-900">
                  Ketentuan Perusahaan dan Peraturan Perundang-undangan:
                </h3>
                <ol className="mt-2 list-decimal space-y-1 pl-4 text-xs text-slate-600">
                  <li>
                    Semua perangkat keras yang digunakan dalam rangka dinas bagi
                    pekerja di PT Kereta Api Indonesia (Persero) merupakan milik
                    Perusahaan dan harus terinstall perangkat lunak yang
                    berlisensi milik Perusahaan.
                  </li>
                  <li>
                    Pekerja <strong>DILARANG</strong> melakukan instalasi
                    perangkat lunak tidak berlisensi atau bajakan pada perangkat
                    keras Perusahaan.
                  </li>
                  <li>
                    Penggunaan perangkat lunak tidak berlisensi atau bajakan
                    dapat membawa virus atau malware yang menimbulkan risiko
                    keamanan.
                  </li>
                  <li>
                    Pelanggaran terhadap penggunaan perangkat lunak tidak
                    berlisensi atau bajakan dapat berakibat sanksi hukum.
                  </li>
                </ol>
              </div>
            </section>

            {error && (
              <p className="rounded-lg bg-red-50 p-4 text-sm text-red-600" role="alert">
                {error}
              </p>
            )}
            <div className="flex justify-end gap-4">
              <Link
                className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
                href="/statements">
                Batal
              </Link>
              <button
                className="rounded-lg bg-orange-600 px-6 py-2 text-sm font-medium text-white hover:bg-orange-700 disabled:opacity-50"
                disabled={loading}
                type="submit">
                {loading ? "Mengirim..." : "Kirim pernyataan"}
              </button>
            </div>
          </form>
        )}

        {statementId && (
          <section className="rounded-2xl border border-green-200 bg-green-50 p-8 text-center shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-2xl text-green-600">
              ✓
            </div>
            <h2 className="mt-4 text-2xl font-bold text-slate-900">
              Pernyataan berhasil dibuat
            </h2>
            <p className="mt-2 text-slate-600">
              Pengajuan telah dikirim untuk persetujuan dengan tanda tangan
              online.
            </p>
            <p className="mt-4 text-sm text-slate-500">
              No. Ref: <strong className="text-slate-900">{statementNoRef}</strong>
            </p>

            <div className="mt-8">
              <button
                className="rounded-lg bg-orange-600 px-6 py-2 text-sm font-medium text-white hover:bg-orange-700"
                onClick={() => {
                  router.push("/statements?success=1");
                  router.refresh();
                }}>
                Lihat pengajuan
              </button>
            </div>
          </section>
        )}
        <footer className="mt-12 text-center text-xs text-slate-400">
          PT Kereta Api Indonesia (Persero) • Portal Pernyataan
        </footer>
      </div>
    </main>
                    <dd>
                      <input
                        value={tempatKedudukan}
                        onChange={(e) => setTempatKedudukan(e.target.value)}
                      />
                    </dd>
                  </div>
                </dl>
                <p className="statement-declaration">
                  menyatakan tidak bersedia dilaksanakan install/uninstall
                  perangkat lunak dan bersedia menanggung segala konsekuensinya
                  baik secara finansial maupun hukum sesuai peraturan
                  perundangan yang berlaku.
                </p>
                <label className="statement-reason" htmlFor="alasan">
                  Alasan:
                  <textarea
                    id="alasan"
                    maxLength={5000}
                    minLength={10}
                    onChange={(event) => setAlasan(event.target.value)}
                    placeholder="Tuliskan alasan pernyataan Anda..."
                    required
                    rows={8}
                    value={alasan}
                  />
                  <small>
                    Minimal 10 karakter · Maksimal 5.000 karakter ·{" "}
                    {alasan.length}/5.000
                  </small>
                </label>
                <p className="statement-closing">
                  Demikian, surat pernyataan ini dibuat.
                </p>
                <p className="statement-place-date">
                  {employee.tempatKedudukan}, {formattedToday}
                </p>
                <div className="statement-signature">
                  <div
                    className="statement-signature-space"
                    aria-hidden="true"
                  />
                  <div className="statement-signature-worker">
                    <strong>Pekerja</strong>
                    <div
                      style={{
                        border: "1px dashed #ccc",
                        marginTop: "8px",
                        marginBottom: "8px",
                        background: "#fff",
                      }}>
                      <SignatureCanvas
                        ref={sigCanvas}
                        canvasProps={{
                          width: 250,
                          height: 100,
                          className: "signature-canvas",
                        }}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => sigCanvas.current?.clear()}
                      style={{
                        fontSize: "12px",
                        color: "#666",
                        textDecoration: "underline",
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        marginBottom: "8px",
                      }}>
                      Hapus Tanda Tangan
                    </button>
                    <div>
                      <strong>{employee.namaLengkap}</strong>
                      <span>NIPP. {employee.nipp}</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="statement-terms">
                <h3>Ketentuan Perusahaan dan Peraturan Perundang-undangan:</h3>
                <ol type="a" className="statement-terms-list">
                  <li>
                    Semua perangkat keras yang digunakan dalam rangka dinas bagi
                    pekerja di PT Kereta Api Indonesia (Persero) merupakan milik
                    Perusahaan dan harus terinstall perangkat lunak yang
                    berlisensi milik Perusahaan.
                  </li>
                  <li>
                    Pekerja <strong>DILARANG</strong> melakukan instalasi
                    perangkat lunak tidak berlisensi atau bajakan pada perangkat
                    keras Perusahaan, instalasi perangkat lunak berlisensi milik
                    Perusahaan dapat menghubungi unit Sistem Informasi di
                    Daop/Divre/Balai Yasa atau unit IT Operation untuk unit
                    kerja kantor pusat.
                  </li>
                  <li>
                    Penggunaan perangkat lunak tidak berlisensi atau bajakan
                    dapat membawa virus atau malware yang menimbulkan risiko
                    keamanan dan memberikan citra negatif bagi Perusahaan.
                  </li>
                  <li>
                    Pelanggaran terhadap penggunaan perangkat lunak tidak
                    berlisensi atau bajakan dapat berakibat sanksi mulai dari
                    denda hingga berisiko tuntutan hukum sesuai dengan peraturan
                    perundang-undangan yang berlaku terkait Hak Cipta.
                  </li>
                </ol>
              </div>
            </section>

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <div className="form-actions statement-document-actions">
              <Link href="/statements">Batal</Link>
              <button
                className="primary-button"
                disabled={loading}
                type="submit">
                {loading ? "Mengirim..." : "Kirim pernyataan"}
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </form>
        )}

        {statementId && (
          <section className="statement-form submission-success">
            <div className="success-message">
              <div className="success-icon">✓</div>
              <h2>Pernyataan berhasil dibuat</h2>
              <p>
                Pengajuan telah dikirim untuk persetujuan dengan tanda tangan
                online. Anda akan menerima notifikasi setelah atasan atau Admin
                TI menyetujui atau menolak.
              </p>
              <p>
                No. Ref: <strong>{statementNoRef}</strong>
              </p>
            </div>

            <div className="form-actions">
              <button
                className="primary-button"
                onClick={() => {
                  router.push("/statements?success=1");
                  router.refresh();
                }}>
                Lihat pengajuan
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </section>
        )}
        <footer className="form-footer">
          PT Kereta Api Indonesia (Persero) <span>•</span> Portal Pernyataan
        </footer>
      </div>
    </main>
  );
}
