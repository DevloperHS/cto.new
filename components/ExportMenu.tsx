'use client';

import { useState } from 'react';
import type { Task } from '@/lib/db';

interface ExportMenuProps {
  tasks: Task[];
}

export default function ExportMenu({ tasks }: ExportMenuProps) {
  const [copied, setCopied] = useState(false);

  const handleExportJSON = () => {
    const blob = new Blob([JSON.stringify(tasks, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `voice-task-curator-${new Date().toISOString()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCopy = () => {
    navigator.clipboard
      .writeText(JSON.stringify(tasks, null, 2))
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      })
      .catch((error) => {
        console.error('Failed to copy tasks', error);
      });
  };

  return (
    <div className="flex flex-wrap gap-3">
      <button
        onClick={handleExportJSON}
        className="px-4 py-2 bg-gray-900 text-white rounded-md hover:bg-gray-700 transition"
      >
        Download JSON
      </button>

      <button
        onClick={handleCopy}
        className="px-4 py-2 bg-gray-100 text-gray-900 rounded-md border hover:bg-gray-200 transition"
      >
        {copied ? 'Copied!' : 'Copy as JSON'}
      </button>

      <button
        disabled
        className="px-4 py-2 bg-gray-100 text-gray-900 rounded-md border opacity-60 cursor-not-allowed"
        title="Coming soon"
      >
        Send to Todoist (coming soon)
      </button>

      <button
        disabled
        className="px-4 py-2 bg-gray-100 text-gray-900 rounded-md border opacity-60 cursor-not-allowed"
        title="Coming soon"
      >
        Add to Google Calendar (coming soon)
      </button>
    </div>
  );
}
