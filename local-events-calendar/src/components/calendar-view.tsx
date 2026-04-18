"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

interface CalendarEvent {
  id: string;
  title: string;
  startTime: string;
  endTime: string | null;
  isAllDay: boolean;
  location: string | null;
  creatorName: string | null;
  creatorSourceType: string | null;
  tags: string[];
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfWeek(year: number, month: number) {
  return new Date(year, month, 1).getDay();
}

const sourceColors: Record<string, string> = {
  email: "bg-green-100 text-green-800",
  instagram: "bg-pink-100 text-pink-800",
  tiktok: "bg-purple-100 text-purple-800",
};

export function CalendarView() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const start = new Date(year, month, 1).toISOString();
    const end = new Date(year, month + 1, 0, 23, 59, 59).toISOString();

    setLoading(true);
    fetch(`/api/events?start=${start}&end=${end}`)
      .then((r) => r.json())
      .then((data) => {
        setEvents(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [year, month]);

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfWeek(year, month);

  const eventsByDay: Record<number, CalendarEvent[]> = {};
  for (const evt of events) {
    const d = new Date(evt.startTime).getDate();
    if (!eventsByDay[d]) eventsByDay[d] = [];
    eventsByDay[d].push(evt);
  }

  function prevMonth() {
    if (month === 0) {
      setMonth(11);
      setYear(year - 1);
    } else {
      setMonth(month - 1);
    }
  }

  function nextMonth() {
    if (month === 11) {
      setMonth(0);
      setYear(year + 1);
    } else {
      setMonth(month + 1);
    }
  }

  const today = new Date();
  const isCurrentMonth =
    today.getFullYear() === year && today.getMonth() === month;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={prevMonth}
          className="px-3 py-1 text-sm border rounded hover:bg-gray-100"
        >
          Prev
        </button>
        <h3 className="text-lg font-semibold">
          {MONTHS[month]} {year}
        </h3>
        <button
          onClick={nextMonth}
          className="px-3 py-1 text-sm border rounded hover:bg-gray-100"
        >
          Next
        </button>
      </div>

      {loading ? (
        <div className="text-center text-gray-400 py-12">Loading...</div>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <div className="grid grid-cols-7 bg-gray-50">
            {DAYS.map((d) => (
              <div
                key={d}
                className="px-2 py-2 text-xs font-medium text-gray-500 text-center border-b"
              >
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {Array.from({ length: firstDay }).map((_, i) => (
              <div
                key={`empty-${i}`}
                className="min-h-24 border-b border-r bg-gray-50"
              />
            ))}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const dayEvents = eventsByDay[day] || [];
              const isToday = isCurrentMonth && today.getDate() === day;

              return (
                <div
                  key={day}
                  className={`min-h-24 border-b border-r p-1 ${
                    isToday ? "bg-blue-50" : "bg-white"
                  }`}
                >
                  <div
                    className={`text-xs font-medium mb-1 ${
                      isToday
                        ? "text-blue-600 font-bold"
                        : "text-gray-700"
                    }`}
                  >
                    {day}
                  </div>
                  <div className="space-y-0.5">
                    {dayEvents.slice(0, 3).map((evt) => (
                      <Link
                        key={evt.id}
                        href={`/events/${evt.id}`}
                        className={`block text-xs px-1 py-0.5 rounded truncate ${
                          sourceColors[evt.creatorSourceType || ""] ||
                          "bg-blue-100 text-blue-800"
                        }`}
                      >
                        {evt.title}
                      </Link>
                    ))}
                    {dayEvents.length > 3 && (
                      <div className="text-xs text-gray-400 px-1">
                        +{dayEvents.length - 3} more
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
