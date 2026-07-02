import { db } from './database';
import { AINudge, Session } from '../types';
import { v4 as uuidv4 } from 'uuid';
import axios from 'axios';

interface NudgeContext {
  mentorName: string;
  menteeName: string;
  skills: string[];
  sessionTopic?: string;
  previousNudges?: string[];
}

export class NudgeService {
  private isConfigured(): boolean {
    return !!process.env.OPENAI_API_KEY && !process.env.OPENAI_API_KEY.startsWith('sk-demo');
  }

  async generatePreSessionNudge(session: Session): Promise<AINudge[]> {
    const user = await this.getUserById(session.meta.menteeId);
    const mentor = await this.getUserById(session.meta.mentorId);

    const context: NudgeContext = {
      mentorName: mentor?.profile?.name || 'Your Mentor',
      menteeName: user?.profile?.name || 'You',
      skills: user?.skills?.map((s: any) => s.skillName) || []
    };

    const starterNudge = await this.generateNudge('starter', context, session);
    const resourceNudge = await this.generateNudge('resource', context, session);

    return [starterNudge, resourceNudge].filter(Boolean) as AINudge[];
  }

  async generateDuringSessionNudge(session: Session): Promise<AINudge> {
    const user = await this.getUserById(session.meta.menteeId);
    const mentor = await this.getUserById(session.meta.mentorId);

    const context: NudgeContext = {
      mentorName: mentor?.profile?.name || 'Your Mentor',
      menteeName: user?.profile?.name || 'You',
      skills: user?.skills?.map((s: any) => s.skillName) || []
    };

    return this.generateNudge('checkpoint', context, session);
  }

  async generatePostSessionNudge(session: Session): Promise<AINudge> {
    const user = await this.getUserById(session.meta.menteeId);
    const mentor = await this.getUserById(session.meta.mentorId);

    const context: NudgeContext = {
      mentorName: mentor?.profile?.name || 'Your Mentor',
      menteeName: user?.profile?.name || 'You',
      skills: user?.skills?.map((s: any) => s.skillName) || []
    };

    return this.generateNudge('checkpoint', context, session);
  }

  private async generateNudge(
    type: 'starter' | 'resource' | 'checkpoint',
    context: NudgeContext,
    session: Session
  ): Promise<AINudge | null> {
    const nudgeId = uuidv4();
    const now = new Date().toISOString();

    let systemPrompt: string;
    let userPrompt: string;

    switch (type) {
      case 'starter':
        systemPrompt = `You are an AI assistant helping to facilitate mentoring conversations. Generate a friendly, engaging conversation starter question that will help ${context.menteeName} get the most out of their mentoring session with ${context.mentorName}. The question should be specific to their skills (${context.skills.join(', ')}) and encourage meaningful discussion.`;
        userPrompt = `Generate a single conversation starter question for a mentoring session. Make it specific, actionable, and related to ${context.skills.join(' and ')}. Return only the question, no explanations.`;
        break;

      case 'resource':
        systemPrompt = `You are an AI assistant suggesting helpful learning resources. Based on the mentee's skills and goals, suggest a relevant learning resource, article, video, or exercise that would help them improve.`;
        userPrompt = `Suggest one specific learning resource (article, video, tutorial, or exercise) for someone learning ${context.skills.join(' and ')}. Include a brief description. Format: Resource Title - Description - URL (or "Free resource").`;
        break;

      case 'checkpoint':
        systemPrompt = `You are an AI assistant helping track mentoring progress. Generate a reflective checkpoint question that helps the mentee think about what they learned and what to focus on next.`;
        userPrompt = `Generate a reflective checkpoint question for after a mentoring session about ${context.skills.join(' and ')}. Make it thought-provoking and action-oriented. Return only the question.`;
        break;

      default:
        return null;
    }

    let content: string;

    if (this.isConfigured()) {
      try {
        const response = await axios.post(
          'https://api.openai.com/v1/chat/completions',
          {
            model: 'gpt-4',
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt }
            ],
            max_tokens: 200,
            temperature: 0.7
          },
          {
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`
            },
            timeout: 10000
          }
        );
        content = response.data.choices[0]?.message?.content?.trim() || this.getDefaultNudge(type);
      } catch (error) {
        console.error('OpenAI API error:', error);
        content = this.getDefaultNudge(type);
      }
    } else {
      content = this.getDefaultNudge(type);
    }

    const nudge: AINudge = {
      pk: `session#${session.sessionId}`,
      sk: `nudge#${nudgeId}`,
      type: 'nudge',
      nudgeId,
      sessionId: session.sessionId,
      userId: session.meta.menteeId,
      nudgeType: type,
      content,
      generatedAt: now
    };

    await db.putItem(nudge);

    return nudge;
  }

  private getDefaultNudge(type: 'starter' | 'resource' | 'checkpoint'): string {
    switch (type) {
      case 'starter':
        return 'What specific challenge are you currently facing that you hope to get guidance on today?';
      case 'resource':
        return 'The Official Documentation - A great starting point for any topic. https://developer.mozilla.org';
      case 'checkpoint':
        return 'What was the most valuable insight you gained from today\'s session? What will you do differently going forward?';
    }
  }

  async getNudgesForSession(sessionId: string): Promise<AINudge[]> {
    const nudges = await db.query({
      pk: `session#${sessionId}`,
      skPrefix: 'nudge#'
    });

    return nudges.sort((a: any, b: any) =>
      new Date(a.generatedAt).getTime() - new Date(b.generatedAt).getTime()
    );
  }

  async getNudgesForUser(userId: string): Promise<AINudge[]> {
    const sessions = await db.query({
      pk: 'SESSIONS'
    });

    const userSessions = sessions.filter((s: any) =>
      s.meta?.menteeId === userId || s.meta?.mentorId === userId
    );

    const allNudges: AINudge[] = [];

    for (const session of userSessions) {
      const nudges = await this.getNudgesForSession(session.sessionId);
      allNudges.push(...nudges);
    }

    return allNudges.sort((a, b) =>
      new Date(b.generatedAt).getTime() - new Date(a.generatedAt).getTime()
    ).slice(0, 50);
  }

  private async getUserById(userId: string): Promise<any> {
    const user = await db.getItem(`user#${userId}`, 'profile');
    return user;
  }
}

export const nudgeService = new NudgeService();
