"use client";

import React, { useState, useCallback } from "react";
import { UploadCloud, Loader2 } from "lucide-react";
import Papa, { ParseResult } from "papaparse";
import { uploadCsvData, addSingleStudent } from "../actions";

interface UploadSectionProps {
    existingClasses: string[];
    onDataUpdated: () => void;
}

export default function UploadSection({ existingClasses, onDataUpdated }: UploadSectionProps) {
    // --- Target Class State ---
    const [selectedClass, setSelectedClass] = useState("");
    const [newClassName, setNewClassName] = useState("");

    // --- Upload State ---
    const [isDragging, setIsDragging] = useState(false);
    const [uploadStatus, setUploadStatus] = useState({ type: 'idle', message: '' });
    const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
    const [parsedCsvData, setParsedCsvData] = useState<any[]>([]);
    const [isMapping, setIsMapping] = useState(false);
    const [mappings, setMappings] = useState({ roll: '', name: '' });

    // --- Manual Entry State ---
    const [manualEntry, setManualEntry] = useState({ roll_number: '', student_name: '', total_marks: '', grade: '' });
    const [manualSubjects, setManualSubjects] = useState([{ name: '', marks: '' }]);

    const finalClassName = selectedClass === "new" ? newClassName : selectedClass;

    // --- CSV Handlers ---
    const handleFileUpload = (file: File) => {
        if (!finalClassName) return alert("Please select or create a class first!");
        
        setUploadStatus({ type: 'loading', message: 'Reading file...' });
        Papa.parse(file, {
            header: true, skipEmptyLines: true,
            complete: (results: ParseResult<any>) => {
                const headers = Object.keys(results.data[0] || {});
                setCsvHeaders(headers);
                setParsedCsvData(results.data);
                setMappings({ 
                    roll: (headers.find(h => h.toLowerCase().includes('roll') || h.toLowerCase().includes('no')) || '') as string, 
                    name: (headers.find(h => h.toLowerCase().includes('name') || h.toLowerCase().includes('student')) || '') as string 
                });
                setIsMapping(true);
                setUploadStatus({ type: 'idle', message: '' });
            }
        });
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
                class_name: finalClassName.trim(), // Inject the selected class here!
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

    // --- Manual Handlers ---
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
        <div className="bg-white rounded-2xl shadow-sm border p-6 max-w-4xl mx-auto">
            {/* Global Class Selector for this tab */}
            <div className="mb-8 p-5 bg-blue-50 border border-blue-100 rounded-xl">
                <h2 className="text-lg font-bold text-blue-900 mb-3">1. Select Target Class</h2>
                <div className="flex gap-4 items-center">
                    <select 
                        value={selectedClass} 
                        onChange={(e) => setSelectedClass(e.target.value)}
                        className="p-3 rounded-lg border flex-1 outline-none"
                    >
                        <option value="">-- Choose a Class --</option>
                        {existingClasses.map(c => <option key={c} value={c}>{c}</option>)}
                        <option value="new">+ Create New Class</option>
                    </select>
                    {selectedClass === "new" && (
                        <input 
                            type="text" 
                            placeholder="Enter new class name..." 
                            value={newClassName} 
                            onChange={(e) => setNewClassName(e.target.value)}
                            className="p-3 rounded-lg border flex-1 outline-none" 
                            required
                        />
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Column 1: CSV Upload */}
                <div>
                    <h2 className="text-lg font-bold mb-4 text-gray-800">2a. Bulk Upload (CSV)</h2>
                    <div className={`relative ${!finalClassName && 'opacity-50 pointer-events-none'}`}>
                        {!isMapping ? (
                            <div 
                                className={`border-2 border-dashed h-40 rounded-xl flex flex-col items-center justify-center cursor-pointer transition-colors ${isDragging ? 'border-blue-500 bg-blue-50' : 'hover:bg-gray-50'}`}
                                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                                onDragLeave={() => setIsDragging(false)}
                                onDrop={handleDrop}
                                onClick={() => document.getElementById('fileUpload')?.click()}
                            >
                                <input id="fileUpload" type="file" accept=".csv" className="hidden" onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])} />
                                <UploadCloud className="text-gray-400 mb-2" size={32} />
                                <p className="text-sm font-medium text-gray-600">Click or Drag CSV here</p>
                            </div>
                        ) : (
                            <div className="bg-gray-50 border rounded-xl p-4">
                                <h3 className="font-bold text-gray-800 mb-3 text-sm">Map Columns</h3>
                                <div className="space-y-3 mb-4">
                                    {['Roll', 'Name'].map((field) => (
                                        <div key={field}>
                                            <label className="block text-xs font-bold text-gray-600 mb-1">{field} Column</label>
                                            <select value={mappings[field.toLowerCase() as keyof typeof mappings]} onChange={(e) => setMappings({ ...mappings, [field.toLowerCase()]: e.target.value })} className="w-full p-2 rounded-lg border outline-none text-sm">
                                                <option value="">Select...</option>
                                                {csvHeaders.map(h => <option key={h} value={h}>{h}</option>)}
                                            </select>
                                        </div>
                                    ))}
                                </div>
                                <div className="flex gap-2 text-sm">
                                    <button onClick={confirmAndUpload} className="flex-1 bg-blue-600 text-white py-2 rounded-lg font-bold hover:bg-blue-700">Upload</button>
                                    <button onClick={() => setIsMapping(false)} className="flex-1 bg-white border text-gray-600 py-2 rounded-lg hover:bg-gray-50">Cancel</button>
                                </div>
                            </div>
                        )}
                    </div>
                    {uploadStatus.message && (
                        <div className={`mt-3 p-3 rounded-lg text-sm flex items-center gap-2 ${uploadStatus.type === 'error' ? 'bg-red-50 text-red-700' : uploadStatus.type === 'loading' ? 'bg-blue-50 text-blue-700' : 'bg-green-50 text-green-700'}`}>
                            {uploadStatus.type === 'loading' && <Loader2 className="animate-spin" size={16}/>}
                            {uploadStatus.message}
                        </div>
                    )}
                </div>

                {/* Column 2: Manual Add */}
                <div className={`border-l pl-8 ${!finalClassName && 'opacity-50 pointer-events-none'}`}>
                    <h2 className="text-lg font-bold mb-4 text-gray-800">2b. Manual Entry</h2>
                    <form onSubmit={handleManualSubmit} className="space-y-3">
                        <input type="text" placeholder="Name" required value={manualEntry.student_name} onChange={e => setManualEntry({ ...manualEntry, student_name: e.target.value })} className="w-full p-2 border rounded-lg text-sm outline-none" />
                        <div className="grid grid-cols-2 gap-3">
                            <input type="text" placeholder="Roll No" required value={manualEntry.roll_number} onChange={e => setManualEntry({ ...manualEntry, roll_number: e.target.value })} className="w-full p-2 border rounded-lg text-sm outline-none" />
                            <input type="text" placeholder="Total Marks" value={manualEntry.total_marks} onChange={e => setManualEntry({ ...manualEntry, total_marks: e.target.value })} className="w-full p-2 border rounded-lg text-sm outline-none" />
                        </div>
                        <div className="p-3 bg-gray-50 rounded-xl border mt-2">
                            <label className="text-xs font-bold text-gray-500 block mb-2">Dynamic Subjects</label>
                            {manualSubjects.map((sub, idx) => (
                                <div key={idx} className="flex gap-2 mb-2">
                                    <input type="text" placeholder="Subject" value={sub.name} onChange={e => { const newSubs = [...manualSubjects]; newSubs[idx].name = e.target.value; setManualSubjects(newSubs); }} className="flex-1 p-2 border rounded-lg text-sm outline-none" />
                                    <input type="text" placeholder="Marks" value={sub.marks} onChange={e => { const newSubs = [...manualSubjects]; newSubs[idx].marks = e.target.value; setManualSubjects(newSubs); }} className="w-20 p-2 border rounded-lg text-sm outline-none" />
                                </div>
                            ))}
                            <button type="button" onClick={() => setManualSubjects([...manualSubjects, { name: '', marks: '' }])} className="text-xs text-blue-600 font-bold">+ Add Subject</button>
                        </div>
                        <button type="submit" className="w-full bg-gray-900 text-white font-bold py-2 rounded-xl hover:bg-black text-sm">Save Student</button>
                    </form>
                </div>
            </div>
        </div>
    );
}