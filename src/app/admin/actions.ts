"use server";

import { supabase } from "@/lib/supabase";

// 1. Secure Login
export async function verifyAdminLogin(username: string, password: string) {
    if (username === process.env.ADMIN_USERNAME && password === process.env.ADMIN_PASSWORD) {
        return { success: true };
    }
    return { success: false, message: "Invalid username or password." };
}

// 2. Dashboard Overview Stats
export async function getDashboardStats() {
    const { data: students, error } = await supabase.from("madrasa_results").select("class_name");
    
    if (error || !students) return { success: false, totalStudents: 0, totalClasses: 0 };

    const uniqueClasses = new Set(students.map(s => s.class_name)).size;
    return { 
        success: true, 
        totalStudents: students.length, 
        totalClasses: uniqueClasses 
    };
}

// 3. Global Publish Toggle
export async function getPublishStatus() {
    const { data, error } = await supabase.from("portal_settings").select("is_published").eq("id", 1).single();
    if (error) return { success: false, is_published: false };
    return { success: true, is_published: data.is_published };
}

export async function togglePublishStatus(newStatus: boolean) {
    const { error } = await supabase.from("portal_settings").update({ is_published: newStatus }).eq("id", 1);
    if (error) return { success: false, message: error.message };
    return { success: true };
}

// 4. Manage Records (Get, Add, Update, Delete, Upload)
export async function getAllStudents() {
    const { data, error } = await supabase
        .from("madrasa_results")
        .select("*")
        .order("class_name", { ascending: true })
        .order("roll_number", { ascending: true });

    if (error) return { success: false, message: error.message };
    return { success: true, data };
}

export async function addSingleStudent(studentData: any) {
    const { error } = await supabase.from("madrasa_results").insert([studentData]);
    if (error) return { success: false, message: error.message };
    return { success: true };
}

export async function updateStudent(id: string, updatedData: any) {
    const { error } = await supabase.from("madrasa_results").update(updatedData).eq("id", id);
    if (error) return { success: false, message: error.message };
    return { success: true };
}

export async function deleteStudent(id: string) {
    const { error } = await supabase.from("madrasa_results").delete().eq("id", id);
    if (error) return { success: false, message: error.message };
    return { success: true };
}

export async function uploadCsvData(studentsData: any[]) {
    try {
        const { error } = await supabase
            .from("madrasa_results")
            .upsert(studentsData, { onConflict: 'class_name,roll_number' });

        if (error) return { success: false, message: error.message };
        return { success: true };
    } catch (err: any) {
        return { success: false, message: "A server error occurred during upload." };
    }
}