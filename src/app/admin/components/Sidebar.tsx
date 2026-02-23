"use client";

import React from "react";
import { LogOut, LayoutDashboard, Users, FilePlus, Loader2, X } from "lucide-react";

interface SidebarProps {
    activeTab: string;
    setActiveTab: (tab: any) => void;
    handleLogout: () => void;
    isLoggingOut: boolean;
    isOpen: boolean;
    setIsOpen: (open: boolean) => void;
}

export default function Sidebar({ activeTab, setActiveTab, handleLogout, isLoggingOut, isOpen, setIsOpen }: SidebarProps) {
    const navItems = [
        { id: 'overview', label: 'Overview', icon: LayoutDashboard },
        { id: 'manage', label: 'Manage Students', icon: Users },
        { id: 'add', label: 'Add / Upload', icon: FilePlus },
    ];

    return (
        <>
            {/* Mobile Overlay */}
            {isOpen && (
                <div className="fixed inset-0 bg-black/40 z-40 md:hidden backdrop-blur-sm" onClick={() => setIsOpen(false)} />
            )}

            <aside className={`
                fixed top-0 left-0 bottom-0 z-50 w-72 bg-white border-r border-gray-100
                flex flex-col transition-transform duration-300 ease-in-out
                ${isOpen ? "translate-x-0" : "-translate-x-full"}
                md:translate-x-0 md:static md:h-screen
            `}>
                {/* Header */}
                <div className="p-6 mb-2 flex justify-between items-center">
                    <h2 className="text-xl font-bold text-gray-900 tracking-tight">Portal Admin</h2>
                    <button onClick={() => setIsOpen(false)} className="md:hidden p-2 hover:bg-gray-100 rounded-full">
                        <X size={20} className="text-gray-500" />
                    </button>
                </div>

                {/* Navigation Links */}
                <nav className="flex-1 px-4 space-y-1">
                    {navItems.map((item) => (
                        <button
                            key={item.id}
                            onClick={() => { setActiveTab(item.id); setIsOpen(false); }}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-semibold transition-all duration-200 ${
                                activeTab === item.id 
                                ? 'bg-blue-50 text-blue-600' 
                                : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
                            }`}
                        >
                            <item.icon size={20} strokeWidth={activeTab === item.id ? 2.5 : 2} />
                            {item.label}
                        </button>
                    ))}
                </nav>

                {/* Fixed Bottom Logout Section */}
                <div className="p-4 mt-auto border-t border-gray-100">
                    <button 
                        onClick={handleLogout} 
                        disabled={isLoggingOut}
                        className="w-full flex items-center gap-3 px-4 py-3.5 text-red-500 hover:bg-red-50 rounded-xl font-bold transition-all group active:scale-[0.98]"
                    >
                        {isLoggingOut ? (
                            <Loader2 className="animate-spin" size={20} />
                        ) : (
                            <LogOut size={20} className="group-hover:-translate-x-1 transition-transform" />
                        )}
                        <span>{isLoggingOut ? "Logging out..." : "Logout"}</span>
                    </button>
                </div>
            </aside>
        </>
    );
}