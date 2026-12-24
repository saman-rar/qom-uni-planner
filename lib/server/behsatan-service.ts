import {
  BehsatanClient,
  applyNavigationResponse,
  extractResponseMessages,
  classifySessionMessages,
  type AuthenticationState,
} from '../behsatan/client';
import { parseBehsatanCoursesResponse } from '../behsatan/course-parser';
import {
  BehsatanError,
  toBehsatanError,
} from '../behsatan/errors';
import type { Course, UserGender } from '../course';
import {
  createAttempt,
  destroyAttempt,
  getAttempt,
  markAttemptAuthenticated,
  registerLoginFailure,
} from './attempt-store';
import { syncUserCourses } from './course-store';

export type CreatedAttempt = {
  attemptId: string;
  captcha: string;
};

export type LoginOutcome = {
  authenticated: true;
};

export type CourseRetrievalOutcome = {
  courses: Course[];
  stats: {
    inserted: number;
    updated: number;
    removed: number;
    total: number;
  };
  lastSyncedAt: string;
  updatedAt: string;
};

export async function createCaptchaAttempt(
  clientId: string,
): Promise<CreatedAttempt> {
  const attempt = createAttempt(clientId);
  const client = new BehsatanClient(attempt.jar);
  try {
    const captcha = await client.getInitialCaptcha();
    attempt.sid = captcha.sid;
    attempt.rp = captcha.rp;
    return { attemptId: attempt.id, captcha: captcha.captcha };
  } catch (error) {
    destroyAttempt(attempt.id, clientId);
    throw toBehsatanError(error);
  }
}

export async function refreshAttemptCaptcha(
  attemptId: string,
  clientId: string,
): Promise<{ captcha: string }> {
  const attempt = getAttempt(attemptId, clientId);
  if (!attempt) throw new BehsatanError('ATTEMPT_EXPIRED');
  if (attempt.stage !== 'awaiting_captcha') {
    throw new BehsatanError('VALIDATION', {
      message: 'This authentication session has already been verified.',
    });
  }

  const client = new BehsatanClient(attempt.jar);
  try {
    const captcha = await client.refreshCaptcha();
    attempt.sid = captcha.sid;
    attempt.rp = captcha.rp;
    return { captcha: captcha.captcha };
  } catch (error) {
    destroyAttempt(attempt.id, clientId);
    throw toBehsatanError(error);
  }
}

export async function loginAttempt(
  attemptId: string,
  clientId: string,
  credentials: {
    username: string;
    password: string;
    captcha: string;
    gender: UserGender;
  },
): Promise<LoginOutcome> {
  const attempt = getAttempt(attemptId, clientId);
  if (!attempt) throw new BehsatanError('ATTEMPT_EXPIRED');
  if (attempt.stage !== 'awaiting_captcha') {
    throw new BehsatanError('VALIDATION', {
      message: 'Authentication has already been completed for this session.',
    });
  }

  const client = new BehsatanClient(attempt.jar);
  try {
    const auth = await client.login(
      credentials.username,
      credentials.password,
      credentials.captcha,
    );
    attempt.gender = credentials.gender;
    markAttemptAuthenticated(attempt, auth);
    return { authenticated: true };
  } catch (error) {
    const behsatanError = toBehsatanError(error);

    if (
      behsatanError.code === 'INVALID_CAPTCHA' ||
      behsatanError.code === 'CAPTCHA_EXPIRED' ||
      behsatanError.code === 'INVALID_CREDENTIALS'
    ) {
      const attemptsExhausted = registerLoginFailure(attempt);
      if (attemptsExhausted) {
        throw new BehsatanError('ATTEMPT_EXPIRED');
      }

      let captcha = behsatanError.captcha;
      if (!captcha) {
        try {
          const refreshed = await client.refreshCaptcha();
          attempt.sid = refreshed.sid;
          attempt.rp = refreshed.rp;
          captcha = refreshed.captcha;
        } catch (refreshError) {
          destroyAttempt(attempt.id, clientId);
          throw toBehsatanError(refreshError);
        }
      }

      throw new BehsatanError(behsatanError.code, {
        message: behsatanError.message,
        status: behsatanError.status,
        captcha,
      });
    }

    destroyAttempt(attempt.id, clientId);
    throw behsatanError;
  }
}

async function prepareReportSession(
  client: BehsatanClient,
  auth: AuthenticationState,
): Promise<AuthenticationState> {
  let state = auth;
  try {
    // Behsatan's login page always performs this initial navigation to the
    // system home component to establish its server-side working session.
    const initResponse = await client.navigate(state, {
      fid: '11130',
      ft: '0',
      subfrm: '',
    });
    const initMessages = extractResponseMessages(initResponse);
    const initSessionError = classifySessionMessages(initMessages);
    if (initSessionError) throw initSessionError;
    state = applyNavigationResponse(state, initResponse);

    // Best-effort equivalent of Behsatan's post-login menu bootstrap. It can
    // also provide the active term type and a refreshed ticket.
    try {
      const menuResponse = await client.fetchStartupMenu(state);
      const menuMessages = extractResponseMessages(menuResponse);
      const menuSessionError = classifySessionMessages(menuMessages);
      if (!menuSessionError) {
        state = applyNavigationResponse(state, menuResponse);
        const outpar = menuResponse.outpar;
        if (outpar && typeof outpar === 'object' && !Array.isArray(outpar)) {
          const trmType = (outpar as Record<string, unknown>).AjEX;
          if (typeof trmType === 'string' && trmType.trim()) {
            state = { ...state, trmType: trmType.trim() };
          }
        }
      }
    } catch {
      // Menu metadata is optional for retrieving the offered-courses report.
    }

    const response = await client.navigateToCourseReport(state);
    const messages = extractResponseMessages(response);
    const sessionError = classifySessionMessages(messages);
    if (sessionError) throw sessionError;
    return applyNavigationResponse(state, response);
  } catch (error) {
    if (error instanceof BehsatanError && error.code === 'SESSION_EXPIRED') {
      throw error;
    }
    // Navigation is used only to obtain a fresh sequence/context. The report
    // endpoint is called directly with metadata from the login response if
    // the navigation endpoint is unavailable.
    return state;
  }
}

export async function retrieveCoursesAndSync(
  attemptId: string,
  clientId: string,
): Promise<CourseRetrievalOutcome> {
  const attempt = getAttempt(attemptId, clientId);
  if (!attempt) throw new BehsatanError('ATTEMPT_EXPIRED');
  if (attempt.stage !== 'authenticated' || !attempt.auth) {
    destroyAttempt(attempt.id, clientId);
    throw new BehsatanError('ATTEMPT_EXPIRED');
  }

  const client = new BehsatanClient(attempt.jar);
  try {
    const auth = await prepareReportSession(client, attempt.auth);
    const response = await client.fetchOfferedCourses(auth);
    const messages = extractResponseMessages(response);
    const sessionError = classifySessionMessages(messages);
    if (sessionError) throw sessionError;

    const parsed = parseBehsatanCoursesResponse(response, {
      gender: attempt.gender,
    });
    if (!parsed.recognized) {
      throw new BehsatanError('INVALID_RESPONSE');
    }
    if (messages.length > 0 && parsed.courses.length === 0) {
      throw new BehsatanError('INVALID_RESPONSE');
    }
    if (parsed.includedRowCount > 0 && parsed.courses.length === 0) {
      throw new BehsatanError('INVALID_RESPONSE');
    }

    const { record, stats } = await syncUserCourses(clientId, parsed.courses);
    return {
      courses: record.courses,
      stats,
      lastSyncedAt: record.lastSyncedAt,
      updatedAt: record.updatedAt,
    };
  } catch (error) {
    throw toBehsatanError(error);
  } finally {
    destroyAttempt(attempt.id, clientId);
  }
}

export function cancelAttempt(attemptId: string, clientId: string): void {
  const attempt = getAttempt(attemptId, clientId, { touch: false });
  if (!attempt) return;
  destroyAttempt(attemptId, clientId);
}
