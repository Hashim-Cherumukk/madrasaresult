"use client";

import React, { useState, useEffect } from "react";
import { Search, Edit, Globe, EyeOff, Trash2, Loader2, Menu } from "lucide-react";
import { 
    verifyAdminLogin, 
    getAllStudents, 
    deleteStudent, 
    deleteStudentsBulk, 
    getDashboardStats, 
    getPortalSettings,       // <-- Updated
    updatePortalSettings,    // <-- Updated
    updateStudent 
} from "./actions";
import UploadSection from "./components/UploadSection";
import Sidebar from "./components/Sidebar";

export default function AdminPage() {
    // --- 1. UI & Interaction States ---
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [activeTab, setActiveTab] = useState<'overview' | 'manage' | 'add'>('overview');
    const [searchTerm, setSearchTerm] = useState("");
    const [editingStudent, setEditingStudent] = useState<any>(null);
    const [selectedStudents, setSelectedStudents] = useState<string[]>([]);
    const [selectedClass, setSelectedClass] = useState<string>("All");
    const [isDeleting, setIsDeleting] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

    // --- 2. Auth & Data States ---
    const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [students, setStudents] = useState<any[]>([]);
    const [stats, setStats] = useState({ totalStudents: 0, totalClasses: 0 });
    
    // Portal Settings
    const [isPublished, setIsPublished] = useState(false);
    const [academicYear, setAcademicYear] = useState("");
    const [isSavingYear, setIsSavingYear] = useState(false);

    // --- 3. Persistence & Loading ---
    useEffect(() => {
        const session = localStorage.getItem("admin_auth");
        setIsAuthenticated(session === "true");
    }, []);

    const loadDashboardData = async () => {
        const [statsRes, settingsRes, studentsRes] = await Promise.all([
            getDashboardStats(), 
            getPortalSettings(), // <-- Fetches both Publish status AND Academic Year
            getAllStudents()
        ]);
        
        if (statsRes.success) setStats({ totalStudents: statsRes.totalStudents, totalClasses: statsRes.totalClasses });
        
        if (settingsRes.success) {
            setIsPublished(settingsRes.is_published);
            setAcademicYear(settingsRes.academic_year);
        }
        
        if (studentsRes.success) setStudents(studentsRes.data || []);
    };

    useEffect(() => {
        if (isAuthenticated) loadDashboardData();
    }, [isAuthenticated]);

    // --- 4. Filtering & NATURAL Sorting Logic ---
    const uniqueClasses = ["All", ...Array.from(new Set(students.map(s => s.class_name)))
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))];

    const filteredStudents = students.filter(s => {
        const matchesClass = selectedClass === "All" || s.class_name === selectedClass;
        const matchesSearch = s.student_name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                             s.roll_number.toString().includes(searchTerm);
        return matchesClass && matchesSearch;
    }).sort((a, b) => {
        const classSort = a.class_name.localeCompare(b.class_name, undefined, { numeric: true });
        if (classSort !== 0) return classSort;
        return String(a.roll_number).localeCompare(String(b.roll_number), undefined, { numeric: true });
    });

    // --- 5. Actions ---
    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        const res = await verifyAdminLogin(username, password);
        if (res.success) {
            localStorage.setItem("admin_auth", "true");
            setIsAuthenticated(true);
        } else alert("Invalid credentials");
    };

    const handleLogout = () => {
        if (confirm("Log out of admin panel?")) {
            setIsLoggingOut(true);
            setTimeout(() => {
                localStorage.removeItem("admin_auth");
                setIsAuthenticated(false);
                setIsLoggingOut(false);
            }, 600);
        }
    };

    const handleBulkDelete = async () => {
        if (selectedStudents.length === 0) return;
        setIsDeleting(true);
        const res = await deleteStudentsBulk(selectedStudents);
        if (res.success) {
            setSelectedStudents([]);
            setShowConfirm(false);
            await loadDashboardData();
        } else {
            alert("Error during bulk delete: " + res.message);
        }
        setIsDeleting(false);
    };

    const toggleSelect = (id: string) => {
        setSelectedStudents(prev => prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]);
    };

    const handleEditSave = async (e: React.FormEvent) => {
        e.preventDefault();
        const res = await updateStudent(editingStudent.id, editingStudent);
        if (res.success) { setEditingStudent(null); loadDashboardData(); }
    };

    // --- Rendering Logic ---
    if (isAuthenticated === null) return <div className="min-h-screen bg-gray-50" />;

    if (!isAuthenticated) return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
            <form onSubmit={handleLogin} className="bg-white p-8 rounded-3xl shadow-xl border w-full max-w-sm animate-in fade-in zoom-in duration-500">
                <h1 className="text-2xl font-bold mb-6 text-center text-gray-900">Admin Login</h1>
                <input type="text" placeholder="Username" value={username} onChange={e => setUsername(e.target.value)} className="w-full mb-4 px-4 py-3 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all" required />
                <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} className="w-full mb-6 px-4 py-3 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all" required />
                <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3.5 rounded-xl font-bold transition-all shadow-md">Login</button>
            </form>
        </div>
    );

    return (
        <div className="flex h-screen bg-gray-50 overflow-hidden font-sans">
            <Sidebar 
                activeTab={activeTab} 
                setActiveTab={setActiveTab} 
                handleLogout={handleLogout} 
                isLoggingOut={isLoggingOut}
                isOpen={isSidebarOpen}
                setIsOpen={setIsSidebarOpen}
            />

            <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
                <header className="md:hidden flex items-center justify-between p-4 bg-white border-b sticky top-0 z-30">
                    <button onClick={() => setIsSidebarOpen(true)} className="p-2 hover:bg-gray-100 rounded-lg text-gray-600">
                        <Menu size={24} />
                    </button>
                    <h1 className="font-bold text-gray-900 capitalize">{activeTab}</h1>
                    <div className="w-10" /> 
                </header>

                <div className="flex-1 overflow-y-auto p-4 md:p-10">
                    <div className="max-w-6xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
                        {activeTab === 'overview' && (
                            <div className="space-y-6">
                                <div className="flex justify-between items-center">
                                    <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
                                    <button 
                                        onClick={async () => { 
                                            const newStatus = !isPublished; 
                                            setIsPublished(newStatus); 
                                            await updatePortalSettings(newStatus, academicYear); 
                                        }} 
                                        className={`flex items-center gap-2 px-5 py-2.5 rounded-full font-bold shadow-sm transition-all hover:scale-105 active:scale-95 ${isPublished ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-600'}`}
                                    >
                                        {isPublished ? <><Globe size={18} /> LIVE</> : <><EyeOff size={18} /> HIDDEN</>}
                                    </button>
                                </div>

                                {/* Dynamic Academic Year Editor */}
                                <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 mb-6 flex flex-col md:flex-row md:items-end gap-4">
                                    <div className="flex-1">
                                        <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Current Academic Year</label>
                                        <input 
                                            type="text" 
                                            value={academicYear} 
                                            onChange={(e) => setAcademicYear(e.target.value)} 
                                            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold text-gray-800" 
                                        />
                                    </div>
                                    <button 
                                        onClick={async () => { 
                                            setIsSavingYear(true); 
                                            await updatePortalSettings(isPublished, academicYear); 
                                            setIsSavingYear(false); 
                                            alert("Academic Year Updated Successfully!"); 
                                        }}
                                        className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-bold transition-colors md:w-auto w-full"
                                    >
                                        {isSavingYear ? "Saving..." : "Save Year"}
                                    </button>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                    <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
                                        <p className="text-gray-500 font-bold uppercase text-xs tracking-wider">Total Students</p>
                                        <h3 className="text-4xl font-bold text-gray-900 mt-2">{stats.totalStudents}</h3>
                                    </div>
                                    <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
                                        <p className="text-gray-500 font-bold uppercase text-xs tracking-wider">Total Classes</p>
                                        <h3 className="text-4xl font-bold text-gray-900 mt-2">{stats.totalClasses}</h3>
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === 'manage' && (
                            <div className="space-y-6">
                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                    <h1 className="text-3xl font-bold text-gray-900">Manage Records</h1>
                                    {selectedStudents.length > 0 && (
                                        <div className="flex gap-2 animate-in zoom-in duration-200">
                                            {!showConfirm ? (
                                                <button onClick={() => setShowConfirm(true)} className="flex items-center gap-2 bg-red-50 text-red-600 px-6 py-2.5 rounded-full font-bold hover:bg-red-100 transition-all">
                                                    <Trash2 size={18} /> Delete Selected ({selectedStudents.length})
                                                </button>
                                            ) : (
                                                <div className="flex gap-2">
                                                    <button onClick={handleBulkDelete} disabled={isDeleting} className="flex items-center gap-2 bg-red-600 text-white px-6 py-2.5 rounded-full font-bold shadow-lg hover:bg-red-700 active:scale-95 transition-all">
                                                        {isDeleting ? <Loader2 className="animate-spin" size={18} /> : <Trash2 size={18} />} Confirm Delete?
                                                    </button>
                                                    <button onClick={() => setShowConfirm(false)} className="bg-gray-200 text-gray-700 px-5 py-2.5 rounded-full font-bold hover:bg-gray-300 transition-all">Cancel</button>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>

                                <div className="flex gap-2 overflow-x-auto pb-2 hide-scrollbar">
                                    {uniqueClasses.map(cls => (
                                        <button key={cls} onClick={() => { setSelectedClass(cls); setSelectedStudents([]); setShowConfirm(false); }} className={`px-6 py-2.5 rounded-full text-sm font-bold transition-all border whitespace-nowrap ${selectedClass === cls ? 'bg-blue-600 text-white border-blue-600 shadow-md' : 'bg-white text-gray-600 border-gray-200 hover:border-blue-300'}`}>{cls}</button>
                                    ))}
                                </div>

                                <div className="bg-white rounded-3xl shadow-sm border border-gray-200 overflow-hidden">
                                    <div className="p-4 bg-gray-50 border-b flex items-center gap-4">
                                        <Search className="text-gray-400" size={20} />
                                        <input type="text" placeholder="Search name or roll number..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="bg-transparent outline-none w-full font-medium" />
                                    </div>
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left text-sm whitespace-nowrap">
                                            <thead className="bg-gray-50/50 border-b">
                                                <tr>
                                                    <th className="p-4 w-10">
                                                        <input type="checkbox" className="w-4 h-4 rounded accent-blue-600 cursor-pointer" onChange={(e) => setSelectedStudents(e.target.checked ? filteredStudents.map(s => s.id) : [])} checked={selectedStudents.length === filteredStudents.length && filteredStudents.length > 0} />
                                                    </th>
                                                    <th className="p-4 text-xs font-bold uppercase text-gray-500">Class</th>
                                                    <th className="p-4 text-xs font-bold uppercase text-gray-500">Roll No</th>
                                                    <th className="p-4 text-xs font-bold uppercase text-gray-500">Name</th>
                                                    <th className="p-4 text-right text-xs font-bold uppercase text-gray-500">Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-100">
                                                {filteredStudents.length === 0 ? (
                                                    <tr><td colSpan={5} className="p-12 text-center text-gray-400 italic">No records found.</td></tr>
                                                ) : (
                                                    filteredStudents.map(s => (
                                                        <tr key={s.id} className={`transition-colors ${selectedStudents.includes(s.id) ? 'bg-blue-50/50' : 'hover:bg-gray-50/50'}`}>
                                                            <td className="p-4"><input type="checkbox" checked={selectedStudents.includes(s.id)} onChange={() => toggleSelect(s.id)} className="w-4 h-4 rounded accent-blue-600 cursor-pointer" /></td>
                                                            <td className="p-4 font-bold text-gray-900">{s.class_name}</td>
                                                            <td className="p-4 text-gray-600">{s.roll_number}</td>
                                                            <td className="p-4 font-semibold text-gray-900">{s.student_name}</td>
                                                            <td className="p-4 text-right space-x-1">
                                                                <button onClick={() => setEditingStudent(s)} className="p-2.5 text-gray-400 hover:text-blue-600 hover:bg-white rounded-xl transition-all"><Edit size={18} /></button>
                                                                <button onClick={async () => { if (confirm("Delete record?")) { await deleteStudent(s.id); loadDashboardData(); } }} className="p-2.5 text-gray-400 hover:text-red-600 hover:bg-white rounded-xl transition-all"><Trash2 size={18} /></button>
                                                            </td>
                                                        </tr>
                                                    ))
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === 'add' && <UploadSection existingClasses={uniqueClasses.filter(c => c !== "All")} onDataUpdated={loadDashboardData} />}
                    </div>
                </div>
            </main>

            {/* EDIT MODAL */}
            {editingStudent && (
                <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl p-8 w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-200">
                        <h2 className="text-xl font-bold mb-6">Edit Student Record</h2>
                        <form onSubmit={handleEditSave} className="space-y-4">
                            <div><label className="text-xs font-bold text-gray-400 uppercase">Full Name</label><input type="text" value={editingStudent.student_name} onChange={e => setEditingStudent({ ...editingStudent, student_name: e.target.value })} className="w-full mt-1 p-3.5 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" required /></div>
                            <div className="grid grid-cols-2 gap-4">
                                <div><label className="text-xs font-bold text-gray-400 uppercase">Class</label><input type="text" value={editingStudent.class_name} onChange={e => setEditingStudent({ ...editingStudent, class_name: e.target.value })} className="w-full mt-1 p-3.5 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" required /></div>
                                <div><label className="text-xs font-bold text-gray-400 uppercase">Roll No</label><input type="text" value={editingStudent.roll_number} onChange={e => setEditingStudent({ ...editingStudent, roll_number: e.target.value })} className="w-full mt-1 p-3.5 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" required /></div>
                            </div>
                            <div className="flex gap-3 mt-8">
                                <button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3.5 rounded-xl font-bold shadow-md transition-all">Save</button>
                                <button type="button" onClick={() => setEditingStudent(null)} className="flex-1 bg-gray-100 text-gray-700 py-3.5 rounded-xl font-bold hover:bg-gray-200 transition-all">Cancel</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}