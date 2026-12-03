import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import DashboardShell from "@/components/dashboard/dashboard-shell";

export default async function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const supabase = await createClient();

    const { data, error } = await supabase.auth.getClaims();

    if (error || !data?.claims?.sub) {
        redirect("/login");
    }

    const email =
        typeof data.claims.email === "string" ? data.claims.email : "";

    return (
        <DashboardShell email={email}>
            {children}
        </DashboardShell>
    );
}