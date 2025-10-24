# Contributing to Real-Time Voice Chat with Gemini

Thank you for your interest in contributing! This document provides guidelines and best practices for contributing to this project.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Workflow](#development-workflow)
- [Coding Standards](#coding-standards)
- [Testing Strategy](#testing-strategy)
- [Commit Guidelines](#commit-guidelines)
- [Pull Request Process](#pull-request-process)
- [Ticket Workflow](#ticket-workflow)

## Code of Conduct

### Our Standards

- **Be respectful**: Treat everyone with respect and kindness
- **Be collaborative**: Work together and help each other
- **Be constructive**: Provide helpful feedback and suggestions
- **Be inclusive**: Welcome contributors of all backgrounds and skill levels

### Unacceptable Behavior

- Harassment, discrimination, or offensive comments
- Trolling or personal attacks
- Publishing others' private information
- Other conduct that would be unprofessional

## Getting Started

### Prerequisites

Before contributing, ensure you have:

- Node.js 18.x or higher
- Git installed and configured
- A Google Cloud account with Gemini API access (for testing)
- Familiarity with TypeScript, React, and Next.js

### Initial Setup

1. **Fork the repository**

Click the "Fork" button on GitHub to create your own copy.

2. **Clone your fork**

```bash
git clone https://github.com/YOUR_USERNAME/repository-name.git
cd repository-name
```

3. **Add upstream remote**

```bash
git remote add upstream https://github.com/ORIGINAL_OWNER/repository-name.git
```

4. **Install dependencies**

```bash
npm install
```

5. **Set up environment variables**

Copy `.env.example` to `.env.local` and add your API keys:

```bash
cp .env.example .env.local
```

6. **Run the development server**

```bash
npm run dev
```

## Development Workflow

### Branch Naming

Create a descriptive branch for your work:

```bash
git checkout -b feature/add-new-audio-codec
git checkout -b fix/webrtc-connection-issue
git checkout -b docs/update-readme
git checkout -b refactor/audio-processing
```

**Branch naming conventions**:
- `feature/` - New features
- `fix/` - Bug fixes
- `docs/` - Documentation changes
- `refactor/` - Code refactoring
- `test/` - Test additions or modifications
- `chore/` - Maintenance tasks

### Keeping Your Branch Updated

Regularly sync with the upstream repository:

```bash
git fetch upstream
git rebase upstream/main
```

### Making Changes

1. Make your changes in your feature branch
2. Test your changes thoroughly
3. Run linting and type checking
4. Commit your changes with meaningful messages
5. Push to your fork
6. Create a pull request

## Coding Standards

### TypeScript

- **Use TypeScript**: All new code must be written in TypeScript
- **Strict mode**: Enable strict type checking
- **No `any`**: Avoid using `any` type; use proper types or `unknown`
- **Export types**: Export interfaces and types for reusability

**Example**:

```typescript
// ✅ Good
interface AudioConfig {
  sampleRate: number;
  channelCount: number;
  bitrate: number;
}

function setupAudio(config: AudioConfig): MediaStream {
  // Implementation
}

// ❌ Bad
function setupAudio(config: any) {
  // Implementation
}
```

### React Components

- **Functional components**: Use function components with hooks
- **TypeScript props**: Define prop types with interfaces
- **Component naming**: Use PascalCase
- **File naming**: Match component name (e.g., `AudioPlayer.tsx`)

**Example**:

```typescript
// ✅ Good
interface AudioPlayerProps {
  stream: MediaStream;
  onError?: (error: Error) => void;
}

export function AudioPlayer({ stream, onError }: AudioPlayerProps) {
  // Implementation
}

// ❌ Bad
export default function audioPlayer(props: any) {
  // Implementation
}
```

### Next.js Conventions

- **App Router**: Use App Router structure (`app/` directory)
- **Server vs Client**: Clearly distinguish server and client components
- **File naming**:
  - `page.tsx` for pages
  - `layout.tsx` for layouts
  - `route.ts` for API routes
  - `loading.tsx` for loading states
  - `error.tsx` for error boundaries

**Example**:

```typescript
// app/page.tsx (Server Component by default)
export default function HomePage() {
  return <div>Home</div>;
}

// app/components/AudioRecorder.tsx (Client Component)
'use client';

import { useState } from 'react';

export function AudioRecorder() {
  const [isRecording, setIsRecording] = useState(false);
  // Implementation
}
```

### Code Style

- **Formatting**: Use Prettier (configured in `.prettierrc`)
- **Linting**: Follow ESLint rules (configured in `.eslintrc.js`)
- **Indentation**: 2 spaces
- **Quotes**: Single quotes for strings
- **Semicolons**: Required
- **Line length**: Maximum 100 characters (soft limit)

**Run formatters**:

```bash
npm run lint        # Check for linting errors
npm run lint:fix    # Auto-fix linting errors
npm run format      # Format code with Prettier
```

### Naming Conventions

- **Variables/Functions**: camelCase (`audioStream`, `setupConnection`)
- **Components**: PascalCase (`AudioPlayer`, `ConnectionStatus`)
- **Constants**: UPPER_SNAKE_CASE (`MAX_BITRATE`, `DEFAULT_SAMPLE_RATE`)
- **Types/Interfaces**: PascalCase (`AudioConfig`, `WebRTCConnection`)
- **Files**: kebab-case for utilities (`audio-utils.ts`, `webrtc-helper.ts`)
- **Private methods**: Prefix with `_` (`_handleError`, `_cleanupResources`)

### Comments and Documentation

- **JSDoc**: Use for exported functions and complex logic
- **Inline comments**: Explain "why", not "what"
- **TODO comments**: Include ticket reference

**Example**:

```typescript
/**
 * Establishes a WebRTC peer connection with the Gemini API.
 * 
 * @param config - Configuration for the peer connection
 * @returns Promise resolving to the established connection
 * @throws {ConnectionError} If connection fails after retries
 */
export async function createPeerConnection(
  config: RTCConfiguration
): Promise<RTCPeerConnection> {
  // Implementation
  
  // TODO(#123): Add reconnection logic for network interruptions
}
```

### Error Handling

- **Custom errors**: Create specific error classes
- **Try-catch**: Use for async operations
- **Error boundaries**: Implement for React components
- **User-friendly messages**: Don't expose internal errors to users

**Example**:

```typescript
// ✅ Good
class WebRTCConnectionError extends Error {
  constructor(message: string, public readonly cause?: Error) {
    super(message);
    this.name = 'WebRTCConnectionError';
  }
}

async function connectWebRTC() {
  try {
    // Connection logic
  } catch (error) {
    throw new WebRTCConnectionError(
      'Failed to establish WebRTC connection',
      error as Error
    );
  }
}

// ❌ Bad
async function connectWebRTC() {
  // No error handling
}
```

### Async/Await

- **Prefer async/await**: Over promise chains
- **Handle errors**: Always use try-catch with async
- **Avoid blocking**: Don't await unnecessarily in loops

**Example**:

```typescript
// ✅ Good
async function processAudio(chunks: AudioChunk[]) {
  try {
    const results = await Promise.all(
      chunks.map(chunk => processChunk(chunk))
    );
    return results;
  } catch (error) {
    console.error('Audio processing failed:', error);
    throw error;
  }
}

// ❌ Bad
async function processAudio(chunks: AudioChunk[]) {
  const results = [];
  for (const chunk of chunks) {
    results.push(await processChunk(chunk)); // Serial instead of parallel
  }
  return results;
}
```

## Testing Strategy

### Testing Philosophy

- **Test behavior, not implementation**: Focus on what code does, not how
- **Coverage goals**: Aim for >80% code coverage
- **Test pyramid**: More unit tests, fewer integration tests, minimal E2E tests

### Test Types

#### Unit Tests

Test individual functions and components in isolation.

**Framework**: Jest + React Testing Library

**Location**: Co-located with source files (`*.test.ts`, `*.test.tsx`)

**Example**:

```typescript
// lib/audio-utils.test.ts
import { calculateBitrate } from './audio-utils';

describe('calculateBitrate', () => {
  it('should return correct bitrate for speech quality', () => {
    const result = calculateBitrate('speech');
    expect(result).toBe(64000);
  });

  it('should throw error for invalid quality level', () => {
    expect(() => calculateBitrate('invalid')).toThrow();
  });
});
```

**Run tests**:

```bash
npm test                  # Run all tests
npm test:watch            # Run in watch mode
npm test:coverage         # Generate coverage report
```

#### Integration Tests

Test interaction between multiple components or modules.

**Example**:

```typescript
// lib/webrtc/connection.integration.test.ts
import { createConnection, sendAudio } from './connection';

describe('WebRTC Connection', () => {
  it('should establish connection and send audio', async () => {
    const connection = await createConnection(mockConfig);
    const result = await sendAudio(connection, mockAudioData);
    
    expect(connection.connectionState).toBe('connected');
    expect(result.bytesSent).toBeGreaterThan(0);
  });
});
```

#### End-to-End Tests

Test complete user workflows.

**Framework**: Playwright (recommended) or Cypress

**Location**: `e2e/` directory

**Example**:

```typescript
// e2e/voice-chat.spec.ts
import { test, expect } from '@playwright/test';

test('user can start voice chat', async ({ page }) => {
  await page.goto('/');
  
  // Grant microphone permission
  await page.context().grantPermissions(['microphone']);
  
  // Click start button
  await page.click('[data-testid="start-chat"]');
  
  // Verify connection status
  await expect(page.locator('[data-testid="status"]'))
    .toHaveText('Connected');
});
```

**Run E2E tests**:

```bash
npm run test:e2e          # Run E2E tests
npm run test:e2e:ui       # Run with UI
```

### Testing Best Practices

1. **Use test IDs**: Add `data-testid` attributes for reliable selectors
2. **Mock external dependencies**: Mock API calls, WebRTC APIs, etc.
3. **Test edge cases**: Include error scenarios, boundary values
4. **Keep tests focused**: One concept per test
5. **Use descriptive names**: Test names should describe behavior
6. **Clean up**: Close connections, clear timers, reset state

**Example mocks**:

```typescript
// __mocks__/webrtc.ts
export const mockRTCPeerConnection = {
  createOffer: jest.fn().mockResolvedValue({}),
  setLocalDescription: jest.fn().mockResolvedValue(undefined),
  close: jest.fn(),
};

// In test file
jest.mock('@/lib/webrtc', () => ({
  createPeerConnection: jest.fn(() => mockRTCPeerConnection),
}));
```

### Testing Requirements

Before submitting a PR:

- [ ] All tests pass
- [ ] New features have tests
- [ ] Bug fixes have regression tests
- [ ] Coverage doesn't decrease
- [ ] No console errors or warnings

## Commit Guidelines

### Commit Message Format

Follow the [Conventional Commits](https://www.conventionalcommits.org/) specification:

```
<type>(<scope>): <subject>

<body>

<footer>
```

**Types**:
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, no logic change)
- `refactor`: Code refactoring
- `test`: Adding or updating tests
- `chore`: Maintenance tasks

**Examples**:

```
feat(audio): add support for Opus codec configuration

- Add bitrate and complexity settings
- Update audio constraints interface
- Add tests for new configuration options

Closes #123
```

```
fix(webrtc): resolve connection timeout issue

The peer connection was timing out due to missing ICE candidates.
Added explicit ICE gathering completion check.

Fixes #456
```

```
docs(readme): update setup instructions

- Add Node.js version requirement
- Clarify environment variable setup
- Add troubleshooting section
```

### Commit Best Practices

- **Atomic commits**: One logical change per commit
- **Clear messages**: Descriptive subject lines
- **Imperative mood**: "Add feature" not "Added feature"
- **Reference issues**: Include ticket numbers
- **Keep subject short**: Max 72 characters

## Pull Request Process

### Before Submitting

1. **Update from main**:
```bash
git fetch upstream
git rebase upstream/main
```

2. **Run all checks**:
```bash
npm run lint
npm run type-check
npm test
npm run build
```

3. **Review your changes**:
```bash
git diff main
```

### PR Title and Description

**Title format**: Same as commit messages

```
feat(audio): add support for Opus codec configuration
```

**Description template**:

```markdown
## Description
Brief description of what this PR does.

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Related Issues
Closes #123

## Changes
- Detailed list of changes
- Another change
- Yet another change

## Testing
- [ ] Unit tests added/updated
- [ ] Integration tests added/updated
- [ ] Manual testing completed

## Screenshots (if applicable)
[Add screenshots here]

## Checklist
- [ ] Code follows project style guidelines
- [ ] Self-review completed
- [ ] Comments added for complex code
- [ ] Documentation updated
- [ ] No new warnings or errors
- [ ] Tests added and passing
```

### Review Process

1. **Submit PR**: Create pull request to `main` branch
2. **Automated checks**: CI runs linting, tests, build
3. **Code review**: Maintainer reviews your code
4. **Address feedback**: Make requested changes
5. **Approval**: Maintainer approves PR
6. **Merge**: Maintainer merges your PR

### Review Expectations

- Be patient: Reviews may take a few days
- Be responsive: Address feedback promptly
- Be open: Accept constructive criticism
- Be collaborative: Work with reviewers to improve code

## Ticket Workflow

### Ticket Lifecycle

1. **Open**: New ticket created
2. **Triaged**: Reviewed and prioritized by maintainers
3. **In Progress**: Someone is working on it
4. **In Review**: PR submitted and under review
5. **Done**: PR merged and ticket closed

### Claiming a Ticket

1. Check the ticket isn't already assigned
2. Comment that you'd like to work on it
3. Wait for maintainer confirmation
4. Create your feature branch
5. Start development

### Ticket Labels

- `good first issue`: Suitable for newcomers
- `help wanted`: Maintainers need assistance
- `bug`: Something isn't working
- `enhancement`: New feature or improvement
- `documentation`: Documentation improvements
- `priority: high`: Urgent issues
- `blocked`: Waiting on something else

### Updating Tickets

Keep tickets updated with your progress:

- Comment when you start work
- Ask questions if blocked
- Link your PR when ready
- Close ticket when PR is merged

### Creating Tickets

When creating a new ticket:

1. **Search first**: Check if issue already exists
2. **Use template**: Fill out the issue template
3. **Be specific**: Provide detailed description
4. **Include context**: Steps to reproduce, expected behavior
5. **Add labels**: Appropriate labels and priority

**Bug report template**:

```markdown
## Description
Clear description of the bug

## Steps to Reproduce
1. Go to '...'
2. Click on '...'
3. See error

## Expected Behavior
What should happen

## Actual Behavior
What actually happens

## Environment
- Browser: Chrome 120
- OS: macOS 14
- Node version: 18.17.0

## Additional Context
Any other relevant information
```

## Additional Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [React Documentation](https://react.dev)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [WebRTC Documentation](https://webrtc.org/getting-started/overview)
- [Testing Library](https://testing-library.com/docs/)

## Questions?

If you have questions:

1. Check existing documentation
2. Search closed issues
3. Ask in discussions
4. Reach out to maintainers

Thank you for contributing! 🎉
