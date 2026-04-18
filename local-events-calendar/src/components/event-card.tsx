"use client";

import Link from "next/link";

interface EventCardProps {
  id: string;
  title: string;
  startTime: string;
  endTime: string | null;
  location: string | null;
  creatorName: string | null;
  creatorSourceType: string | null;
  tags: string[];
}

const sourceLabels: Record<string, string> = {
  email: "Newsletter",
  instagram: "Instagram",
  tiktok: "TikTok",
};

export function EventCard({
  id,
  title,
  startTime,
  endTime,
  location,
  creatorName,
  creatorSourceType,
  tags,
}: EventCardProps) {
  const start = new Date(startTime);
  const dateStr = start.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  const timeStr = start.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });

  return (
    <Link
      href={`/events/${id}`}
      className="block p-4 bg-white border rounded-lg hover:shadow-md transition-shadow"
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-medium text-gray-900">{title}</h3>
        {creatorSourceType && (
          <span className="text-xs px-2 py-0.5 bg-gray-100 rounded-full text-gray-600 whitespace-nowrap">
            {sourceLabels[creatorSourceType] || creatorSourceType}
          </span>
        )}
      </div>
      <div className="mt-1 text-sm text-gray-500">
        {dateStr} at {timeStr}
      </div>
      {location && (
        <div className="mt-0.5 text-sm text-gray-500">{location}</div>
      )}
      {creatorName && (
        <div className="mt-0.5 text-xs text-gray-400">via {creatorName}</div>
      )}
      {tags.length > 0 && (
        <div className="mt-2 flex gap-1 flex-wrap">
          {tags.map((tag) => (
            <span
              key={tag}
              className="text-xs px-1.5 py-0.5 bg-gray-100 rounded text-gray-600"
            >
              {tag}
            </span>
          ))}
        </div>
      )}
    </Link>
  );
}
