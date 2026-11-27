"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { Icon } from "@/components/icon";

type PortalShellProps = {
  children: ReactNode;
  employee: { namaLengkap: string; nipp: string; businessArea: string };
  role: string;
  pendingCount: number;
};

const navigation = [
  { href: "/", label: "Ringkasan", icon: "grid" },
  { href: "/statements", label: "Pernyataan Saya", icon: "file" },
  { href: "/approvals", label: "Persetujuan", icon: "check" },
  { href: "/archive", label: "Daftar Arsip", icon: "archive" },
];

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function FigmaPortalShell({
  children,
  employee,
  role,
  pendingCount,
}: PortalShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const items = [
    { href: "/", label: "Ringkasan", icon: "grid" },
    ...(role === "PEKERJA"
      ? [{ href: "/statements", label: "Pernyataan Saya", icon: "file" }]
      : [{ href: "/statements", label: "Kelola Pernyataan", icon: "file" }]),
    { href: "/archive", label: "Daftar Arsip", icon: "archive" },
    ...(role === "SUPER_ADMIN"
      ? [
          { href: "/admin/employees", label: "Data Pegawai", icon: "file" },
          { href: "/admin/audit", label: "Audit Aktivitas", icon: "archive" },
        ]
      : []),
  ];
  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="portal-shell">
      {mobileOpen && (
        <button
          className="sidebar-scrim"
          onClick={() => setMobileOpen(false)}
          aria-label="Tutup navigasi"
        />
      )}
      <aside className={`sidebar ${mobileOpen ? "is-open" : ""}`}>
        <Link className="brand brand-light" href="/">
          <Image
            src="/assets/kai-logo-official.png"
            alt="PT Kereta Api Indonesia"
            width={120}
            height={60}
            priority
          />
          <span>
            <strong>PORTAL</strong> PERNYATAAN
          </span>
        </Link>
        <nav aria-label="Menu utama">
          <span className="nav-label">MENU UTAMA</span>
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={pathname === item.href ? "active" : ""}>
              <Icon name={item.icon} />
              <span>{item.label}</span>
              {role !== "PEKERJA" && item.href === "/statements" && pendingCount > 0 && (
                <b>{pendingCount}</b>
              )}
            </Link>
          ))}
        </nav>
        <div className="sidebar-user">
          <div className="avatar">{initials(employee.namaLengkap)}</div>
          <div>
            <strong>{employee.namaLengkap}</strong>
            <span>
              {role.replaceAll("_", " ")} · NIPP {employee.nipp}
            </span>
          </div>
          <button onClick={logout} title="Keluar" aria-label="Keluar">
            <Icon name="logout" size={18} />
          </button>
        </div>
      </aside>
      <div className="portal-main">
        <header className="topbar">
          <button
            className="mobile-menu"
            onClick={() => setMobileOpen(true)}
            aria-label="Buka navigasi">
            <Icon name="menu" />
          </button>
          <form className="topbar-search" action="/statements">
            <Icon name="search" size={18} />
            <input
              name="search"
              placeholder="Cari nomor pernyataan..."
              aria-label="Cari nomor pernyataan"
            />
          </form>
          <div className="topbar-right">
            <div className="location">
              <span>AREA KERJA</span>
              <strong>{employee.businessArea}</strong>
            </div>
            {role !== "PEKERJA" && (
              <Link
                className="notification"
                href="/approvals"
                aria-label={`Kotak persetujuan, ${pendingCount} menunggu`}>
                <Icon name="bell" size={20} />
                {pendingCount > 0 && <i />}
              </Link>
            )}
            <div className="top-avatar">{initials(employee.namaLengkap)}</div>
          </div>
        </header>
        <main className="page-content">
          {children}
          <footer className="portal-footer">
            <span>© PT Kereta Api Indonesia (Persero)</span>
            <span>Portal Pernyataan · Internal Use Only</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
