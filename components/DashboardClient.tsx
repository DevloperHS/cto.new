'use client';

import { useState, useEffect, useCallback } from 'react';
import { signOut } from 'next-auth/react';
import VoiceRecorder from '@/components/VoiceRecorder';
import TaskList from '@/components/TaskList';
import ExportMenu from '@/components/ExportMenu';
import type { Task } from '@/lib/db';

interface DashboardClientProps {
  initialTasks: Task[];
  initialUsage: {
    count: number;
    limit: number;
    remaining: number;
  };
}

export default function DashboardClient({ initialTasks, initialUsage }: DashboardClientProps) {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [transcription, setTranscription] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [usage, setUsage] = useState(initialUsage);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    const storedTranscription = localStorage.getItem('voice-task-curator-transcription');
    const storedTasks = localStorage.getItem('voice-task-curator-tasks');

    if (storedTranscription) {
      setTranscription(storedTranscription);
    }

    if (storedTasks) {
      try {
        const parsed = JSON.parse(storedTasks);
        if (Array.isArray(parsed)) {
          setTasks(parsed);
        }
      } catch (error) {
        console.error('Failed to parse stored tasks', error);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('voice-task-curator-transcription', transcription);
  }, [transcription]);

  useEffect(() => {
    localStorage.setItem('voice-task-curator-tasks', JSON.stringify(tasks));
  }, [tasks]);

  const refreshUsage = useCallback(async () => {
    try {
      const response = await fetch('/api/curate');
      if (response.ok) {
        const data = await response.json();
        setUsage(data.usage);
      }
    } catch (error) {
      console.error('Failed to refresh usage', error);
    }
  }, []);

  const handleCurate = async () => {
    if (!transcription.trim()) {
      setError('Please provide some text to curate');
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      const response = await fetch('/api/curate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ transcription }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || 'Failed to curate tasks');
      }

      setTasks(data.tasks);
      setUsage(data.usage);
      setTranscription('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to curate tasks');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleUpdateTask = async (id: string, updates: Partial<Task>) => {
    setError(null);
    setTasks((prev) => prev.map((task) => (task.id === id ? { ...task, ...updates } : task)));
    setIsSyncing(true);

    try {
      const response = await fetch('/api/tasks', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ id, updates }),
      });

      if (response.ok) {
        const { task } = await response.json();
        setTasks((prev) => prev.map((t) => (t.id === id ? task : t)));
      } else {
        throw new Error('Failed to update task');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update task');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleDeleteTask = async (id: string) => {
    setError(null);
    setTasks((prev) => prev.filter((task) => task.id !== id));
    setIsSyncing(true);

    try {
      const response = await fetch('/api/tasks', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ id }),
      });

      if (!response.ok) {
        throw new Error('Failed to delete task');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete task');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSignOut = async () => {
    await signOut({ callbackUrl: '/' });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-4xl font-bold text-gray-900">Voice Task Curator</h1>
            <p className="text-gray-600 mt-1">Hands-free task management powered by Gemini</p>
          </div>
          <button
            onClick={handleSignOut}
            className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 transition"
          >
            Sign Out
          </button>
        </div>

        {usage && (
          <div className="mb-6 bg-white rounded-lg p-4 border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Daily Curations</p>
                <p className="text-2xl font-bold text-gray-900">
                  {usage.count} / {usage.limit}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-600">{usage.remaining} remaining today</p>
                {usage.remaining === 0 && (
                  <p className="text-xs text-red-600 mt-1">Upgrade for unlimited curations</p>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <h2 className="text-2xl font-semibold">Record or Type Your Tasks</h2>
            {isSyncing && (
              <span className="text-sm text-gray-500 flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
                Syncing changes...
              </span>
            )}
          </div>
          <VoiceRecorder
            value={transcription}
            onChange={setTranscription}
            onFinalize={setTranscription}
            disabled={isProcessing || usage.remaining === 0}
          />

          {error && (
            <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4 text-red-800">
              {error}
            </div>
          )}

          <div className="mt-4 flex flex-col sm:flex-row gap-3">
            <button
              onClick={handleCurate}
              disabled={isProcessing || !transcription.trim() || usage.remaining === 0}
              className="flex-1 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition font-semibold"
            >
              {isProcessing ? (
                <span className="flex items-center justify-center gap-2">
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
                  Curating with AI...
                </span>
              ) : (
                'Curate with AI'
              )}
            </button>

            <button
              onClick={() => setTranscription('')}
              disabled={!transcription}
              className="px-4 py-3 bg-gray-100 text-gray-800 rounded-lg hover:bg-gray-200 disabled:opacity-60 transition"
            >
              Clear
            </button>

            <button
              onClick={refreshUsage}
              className="px-4 py-3 bg-gray-100 text-gray-800 rounded-lg hover:bg-gray-200 transition"
            >
              Refresh Usage
            </button>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <h2 className="text-2xl font-semibold">Your Tasks</h2>
            {tasks.length > 0 && (
              <span className="text-sm text-gray-600">
                {tasks.filter((task) => task.completed).length} / {tasks.length} completed
              </span>
            )}
          </div>
          <TaskList tasks={tasks} onUpdate={handleUpdateTask} onDelete={handleDeleteTask} />
        </div>

        {tasks.length > 0 && (
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-2xl font-semibold mb-4">Export Options</h2>
            <ExportMenu tasks={tasks} />
          </div>
        )}
      </div>
    </div>
  );
}
