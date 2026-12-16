"use client";

import React, { useState, useRef, useEffect } from "react";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X, Check } from "lucide-react";

interface DateRangePickerPopoverProps {
  startDate: string; // e.g. "2026-07-01" or "01 May 2024"
  endDate: string; // e.g. "2026-07-31" or "31 May 2024"
  onChange: (start: string, end: string) => void;
  className?: string;
}

export function DateRangePickerPopover({ startDate, endDate, onChange, className }: DateRangePickerPopoverProps) {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  
  // Current view months (left month and right month)
  const [currentYear, setCurrentYear] = useState<number>(2026);
  const [leftMonthIndex, setLeftMonthIndex] = useState<number>(6); // July (0-indexed)

  // Applied states (commited upon clicking Apply)
  const [appliedStart, setAppliedStart] = useState<Date | null>(new Date(2026, 6, 1));
  const [appliedEnd, setAppliedEnd] = useState<Date | null>(new Date(2026, 6, 31));

  // Temporary selection states
  const [selectedStart, setSelectedStart] = useState<Date | null>(new Date(2026, 6, 1));
  const [selectedEnd, setSelectedEnd] = useState<Date | null>(new Date(2026, 6, 31));
  const [hoverDate, setHoverDate] = useState<Date | null>(null);

  const popoverRef = useRef<HTMLDivElement>(null);

  const handleCancel = () => {
    setSelectedStart(appliedStart);
    setSelectedEnd(appliedEnd);
    setIsOpen(false);
  };

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Sync with prop resets
  useEffect(() => {
    if (!startDate && !endDate) {
      setSelectedStart(null);
      setSelectedEnd(null);
      setAppliedStart(null);
      setAppliedEnd(null);
    }
  }, [startDate, endDate]);

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  // Navigation handlers
  const handlePrevMonth = () => {
    if (leftMonthIndex === 0) {
      setLeftMonthIndex(11);
      setCurrentYear(currentYear - 1);
    } else {
      setLeftMonthIndex(leftMonthIndex - 1);
    }
  };

  const handleNextMonth = () => {
    if (leftMonthIndex === 11) {
      setLeftMonthIndex(0);
      setCurrentYear(currentYear + 1);
    } else {
      setLeftMonthIndex(leftMonthIndex + 1);
    }
  };

  const rightMonthIndex = (leftMonthIndex + 1) % 12;
  const rightYear = leftMonthIndex === 11 ? currentYear + 1 : currentYear;

  // Helper to generate days matrix for a month
  const getMonthMatrix = (year: number, monthIndex: number) => {
    const firstDay = new Date(year, monthIndex, 1).getDay();
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

    const matrix: (Date | null)[] = [];
    for (let i = 0; i < firstDay; i++) {
      matrix.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      matrix.push(new Date(year, monthIndex, day));
    }
    return matrix;
  };

  const leftMonthDays = getMonthMatrix(currentYear, leftMonthIndex);
  const rightMonthDays = getMonthMatrix(rightYear, rightMonthIndex);

  // Day selection logic
  const handleDateClick = (date: Date) => {
    if (!selectedStart || (selectedStart && selectedEnd)) {
      setSelectedStart(date);
      setSelectedEnd(null);
    } else if (selectedStart && !selectedEnd) {
      if (date < selectedStart) {
        setSelectedStart(date);
        setSelectedEnd(selectedStart);
      } else {
        setSelectedEnd(date);
      }
    }
  };

  // Helper checks
  const isSameDay = (d1: Date | null, d2: Date | null) => {
    if (!d1 || !d2) return false;
    return (
      d1.getFullYear() === d2.getFullYear() &&
      d1.getMonth() === d2.getMonth() &&
      d1.getDate() === d2.getDate()
    );
  };

  const isInRange = (date: Date | null) => {
    if (!date || !selectedStart) return false;
    const endToCompare = selectedEnd || hoverDate;
    if (!endToCompare) return false;

    const start = selectedStart < endToCompare ? selectedStart : endToCompare;
    const end = selectedStart < endToCompare ? endToCompare : selectedStart;

    return date > start && date < end;
  };

  // Quick Preset Handlers
  const handleApplyPreset = (type: string) => {
    const today = new Date(2026, 6, 20); // July 20, 2026
    let start = new Date(today);
    let end = new Date(today);

    if (type === "today") {
      start = today;
      end = today;
    } else if (type === "yesterday") {
      start = new Date(2026, 6, 19);
      end = new Date(2026, 6, 19);
    } else if (type === "last7") {
      start = new Date(2026, 6, 13);
      end = today;
    } else if (type === "thisMonth") {
      start = new Date(2026, 6, 1);
      end = new Date(2026, 6, 31);
    } else if (type === "lastMonth") {
      start = new Date(2026, 5, 1);
      end = new Date(2026, 5, 30);
    }

    setSelectedStart(start);
    setSelectedEnd(end);
  };

  const formatDateDisplay = (d: Date | null) => {
    if (!d) return "";
    const day = String(d.getDate()).padStart(2, "0");
    const month = monthNames[d.getMonth()].slice(0, 3);
    const year = d.getFullYear();
    return `${day} ${month} ${year}`;
  };

  const handleApply = () => {
    setAppliedStart(selectedStart);
    setAppliedEnd(selectedEnd);
    if (selectedStart && selectedEnd) {
      onChange(formatDateDisplay(selectedStart), formatDateDisplay(selectedEnd));
    } else if (selectedStart) {
      onChange(formatDateDisplay(selectedStart), formatDateDisplay(selectedStart));
    }
    setIsOpen(false);
  };

  return (
    <div className="relative inline-block" ref={popoverRef}>
      {/* TRIGGER BUTTON (REPLACES THE FILTERS BUTTON) */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={className || "rounded-xl border border-[#635BDB]/30 bg-indigo-50/50 hover:bg-indigo-50 text-[#635BDB] px-3.5 py-2 text-xs font-bold transition-all flex items-center gap-2 shadow-2xs cursor-pointer"}
      >
        <CalendarIcon className="h-3.5 w-3.5 text-[#635BDB] flex-shrink-0" />
        <span className="whitespace-nowrap">
          {selectedStart && selectedEnd
            ? `${formatDateDisplay(selectedStart)} - ${formatDateDisplay(selectedEnd)}`
            : "Select Date Range"}
        </span>
      </button>

      {/* DUAL-MONTH CALENDAR POPOVER PANEL */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 z-50 bg-white rounded-2xl shadow-2xl border border-slate-200 p-5 w-[650px] animate-in fade-in zoom-in-95 duration-150">
          
          {/* Header Controls */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <CalendarIcon className="h-4 w-4 text-[#635BDB]" />
              <span>
                {selectedStart ? formatDateDisplay(selectedStart) : "From"}
                {"  —  "}
                {selectedEnd ? formatDateDisplay(selectedEnd) : "To"}
              </span>
            </div>
            
            {/* Presets pill buttons */}
            <div className="flex items-center gap-1.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => handleApplyPreset("today")}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 text-slate-600 transition"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => handleApplyPreset("last7")}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 text-slate-600 transition"
              >
                Last 7 Days
              </button>
              <button
                type="button"
                onClick={() => handleApplyPreset("thisMonth")}
                className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-600 font-bold border border-indigo-200 transition"
              >
                This Month
              </button>
            </div>
          </div>

          {/* DUAL MONTH GRID (SIDE-BY-SIDE) */}
          <div className="grid grid-cols-2 gap-6 pt-4">

            {/* LEFT MONTH */}
            <div>
              <div className="flex items-center justify-between mb-3 px-1">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <h4 className="text-xs font-bold text-slate-800">
                  {monthNames[leftMonthIndex]} {currentYear}
                </h4>
                <div className="w-5" /> {/* Spacer */}
              </div>

              {/* Day headers */}
              <div className="grid grid-cols-7 text-center text-[11px] font-semibold text-slate-400 mb-2">
                {dayNames.map((d) => (
                  <div key={d}>{d}</div>
                ))}
              </div>

              {/* Left month day grid */}
              <div className="grid grid-cols-7 text-center text-xs gap-y-1">
                {leftMonthDays.map((date, idx) => {
                  if (!date) return <div key={idx} />;

                  const isStart = isSameDay(date, selectedStart);
                  const isEnd = isSameDay(date, selectedEnd);
                  const inRange = isInRange(date);

                  return (
                    <div
                      key={idx}
                      onClick={() => handleDateClick(date)}
                      onMouseEnter={() => setHoverDate(date)}
                      className={`h-8 w-8 mx-auto flex items-center justify-center text-xs font-medium cursor-pointer transition-all ${
                        isStart || isEnd
                          ? "bg-[#635BDB] text-white font-bold rounded-full shadow-xs"
                          : inRange
                          ? "bg-indigo-50 text-indigo-900 rounded-md"
                          : "text-slate-700 hover:bg-slate-100 rounded-full"
                      }`}
                    >
                      {date.getDate()}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* RIGHT MONTH */}
            <div className="border-l border-slate-100 pl-6">
              <div className="flex items-center justify-between mb-3 px-1">
                <div className="w-5" /> {/* Spacer */}
                <h4 className="text-xs font-bold text-slate-800">
                  {monthNames[rightMonthIndex]} {rightYear}
                </h4>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              {/* Day headers */}
              <div className="grid grid-cols-7 text-center text-[11px] font-semibold text-slate-400 mb-2">
                {dayNames.map((d) => (
                  <div key={d}>{d}</div>
                ))}
              </div>

              {/* Right month day grid */}
              <div className="grid grid-cols-7 text-center text-xs gap-y-1">
                {rightMonthDays.map((date, idx) => {
                  if (!date) return <div key={idx} />;

                  const isStart = isSameDay(date, selectedStart);
                  const isEnd = isSameDay(date, selectedEnd);
                  const inRange = isInRange(date);

                  return (
                    <div
                      key={idx}
                      onClick={() => handleDateClick(date)}
                      onMouseEnter={() => setHoverDate(date)}
                      className={`h-8 w-8 mx-auto flex items-center justify-center text-xs font-medium cursor-pointer transition-all ${
                        isStart || isEnd
                          ? "bg-[#635BDB] text-white font-bold rounded-full shadow-xs"
                          : inRange
                          ? "bg-indigo-50 text-indigo-900 rounded-md"
                          : "text-slate-700 hover:bg-slate-100 rounded-full"
                      }`}
                    >
                      {date.getDate()}
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

          {/* ACTION FOOTER */}
          <div className="flex items-center justify-between pt-4 mt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                setSelectedStart(null);
                setSelectedEnd(null);
              }}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 px-2 py-1 rounded"
            >
              Reset Dates
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCancel}
                className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApply}
                className="px-4 py-1.5 text-xs font-bold text-white bg-[#635BDB] hover:bg-[#5249e0] rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" /> Apply Range
              </button>
            </div>
          </div>

        </div>
      )}
    </div>
  );
}
