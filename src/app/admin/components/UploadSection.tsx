"use client";

import React, { useState, useCallback } from "react";
import { UploadCloud, Loader2 } from "lucide-react";
import Papa, { ParseResult } from "papaparse";
import * as XLSX from 'xlsx';
import { uploadCsvData, addSingleStudent } from "../actions";

interface UploadSectionProps {
    existingClasses: string[];
    onDataUpdated: () => void;
}

export default function UploadSection({ existingClasses, onDataUpdated }: UploadSectionProps) {
    const [selectedClass, setSelectedClass] = useState("");
    const [newClassName, setNewClassName] = useState("");

    const [isDragging, setIsDragging] = useState(false);
    const [uploadStatus, setUploadStatus] = useState({ type: 'idle', message: '' });
    const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
    const [parsedCsvData, setParsedCsvData] = useState<any[]>([]);
    const [isMapping, setIsMapping] = useState(false);
    const [mappings, setMappings] = useState({ roll: '', name: '' });

    const [manualEntry, setManualEntry] = useState({ roll_number: '', student_name: '', total_marks: '', grade: '' });
    const [manualSubjects, setManualSubjects] = useState([{ name: '', marks: '' }]);

    const finalClassName = selectedClass === "new" ? newClassName : selectedClass;

    // --- SUPERCHARGED FILE UPLOAD (CSV + XLSX) ---
    const handleFileUpload = (file: File) => {
        if (!finalClassName) return alert("Please select or create a class first!");
        
        setUploadStatus({ type: 'loading', message: 'Reading file...' });
        const fileExt = file.name.split('.').pop()?.toLowerCase();

        if (fileExt === 'csv') {
            // Read CSV
            Papa.parse(file, {
                header: true, skipEmptyLines: true,
                complete: (results: ParseResult<any>) => processExtractedData(results.data)
            });
        } else if (fileExt === 'xlsx' || fileExt === 'xls') {
            // Read Excel
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const data = new Uint8Array(e.target?.result as ArrayBuffer);
                    const workbook = XLSX.read(data, { type: 'array' });
                    const sheetName = workbook.SheetNames[0]; // Get first sheet
                    const worksheet = workbook.Sheets[sheetName];
                    const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: "" }); // Convert to JSON
                    processExtractedData(jsonData);
                } catch (err) {
                    setUploadStatus({ type: 'error', message: 'Failed to read Excel file. Make sure it is not corrupted.' });
                }
            };
            reader.readAsArrayBuffer(file);
        } else {
            setUploadStatus({ type: 'error', message: 'Please upload a .csv or .xlsx file.' });
        }
    };

    const processExtractedData = (data: any[]) => {
        if (!data || data.length === 0) {
            setUploadStatus({ type: 'error', message: 'The file appears to be empty.' });
            return;
        }
        
        const headers = Object.keys(data[0] || {});
        setCsvHeaders(headers);
        setParsedCsvData(data);
        setMappings({ 
            roll: (headers.find(h => h.toLowerCase().includes('roll') || h.toLowerCase().includes('no')) || '') as string, 
            name: (headers.find(h => h.toLowerCase().includes('name') || h.toLowerCase().includes('student')) || '') as string 
        });
        setIsMapping(true);
        setUploadStatus({ type: 'idle', message: '' });
    };

    const confirmAndUpload = async () => {
        if (!mappings.roll || !mappings.name) return alert('Select Roll and Name columns!');
        setUploadStatus({ type: 'loading', message: 'Uploading to ' + finalClassName + '...' });
        setIsMapping(false);

        const formattedData = parsedCsvData.map((row: Record<string, any>) => {
            const dynamicData = { ...row };
            delete dynamicData[mappings.roll]; 
            delete dynamicData[mappings.name];
            
            return {
                class_name: finalClassName.trim(),
                roll_number: String(row[mappings.roll] || '').trim(),
                student_name: String(row[mappings.name] || '').trim(),
                subjects: dynamicData 
            };
        }).filter(row => row.roll_number && row.student_name);

        const res = await uploadCsvData(formattedData);
        if (res.success) {
            setUploadStatus({ type: 'success', message: `Uploaded ${formattedData.length} records to ${finalClassName}!` });
            onDataUpdated();
        } else setUploadStatus({ type: 'error', message: res.message || 'Upload failed.' });
    };

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault(); setIsDragging(false);
        if (e.dataTransfer.files?.[0]) handleFileUpload(e.dataTransfer.files[0]);
    }, [finalClassName]);

    const handleManualSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!finalClassName) return alert("Please select a class first!");
        
        setUploadStatus({ type: 'loading', message: 'Saving...' });
        const subjectsObj: any = {};
        manualSubjects.forEach(sub => { if (sub.name) subjectsObj[sub.name] = sub.marks; });

        const newStudent = { ...manualEntry, class_name: finalClassName, subjects: subjectsObj };
        const res = await addSingleStudent(newStudent);
        
        if (res.success) {
            setUploadStatus({ type: 'success', message: 'Student added successfully!' });
            setManualEntry({ roll_number: '', student_name: '', total_marks: '', grade: '' });
            setManualSubjects([{ name: '', marks: '' }]);
            onDataUpdated();
        } else setUploadStatus({ type: 'error', message: res.message || 'Error adding student.' });
    };

    return (
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8 max-w-4xl mx-auto">
            {/* Target Class Selector */}
            <div className="mb-10 p-6 bg-blue-50/50 border border-blue-100 rounded-2xl">
                <h2 className="text-sm font-bold text-blue-900 mb-3 uppercase tracking-wider">1. Select Target Class</h2>
                <div className="flex flex-col md:flex-row gap-4 items-center">
                    <select value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)} className="p-3.5 rounded-xl border border-blue-200 bg-white flex-1 w-full outline-none focus:ring-2 focus:ring-blue-500 font-semibold text-gray-700">
                        <option value="">-- Choose a Class --</option>
                        {existingClasses.map(c => <option key={c} value={c}>{c}</option>)}
                        <option value="new">+ Create New Class</option>
                    </select>
                    {selectedClass === "new" && (
                        <input type="text" placeholder="Enter new class name..." value={newClassName} onChange={(e) => setNewClassName(e.target.value)} className="p-3.5 rounded-xl border border-blue-200 bg-white flex-1 w-full outline-none focus:ring-2 focus:ring-blue-500 font-semibold" required />
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                {/* Column 1: File Upload */}
                <div>
                    <h2 className="text-sm font-bold text-gray-500 mb-4 uppercase tracking-wider">2a. Bulk Upload (Excel/CSV)</h2>
                    <div className={`relative ${!finalClassName && 'opacity-50 pointer-events-none'}`}>
                        {!isMapping ? (
                            <div 
                                className={`border-2 border-dashed h-48 rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all ${isDragging ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:bg-gray-50 hover:border-gray-400'}`}
                                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }} onDragLeave={() => setIsDragging(false)} onDrop={handleDrop} onClick={() => document.getElementById('fileUpload')?.click()}
                            >
                                <input id="fileUpload" type="file" accept=".csv, .xlsx, .xls" className="hidden" onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])} />
                                <UploadCloud className="text-gray-400 mb-3" size={36} />
                                <p className="text-sm font-bold text-gray-700">Click or Drag File Here</p>
                                <p className="text-xs text-gray-500 mt-1 font-medium">Supports .xlsx and .csv</p>
                            </div>
                        ) : (
                            <div className="bg-gray-50 border border-gray-200 rounded-2xl p-5 animate-in fade-in duration-300">
                                <h3 className="font-bold text-gray-800 mb-4 text-sm">Map Columns</h3>
                                <div className="space-y-4 mb-6">
                                    {['Roll', 'Name'].map((field) => (
                                        <div key={field}>
                                            <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase">{field} Column</label>
                                            <select value={mappings[field.toLowerCase() as keyof typeof mappings]} onChange={(e) => setMappings({ ...mappings, [field.toLowerCase()]: e.target.value })} className="w-full p-3 rounded-xl border border-gray-300 outline-none text-sm font-semibold focus:ring-2 focus:ring-blue-500 bg-white">
                                                <option value="">Select...</option>
                                                {csvHeaders.map(h => <option key={h} value={h}>{h}</option>)}
                                            </select>
                                        </div>
                                    ))}
                                </div>
                                <div className="flex gap-3 text-sm">
                                    <button onClick={confirmAndUpload} className="flex-1 bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 shadow-sm transition-all active:scale-95">Upload Data</button>
                                    <button onClick={() => setIsMapping(false)} className="flex-1 bg-white border border-gray-300 text-gray-700 py-3 rounded-xl font-bold hover:bg-gray-50 transition-all">Cancel</button>
                                </div>
                            </div>
                        )}
                    </div>
                    {uploadStatus.message && (
                        <div className={`mt-4 p-4 rounded-xl text-sm font-bold flex items-center gap-2 ${uploadStatus.type === 'error' ? 'bg-red-50 text-red-700 border border-red-100' : uploadStatus.type === 'loading' ? 'bg-blue-50 text-blue-700 border border-blue-100' : 'bg-green-50 text-green-700 border border-green-100'}`}>
                            {uploadStatus.type === 'loading' && <Loader2 className="animate-spin" size={16}/>}
                            {uploadStatus.message}
                        </div>
                    )}
                </div>

                {/* Column 2: Manual Add */}
                <div className={`md:border-l md:pl-10 ${!finalClassName && 'opacity-50 pointer-events-none'}`}>
                    <h2 className="text-sm font-bold text-gray-500 mb-4 uppercase tracking-wider">2b. Manual Entry</h2>
                    <form onSubmit={handleManualSubmit} className="space-y-4">
                        <input type="text" placeholder="Full Name" required value={manualEntry.student_name} onChange={e => setManualEntry({ ...manualEntry, student_name: e.target.value })} className="w-full p-3 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500 font-medium" />
                        <div className="grid grid-cols-2 gap-3">
                            <input type="text" placeholder="Roll No" required value={manualEntry.roll_number} onChange={e => setManualEntry({ ...manualEntry, roll_number: e.target.value })} className="w-full p-3 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500 font-medium" />
                            <input type="text" placeholder="Total Marks" value={manualEntry.total_marks} onChange={e => setManualEntry({ ...manualEntry, total_marks: e.target.value })} className="w-full p-3 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500 font-medium" />
                        </div>
                        <div className="p-4 bg-gray-50/50 rounded-2xl border border-gray-200 mt-2">
                            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-3">Dynamic Subjects</label>
                            {manualSubjects.map((sub, idx) => (
                                <div key={idx} className="flex gap-2 mb-2">
                                    <input type="text" placeholder="Subject" value={sub.name} onChange={e => { const newSubs = [...manualSubjects]; newSubs[idx].name = e.target.value; setManualSubjects(newSubs); }} className="flex-1 p-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500 font-medium bg-white" />
                                    <input type="text" placeholder="Marks" value={sub.marks} onChange={e => { const newSubs = [...manualSubjects]; newSubs[idx].marks = e.target.value; setManualSubjects(newSubs); }} className="w-24 p-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500 font-medium bg-white" />
                                </div>
                            ))}
                            <button type="button" onClick={() => setManualSubjects([...manualSubjects, { name: '', marks: '' }])} className="text-xs text-blue-600 font-bold mt-2 hover:underline">+ Add Subject</button>
                        </div>
                        <button type="submit" className="w-full bg-gray-900 text-white font-bold py-3.5 rounded-xl hover:bg-black transition-all shadow-md active:scale-95 text-sm">Save Student</button>
                    </form>
                </div>
            </div>
        </div>
    );
}