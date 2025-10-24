import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { DB, Task } from '@/lib/db';

type PartialTaskUpdate = Partial<Omit<Task, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>;

export async function GET() {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const tasks = await DB.getTasks(session.user.id);
  return NextResponse.json({ tasks });
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { taskText, priority, category, dueDate, dueTime } = await request.json();

    if (!taskText) {
      return NextResponse.json({ error: 'Task text is required' }, { status: 400 });
    }

    const task = await DB.createTask({
      userId: session.user.id,
      taskText,
      priority: priority || 'medium',
      category: category || 'personal',
      dueDate: dueDate || null,
      dueTime: dueTime || null,
      completed: false,
    });

    return NextResponse.json({ task }, { status: 201 });
  } catch (error) {
    console.error('Create task error:', error);
    return NextResponse.json({ error: 'Failed to create task' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id, updates } = await request.json();

    if (!id || !updates) {
      return NextResponse.json({ error: 'Task id and updates are required' }, { status: 400 });
    }

    const updatedTask = await DB.updateTask(id, session.user.id, updates as PartialTaskUpdate);

    return NextResponse.json({ task: updatedTask });
  } catch (error) {
    console.error('Update task error:', error);
    return NextResponse.json({ error: 'Failed to update task' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const url = new URL(request.url);
    const queryId = url.searchParams.get('id');
    let bodyId: string | undefined;

    if (!queryId && request.body) {
      try {
        const body = await request.json();
        bodyId = body?.id;
      } catch (error) {
        console.warn('Failed to parse delete task body', error);
      }
    }

    const id = queryId || bodyId;

    if (!id) {
      return NextResponse.json({ error: 'Task id is required' }, { status: 400 });
    }

    await DB.deleteTask(id, session.user.id);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete task error:', error);
    return NextResponse.json({ error: 'Failed to delete task' }, { status: 500 });
  }
}
