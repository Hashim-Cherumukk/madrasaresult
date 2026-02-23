"use client";

import React, { useState, useEffect } from "react";
import { Search, GraduationCap, Printer, Share2, AlertCircle, ArrowLeft, Clock } from "lucide-react";
import { getAvailableClasses, getStudentResult, getPortalSettings } from "./actions";

// Helper to calculate individual subject grades
const calculateGrade = (mark: any) => {
    const num = parseFloat(String(mark));
    if (isNaN(num)) return '-';
    if (num >= 90) return 'A+';
    if (num >= 80) return 'A';
    if (num >= 70) return 'B+';
    if (num >= 60) return 'B';
    if (num >= 50) return 'C+';
    if (num >= 40) return 'C';
    if (num >= 33) return 'D+';
    return 'Failed';
};

export default function Home() {
    // --- State ---
    const [isPublished, setIsPublished] = useState(false);
    const [academicYear, setAcademicYear] = useState("");
    const [isLoadingInitial, setIsLoadingInitial] = useState(true);

    const [studentName, setStudentName] = useState("");
    const [selectedClass, setSelectedClass] = useState("");
    const [rollNumber, setRollNumber] = useState("");

    const [availableClasses, setAvailableClasses] = useState<string[]>([]);
    const [isSearching, setIsSearching] = useState(false);

    const [error, setError] = useState("");
    const [result, setResult] = useState<any>(null);

    // --- On Load: Fetch Settings & Classes ---
    useEffect(() => {
        async function initializePortal() {
            const settingsRes = await getPortalSettings();
            setIsPublished(settingsRes.is_published);
            setAcademicYear(settingsRes.academic_year);

            if (settingsRes.is_published) {
                const classRes = await getAvailableClasses();
                if (classRes.success && classRes.classes.length > 0) {
                    const sortedClasses = classRes.classes.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
                    setAvailableClasses(sortedClasses);
                    setSelectedClass(sortedClasses[0]);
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
        else setError(res.message || "Result not found. Please check your details.");

        setIsSearching(false);
    };

    const handleWhatsAppShare = () => {
        const text = `Result for ${result.student_name} (${result.class_name})\nCheck your result on the portal.`;
        window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
    };

    if (isLoadingInitial) {
        return <div className="min-h-screen bg-gray-50 flex items-center justify-center"><div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div></div>;
    }

    // --- LOCKED STATE ---
    if (!isPublished) {
        return (
            <main className="min-h-screen flex items-center justify-center bg-gray-50 p-4 font-sans">
                <div className="w-full max-w-md bg-white rounded-lg shadow-md p-8 border border-gray-200 text-center">
                    <Clock className="w-10 h-10 text-yellow-600 mx-auto mb-4" />
                    <h1 className="text-xl font-bold text-gray-900 mb-2">Results Pending</h1>
                    <p className="text-gray-600 text-sm">The administration is currently processing the results. Please check back later.</p>
                </div>
            </main>
        );
    }

    // --- RESULT CARD STATE ---
    if (result) {
        let statusValue: string | null = null;
        let totalValue: string | null = result.total_marks || null;
        let gradeValue: string | null = result.grade || null;
        let percentageValue: string | null = null;
        
        let filteredSubjects: Record<string, any> = {};
        let calculatedTotal = 0;
        let subjectCount = 0;

        if (result.subjects) {
            for (const [key, value] of Object.entries(result.subjects)) {
                const lowerKey = key.toLowerCase().trim();
                if (lowerKey === 'status' || lowerKey === 'result') {
                    statusValue = String(value).trim();
                } else if (lowerKey === 'total' || lowerKey === 'total marks') {
                    totalValue = String(value).trim();
                } else if (lowerKey === 'grade' || lowerKey === 'overall grade') {
                    gradeValue = String(value).trim();
                } else if (lowerKey === 'percentage' || lowerKey === '%') {
                    percentageValue = String(value).trim();
                } else {
                    filteredSubjects[key] = value;
                    const num = parseFloat(String(value));
                    if (!isNaN(num)) {
                        calculatedTotal += num;
                        subjectCount++;
                    }
                }
            }
        }

        const finalTotal = totalValue || (subjectCount > 0 ? calculatedTotal : '-');
        const finalPercentage = percentageValue || (subjectCount > 0 ? ((calculatedTotal / (subjectCount * 100)) * 100).toFixed(1) + '%' : '-');
        
        if (!statusValue) {
            statusValue = (subjectCount > 0 && (calculatedTotal / (subjectCount * 100)) >= 0.33) ? "PASS" : "FAIL";
        }
        
        const isPass = statusValue?.toLowerCase() === 'pass';

        return (
            <main className="min-h-screen bg-gray-100 p-4 md:py-10 flex justify-center items-start font-sans">
                <div className="w-full max-w-2xl bg-white rounded-lg shadow-lg overflow-hidden border border-gray-200">
                    
                    {/* Blue Header Section */}
                    <div className="bg-blue-700 p-6 text-white text-center relative print:bg-white print:text-black print:border-b">
                        <button onClick={() => setResult(null)} className="absolute left-4 top-6 text-white/80 hover:text-white print:hidden">
                            <ArrowLeft size={22} />
                        </button>
                        <h2 className="text-2xl font-bold tracking-wide uppercase mb-1">Madrasa Result</h2>
                        <p className="text-blue-200 font-medium text-sm print:text-gray-600">Academic Year {academicYear}</p>
                    </div>

                    <div className="p-6 md:p-8">
                        {/* Student Info */}
                        <div className="mb-6 pb-4 border-b border-gray-200">
                            <h3 className="text-xl font-bold text-gray-900 capitalize mb-2">{result.student_name}</h3>
                            <div className="flex flex-col sm:flex-row sm:gap-8 text-sm text-gray-700">
                                <p>Class: <span className="font-semibold text-gray-900">{result.class_name}</span></p>
                                <p>Roll No: <span className="font-semibold text-gray-900">{result.roll_number}</span></p>
                            </div>
                        </div>

                        {/* Marks Table */}
                        <div className="mb-6">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="border-b-2 border-gray-300">
                                        <th className="py-2 pr-4 text-sm font-semibold text-gray-600 uppercase tracking-wider w-1/2">Subject</th>
                                        <th className="py-2 px-4 text-sm font-semibold text-gray-600 uppercase tracking-wider text-center w-1/4">Marks</th>
                                        <th className="py-2 px-4 text-sm font-semibold text-gray-600 uppercase tracking-wider text-center w-1/4">Grade</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {Object.entries(filteredSubjects).map(([subject, marks]) => (
                                        <tr key={subject} className="border-b border-gray-100 hover:bg-gray-50">
                                            <td className="py-3 pr-4 text-gray-800 capitalize">{subject}</td>
                                            <td className="py-3 px-4 text-center text-gray-900">{String(marks)}</td>
                                            <td className="py-3 px-4 text-center text-gray-900">
                                                <span className="inline-block w-8 text-left">{calculateGrade(marks)}</span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Left-Aligned Summary Box */}
                        <div className="pt-2 border-t-2 border-gray-300">
                            <div className="w-full sm:w-1/2 md:w-2/5 space-y-2 text-sm mt-3">
                                <div className="flex justify-between items-center">
                                    <span className="font-semibold text-gray-600">Total Marks</span>
                                    <span className="font-bold text-gray-900">{finalTotal}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="font-semibold text-gray-600">Percentage</span>
                                    <span className="font-bold text-gray-900">{finalPercentage}</span>
                                </div>
                                {gradeValue && (
                                    <div className="flex justify-between items-center">
                                        <span className="font-semibold text-gray-600">Overall Grade</span>
                                        <span className="font-bold text-gray-900">{gradeValue}</span>
                                    </div>
                                )}
                                <div className="flex justify-between items-center pt-2 mt-2 border-t border-gray-200">
                                    <span className="font-bold text-gray-900">Result Status</span>
                                    <span className={`font-bold uppercase ${isPass ? 'text-green-600' : 'text-red-600'}`}>
                                        {statusValue}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="bg-gray-50 p-4 flex gap-3 print:hidden border-t border-gray-200">
                        <button onClick={() => window.print()} className="flex-1 flex items-center justify-center gap-2 bg-white border border-gray-300 hover:bg-gray-100 text-gray-800 font-semibold py-2.5 rounded-md transition-colors">
                            <Printer size={18} /> Print
                        </button>
                        <button onClick={handleWhatsAppShare} className="flex-1 flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white font-semibold py-2.5 rounded-md transition-colors">
                            <Share2 size={18} /> Share
                        </button>
                    </div>
                </div>
            </main>
        );
    }

    // --- SEARCH FORM STATE ---
    return (
        <main className="min-h-screen flex items-center justify-center bg-gray-100 p-4 font-sans">
            <div className="w-full max-w-md bg-white rounded-lg shadow-md p-8 border border-gray-200">
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center bg-blue-50 p-3 rounded-full mb-4">
                        <GraduationCap className="w-8 h-8 text-blue-700" />
                    </div>
                    <h1 className="text-2xl font-bold text-gray-900 mb-1">Result Portal</h1>
                    <p className="text-sm text-gray-500">Academic Year {academicYear}</p>
                </div>

                {error && (
                    <div className="mb-6 p-3 bg-red-50 border border-red-200 rounded-md flex items-start gap-2 text-red-700 text-sm">
                        <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                        <p>{error}</p>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">Student Name</label>
                        <input type="text" value={studentName} onChange={(e) => setStudentName(e.target.value)} className="w-full px-4 py-2.5 border border-gray-300 rounded-md focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors" required />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Class</label>
                            <select value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)} disabled={availableClasses.length === 0} className="w-full px-4 py-2.5 border border-gray-300 rounded-md focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white transition-colors disabled:opacity-50" required>
                                {availableClasses.length === 0 ? <option>No classes</option> : availableClasses.map((cls) => <option key={cls} value={cls}>{cls}</option>)}
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Roll No.</label>
                            <input type="text" value={rollNumber} onChange={(e) => setRollNumber(e.target.value)} className="w-full px-4 py-2.5 border border-gray-300 rounded-md focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors" required />
                        </div>
                    </div>

                    <button type="submit" disabled={isSearching || availableClasses.length === 0} className="w-full bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 text-white font-semibold py-3 rounded-md transition-colors flex items-center justify-center gap-2 mt-2">
                        <Search size={18} /> 
                        {isSearching ? "Searching..." : "View Result"}
                    </button>
                </form>
            </div>
        </main>
    );
}