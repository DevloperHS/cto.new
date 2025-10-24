'use client';

import { useState } from 'react';
import type { Task, Priority, Category } from '@/lib/db';

interface TaskCardProps {
  task: Task;
  onUpdate: (id: string, updates: Partial<Task>) => void;
  onDelete: (id: string) => void;
}

const priorityColors = {
  high: 'bg-red-100 text-red-800 border-red-300',
  medium: 'bg-yellow-100 text-yellow-800 border-yellow-300',
  low: 'bg-green-100 text-green-800 border-green-300',
};

const categoryColors = {
  work: 'bg-blue-100 text-blue-800',
  personal: 'bg-purple-100 text-purple-800',
  urgent: 'bg-red-100 text-red-800',
};

export default function TaskCard({ task, onUpdate, onDelete }: TaskCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedText, setEditedText] = useState(task.taskText);
  const [editedPriority, setEditedPriority] = useState(task.priority);
  const [editedCategory, setEditedCategory] = useState(task.category);
  const [editedDueDate, setEditedDueDate] = useState(task.dueDate || '');
  const [editedDueTime, setEditedDueTime] = useState(task.dueTime || '');

  const handleSave = () => {
    onUpdate(task.id, {
      taskText: editedText,
      priority: editedPriority,
      category: editedCategory,
      dueDate: editedDueDate || null,
      dueTime: editedDueTime || null,
    });
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditedText(task.taskText);
    setEditedPriority(task.priority);
    setEditedCategory(task.category);
    setEditedDueDate(task.dueDate || '');
    setEditedDueTime(task.dueTime || '');
    setIsEditing(false);
  };

  return (
    <div className={`border rounded-lg p-4 space-y-3 transition-all ${
      task.completed ? 'bg-gray-50 opacity-75' : 'bg-white'
    } ${priorityColors[task.priority]}`}>
      <div className="flex items-start gap-3">
        <input
          type="checkbox"
          checked={task.completed}
          onChange={(e) => onUpdate(task.id, { completed: e.target.checked })}
          className="mt-1 h-5 w-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
        />

        <div className="flex-1 space-y-2">
          {isEditing ? (
            <textarea
              value={editedText}
              onChange={(e) => setEditedText(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
              rows={2}
            />
          ) : (
            <p className={`text-gray-900 ${task.completed ? 'line-through' : ''}`}>
              {task.taskText}
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            {isEditing ? (
              <>
                <select
                  value={editedPriority}
                  onChange={(e) => setEditedPriority(e.target.value as Priority)}
                  className="px-3 py-1 text-xs font-semibold rounded-full border"
                >
                  <option value="high">High Priority</option>
                  <option value="medium">Medium Priority</option>
                  <option value="low">Low Priority</option>
                </select>

                <select
                  value={editedCategory}
                  onChange={(e) => setEditedCategory(e.target.value as Category)}
                  className="px-3 py-1 text-xs font-semibold rounded-full border"
                >
                  <option value="work">Work</option>
                  <option value="personal">Personal</option>
                  <option value="urgent">Urgent</option>
                </select>

                <input
                  type="date"
                  value={editedDueDate}
                  onChange={(e) => setEditedDueDate(e.target.value)}
                  className="px-3 py-1 text-xs border rounded-md"
                />

                <input
                  type="time"
                  value={editedDueTime}
                  onChange={(e) => setEditedDueTime(e.target.value)}
                  className="px-3 py-1 text-xs border rounded-md"
                />
              </>
            ) : (
              <>
                <span className={`px-3 py-1 text-xs font-semibold rounded-full ${priorityColors[task.priority]}`}>
                  {task.priority.charAt(0).toUpperCase() + task.priority.slice(1)} Priority
                </span>

                <span className={`px-3 py-1 text-xs font-semibold rounded-full ${categoryColors[task.category]}`}>
                  {task.category.charAt(0).toUpperCase() + task.category.slice(1)}
                </span>

                {task.dueDate && (
                  <span className="px-3 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800">
                    📅 {new Date(task.dueDate).toLocaleDateString()}
                    {task.dueTime && ` at ${task.dueTime}`}
                  </span>
                )}
              </>
            )}
          </div>
        </div>

        <div className="flex gap-2">
          {isEditing ? (
            <>
              <button
                onClick={handleSave}
                className="text-green-600 hover:text-green-800 font-medium"
                title="Save"
              >
                ✓
              </button>
              <button
                onClick={handleCancel}
                className="text-gray-600 hover:text-gray-800 font-medium"
                title="Cancel"
              >
                ✕
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => setIsEditing(true)}
                className="text-blue-600 hover:text-blue-800 font-medium"
                title="Edit"
              >
                ✎
              </button>
              <button
                onClick={() => {
                  if (confirm('Are you sure you want to delete this task?')) {
                    onDelete(task.id);
                  }
                }}
                className="text-red-600 hover:text-red-800 font-medium"
                title="Delete"
              >
                🗑
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
