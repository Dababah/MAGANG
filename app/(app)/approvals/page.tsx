import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { getApprovalQueueScope } from "@/lib/auth/scope";
import { formatJakartaDate } from "@/lib/jakarta-time";
import { ApprovalQueue } from "@/components/approval-queue";
import { PageHeading, BackToDashboard } from "@/components/statement-list";

export const instant = false;

export default async function ApprovalsPage() {
  redirect("/statements?tab=pending");
}
