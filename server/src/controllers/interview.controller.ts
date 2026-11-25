import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { Interview, IInterview } from '../models/Interview.model.js';
import { Application } from '../models/Application.model.js';
import { Job } from '../models/Job.model.js';
import { User } from '../models/User.model.js';
import { CalendarService } from '../services/calendar.service.js';
import { NotificationService } from '../services/notification.service.js';
import { EmailService } from '../services/email.service.js';

const scheduleInterviewSchema = z.object({
  applicationId: z.string().min(1, 'Application ID is required'),
  title: z.string().min(2, 'Interview title is required'),
  roundType: z.enum([
    'screening',
    'technical',
    'behavioral',
    'system_design',
    'culture_fit',
    'executive',
  ]),
  scheduledAt: z.string().refine((val) => !isNaN(Date.parse(val)), 'Valid date-time is required'),
  durationMinutes: z.number().min(15).max(240).default(45),
  meetingLink: z.string().optional(),
  location: z.string().optional().default('Google Meet'),
  interviewers: z.array(
    z.object({
      userId: z.string(),
      name: z.string(),
      email: z.string().email(),
    })
  ).min(1, 'At least one interviewer must be selected'),
  instructions: z.string().optional().default(''),
});

const rescheduleSchema = z.object({
  scheduledAt: z.string().refine((val) => !isNaN(Date.parse(val)), 'Valid date-time is required'),
  durationMinutes: z.number().min(15).max(240).optional(),
  meetingLink: z.string().optional(),
  instructions: z.string().optional(),
});

const cancelSchema = z.object({
  reason: z.string().min(2, 'Cancellation reason is required'),
});

const feedbackSchema = z.object({
  ratings: z.object({
    technicalSkills: z.number().min(1).max(5),
    communication: z.number().min(1).max(5),
    roleSuitability: z.number().min(1).max(5),
  }),
  strengths: z.array(z.string()).default([]),
  concerns: z.array(z.string()).default([]),
  writtenFeedback: z.string().min(2, 'Written feedback is required'),
  recommendation: z.enum(['strong_hire', 'hire', 'no_hire', 'strong_no_hire']),
});

const finalOutcomeSchema = z.object({
  outcome: z.enum(['passed', 'failed', 'on_hold']),
  note: z.string().optional(),
  updateStage: z.boolean().default(true),
  sendEmailNotification: z.boolean().default(true),
});

const candidateResponseSchema = z.object({
  response: z.enum(['accepted', 'declined', 'reschedule_requested']),
  note: z.string().optional(),
});

/**
 * Schedule a new interview for a candidate.
 */
export async function scheduleInterview(req: Request, res: Response): Promise<void> {
  try {
    const currentWorkspaceId = req.workspace?._id?.toString() || req.user?.workspaceId?.toString();
    const parsed = scheduleInterviewSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const {
      applicationId,
      title,
      roundType,
      scheduledAt,
      durationMinutes,
      meetingLink,
      location,
      interviewers,
      instructions,
    } = parsed.data;

    const application = await Application.findById(applicationId);
    if (!application) {
      res.status(404).json({ success: false, message: 'Application not found' });
      return;
    }

    if (currentWorkspaceId && application.workspaceId.toString() !== currentWorkspaceId) {
      res.status(403).json({ success: false, message: 'Forbidden' });
      return;
    }

    const job = await Job.findById(application.jobId);
    if (!job) {
      res.status(404).json({ success: false, message: 'Job opening not found' });
      return;
    }

    const parsedDate = new Date(scheduledAt);

    // Create Calendar Event & generate Meeting Link
    const calendarResult = await CalendarService.createCalendarEvent({
      title: `${title} - ${application.candidateName} & ${job.title}`,
      description: instructions || `Interview for ${job.title} role at ${job.department}.`,
      startTime: parsedDate,
      durationMinutes,
      attendees: [
        { name: application.candidateName, email: application.candidateEmail },
        ...interviewers.map((i) => ({ name: i.name, email: i.email })),
      ],
      location,
    });

    const finalMeetingLink = meetingLink || calendarResult.meetingLink;

    // Create Interview Document
    const interview = new Interview({
      applicationId: application._id,
      jobId: job._id,
      candidateId: application.candidateId,
      workspaceId: application.workspaceId,
      title,
      roundType,
      status: 'scheduled',
      scheduledAt: parsedDate,
      durationMinutes,
      meetingLink: finalMeetingLink,
      location,
      interviewers: interviewers.map((i) => ({
        userId: new mongoose.Types.ObjectId(i.userId),
        name: i.name,
        email: i.email,
      })),
      instructions,
      candidateResponse: 'pending',
      calendarEventId: calendarResult.calendarEventId,
      calendarSyncStatus: calendarResult.syncStatus,
    });

    await interview.save();

    // Advance application status to interview if not already advanced
    if (['applied', 'screening', 'shortlisted'].includes(application.status)) {
      application.status = 'interview';
      application.statusTimeline.push({
        stage: 'interview',
        timestamp: new Date(),
        note: `Interview scheduled: ${title}`,
      });
    }

    // Log to application activity timeline
    application.activityTimeline.push({
      action: 'interview_scheduled',
      performedBy: req.user?.userId ? new mongoose.Types.ObjectId(req.user.userId) : undefined,
      performerName: req.user?.doc?.name || req.user?.email || 'Recruiter',
      timestamp: new Date(),
      details: `Scheduled ${title} for ${parsedDate.toLocaleString()}`,
      metadata: {
        interviewId: interview._id,
        scheduledAt: parsedDate,
        meetingLink: finalMeetingLink,
      },
    });

    await application.save();

    // Send In-app Notification and Email Invitation to Candidate
    await NotificationService.createNotification({
      userId: application.candidateId,
      workspaceId: application.workspaceId,
      type: 'interview_invitation',
      title: `Interview Invitation: ${title}`,
      message: `You have been scheduled for ${title} on ${parsedDate.toLocaleString()}. Meeting link: ${finalMeetingLink}`,
      link: '/applicant/dashboard',
      sendEmail: true,
      emailDetails: {
        to: application.candidateEmail,
        subject: `Interview Invitation: ${title} with ${job.department}`,
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #17141F;">
            <h2 style="color: #FF6B02;">Interview Scheduled</h2>
            <p>Hi ${application.candidateName},</p>
            <p>You have been invited to an interview for <strong>${job.title}</strong>.</p>
            <div style="background-color: #F5F3F7; padding: 16px; border-radius: 8px; margin: 16px 0;">
              <p><strong>Round:</strong> ${title}</p>
              <p><strong>Date & Time:</strong> ${parsedDate.toLocaleString()}</p>
              <p><strong>Duration:</strong> ${durationMinutes} minutes</p>
              <p><strong>Meeting Link:</strong> <a href="${finalMeetingLink}" style="color: #FF6B02; font-weight: bold;">${finalMeetingLink}</a></p>
              ${instructions ? `<p><strong>Instructions:</strong> ${instructions}</p>` : ''}
            </div>
            <p>Please log in to your candidate portal to accept or request a reschedule if needed.</p>
          </div>
        `,
      },
      metadata: { interviewId: interview._id, scheduledAt: parsedDate },
    });

    res.status(201).json({
      success: true,
      message: 'Interview scheduled successfully',
      data: interview,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to schedule interview',
      error: (error as Error).message,
    });
  }
}

/**
 * Get workspace interviews with filtering and candidate details.
 */
export async function getWorkspaceInterviews(req: Request, res: Response): Promise<void> {
  try {
    const currentWorkspaceId = req.workspace?._id?.toString() || req.user?.workspaceId?.toString();
    if (!currentWorkspaceId) {
      res.status(400).json({ success: false, message: 'Workspace context required' });
      return;
    }

    const { jobId, status, roundType, dateFrom, dateTo, search } = req.query;

    const query: any = { workspaceId: new mongoose.Types.ObjectId(currentWorkspaceId) };

    if (jobId && typeof jobId === 'string' && mongoose.Types.ObjectId.isValid(jobId)) {
      query.jobId = new mongoose.Types.ObjectId(jobId);
    }

    if (status && typeof status === 'string' && status !== 'all') {
      query.status = status;
    }

    if (roundType && typeof roundType === 'string' && roundType !== 'all') {
      query.roundType = roundType;
    }

    if (dateFrom || dateTo) {
      query.scheduledAt = {};
      if (dateFrom) query.scheduledAt.$gte = new Date(dateFrom as string);
      if (dateTo) query.scheduledAt.$lte = new Date(dateTo as string);
    }

    const interviews = await Interview.find(query)
      .populate('applicationId', 'candidateName candidateEmail candidatePhone status resumeUrl skills')
      .populate('jobId', 'title department')
      .populate('candidateId', 'name email avatarUrl')
      .sort({ scheduledAt: 1 })
      .lean();

    // Text search filter
    let filtered = interviews;
    if (search && typeof search === 'string' && search.trim()) {
      const term = search.trim().toLowerCase();
      filtered = interviews.filter((item: any) => {
        const cName = item.applicationId?.candidateName?.toLowerCase() || '';
        const cEmail = item.applicationId?.candidateEmail?.toLowerCase() || '';
        const title = item.title?.toLowerCase() || '';
        return cName.includes(term) || cEmail.includes(term) || title.includes(term);
      });
    }

    res.status(200).json({
      success: true,
      data: filtered,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch interviews',
      error: (error as Error).message,
    });
  }
}

/**
 * Get detailed interview record by ID.
 */
export async function getInterviewById(req: Request, res: Response): Promise<void> {
  try {
    const interviewId = req.params.interviewId as string;
    const currentWorkspaceId = req.workspace?._id?.toString() || req.user?.workspaceId?.toString();

    if (!mongoose.Types.ObjectId.isValid(interviewId)) {
      res.status(400).json({ success: false, message: 'Invalid interview ID' });
      return;
    }

    const interview = await Interview.findById(interviewId)
      .populate('applicationId')
      .populate('jobId', 'title department')
      .populate('candidateId', 'name email avatarUrl');

    if (!interview) {
      res.status(404).json({ success: false, message: 'Interview not found' });
      return;
    }

    if (currentWorkspaceId && interview.workspaceId.toString() !== currentWorkspaceId) {
      res.status(403).json({ success: false, message: 'Forbidden' });
      return;
    }

    res.status(200).json({
      success: true,
      data: interview,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch interview',
      error: (error as Error).message,
    });
  }
}

/**
 * Reschedule an existing interview.
 */
export async function rescheduleInterview(req: Request, res: Response): Promise<void> {
  try {
    const interviewId = req.params.interviewId as string;
    const currentWorkspaceId = req.workspace?._id?.toString() || req.user?.workspaceId?.toString();

    const parsed = rescheduleSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const interview = await Interview.findById(interviewId);
    if (!interview) {
      res.status(404).json({ success: false, message: 'Interview not found' });
      return;
    }

    if (currentWorkspaceId && interview.workspaceId.toString() !== currentWorkspaceId) {
      res.status(403).json({ success: false, message: 'Forbidden' });
      return;
    }

    const newDate = new Date(parsed.data.scheduledAt);
    interview.scheduledAt = newDate;
    if (parsed.data.durationMinutes) interview.durationMinutes = parsed.data.durationMinutes;
    if (parsed.data.meetingLink) interview.meetingLink = parsed.data.meetingLink;
    if (parsed.data.instructions) interview.instructions = parsed.data.instructions;
    interview.status = 'rescheduled';
    interview.candidateResponse = 'pending';

    // Update calendar event if synced
    if (interview.calendarEventId) {
      await CalendarService.updateCalendarEvent(interview.calendarEventId, {
        title: interview.title,
        description: interview.instructions || '',
        startTime: newDate,
        durationMinutes: interview.durationMinutes,
        attendees: [],
      });
    }

    await interview.save();

    // Log to application activity timeline
    const application = await Application.findById(interview.applicationId);
    if (application) {
      application.activityTimeline.push({
        action: 'interview_rescheduled',
        performedBy: req.user?.userId ? new mongoose.Types.ObjectId(req.user.userId) : undefined,
        performerName: req.user?.doc?.name || req.user?.email || 'Recruiter',
        timestamp: new Date(),
        details: `Rescheduled ${interview.title} to ${newDate.toLocaleString()}`,
        metadata: { interviewId: interview._id, newScheduledAt: newDate },
      });
      await application.save();

      // Notify candidate
      await NotificationService.createNotification({
        userId: application.candidateId,
        workspaceId: application.workspaceId,
        type: 'interview_rescheduled',
        title: `Interview Rescheduled: ${interview.title}`,
        message: `Your interview has been moved to ${newDate.toLocaleString()}.`,
        link: '/applicant/dashboard',
        sendEmail: true,
        emailDetails: {
          to: application.candidateEmail,
          subject: `Interview Rescheduled: ${interview.title}`,
          html: `<p>Hi ${application.candidateName}, your interview has been rescheduled to <strong>${newDate.toLocaleString()}</strong>.</p>`,
        },
      });
    }

    res.status(200).json({
      success: true,
      message: 'Interview rescheduled successfully',
      data: interview,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to reschedule interview',
      error: (error as Error).message,
    });
  }
}

/**
 * Cancel an interview.
 */
export async function cancelInterview(req: Request, res: Response): Promise<void> {
  try {
    const interviewId = req.params.interviewId as string;
    const currentWorkspaceId = req.workspace?._id?.toString() || req.user?.workspaceId?.toString();

    const parsed = cancelSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const interview = await Interview.findById(interviewId);
    if (!interview) {
      res.status(404).json({ success: false, message: 'Interview not found' });
      return;
    }

    if (currentWorkspaceId && interview.workspaceId.toString() !== currentWorkspaceId) {
      res.status(403).json({ success: false, message: 'Forbidden' });
      return;
    }

    interview.status = 'cancelled';
    interview.cancellationReason = parsed.data.reason;
    interview.cancelledBy = req.user?.userId ? new mongoose.Types.ObjectId(req.user.userId) : undefined;
    interview.cancelledAt = new Date();

    if (interview.calendarEventId) {
      await CalendarService.cancelCalendarEvent(interview.calendarEventId);
    }

    await interview.save();

    // Log to application activity timeline
    const application = await Application.findById(interview.applicationId);
    if (application) {
      application.activityTimeline.push({
        action: 'interview_cancelled',
        performedBy: req.user?.userId ? new mongoose.Types.ObjectId(req.user.userId) : undefined,
        performerName: req.user?.doc?.name || req.user?.email || 'Recruiter',
        timestamp: new Date(),
        details: `Cancelled interview ${interview.title}. Reason: ${parsed.data.reason}`,
        metadata: { interviewId: interview._id, reason: parsed.data.reason },
      });
      await application.save();

      // Notify candidate
      await NotificationService.createNotification({
        userId: application.candidateId,
        workspaceId: application.workspaceId,
        type: 'interview_cancelled',
        title: `Interview Cancelled: ${interview.title}`,
        message: `Your interview for ${interview.title} has been cancelled. Reason: ${parsed.data.reason}`,
        link: '/applicant/dashboard',
        sendEmail: true,
        emailDetails: {
          to: application.candidateEmail,
          subject: `Interview Cancelled: ${interview.title}`,
          html: `<p>Hi ${application.candidateName}, your interview has been cancelled. Reason: ${parsed.data.reason}</p>`,
        },
      });
    }

    res.status(200).json({
      success: true,
      message: 'Interview cancelled successfully',
      data: interview,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to cancel interview',
      error: (error as Error).message,
    });
  }
}

/**
 * Submit interviewer feedback with ratings and hire recommendation.
 */
export async function submitInterviewFeedback(req: Request, res: Response): Promise<void> {
  try {
    const interviewId = req.params.interviewId as string;
    const currentWorkspaceId = req.workspace?._id?.toString() || req.user?.workspaceId?.toString();

    const parsed = feedbackSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const interview = await Interview.findById(interviewId);
    if (!interview) {
      res.status(404).json({ success: false, message: 'Interview not found' });
      return;
    }

    if (currentWorkspaceId && interview.workspaceId.toString() !== currentWorkspaceId) {
      res.status(403).json({ success: false, message: 'Forbidden' });
      return;
    }

    const interviewerId = req.user?.userId ? new mongoose.Types.ObjectId(req.user.userId) : new mongoose.Types.ObjectId();
    const interviewerName = req.user?.doc?.name || req.user?.email || 'Interviewer';

    interview.feedback.push({
      interviewerId,
      interviewerName,
      submittedAt: new Date(),
      ratings: parsed.data.ratings,
      strengths: parsed.data.strengths,
      concerns: parsed.data.concerns,
      writtenFeedback: parsed.data.writtenFeedback,
      recommendation: parsed.data.recommendation,
    });

    // Mark completed if feedback received
    interview.status = 'completed';
    await interview.save();

    // Log feedback to application activity timeline
    const application = await Application.findById(interview.applicationId);
    if (application) {
      application.activityTimeline.push({
        action: 'interview_feedback_submitted',
        performedBy: interviewerId,
        performerName: interviewerName,
        timestamp: new Date(),
        details: `Submitted interview feedback (${parsed.data.recommendation.replace('_', ' ')})`,
        metadata: {
          interviewId: interview._id,
          recommendation: parsed.data.recommendation,
          ratings: parsed.data.ratings,
        },
      });
      await application.save();
    }

    res.status(200).json({
      success: true,
      message: 'Interviewer feedback recorded successfully',
      data: interview,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to record interview feedback',
      error: (error as Error).message,
    });
  }
}

/**
 * Record final interview decision/outcome (Pass, Reject, Hold).
 */
export async function recordFinalOutcome(req: Request, res: Response): Promise<void> {
  try {
    const interviewId = req.params.interviewId as string;
    const currentWorkspaceId = req.workspace?._id?.toString() || req.user?.workspaceId?.toString();

    const parsed = finalOutcomeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const interview = await Interview.findById(interviewId);
    if (!interview) {
      res.status(404).json({ success: false, message: 'Interview not found' });
      return;
    }

    if (currentWorkspaceId && interview.workspaceId.toString() !== currentWorkspaceId) {
      res.status(403).json({ success: false, message: 'Forbidden' });
      return;
    }

    interview.finalOutcome = parsed.data.outcome;
    interview.finalOutcomeNote = parsed.data.note || '';
    await interview.save();

    // Update application stage if requested
    const application = await Application.findById(interview.applicationId);
    if (application) {
      const job = await Job.findById(application.jobId);
      const companyName = 'Our Company';

      if (parsed.data.updateStage) {
        if (parsed.data.outcome === 'passed') {
          application.status = 'selected';
          application.statusTimeline.push({
            stage: 'selected',
            timestamp: new Date(),
            note: 'Passed interview rounds - Selected for role',
          });

          if (parsed.data.sendEmailNotification) {
            await NotificationService.createNotification({
              userId: application.candidateId,
              workspaceId: application.workspaceId,
              type: 'selection_notification',
              title: `Congratulations! Offer from ${job?.department || companyName}`,
              message: `You have successfully passed interview rounds for ${job?.title || 'the role'}.`,
              link: '/applicant/dashboard',
              sendEmail: true,
              emailDetails: {
                to: application.candidateEmail,
                subject: `Offer update for ${job?.title || 'position'}`,
                html: `<p>Hi ${application.candidateName}, we are delighted to inform you that you have been selected!</p>`,
              },
            });
          }
        } else if (parsed.data.outcome === 'failed') {
          application.status = 'rejected';
          application.statusTimeline.push({
            stage: 'rejected',
            timestamp: new Date(),
            note: 'Did not pass interview stage',
          });

          if (parsed.data.sendEmailNotification) {
            await NotificationService.createNotification({
              userId: application.candidateId,
              workspaceId: application.workspaceId,
              type: 'rejection_notification',
              title: `Update regarding your application`,
              message: `Thank you for interviewing for ${job?.title || 'the role'}.`,
              link: '/applicant/dashboard',
              sendEmail: true,
              emailDetails: {
                to: application.candidateEmail,
                subject: `Update regarding your application for ${job?.title}`,
                html: `<p>Hi ${application.candidateName}, thank you for interviewing with us. We have decided to move forward with other candidates.</p>`,
              },
            });
          }
        }

        application.activityTimeline.push({
          action: 'final_outcome_recorded',
          performedBy: req.user?.userId ? new mongoose.Types.ObjectId(req.user.userId) : undefined,
          performerName: req.user?.doc?.name || req.user?.email || 'Recruiter',
          timestamp: new Date(),
          details: `Recorded final interview outcome: ${parsed.data.outcome.toUpperCase()}`,
          metadata: { outcome: parsed.data.outcome, note: parsed.data.note },
        });

        await application.save();
      }
    }

    res.status(200).json({
      success: true,
      message: `Final outcome '${parsed.data.outcome}' recorded`,
      data: interview,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to record final outcome',
      error: (error as Error).message,
    });
  }
}

/**
 * Candidate responds to interview invitation (Accept, Decline, Reschedule).
 */
export async function candidateRespond(req: Request, res: Response): Promise<void> {
  try {
    const interviewId = req.params.interviewId as string;
    const candidateUserId = req.user?.userId;

    const parsed = candidateResponseSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const interview = await Interview.findById(interviewId);
    if (!interview) {
      res.status(404).json({ success: false, message: 'Interview not found' });
      return;
    }

    // Verify candidate identity
    if (candidateUserId && interview.candidateId.toString() !== candidateUserId.toString()) {
      res.status(403).json({ success: false, message: 'Forbidden' });
      return;
    }

    interview.candidateResponse = parsed.data.response;
    interview.candidateResponseNote = parsed.data.note || '';
    await interview.save();

    res.status(200).json({
      success: true,
      message: `Response '${parsed.data.response}' recorded`,
      data: interview,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to record response',
      error: (error as Error).message,
    });
  }
}

/**
 * Get candidate's personal scheduled interviews.
 */
export async function getCandidateMyInterviews(req: Request, res: Response): Promise<void> {
  try {
    const candidateUserId = req.user?.userId;
    if (!candidateUserId) {
      res.status(401).json({ success: false, message: 'Authentication required' });
      return;
    }

    const interviews = await Interview.find({
      candidateId: new mongoose.Types.ObjectId(candidateUserId),
    })
      .populate('jobId', 'title department location')
      .sort({ scheduledAt: 1 })
      .lean();

    res.status(200).json({
      success: true,
      data: interviews,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch candidate interviews',
      error: (error as Error).message,
    });
  }
}

/**
 * Check interviewer availability using Google Calendar freeBusy integration.
 */
export async function checkAvailability(req: Request, res: Response): Promise<void> {
  try {
    const { interviewerEmails, startTime, durationMinutes } = req.body;
    if (!interviewerEmails || !Array.isArray(interviewerEmails)) {
      res.status(400).json({ success: false, message: 'Interviewer emails array required' });
      return;
    }

    const start = new Date(startTime);
    const duration = Number(durationMinutes) || 45;
    const end = new Date(start.getTime() + duration * 60000);

    const result = await CalendarService.checkInterviewerAvailability(
      interviewerEmails,
      start,
      end
    );

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to check interviewer availability',
      error: (error as Error).message,
    });
  }
}
