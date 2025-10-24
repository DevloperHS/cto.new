import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { curateTasksWithGemini } from '@/lib/gemini';
import { DB } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const usage = await DB.getCurationUsage(session.user.id);
    
    if (usage.count >= 5) {
      return NextResponse.json(
        { 
          error: 'Daily limit reached',
          message: 'You have reached the free tier limit of 5 curations per day. Upgrade to premium for unlimited curations.',
        },
        { status: 429 }
      );
    }

    const { transcription } = await request.json();

    if (!transcription || typeof transcription !== 'string') {
      return NextResponse.json({ error: 'Transcription is required' }, { status: 400 });
    }

    const curatedTasks = await curateTasksWithGemini(transcription);

    const savedTasks = await DB.bulkReplaceTasks(session.user.id, curatedTasks);

    await DB.incrementCurationUsage(session.user.id);
    const updatedUsage = await DB.getCurationUsage(session.user.id);

    return NextResponse.json({
      tasks: savedTasks,
      usage: {
        count: updatedUsage.count,
        limit: 5,
        remaining: 5 - updatedUsage.count,
      },
    });
  } catch (error) {
    console.error('Curation error:', error);
    return NextResponse.json(
      { error: 'Failed to curate tasks', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const session = await auth();
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const usage = await DB.getCurationUsage(session.user.id);

    return NextResponse.json({
      usage: {
        count: usage.count,
        limit: 5,
        remaining: 5 - usage.count,
      },
    });
  } catch (error) {
    console.error('Get usage error:', error);
    return NextResponse.json(
      { error: 'Failed to get usage data' },
      { status: 500 }
    );
  }
}
