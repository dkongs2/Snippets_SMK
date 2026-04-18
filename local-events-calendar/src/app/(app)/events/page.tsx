"use client";

import { useState, useEffect } from "react";
import { EventCard } from "@/components/event-card";

interface Event {
  id: string;
  title: string;
  description: string | null;
  startTime: string;
  endTime: string | null;
  isAllDay: boolean;
  location: string | null;
  url: string | null;
  creatorName: string | null;
  creatorSourceType: string | null;
  tags: string[];
}

export default function EventsPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const now = new Date();
    const start = now.toISOString();
    const end = new Date(
      now.getFullYear(),
      now.getMonth() + 3,
      now.getDate()
    ).toISOString();

    fetch(`/api/events?start=${start}&end=${end}`)
      .then((r) => r.json())
      .then((data) => {
        setEvents(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">Upcoming Events</h2>
      {loading ? (
        <p className="text-gray-400">Loading...</p>
      ) : events.length === 0 ? (
        <p className="text-gray-500">
          No upcoming events found. Add some creators and run an ingestion to
          get started.
        </p>
      ) : (
        <div className="space-y-3 max-w-2xl">
          {events.map((evt) => (
            <EventCard
              key={evt.id}
              id={evt.id}
              title={evt.title}
              startTime={evt.startTime}
              endTime={evt.endTime}
              location={evt.location}
              creatorName={evt.creatorName}
              creatorSourceType={evt.creatorSourceType}
              tags={evt.tags}
            />
          ))}
        </div>
      )}
    </div>
  );
}
