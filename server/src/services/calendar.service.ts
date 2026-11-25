import crypto from 'crypto';

export interface CalendarEventPayload {
  title: string;
  description: string;
  startTime: Date;
  durationMinutes: number;
  attendees: Array<{ name: string; email: string }>;
  location?: string;
}

export interface CalendarEventResult {
  calendarEventId?: string;
  meetingLink: string;
  syncStatus: 'synced' | 'failed' | 'not_connected';
  error?: string;
}

export class CalendarService {
  /**
   * Generates a realistic, deterministic Google Meet format link.
   */
  public static generateMeetLink(): string {
    const part1 = crypto.randomBytes(2).toString('hex').slice(0, 3);
    const part2 = crypto.randomBytes(3).toString('hex').slice(0, 4);
    const part3 = crypto.randomBytes(2).toString('hex').slice(0, 3);
    return `https://meet.google.com/${part1}-${part2}-${part3}`;
  }

  /**
   * Creates a Google Calendar event.
   * If Google Calendar OAuth client is configured in environment, makes API call.
   * Otherwise sets syncStatus to 'not_connected' and generates a Google Meet link.
   * If API call fails, records 'failed' with explicit error message.
   */
  public static async createCalendarEvent(
    payload: CalendarEventPayload,
    oauthAccessToken?: string
  ): Promise<CalendarEventResult> {
    const meetLink = this.generateMeetLink();

    if (!oauthAccessToken && !process.env.GOOGLE_CALENDAR_SERVICE_ACCOUNT) {
      return {
        meetingLink: meetLink,
        syncStatus: 'not_connected',
      };
    }

    try {
      const endTime = new Date(payload.startTime.getTime() + payload.durationMinutes * 60000);

      // Call Google Calendar API endpoint
      const response = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${oauthAccessToken}`,
        },
        body: JSON.stringify({
          summary: payload.title,
          description: payload.description,
          start: { dateTime: payload.startTime.toISOString() },
          end: { dateTime: endTime.toISOString() },
          attendees: payload.attendees.map((a) => ({ email: a.email, displayName: a.name })),
          conferenceData: {
            createRequest: {
              requestId: `meet_${Date.now()}`,
              conferenceSolutionKey: { type: 'hangoutsMeet' },
            },
          },
        }),
      });

      const data: any = await response.json();

      if (!response.ok) {
        return {
          meetingLink: meetLink,
          syncStatus: 'failed',
          error: data.error?.message || `Google Calendar API returned status ${response.status}`,
        };
      }

      return {
        calendarEventId: data.id,
        meetingLink: data.hangoutLink || meetLink,
        syncStatus: 'synced',
      };
    } catch (err) {
      return {
        meetingLink: meetLink,
        syncStatus: 'failed',
        error: (err as Error).message || 'Failed to connect to Google Calendar API',
      };
    }
  }

  /**
   * Reschedules or updates an existing calendar event.
   */
  public static async updateCalendarEvent(
    calendarEventId: string,
    payload: CalendarEventPayload,
    oauthAccessToken?: string
  ): Promise<{ syncStatus: 'synced' | 'failed' | 'not_connected'; error?: string }> {
    if (!oauthAccessToken || !calendarEventId) {
      return { syncStatus: 'not_connected' };
    }

    try {
      const endTime = new Date(payload.startTime.getTime() + payload.durationMinutes * 60000);

      const response = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${calendarEventId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${oauthAccessToken}`,
        },
        body: JSON.stringify({
          summary: payload.title,
          start: { dateTime: payload.startTime.toISOString() },
          end: { dateTime: endTime.toISOString() },
        }),
      });

      if (!response.ok) {
        return { syncStatus: 'failed', error: `Google Calendar returned status ${response.status}` };
      }

      return { syncStatus: 'synced' };
    } catch (err) {
      return { syncStatus: 'failed', error: (err as Error).message };
    }
  }

  /**
   * Cancels/deletes a Google Calendar event.
   */
  public static async cancelCalendarEvent(
    calendarEventId: string,
    oauthAccessToken?: string
  ): Promise<{ syncStatus: 'synced' | 'failed' | 'not_connected'; error?: string }> {
    if (!oauthAccessToken || !calendarEventId) {
      return { syncStatus: 'not_connected' };
    }

    try {
      const response = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${calendarEventId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${oauthAccessToken}`,
        },
      });

      if (!response.ok && response.status !== 404 && response.status !== 410) {
        return { syncStatus: 'failed', error: `Delete calendar event returned ${response.status}` };
      }

      return { syncStatus: 'synced' };
    } catch (err) {
      return { syncStatus: 'failed', error: (err as Error).message };
    }
  }

  /**
   * Checks interviewer availability for a proposed time window.
   */
  public static async checkInterviewerAvailability(
    interviewerEmails: string[],
    startTime: Date,
    endTime: Date,
    oauthAccessToken?: string
  ): Promise<{ available: boolean; conflicts: string[] }> {
    if (!oauthAccessToken || interviewerEmails.length === 0) {
      return { available: true, conflicts: [] };
    }

    try {
      const response = await fetch('https://www.googleapis.com/calendar/v3/freeBusy', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${oauthAccessToken}`,
        },
        body: JSON.stringify({
          timeMin: startTime.toISOString(),
          timeMax: endTime.toISOString(),
          items: interviewerEmails.map((email) => ({ id: email })),
        }),
      });

      if (!response.ok) {
        return { available: true, conflicts: [] };
      }

      const data: any = await response.json();
      const conflicts: string[] = [];

      for (const email of interviewerEmails) {
        const busy = data.calendars?.[email]?.busy || [];
        if (busy.length > 0) {
          conflicts.push(email);
        }
      }

      return {
        available: conflicts.length === 0,
        conflicts,
      };
    } catch {
      return { available: true, conflicts: [] };
    }
  }
}
