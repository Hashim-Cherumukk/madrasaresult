"use server";

import { supabase } from "@/lib/supabase";

// 1. Secure Login
export async function verifyAdminLogin(username: string, password: string) {
    if (username === process.env.ADMIN_USERNAME && password === process.env.ADMIN_PASSWORD) {
        return { success: true };
    }
    return { success: false, message: "Invalid username or password." };
}

// 2. Dashboard Stats (Optimized)
export async function getDashboardStats() {
    const { count, error } = await supabase
        .from("madrasa_results")
        .select('*', { count: 'exact', head: true });

    const { data: classes } = await supabase.from("madrasa_results").select("class_name");
    const uniqueClasses = new Set(classes?.map(s => s.class_name)).size;

    if (error) return { success: false, totalStudents: 0, totalClasses: 0 };
    return { success: true, totalStudents: count || 0, totalClasses: uniqueClasses };
}

// 3. Global Settings (Publish Status & Dynamic Academic Year)
export async function getPortalSettings() {
    const { data, error } = await supabase
        .from("portal_settings")
        .select("is_published, academic_year")
        .eq("id", 1)
        .single();
        
    if (error) return { success: false, is_published: false, academic_year: "2024-2025" };
    return { success: true, is_published: data.is_published, academic_year: data.academic_year || "2024-2025" };
}

export async function updatePortalSettings(newStatus: boolean, newYear: string) {
    const { error } = await supabase
        .from("portal_settings")
        .update({ is_published: newStatus, academic_year: newYear })
        .eq("id", 1);
        
    return { success: !error, message: error?.message };
}

// 4. Manage Records
export async function getAllStudents() {
    const { data, error } = await supabase
        .from("madrasa_results")
        .select("*")
        .order("class_name", { ascending: true });

    if (error) return { success: false, message: error.message };
    return { success: true, data };
}

export async function addSingleStudent(studentData: any) {
    const { error } = await supabase.from("madrasa_results").insert([studentData]);
    return { success: !error, message: error?.message };
}

export async function deleteStudent(id: string) {
    const { error } = await supabase.from("madrasa_results").delete().eq("id", id);
    return { success: !error, message: error?.message };
}

// Efficient Bulk Delete
export async function deleteStudentsBulk(ids: string[]) {
    const { error } = await supabase.from("madrasa_results").delete().in("id", ids);
    return { success: !error, message: error?.message };
}

export async function updateStudent(id: string, updatedData: any) {
    const { id: _, ...dataToUpdate } = updatedData; 
    const { error } = await supabase.from("madrasa_results").update(dataToUpdate).eq("id", id);
    return { success: !error, message: error?.message };
}

export async function uploadCsvData(studentsData: any[]) {
    try {
        const { error } = await supabase
            .from("madrasa_results")
            .upsert(studentsData, { onConflict: 'class_name,roll_number' });
        return { success: !error, message: error?.message };
    } catch (err) {
        return { success: false, message: "Server error during upload." };
    }
}

// 5. Public Portal Actions (Used by students to check results)
export async function getAvailableClasses() {
    const { data, error } = await supabase
        .from("madrasa_results")
        .select("class_name");

    if (error) return { success: false, classes: [] };
    
    // Sort classes naturally (1, 2, ..., 9, 10)
    const uniqueClasses = Array.from(new Set(data.map(s => s.class_name)))
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
        
    return { success: true, classes: uniqueClasses };
}

export async function getStudentResult(className: string, rollNumber: string, studentName: string) {
    const { data, error } = await supabase
        .from("madrasa_results")
        .select("*")
        .ilike("student_name", `%${studentName}%`) // Case-insensitive, partial match allowed
        .eq("class_name", className)
        .eq("roll_number", rollNumber)
        .single();

    if (error || !data) return { success: false, message: "Result not found. Please check your details." };
    return { success: true, data };
}