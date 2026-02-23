"use client";

import React, { useState, useEffect } from "react";
import { Search, GraduationCap, Printer, Share2, AlertCircle, ArrowLeft, Clock } from "lucide-react";
import { getAvailableClasses, getStudentResult, getPortalStatus } from "./actions";

export default function Home() {
    // --- State ---
    const [isPublished, setIsPublished] = useState(false);
    const [isLoadingInitial, setIsLoadingInitial] = useState(true);

    const [studentName, setStudentName] = useState("");
    const [selectedClass, setSelectedClass] = useState("");
    const [rollNumber, setRollNumber] = useState("");

    const [availableClasses, setAvailableClasses] = useState<string[]>([]);
    const [isSearching, setIsSearching] = useState(false);

    const [error, setError] = useState("");
    const [result, setResult] = useState<any>(null);

    // --- On Load: Check Status & Fetch Classes ---
    useEffect(() => {
        async function initializePortal() {
            const statusRes = await getPortalStatus();
            setIsPublished(statusRes.is_published);

            if (statusRes.is_published) {
                const classRes = await getAvailableClasses();
                if (classRes.success && classRes.classes.length > 0) {
                    setAvailableClasses(classRes.classes);
                    setSelectedClass(classRes.classes[0]);
                }
            }
            setIsLoadingInitial(false);
        }
        initializePortal();
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSearching(true); setError(""); setResult(null);

        const res = await getStudentResult(selectedClass, rollNumber, studentName);
        if (res.success) setResult(res.data);
        else setError(res.message || "Result not found.");

        setIsSearching(false);
    };

    const handleWhatsAppShare = () => {
        const text = `Result for ${result.student_name} (${result.class_name})\nTotal Marks: ${result.total_marks}\nGrade: ${result.grade}`;
        window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
    };

    if (isLoadingInitial) {
        return <div className="min-h-screen bg-gray-50 flex items-center justify-center"><p className="text-gray-500 font-medium animate-pulse">Loading Madrasa Portal...</p></div>;
    }

    // --- LOCKED STATE (If Admin unpublished) ---
    if (!isPublished) {
        return (
            <main className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
                <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-10 border border-gray-100 text-center">
                    <div className="bg-yellow-50 p-4 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-6">
                        <Clock className="w-10 h-10 text-yellow-600" />
                    </div>
                    <h1 className="text-2xl font-bold text-gray-900 mb-3">Results Not Published Yet</h1>
                    <p className="text-gray-500">The administration is currently processing the results. Please check back later.</p>
                </div>
            </main>
        );
    }

    // --- RESULT CARD STATE ---
    if (result) {
        return (
            <main className="min-h-screen bg-gray-50 p-4 md:py-10 flex justify-center items-start">
                <div className="w-full max-w-lg bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
                    <div className="bg-blue-600 p-6 text-white text-center relative print:bg-white print:text-black print:border-b">
                        <button onClick={() => setResult(null)} className="absolute left-4 top-6 text-white/80 hover:text-white print:hidden">
                            <ArrowLeft size={24} />
                        </button>
                        <h2 className="text-2xl font-bold mb-1">Madrasa Result</h2>
                        <p className="text-blue-100 print:text-gray-600 text-sm">Academic Year 2025-2026</p>
                    </div>

                    <div className="p-6 border-b border-gray-100 bg-gray-50/50">
                        <h3 className="text-xl font-bold text-gray-900">{result.student_name}</h3>
                        <div className="flex justify-between mt-2 text-sm text-gray-600 font-medium">
                            <p>Class: <span className="text-gray-900">{result.class_name}</span></p>
                            <p>Roll No: <span className="text-gray-900">{result.roll_number}</span></p>
                        </div>
                    </div>

                    <div className="p-6">
                        {/* Premium Marks Table */}
                        <div className="p-0 border-b border-gray-100 mb-6">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-gray-50/80 border-b-2 border-gray-200">
                                        <th className="py-4 px-6 text-xs font-bold text-gray-500 uppercase tracking-wider">Subject</th>
                                        <th className="py-4 px-6 text-xs font-bold text-gray-500 uppercase tracking-wider text-right">Marks</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {result.subjects && Object.entries(result.subjects).map(([subject, marks], idx) => (
                                        <tr key={subject} className={`transition-colors hover:bg-blue-50/50 ${idx % 2 === 0 ? "bg-white" : "bg-gray-50/30"}`}>
                                            <td className="py-4 px-6 text-gray-800 font-semibold capitalize">{subject}</td>
                                            <td className="py-4 px-6 text-gray-900 text-right font-bold">
                                                <span className="bg-gray-100 text-gray-800 py-1 px-3 rounded-lg border border-gray-200">
                                                    {String(marks)}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="flex justify-between items-center p-4 bg-blue-50 rounded-xl border border-blue-100">
                            <div>
                                <p className="text-sm text-blue-600 font-semibold uppercase">Total Marks</p>
                                <p className="text-2xl font-bold text-blue-900">{result.total_marks || '-'}</p>
                            </div>
                            <div className="text-right">
                                <p className="text-sm text-blue-600 font-semibold uppercase">Grade</p>
                                <p className="text-2xl font-bold text-blue-900">{result.grade || '-'}</p>
                            </div>
                        </div>
                    </div>

                    <div className="p-6 bg-gray-50 flex gap-3 print:hidden border-t border-gray-100">
                        <button onClick={() => window.print()} className="flex-1 flex items-center justify-center gap-2 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 font-semibold py-3 px-4 rounded-xl transition-colors">
                            <Printer size={18} /> Print
                        </button>
                        <button onClick={handleWhatsAppShare} className="flex-1 flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600 text-white font-semibold py-3 px-4 rounded-xl transition-colors">
                            <Share2 size={18} /> Share
                        </button>
                    </div>
                </div>
            </main>
        );
    }

    // --- SEARCH FORM STATE ---
    return (
        <main className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
            <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8 border border-gray-100">
                <div className="text-center mb-8 flex flex-col items-center">
                    <div className="bg-blue-50 p-3 rounded-full mb-4">
                        <GraduationCap className="w-8 h-8 text-blue-600" />
                    </div>
                    <h1 className="text-2xl font-bold text-gray-900 mb-2">Madrasa Results Portal</h1>
                    <p className="text-sm text-gray-500">Enter your details to view your result</p>
                </div>

                {error && (
                    <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-xl flex items-start gap-3 text-red-700 text-sm font-medium">
                        <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                        <p>{error}</p>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Student Name</label>
                        <input type="text" value={studentName} onChange={(e) => setStudentName(e.target.value)} placeholder="Enter your name" className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" required />
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Select Class</label>
                        <select value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)} disabled={availableClasses.length === 0} className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-white disabled:bg-gray-100" required>
                            {availableClasses.length === 0 ? <option>No classes available</option> : availableClasses.map((cls) => <option key={cls} value={cls}>{cls}</option>)}
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Roll Number</label>
                        <input type="text" value={rollNumber} onChange={(e) => setRollNumber(e.target.value)} placeholder="e.g. 15" className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" required />
                    </div>

                    <button type="submit" disabled={isSearching || availableClasses.length === 0} className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-3.5 px-4 rounded-xl mt-2">
                        <Search size={20} /> {isSearching ? "Searching..." : "Search Result"}
                    </button>
                </form>
            </div>
        </main>
    );
}