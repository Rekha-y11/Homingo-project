import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

type RouteContext = {
    params: Promise<{ id: string }>;
};

export async function POST(
    request: Request,
    { params }: RouteContext
) {
    try {
        const { id } = await params;

        const supabase = await createClient();

        // 1. Authenticate user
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

        // 2. Find approval
        const { data: approval, error } = await supabase
            .from("approvals")
            .select("id, tasks_id, action, status")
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

        // 3. Verify task belongs to logged-in user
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

        // 4. Check approval status
        if (approval.status !== "pending") {
            return NextResponse.json(
                {
                    error: `This approval is already ${approval.status}.`,
                },
                { status: 409 }
            );
        }

        // 5. Update approval status
        const { data: updatedApproval, error: updateError } =
            await supabase
                .from("approvals")
                .update({
                    status: "approved",
                })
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

        // 6. Return success
        return NextResponse.json({
            success: true,
            message: "Action approved successfully.",
            approval: updatedApproval,
        });

    } catch (error) {
        console.error("Approve approval error:", error);

        return NextResponse.json(
            { error: "Internal server error." },
            { status: 500 }
        );
    }
}