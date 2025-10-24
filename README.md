# Voice Task Curator MVP

A hands-free task management application where users speak tasks, the app transcribes them, and Google Gemini 2.0 Flash curates them into a smart, prioritized task list with export capabilities.

## Features

- 🎤 **Voice Recording**: Browser-native Web Speech API for real-time transcription
- 🤖 **AI Curation**: Powered by Google Gemini 2.0 Flash to parse, prioritize, and categorize tasks
- ✅ **Task Management**: Interactive task cards with inline editing, completion tracking, and deletion
- 📊 **Smart Categorization**: Automatic priority (High/Medium/Low) and category (Work/Personal/Urgent) assignment
- 📅 **Due Date Suggestions**: AI-powered due date and time recommendations
- 💾 **Export Options**: JSON download with placeholders for Todoist and Google Calendar integration
- 🔒 **Authentication**: NextAuth.js with email/password and Google OAuth
- 🎯 **Free Tier**: 5 curations per day per user

## Tech Stack

- **Frontend**: Next.js 15 (App Router)
- **Styling**: Tailwind CSS 4
- **AI**: Google Gemini 2.0 Flash via @google/generative-ai
- **Voice**: Web Speech API (browser-native SpeechRecognition)
- **Auth**: NextAuth.js v5 Beta
- **Database**: In-memory storage (with Supabase support for production)
- **Deployment**: Vercel-ready

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm/yarn/pnpm
- Google Gemini API key ([Get one here](https://ai.google.dev/))

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd voice-task-curator
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:

Create a `.env.local` file in the project root:

```env
# Required
GEMINI_API_KEY=your_gemini_api_key_here
NEXTAUTH_SECRET=your_nextauth_secret_here
NEXTAUTH_URL=http://localhost:3000

# Optional: Google OAuth
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

# Optional: Supabase (for production database)
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_anon_key
```

To generate `NEXTAUTH_SECRET`:
```bash
openssl rand -base64 32
```

4. Run the development server:
```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser

## Usage

1. **Sign Up/Sign In**: Create an account using email/password or Google OAuth
2. **Record Voice**: Click the microphone button to start recording your tasks
3. **Edit Transcription**: Manually edit the transcription textarea if needed
4. **Curate with AI**: Click "Curate with AI" to process your tasks with Gemini
5. **Manage Tasks**: 
   - Check/uncheck to mark complete
   - Click edit icon (✎) to modify task details
   - Click delete icon (🗑) to remove tasks
6. **Export**: Download tasks as JSON or copy to clipboard

## Project Structure

```
voice-task-curator/
├── app/
│   ├── api/
│   │   ├── auth/[...nextauth]/  # NextAuth routes
│   │   ├── curate/              # AI curation endpoint
│   │   └── tasks/               # Task CRUD operations
│   ├── dashboard/               # Protected dashboard page
│   ├── layout.tsx               # Root layout with SessionProvider
│   ├── page.tsx                 # Landing/login page
│   └── globals.css              # Global styles
├── components/
│   ├── providers/
│   │   └── SessionProvider.tsx  # NextAuth session wrapper
│   ├── VoiceRecorder.tsx        # Voice recording component
│   ├── TaskCard.tsx             # Individual task item
│   ├── TaskList.tsx             # Task list display
│   ├── ExportMenu.tsx           # Export functionality
│   └── DashboardClient.tsx      # Client-side dashboard logic
├── lib/
│   ├── auth.ts                  # NextAuth configuration
│   ├── db.ts                    # Database operations
│   ├── gemini.ts                # Gemini AI client
│   └── user-store.ts            # In-memory user storage
├── types/
│   └── next-auth.d.ts           # NextAuth type extensions
├── middleware.ts                # Route protection
└── .env.local                   # Environment variables
```

## API Routes

### `POST /api/curate`
Curate tasks from transcription using Gemini AI.

**Request:**
```json
{
  "transcription": "string"
}
```

**Response:**
```json
{
  "tasks": [...],
  "usage": {
    "count": 1,
    "limit": 5,
    "remaining": 4
  }
}
```

### `GET /api/tasks`
Fetch all tasks for the authenticated user.

### `POST /api/tasks`
Create a new task.

### `PATCH /api/tasks`
Update an existing task.

### `DELETE /api/tasks`
Delete a task.

## Browser Compatibility

- **Chrome/Edge**: Full support ✅
- **Safari**: Full support ✅
- **Firefox**: Limited (no Web Speech API) ⚠️

For best experience, use Chrome, Edge, or Safari.

## Free Tier Limits

- 5 AI curations per day per user
- Unlimited manual task creation/editing
- In-memory storage (persists during server runtime)

## Production Deployment

### Vercel

1. Push your code to GitHub/GitLab
2. Import project in Vercel
3. Add environment variables in Vercel dashboard
4. Deploy

### Environment Variables (Production)

Add these to your deployment platform:

- `GEMINI_API_KEY`
- `NEXTAUTH_SECRET`
- `NEXTAUTH_URL` (your production URL)
- `GOOGLE_CLIENT_ID` (optional)
- `GOOGLE_CLIENT_SECRET` (optional)
- `SUPABASE_URL` (optional, for persistent storage)
- `SUPABASE_ANON_KEY` (optional, for persistent storage)

### Database Setup (Optional)

For production with Supabase:

```sql
-- Users table (handled by NextAuth)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  name TEXT,
  password_hash TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tasks table
CREATE TABLE tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  task_text TEXT NOT NULL,
  priority TEXT CHECK (priority IN ('high', 'medium', 'low')),
  category TEXT CHECK (category IN ('work', 'personal', 'urgent')),
  due_date DATE,
  due_time TIME,
  completed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Curation usage tracking
CREATE TABLE curation_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  count INT DEFAULT 0,
  UNIQUE(user_id, date)
);

-- Enable Row Level Security
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE curation_usage ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view their own tasks" ON tasks
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own tasks" ON tasks
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own tasks" ON tasks
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own tasks" ON tasks
  FOR DELETE USING (auth.uid() = user_id);
```

## Development Commands

```bash
# Run development server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Run linter
npm run lint
```

## Future Enhancements

- [ ] Todoist OAuth integration
- [ ] Google Calendar OAuth integration
- [ ] Voice commands ("mark as urgent", "delete last task")
- [ ] PWA support for offline-first experience
- [ ] Premium tier with Stripe
- [ ] Task search and filtering
- [ ] Task sharing and collaboration
- [ ] Recurring tasks
- [ ] Task notes and attachments
- [ ] Mobile apps (React Native)

## Privacy & Security

- No audio file storage (transcription text only)
- HTTPS enforced in production
- Environment variables for secrets
- Row-level security on database
- Rate limiting on API routes
- Input sanitization

## License

MIT

## Acknowledgments

- Google Gemini AI Team for the Gemini 2.0 Flash API
- Next.js team for the excellent framework
- Vercel for hosting and deployment
