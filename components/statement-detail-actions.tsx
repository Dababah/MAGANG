"use client";

import { Icon } from "@/components/icon";

export function DetailPrintButton() {
  return (
    <button
      className="ghost-button"
      onClick={() => window.print()}
      type="button">
      <Icon name="print" size={16} />
      Cetak
    </button>
  );
}
