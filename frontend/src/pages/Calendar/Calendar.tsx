import React, { useState, useMemo } from "react";
import CalendarComponent from "react-calendar";
import "react-calendar/dist/Calendar.css";
import { 
    eachDayOfInterval, 
    format, 
    isSameDay, 
    parseISO, 
    startOfWeek, 
    endOfWeek, 
    subMonths, 
    addMonths,
    subWeeks,
    addWeeks
} from "date-fns";
import { 
    Calendar as CalendarIcon, 
    Plus, 
    Trash2, 
    X, 
    CheckCircle2, 
    ListTodo, 
    Target, 
    ChevronLeft, 
    ChevronRight,
    Grid,
    Clock,
    AlignLeft,
    CalendarDays
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

type ViewMode = "month" | "week" | "agenda";

const toISODay = (d: Date) => format(d, "yyyy-MM-dd");
const monthKeyFor = (d: Date) => format(d, "yyyy-MM");

const buildWeekDays = (referenceDate: Date): Date[] => {
    const start = startOfWeek(referenceDate, { weekStartsOn: 0 });
    const end = endOfWeek(referenceDate, { weekStartsOn: 0 });
    return eachDayOfInterval({ start, end });
};

const Calendar: React.FC = () => {
    // Current visible date focus & view mode
    const [visibleDate, setVisibleDate] = useState<Date>(new Date());
    const [viewMode, setViewMode] = useState<ViewMode>("month");

    // Dynamic state: Per-date points & Month-level goals
    const [dayPoints, setDayPoints] = useState<Record<string, string[]>>({
        [toISODay(new Date())]: ["Review weekly goals", "Team sync at 2 PM"],
    });
    const [monthPoints, setMonthPoints] = useState<Record<string, string[]>>({
        [monthKeyFor(new Date())]: ["Complete Q3 Project Roadmap", "Organize workspace"],
    });

    // Modal & Editor state
    const [activeDateIso, setActiveDateIso] = useState<string | null>(null);
    const [newPointText, setNewPointText] = useState("");
    const [newMonthPointText, setNewMonthPointText] = useState("");

    const weekDays = useMemo(() => buildWeekDays(visibleDate), [visibleDate]);

    // Navigation handlers
    const handlePrev = () => {
        if (viewMode === "month" || viewMode === "agenda") {
            setVisibleDate((d) => subMonths(d, 1));
        } else {
            setVisibleDate((d) => subWeeks(d, 1));
        }
    };

    const handleNext = () => {
        if (viewMode === "month" || viewMode === "agenda") {
            setVisibleDate((d) => addMonths(d, 1));
        } else {
            setVisibleDate((d) => addWeeks(d, 1));
        }
    };

    const handleToday = () => setVisibleDate(new Date());

    // Date Modal actions
    const openDateModal = (d: Date) => {
        setActiveDateIso(toISODay(d));
        setNewPointText("");
    };

    const addPointToDate = (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        if (!activeDateIso || newPointText.trim() === "") return;

        setDayPoints((prev) => {
            const arr = prev[activeDateIso] ?? [];
            return { ...prev, [activeDateIso]: [...arr, newPointText.trim()] };
        });
        setNewPointText("");
    };

    const removePointFromDate = (dateIso: string, idx: number) => {
        setDayPoints((prev) => {
            const arr = (prev[dateIso] ?? []).filter((_, i) => i !== idx);
            const copy = { ...prev };
            if (arr.length === 0) delete copy[dateIso];
            else copy[dateIso] = arr;
            return copy;
        });
    };

    // Month Points actions
    const addPointToMonth = (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        const key = monthKeyFor(visibleDate);
        if (newMonthPointText.trim() === "") return;

        setMonthPoints((prev) => ({
            ...prev,
            [key]: [...(prev[key] ?? []), newMonthPointText.trim()],
        }));
        setNewMonthPointText("");
    };

    const removePointFromMonth = (idx: number) => {
        const key = monthKeyFor(visibleDate);
        setMonthPoints((prev) => {
            const arr = (prev[key] ?? []).filter((_, i) => i !== idx);
            const copy = { ...prev };
            if (arr.length === 0) delete copy[key];
            else copy[key] = arr;
            return copy;
        });
    };

    const visibleMonthPoints = monthPoints[monthKeyFor(visibleDate)] ?? [];

    // Custom react-calendar tile content
    const renderTileContent = ({ date, view }: { date: Date; view: string }) => {
        if (view !== "month") return null;
        const iso = toISODay(date);
        const points = dayPoints[iso] || [];

        if (points.length === 0) return null;

        return (
            <div className="w-full mt-1 flex flex-col gap-0.5 items-center">
                <span className="text-[10px] font-bold px-1.5 py-0.2 bg-indigo-100 text-indigo-700 rounded-full border border-indigo-200">
                    {points.length} {points.length === 1 ? "note" : "notes"}
                </span>
                <div className="text-[10px] truncate max-w-[80px] text-slate-600 font-normal">
                    {points[0]}
                </div>
            </div>
        );
    };

    return (
        <div className="min-h-screen bg-[#F9FAFB] text-slate-800 p-4 md:p-6 pb-28 md:pb-28 font-sans">
            <div className="max-w-6xl mx-auto space-y-6">

                {/* Hero Header Control Bar */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-gray-200 p-5 rounded-2xl shadow-sm">
                    <div className="flex items-center gap-3">
                        <div className="p-3 bg-indigo-50 border border-indigo-100 text-indigo-600 rounded-xl shadow-xs">
                            <CalendarIcon size={26} />
                        </div>
                        <div>
                            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
                                {format(visibleDate, "MMMM yyyy")}
                            </h1>
                            <p className="text-xs text-slate-500">
                                Click any date to manage tasks, notes, or events
                            </p>
                        </div>
                    </div>

                    {/* Navigation and View controls */}
                    <div className="flex flex-wrap items-center gap-3">
                        {/* Prev / Today / Next */}
                        <div className="flex items-center bg-slate-50 p-1 rounded-xl border border-gray-200">
                            <button
                                onClick={handlePrev}
                                className="p-1.5 hover:bg-white text-slate-600 hover:text-slate-900 rounded-lg transition-colors shadow-2xs"
                                title="Previous"
                            >
                                <ChevronLeft size={18} />
                            </button>
                            <button
                                onClick={handleToday}
                                className="px-3 py-1 text-xs font-semibold text-slate-700 hover:text-slate-900 hover:bg-white rounded-lg transition-colors shadow-2xs"
                            >
                                Today
                            </button>
                            <button
                                onClick={handleNext}
                                className="p-1.5 hover:bg-white text-slate-600 hover:text-slate-900 rounded-lg transition-colors shadow-2xs"
                                title="Next"
                            >
                                <ChevronRight size={18} />
                            </button>
                        </div>

                        {/* View Switchers */}
                        <div className="flex items-center bg-slate-50 p-1 rounded-xl border border-gray-200 text-xs">
                            <button
                                onClick={() => setViewMode("month")}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-all ${
                                    viewMode === "month"
                                        ? "bg-indigo-600 text-white shadow-xs"
                                        : "text-slate-600 hover:text-slate-900"
                                }`}
                            >
                                <Grid size={14} /> Month
                            </button>
                            <button
                                onClick={() => setViewMode("week")}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-all ${
                                    viewMode === "week"
                                        ? "bg-indigo-600 text-white shadow-xs"
                                        : "text-slate-600 hover:text-slate-900"
                                }`}
                            >
                                <Clock size={14} /> Week
                            </button>
                            <button
                                onClick={() => setViewMode("agenda")}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-all ${
                                    viewMode === "agenda"
                                        ? "bg-indigo-600 text-white shadow-xs"
                                        : "text-slate-600 hover:text-slate-900"
                                }`}
                            >
                                <AlignLeft size={14} /> Agenda
                            </button>
                        </div>

                        {/* Quick Add Button */}
                        <button
                            onClick={() => openDateModal(new Date())}
                            className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-xs transition-all"
                        >
                            <Plus size={16} /> Add Today Note
                        </button>
                    </div>
                </div>

                {/* Main Calendar View Container */}
                <div className="bg-white border border-gray-200 rounded-2xl p-4 md:p-6 shadow-sm">

                    {/* 1. MONTH VIEW (react-calendar) */}
                    {viewMode === "month" && (
                        <div className="w-full">
                            <CalendarComponent
                                activeStartDate={visibleDate}
                                onActiveStartDateChange={({ activeStartDate }) => {
                                    if (activeStartDate) setVisibleDate(activeStartDate);
                                }}
                                onClickDay={(value) => openDateModal(value)}
                                tileContent={renderTileContent}
                                className="react-calendar-custom"
                            />
                        </div>
                    )}

                    {/* 2. WEEK VIEW */}
                    {viewMode === "week" && (
                        <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
                            {weekDays.map((day) => {
                                const iso = toISODay(day);
                                const isToday = isSameDay(day, new Date());
                                const points = dayPoints[iso] || [];

                                return (
                                    <div
                                        key={iso}
                                        className={`p-3 rounded-xl border flex flex-col justify-between space-y-3 ${
                                            isToday
                                                ? "bg-indigo-50/50 border-indigo-300"
                                                : "bg-slate-50 border-gray-200"
                                        }`}
                                    >
                                        <div className="flex items-center justify-between border-b border-gray-200/80 pb-2">
                                            <div>
                                                <div className="text-[11px] font-semibold text-slate-500 uppercase">
                                                    {format(day, "EEE")}
                                                </div>
                                                <div className={`text-sm font-bold ${isToday ? "text-indigo-600" : "text-slate-900"}`}>
                                                    {format(day, "MMM d")}
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => openDateModal(day)}
                                                className="p-1 hover:bg-white rounded-lg text-slate-500 hover:text-indigo-600 transition-colors shadow-2xs"
                                                title="Add Note"
                                            >
                                                <Plus size={16} />
                                            </button>
                                        </div>

                                        <div className="space-y-2 flex-1 min-h-[140px]">
                                            {points.length === 0 ? (
                                                <div className="text-[11px] text-slate-400 italic pt-2">No notes</div>
                                            ) : (
                                                points.map((pt, idx) => (
                                                    <div
                                                        key={idx}
                                                        className="group flex items-center justify-between text-xs bg-white border border-gray-200 p-2 rounded-lg text-slate-800 shadow-2xs"
                                                    >
                                                        <span className="truncate pr-1">{pt}</span>
                                                        <button
                                                            onClick={() => removePointFromDate(iso, idx)}
                                                            className="opacity-0 group-hover:opacity-100 p-0.5 text-slate-400 hover:text-rose-600 transition-opacity"
                                                        >
                                                            <Trash2 size={12} />
                                                        </button>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* 3. AGENDA LIST VIEW */}
                    {viewMode === "agenda" && (
                        <div className="space-y-4">
                            <div className="flex items-center gap-2 text-sm font-bold text-slate-800 pb-2 border-b border-gray-100">
                                <CalendarDays size={18} className="text-indigo-600" />
                                <span>Upcoming Agenda & Notes for {format(visibleDate, "MMMM yyyy")}</span>
                            </div>

                            {(() => {
                                const currentMonthStr = monthKeyFor(visibleDate);
                                const entries = Object.entries(dayPoints).filter(([iso]) =>
                                    iso.startsWith(currentMonthStr)
                                );

                                if (entries.length === 0) {
                                    return (
                                        <div className="text-center py-10 text-xs text-slate-500">
                                            No agenda notes created for {format(visibleDate, "MMMM yyyy")}.
                                        </div>
                                    );
                                }

                                return (
                                    <div className="space-y-3">
                                        {entries.map(([iso, points]) => (
                                            <div
                                                key={iso}
                                                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-slate-50 border border-gray-200 rounded-xl shadow-2xs"
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className="px-3 py-1.5 bg-indigo-100 border border-indigo-200 text-indigo-800 rounded-lg font-bold text-xs">
                                                        {format(parseISO(iso), "EEE, MMM d")}
                                                    </div>
                                                    <div className="space-y-1">
                                                        {points.map((pt, idx) => (
                                                            <div key={idx} className="text-xs text-slate-800 flex items-center gap-2">
                                                                <span className="w-1.5 h-1.5 rounded-full bg-indigo-600"></span>
                                                                <span>{pt}</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                                <button
                                                    onClick={() => setActiveDateIso(iso)}
                                                    className="text-xs px-3 py-1.5 bg-white border border-gray-200 hover:bg-slate-100 text-slate-700 font-medium rounded-lg transition-colors self-start sm:self-auto shadow-2xs"
                                                >
                                                    Manage Date
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                );
                            })()}
                        </div>
                    )}

                </div>

                {/* Lower Grid: Date Notes Summary & Month-level Goals */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                    {/* Per-date Notes Summary */}
                    <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
                        <div>
                            <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center gap-2.5">
                                    <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-100">
                                        <ListTodo size={18} />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-sm text-slate-900">
                                            Date Notes ({format(visibleDate, "MMMM yyyy")})
                                        </h3>
                                        <p className="text-[11px] text-slate-500">Notes recorded on specific dates</p>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                                {(() => {
                                    const currentMonthStr = monthKeyFor(visibleDate);
                                    const dateEntries = Object.entries(dayPoints).filter(([dateIso]) =>
                                        dateIso.startsWith(currentMonthStr)
                                    );

                                    if (dateEntries.length === 0) {
                                        return (
                                            <div className="text-center py-8 text-xs text-slate-500">
                                                No date notes recorded for this month.
                                                <br />Click any calendar date to add one.
                                            </div>
                                        );
                                    }

                                    return dateEntries.map(([dateIso, points]) => (
                                        <div
                                            key={dateIso}
                                            className="p-3 bg-slate-50 border border-gray-200/80 rounded-xl space-y-2"
                                        >
                                            <div className="flex items-center justify-between text-xs">
                                                <span className="font-bold text-indigo-700">
                                                    {format(parseISO(dateIso), "EEE, MMM d, yyyy")}
                                                </span>
                                                <button
                                                    onClick={() => setActiveDateIso(dateIso)}
                                                    className="text-[11px] px-2 py-0.5 bg-white border border-gray-200 hover:bg-slate-100 text-slate-700 rounded-md transition-colors shadow-2xs"
                                                >
                                                    Manage ({points.length})
                                                </button>
                                            </div>
                                            <ul className="space-y-1">
                                                {points.map((pt, idx) => (
                                                    <li
                                                        key={idx}
                                                        className="text-xs text-slate-700 flex items-center justify-between group pl-2 border-l-2 border-indigo-500"
                                                    >
                                                        <span>{pt}</span>
                                                        <button
                                                            onClick={() => removePointFromDate(dateIso, idx)}
                                                            className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-600 transition-opacity p-0.5"
                                                        >
                                                            <Trash2 size={12} />
                                                        </button>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    ));
                                })()}
                            </div>
                        </div>
                    </div>

                    {/* Month-level Goals */}
                    <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
                        <div>
                            <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center gap-2.5">
                                    <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100">
                                        <Target size={18} />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-sm text-slate-900">
                                            Month Goals ({format(visibleDate, "MMMM yyyy")})
                                        </h3>
                                        <p className="text-[11px] text-slate-500">High-level objectives for the month</p>
                                    </div>
                                </div>
                                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    {visibleMonthPoints.length} Goals
                                </span>
                            </div>

                            {/* Add Month Point Form */}
                            <form onSubmit={addPointToMonth} className="flex gap-2 mb-4">
                                <input
                                    type="text"
                                    value={newMonthPointText}
                                    onChange={(e) => setNewMonthPointText(e.target.value)}
                                    placeholder="Add goal for this month..."
                                    className="flex-1 px-3 py-2 bg-slate-50 border border-gray-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                                />
                                <button
                                    type="submit"
                                    className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition-colors flex items-center gap-1 shadow-xs"
                                >
                                    <Plus size={14} /> Add
                                </button>
                            </form>

                            {/* Month points list */}
                            <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                                {visibleMonthPoints.length === 0 ? (
                                    <div className="text-center py-6 text-xs text-slate-500">
                                        No month-level goals added for {format(visibleDate, "MMMM yyyy")}.
                                    </div>
                                ) : (
                                    visibleMonthPoints.map((pt, idx) => (
                                        <div
                                            key={idx}
                                            className="flex items-center justify-between p-2.5 bg-slate-50 hover:bg-emerald-50/40 border border-gray-200/80 rounded-xl text-xs text-slate-800 transition-colors group"
                                        >
                                            <div className="flex items-center gap-2">
                                                <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                                                <span>{pt}</span>
                                            </div>
                                            <button
                                                onClick={() => removePointFromMonth(idx)}
                                                className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-600 transition-all rounded-lg hover:bg-rose-50"
                                                title="Remove goal"
                                            >
                                                <Trash2 size={13} />
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>

                </div>

            </div>

            {/* Active Date Panel Modal */}
            <AnimatePresence>
                {activeDateIso && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="bg-white border border-gray-200 rounded-2xl p-6 max-w-md w-full shadow-xl space-y-4 text-slate-800"
                        >
                            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                                <div>
                                    <h3 className="font-bold text-base text-slate-900">
                                        Notes for {format(parseISO(activeDateIso), "EEEE, MMM d, yyyy")}
                                    </h3>
                                    <p className="text-xs text-slate-500">Add or manage points for this date</p>
                                </div>
                                <button
                                    onClick={() => setActiveDateIso(null)}
                                    className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
                                >
                                    <X size={18} />
                                </button>
                            </div>

                            {/* Input Form */}
                            <form onSubmit={addPointToDate} className="flex gap-2">
                                <input
                                    type="text"
                                    autoFocus
                                    value={newPointText}
                                    onChange={(e) => setNewPointText(e.target.value)}
                                    placeholder="Add a new note/task for this day..."
                                    className="flex-1 px-3 py-2 bg-slate-50 border border-gray-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                                />
                                <button
                                    type="submit"
                                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold transition-colors flex items-center gap-1 shadow-xs"
                                >
                                    <Plus size={14} /> Add
                                </button>
                            </form>

                            {/* Current Points List */}
                            <div className="space-y-2 max-h-60 overflow-y-auto pr-1 pt-2">
                                {(dayPoints[activeDateIso] ?? []).length === 0 ? (
                                    <div className="text-center py-6 text-xs text-slate-500">
                                        No notes added yet for this date.
                                    </div>
                                ) : (
                                    (dayPoints[activeDateIso] ?? []).map((pt, idx) => (
                                        <div
                                            key={idx}
                                            className="flex items-center justify-between p-3 bg-slate-50 border border-gray-200 rounded-xl text-xs text-slate-800 group"
                                        >
                                            <span className="flex-1 pr-2">{pt}</span>
                                            <button
                                                onClick={() => removePointFromDate(activeDateIso, idx)}
                                                className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>

                            <div className="flex justify-end pt-2">
                                <button
                                    onClick={() => setActiveDateIso(null)}
                                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-medium transition-colors"
                                >
                                    Done
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default Calendar;
