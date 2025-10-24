export type Priority = 'high' | 'medium' | 'low';
export type Category = 'work' | 'personal' | 'urgent';

export interface Task {
  id: string;
  userId: string;
  taskText: string;
  priority: Priority;
  category: Category;
  dueDate: string | null;
  dueTime: string | null;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CurationUsage {
  userId: string;
  date: string;
  count: number;
}

declare global {
  var __TASK_STORE__: Map<string, Task[]> | undefined;
  var __CURATION_STORE__: Map<string, CurationUsage> | undefined;
}

const tasksStore = globalThis.__TASK_STORE__ ?? new Map<string, Task[]>();
const curationUsageStore = globalThis.__CURATION_STORE__ ?? new Map<string, CurationUsage>();

if (!globalThis.__TASK_STORE__) {
  globalThis.__TASK_STORE__ = tasksStore;
}

if (!globalThis.__CURATION_STORE__) {
  globalThis.__CURATION_STORE__ = curationUsageStore;
}

const createTimestamp = () => new Date().toISOString();

const ensureTasksMap = (userId: string) => {
  if (!tasksStore.has(userId)) {
    tasksStore.set(userId, []);
  }
  return tasksStore.get(userId)!;
};

export class DB {
  static async getTasks(userId: string): Promise<Task[]> {
    return ensureTasksMap(userId);
  }

  static async createTask(task: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>): Promise<Task> {
    const timestamp = createTimestamp();
    const newTask: Task = {
      ...task,
      id: crypto.randomUUID(),
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    const userTasks = ensureTasksMap(task.userId);
    userTasks.unshift(newTask);
    tasksStore.set(task.userId, userTasks);
    return newTask;
  }

  static async bulkReplaceTasks(userId: string, tasks: Omit<Task, 'id' | 'userId' | 'createdAt' | 'updatedAt'>[]): Promise<Task[]> {
    const mapped: Task[] = tasks.map((task) => ({
      id: crypto.randomUUID(),
      userId,
      taskText: task.taskText,
      priority: task.priority,
      category: task.category,
      dueDate: task.dueDate,
      dueTime: task.dueTime,
      completed: task.completed,
      createdAt: createTimestamp(),
      updatedAt: createTimestamp(),
    }));

    tasksStore.set(userId, mapped);
    return mapped;
  }

  static async updateTask(id: string, userId: string, updates: Partial<Task>): Promise<Task> {
    const userTasks = ensureTasksMap(userId);
    const index = userTasks.findIndex((task) => task.id === id);

    if (index === -1) {
      throw new Error('Task not found');
    }

    const updatedTask: Task = {
      ...userTasks[index],
      ...updates,
      updatedAt: createTimestamp(),
    };

    userTasks[index] = updatedTask;
    tasksStore.set(userId, userTasks);
    return updatedTask;
  }

  static async deleteTask(id: string, userId: string): Promise<void> {
    const userTasks = ensureTasksMap(userId).filter((task) => task.id !== id);
    tasksStore.set(userId, userTasks);
  }

  static async getCurationUsage(userId: string): Promise<CurationUsage> {
    const today = new Date().toISOString().split('T')[0];
    const key = `${userId}-${today}`;
    return curationUsageStore.get(key) ?? { userId, date: today, count: 0 };
  }

  static async incrementCurationUsage(userId: string): Promise<CurationUsage> {
    const today = new Date().toISOString().split('T')[0];
    const current = await this.getCurationUsage(userId);
    const updated: CurationUsage = {
      userId,
      date: today,
      count: current.count + 1,
    };

    const key = `${userId}-${today}`;
    curationUsageStore.set(key, updated);
    return updated;
  }
}
