"use server";

import { supabase } from "@/lib/supabase";

// 1. Fetch unique classes for the dropdown
export async function getAvailableClasses() {
    try {
        const { data, error } = await supabase
            .from("madrasa_results")
            .select("class_name");

        if (error || !data) {
            console.error("Database Error fetching classes:", error?.message);
            return { success: false, classes: [] };
        }

        // Filter out duplicates so we only get a clean list of unique classes
        const uniqueClasses = Array.from(new Set(data.map((item) => item.class_name))).sort();
        return { success: true, classes: uniqueClasses };
    } catch (err) {
        console.error("Server Action Error:", err);
        return { success: false, classes: [] };
    }
}

// 2. Fetch the specific student's result
export async function getStudentResult(className: string, rollNumber: string, studentName: string) {
    try {
        const { data, error } = await supabase
            .from("madrasa_results")
            .select("*")
            .eq("class_name", className)
            .eq("roll_number", rollNumber.trim())
            .ilike("student_name", `%${studentName.trim()}%`)
            .single();

        if (error || !data) {
            return { 
                success: false, 
                message: "Result not found. Please check your details." 
            };
        }

        return { success: true, data };
    } catch (err) {
        return { success: false, message: "A server error occurred." };
    }
}

// 3. Check if the portal is currently published by the Admin
export async function getPortalStatus() {
    try {
        const { data, error } = await supabase
            .from("portal_settings")
            .select("is_published")
            .eq("id", 1)
            .single();

        if (error || !data) return { is_published: false };
        return { is_published: data.is_published };
    } catch (err) {
        return { is_published: false };
    }
}