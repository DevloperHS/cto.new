import { GoogleGenerativeAI } from '@google/generative-ai';
import { Task } from './db';

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  throw new Error('GEMINI_API_KEY environment variable is required');
}

const genAI = new GoogleGenerativeAI(apiKey);

export async function curateTasksWithGemini(transcription: string): Promise<Omit<Task, 'id' | 'userId' | 'createdAt' | 'updatedAt'>[]> {
  const model = genAI.getGenerativeModel({ 
    model: 'gemini-2.0-flash-exp',
  });

  const prompt = `Parse this spoken text into actionable tasks. Prioritize by urgency (high/medium/low), categorize (work/personal/urgent), and suggest due dates and times when applicable.

Spoken text: "${transcription}"

Return ONLY a valid JSON array of tasks with this exact format:
[
  {
    "taskText": "specific actionable task",
    "priority": "high" | "medium" | "low",
    "category": "work" | "personal" | "urgent",
    "dueDate": "YYYY-MM-DD" or null,
    "dueTime": "HH:MM" or null,
    "completed": false
  }
]

Rules:
- Extract 3-10 actionable tasks
- Be specific and clear
- Priority: high for urgent/time-sensitive, medium for important, low for routine
- Category: work for professional tasks, personal for home/life, urgent for immediate action
- Due dates should be realistic based on context
- Return ONLY the JSON array, no other text`;

  try {
    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text();
    
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      throw new Error('Invalid response format from Gemini');
    }

    const tasks = JSON.parse(jsonMatch[0]);
    
    if (!Array.isArray(tasks)) {
      throw new Error('Response is not an array');
    }

    return tasks.map(task => ({
      taskText: task.taskText || task.task || '',
      priority: task.priority || 'medium',
      category: task.category || 'personal',
      dueDate: task.dueDate || null,
      dueTime: task.dueTime || null,
      completed: false,
    }));
  } catch (error) {
    console.error('Error curating tasks with Gemini:', error);
    throw new Error('Failed to curate tasks. Please try again.');
  }
}
