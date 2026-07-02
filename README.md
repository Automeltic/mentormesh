# MentorMesh

A dynamic micro-mentoring platform that transforms casual expertise exchange into a structured, scalable ecosystem.

## Overview

MentorMesh matches mentors and mentees on the fly by analyzing skill tags, career aspirations, and real-time availability. It schedules 15-minute "mentor-slots" that can be booked, rescheduled, or canceled through an intuitive calendar interface. AI nudges provide conversation starters, learning resources, and progress checkpoints, while a gamified streak system rewards consistent participation.

## Features

### Core Features
- **User Onboarding**: Sign up, add skills tags, career aspirations, and set availability preferences
- **Real-time Matching**: Algorithm matches mentors and mentees based on skill overlap, aspiration alignment, and availability
- **15-Minute Slot Booking**: Mentees book slots from mentor's available calendar
- **Interactive Calendar**: FullCalendar UI showing available slots, booked sessions, and past sessions
- **Session Management**: Start, join, and end sessions with basic video chat placeholder

### Advanced Features
- **Reschedule/Cancel**: Mentees can reschedule or cancel booked slots with constraints
- **AI Nudges**: Before session (conversation starters), during (resource suggestions), after (follow-up prompts)
- **Gamified Streak System**: Track consecutive days with sessions, display streaks, badges, leaderboards
- **Notifications**: Email and in-app notifications for upcoming sessions, cancellations, streak milestones

### Enterprise Features
- **Open REST API**: Public endpoints for external apps to create users, list slots, book sessions
- **Slack Integration**: Slash commands to find a mentor, book a slot, or check streak
- **Analytics Dashboard**: Admin view of platform usage, popular skills, session completion rates
- **Feedback System**: After session, both parties rate and leave feedback

## Technology Stack

### Backend
- **Runtime**: Node.js 20 LTS (AWS Lambda)
- **API Framework**: Express.js via serverless-http
- **Database**: Amazon DynamoDB (NoSQL)
- **Caching**: Amazon ElastiCache (Redis) for real-time availability
- **AI/NLP**: OpenAI GPT-4 API for nudges and custom ML matching
- **Auth**: AWS Cognito (OAuth 2.0 / JWT)

### Frontend
- **Framework**: React 18 with TypeScript
- **Styling**: Tailwind CSS
- **Calendar**: FullCalendar
- **State Management**: Redux Toolkit with RTK Query
- **Routing**: React Router v6

### Infrastructure
- **CI/CD**: GitHub Actions
- **Infrastructure as Code**: AWS CDK
- **Monitoring**: AWS CloudWatch, Sentry, PagerDuty

## Getting Started

### Prerequisites

- Node.js 20 LTS
- npm or yarn
- AWS account (for deployment)
- DynamoDB Local (for local development)
- Redis (for local development)

### Installation

1. Clone the repository:
```bash
git clone https://github.com/yourusername/mentormesh.git
cd mentormesh
```

2. Install backend dependencies:
```bash
cd src/api
npm install
```

3. Install frontend dependencies:
```bash
cd ../frontend
npm install
```

4. Install infrastructure dependencies:
```bash
cd ../infra
npm install
```

### Configuration

1. Copy the example environment file:
```bash
cp .env.example .env
```

2. Update the `.env` file with your configuration:
```env
AWS_REGION=us-east-1
DYNAMODB_TABLE=mentormesh-dev
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-super-secret-jwt-key
OPENAI_API_KEY=sk-your-openai-api-key
```

### Running Locally

1. Start DynamoDB Local:
```bash
docker run -p 8000:8000 amazon/dynamodb-local
```

2. Start Redis:
```bash
docker run -p 6379:6379 redis
```

3. Start the API server:
```bash
cd src/api
npm run dev
```

4. Start the frontend:
```bash
cd src/frontend
npm run dev
```

5. Open http://localhost:3000 in your browser

### Running Tests

```bash
# Unit tests
npm run test:unit

# Integration tests
npm run test:integration

# E2E tests
npm run test:e2e

# All tests
npm run test
```

## API Documentation

### Authentication
- `POST /api/v1/auth/register` - Create new user
- `POST /api/v1/auth/login` - Login user
- `GET /api/v1/auth/me` - Get current user profile
- `PUT /api/v1/auth/me` - Update profile
- `POST /api/v1/auth/me/skills` - Add a skill
- `DELETE /api/v1/auth/me/skills/:skillId` - Remove a skill

### Matching
- `POST /api/v1/match/request` - Find matching mentors
- `POST /api/v1/match/availability` - Add availability slot
- `GET /api/v1/match/availability` - List my availability
- `DELETE /api/v1/match/availability/:slotId` - Remove slot

### Sessions
- `GET /api/v1/sessions` - List my sessions
- `GET /api/v1/sessions/:sessionId` - Get session details
- `POST /api/v1/sessions/book` - Book a session
- `PATCH /api/v1/sessions/:sessionId` - Update session (reschedule/cancel/join/end)
- `POST /api/v1/sessions/:sessionId/feedback` - Submit feedback
- `GET /api/v1/sessions/:sessionId/nudges` - Get AI nudges for session

### Streaks & Leaderboard
- `GET /api/v1/streaks/me` - Get my streak info
- `GET /api/v1/streaks/milestones` - Get streak milestones
- `GET /api/v1/leaderboard` - Get top streaks

### Dashboard
- `GET /api/v1/dashboard/sessions/upcoming` - Get upcoming sessions
- `GET /api/v1/dashboard/sessions/past` - Get past sessions
- `GET /api/v1/dashboard/stats` - Get user stats

## Deployment

### Deploy to AWS

1. Configure AWS credentials:
```bash
aws configure
```

2. Deploy the infrastructure:
```bash
cd infra
npm run deploy
```

3. Deploy the API:
```bash
cd src/api
npm run deploy
```

4. Deploy the frontend:
```bash
cd src/frontend
npm run build
# Upload the dist folder to S3
```

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Acknowledgments

- FullCalendar for the calendar component
- OpenAI for AI nudges
- AWS for cloud infrastructure
- All contributors and beta testers
