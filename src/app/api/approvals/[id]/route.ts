import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

type RouteContext = {
    params: Promise<{ id: string }>;
};

// GET: Fetch a single approval
export async function GET(
    request: Request,
    { params }: RouteContext
) {
    try {
        const { id } = await params;

        const supabase = await createClient();

        // 1. Verify logged-in user
        const {
            data: { user },
            error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
            return NextResponse.json(
                { error: "Unauthorized. Please login first." },
                { status: 401 }
            );
        }

        // 2. Fetch approval
        const { data: approval, error } = await supabase
            .from("approvals")
            .select("*")
            .eq("id", id)
            .maybeSingle();

        if (error) {
            return NextResponse.json(
                { error: error.message },
                { status: 500 }
            );
        }

        if (!approval) {
            return NextResponse.json(
                { error: "Approval not found." },
                { status: 404 }
            );
        }

        // 3. Verify task ownership
        const { data: task, error: taskError } = await supabase
            .from("tasks")
            .select("id")
            .eq("id", approval.tasks_id)
            .eq("user_id", user.id)
            .maybeSingle();

        if (taskError) {
            return NextResponse.json(
                { error: taskError.message },
                { status: 500 }
            );
        }

        if (!task) {
            return NextResponse.json(
                { error: "Approval not found." },
                { status: 404 }
            );
        }

        // 4. Return approval
        return NextResponse.json({
            success: true,
            approval,
        });

    } catch (error) {
        console.error("GET approval error:", error);

        return NextResponse.json(
            { error: "Internal server error." },
            { status: 500 }
        );
    }
}

// PATCH: Reject a pending approval
export async function PATCH(
    request: Request,
    { params }: RouteContext
) {
    try {
        const { id } = await params;

        const supabase = await createClient();

        const {
            data: { user },
            error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
            return NextResponse.json(
                { error: "Unauthorized." },
                { status: 401 }
            );
        }

        // Find approval
        const { data: approval, error } = await supabase
            .from("approvals")
            .select("id, tasks_id, status")
            .eq("id", id)
            .maybeSingle();

        if (error) {
            return NextResponse.json(
                { error: error.message },
                { status: 500 }
            );
        }

        if (!approval) {
            return NextResponse.json(
                { error: "Approval not found." },
                { status: 404 }
            );
        }

        // Verify ownership
        const { data: task } = await supabase
            .from("tasks")
            .select("id")
            .eq("id", approval.tasks_id)
            .eq("user_id", user.id)
            .maybeSingle();

        if (!task) {
            return NextResponse.json(
                { error: "Approval not found." },
                { status: 404 }
            );
        }

        if (approval.status !== "pending") {
            return NextResponse.json(
                { error: "This approval has already been reviewed." },
                { status: 409 }
            );
        }

        // Update status
        const { data: updatedApproval, error: updateError } =
            await supabase
                .from("approvals")
                .update({ status: "rejected" })
                .eq("id", id)
                .eq("status", "pending")
                .select()
                .maybeSingle();

        if (updateError) {
            return NextResponse.json(
                { error: updateError.message },
                { status: 500 }
            );
        }

        if (!updatedApproval) {
            return NextResponse.json(
                { error: "Approval was already processed." },
                { status: 409 }
            );
        }

        return NextResponse.json({
            success: true,
            message: "Approval rejected successfully.",
            approval: updatedApproval,
        });

    } catch (error) {
        console.error("PATCH approval error:", error);

        return NextResponse.json(
            { error: "Internal server error." },
            { status: 500 }
        );
    }
}