// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react';
import { StudentProvider, useStudentSystem } from '../src/context/StudentContext.jsx';
import { Navbar } from '../src/components/Navbar.jsx';
import { StudentsView } from '../src/components/StudentsView.jsx';
import { AttendanceView } from '../src/components/AttendanceView.jsx';
import { CourseRosterModal } from '../src/components/CourseRosterModal.jsx';
import { GradebookView } from '../src/components/GradebookView.jsx';
import { StudentModal } from '../src/components/StudentModal.jsx';

const ADMIN_USER = {
  id: 'USR-ADMIN',
  name: 'Dr. Sunha Admin',
  email: 'admin@aura.edu',
  role: 'System Administrator'
};

function setupAuthenticatedSession() {
  window.localStorage.setItem('aura_auth_token', 'dummy-jwt-token');
  window.localStorage.setItem('aura_auth_user', JSON.stringify(ADMIN_USER));
}

function mockBrowserAPIs() {
  global.fetch = vi.fn(async (url) => {
    const reqUrl = String(url);
    if (reqUrl.includes('/api/auth/me')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({ success: true, user: ADMIN_USER })
      };
    }
    if (reqUrl.includes('/api/students')) {
      if (reqUrl.includes('semester=4th') || reqUrl.includes('4th%20Sem')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ students: [], total: 0, totalPages: 1 })
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          students: [
            {
              id: 'STU-3SEM-B021',
              name: 'SAYAN CHATTERJEE',
              email: 'sayan@aura.edu',
              department: 'Computer Science',
              year: '2nd Year',
              semester: '3rd Sem • Sec-B',
              section: 'Sec-B',
              gpa: 0,
              attendance: 55,
              status: 'Active',
              tuition_status: 'Paid',
              grades: []
            }
          ],
          total: 1,
          totalPages: 1
        })
      };
    }
    if (reqUrl.includes('/api/stats')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          totalStudents: 172,
          avgGpa: '3.60',
          avgAttendance: 68,
          totalCourses: 6,
          atRiskCount: 12,
          totalBilled: 5000,
          totalCollected: 4000,
          paidTuitionPercent: 80,
          gpaBuckets: [],
          honorStudents: [],
          recentNotices: [],
          departmentStats: [],
          attendanceTrend: [],
          monthlyTuition: []
        })
      };
    }
    if (reqUrl.includes('/api/courses/my-enrollments')) {
      return { ok: true, status: 200, json: async () => ({ enrolledCourseIds: [] }) };
    }
    if (reqUrl.includes('/api/courses')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          courses: [{ id: 'CRS-CA301', code: 'CA-301', title: 'Data Science', department: 'Data Science', credits: 4, enrolled: 86 }]
        })
      };
    }
    if (reqUrl.includes('/api/notices')) {
      return { ok: true, status: 200, json: async () => ({ notices: [] }) };
    }
    if (reqUrl.includes('/api/invoices')) {
      return { ok: true, status: 200, json: async () => ({ invoices: [] }) };
    }
    if (reqUrl.includes('/api/attendance/my-history')) {
      return { ok: true, status: 200, json: async () => ({ history: [], summary: { totalSessions: 0, rate: 100 } }) };
    }
    if (reqUrl.includes('/api/attendance/sections')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          sections: [
            {
              id: 'SHEET-3SEM-SECA',
              semester: '3rd Sem',
              section: 'Sec-A',
              ca301_total: 10,
              ca302_total: 11,
              ca303_total: null,
              ca304_total: 9,
              ca305_total: 8,
              ca391_total: 3,
              total_classes: 50
            }
          ],
          records: [
            {
              id: 'SECA-001',
              semester: '3rd Sem',
              section: 'Sec-A',
              row_order: 1,
              group_break_before: 0,
              exam_roll_no: '1.2071E+11',
              student_name: 'AKASH KARMAKAR',
              is_flagged_name: 0,
              ca301: 7,
              ca302: 5,
              ca303: null,
              ca304: 5,
              ca305: 5,
              ca391: 2,
              total_attended: 30,
              percentage: 60
            },
            {
              id: 'SECA-002',
              semester: '3rd Sem',
              section: 'Sec-A',
              row_order: 2,
              group_break_before: 0,
              exam_roll_no: '1.2071E+11',
              student_name: 'AYAN GHOSH',
              is_flagged_name: 0,
              ca301: 3,
              ca302: 6,
              ca303: null,
              ca304: 3,
              ca305: 3,
              ca391: 1,
              total_attended: 19,
              percentage: 38
            }
          ]
        })
      };
    }
    if (reqUrl.includes('/api/attendance')) {
      return { ok: true, status: 200, json: async () => ({ records: {} }) };
    }
    if (reqUrl.includes('/api/notifications')) {
      return { ok: true, status: 200, json: async () => ({ notifications: [], unreadCount: 0 }) };
    }
    if (reqUrl.includes('/api/settings')) {
      return { ok: true, status: 200, json: async () => ({ settings: { institution_name: 'Aura Academy' } }) };
    }
    return { ok: true, status: 200, json: async () => ({}) };
  });

  if (!window.matchMedia) {
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn()
    }));
  }

  if (typeof global.ResizeObserver === 'undefined') {
    global.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
}

describe('Frontend Client Interactions (Command Palette, Theme, Filter Bar, Auth Redirect)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    window.history.replaceState({}, '', '/');
    document.documentElement.className = 'dark';
    mockBrowserAPIs();
    setupAuthenticatedSession();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('opens Command Palette on Cmd/Ctrl+K, filters items, selects via keyboard, and closes on Escape', async () => {
    const ViewProbe = () => {
      const { activeView } = useStudentSystem();
      return <span data-testid="active-view">{activeView}</span>;
    };

    render(
      <StudentProvider>
        <Navbar />
        <ViewProbe />
      </StudentProvider>
    );

    expect(screen.queryByRole('listbox', { name: /global quick-search results/i })).toBeNull();
    expect(screen.queryByRole('button', { name: '⌘K' })).toBeNull();
    expect(document.querySelector('header canvas')).toBeNull();

    // Trigger Cmd+K global shortcut
    fireEvent.keyDown(window, { key: 'k', metaKey: true });
    const palette = await screen.findByRole('listbox', { name: /global quick-search results/i });
    expect(palette).toBeTruthy();

    // Filter results to Gradebook and select with Enter
    const searchInput = screen.getByLabelText(/global command search/i);
    fireEvent.change(searchInput, { target: { value: 'gradebook' } });

    await waitFor(() => {
      expect(screen.getByRole('option', { name: /gradebook/i })).toBeTruthy();
    });

    fireEvent.keyDown(searchInput, { key: 'Enter' });

    await waitFor(() => {
      expect(screen.getByTestId('active-view').textContent).toBe('gradebook');
    });

    // Re-open palette and close with Escape
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(await screen.findByRole('listbox', { name: /global quick-search results/i })).toBeTruthy();
    fireEvent.keyDown(searchInput, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByRole('listbox', { name: /global quick-search results/i })).toBeNull();
    expect(screen.queryByRole('button', { name: '⌘K' })).toBeNull();
    expect(document.querySelector('header canvas')).toBeNull();
    });
  });

  it('toggles Light/Dark theme pill and syncs root html class & localStorage', async () => {
    render(
      <StudentProvider>
        <Navbar />
      </StudentProvider>
    );

    const switchBtn = screen.getByRole('button', { name: /switch to light mode/i });
    fireEvent.click(switchBtn);

    await waitFor(() => {
      expect(document.documentElement.classList.contains('light')).toBe(true);
      expect(window.localStorage.getItem('aura_theme')).toBe('light');
      expect(screen.getByRole('button', { name: /switch to dark mode/i })).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /switch to dark mode/i }));

    await waitFor(() => {
      expect(document.documentElement.classList.contains('dark')).toBe(true);
      expect(window.localStorage.getItem('aura_theme')).toBe('dark');
    });
  });

  it('updates StudentsView section/semester filter bar and resets filters cleanly', async () => {
    render(
      <StudentProvider>
        <StudentsView />
      </StudentProvider>
    );

    // Click Sec-B section filter pill
    const secBBtn = screen.getByRole('button', { name: 'Sec-B' });
    fireEvent.click(secBBtn);

    // Verify unscored GPA indicator and semantic attendance progress bar on scholar card
    expect(await screen.findByText(/Unscored/i)).toBeTruthy();
    const attBar = screen.getByRole('progressbar', { name: /SAYAN CHATTERJEE attendance 55%/i });
    expect(attBar.getAttribute('aria-valuenow')).toBe('55');
    expect(attBar.className).toContain('bg-amber-400');

    // Switch semester dropdown to 4th Sem and verify empty state message
    const semesterSelect = screen.getByDisplayValue('Semester 3');
    fireEvent.change(semesterSelect, { target: { value: '4th Sem' } });

    expect(await screen.findByText(/Semester 4 Not Started Yet/i)).toBeTruthy();

    // Click Reset to restore default 3rd Sem + All Sections state
    const resetBtn = screen.getByRole('button', { name: 'Reset' });
    fireEvent.click(resetBtn);

    await waitFor(() => {
      expect(screen.getByDisplayValue('Semester 3')).toBeTruthy();
      expect(screen.queryByText(/Semester 4 Not Started Yet/i)).toBeNull();
    });
  });

  it('redirects unauthenticated protected navigation to login while preserving intendedView', async () => {
    window.localStorage.clear();
    window.sessionStorage.clear();

    const AuthGateProbe = () => {
      const { activeView, intendedView, setActiveView } = useStudentSystem();
      return (
        <div>
          <span data-testid="gate-view">{activeView}</span>
          <span data-testid="intended-view">{intendedView || 'none'}</span>
          <button type="button" onClick={() => setActiveView('finance')}>
            Go Finance
          </button>
        </div>
      );
    };

    render(
      <StudentProvider>
        <AuthGateProbe />
      </StudentProvider>
    );

    expect(screen.getByTestId('gate-view').textContent).toBe('landing');

    fireEvent.click(screen.getByRole('button', { name: 'Go Finance' }));

    await waitFor(() => {
      expect(screen.getByTestId('gate-view').textContent).toBe('login');
      expect(screen.getByTestId('intended-view').textContent).toBe('finance');
      expect(window.sessionStorage.getItem('aura_intended_view')).toBe('finance');
      expect(window.location.search).toBe('?view=login');
    });
  });

  it('renders sticky Roll # & Scholar Name headers and color-coded %GE status pills in AttendanceView register', async () => {
    render(
      <StudentProvider>
        <AttendanceView />
      </StudentProvider>
    );

    const nameHeader = await screen.findByText("Student's Name");
    expect(nameHeader.className).toContain('sticky');
    expect(nameHeader.className).toContain('left-11');

    const pctAmber = await screen.findByText('60%');
    const pctRose = await screen.findByText('38%');
    expect(pctAmber.className).toContain('bg-amber-500/15');
    expect(pctRose.className).toContain('bg-rose-500/15');
  });

  it('renders structured grid and striped table skeletons while directory is loading', async () => {
    const baseFetch = global.fetch;
    global.fetch = vi.fn((url, opts) => {
      if (String(url).includes('/api/students')) {
        return new Promise(() => {}); // keep directory loading pending
      }
      return baseFetch(url, opts);
    });

    render(
      <StudentProvider>
        <StudentsView />
      </StudentProvider>
    );

    expect(await screen.findByRole('status', { name: /loading scholars grid/i })).toBeTruthy();

    fireEvent.click(screen.getByTitle('Table View'));
    expect(await screen.findByRole('status', { name: /loading scholars table/i })).toBeTruthy();
  });

  it('closes CourseRosterModal cleanly on Escape and renders unified Light surface + focus-visible rings on StudentsView buttons', async () => {
    window.localStorage.setItem('aura_theme', 'light');
    const onClose = vi.fn();

    render(
      <StudentProvider>
        <CourseRosterModal
          isOpen={true}
          onClose={onClose}
          course={{ id: 'CRS-CA301', code: 'CA-301', title: 'Data Science', department: 'Data Science' }}
        />
        <StudentsView />
      </StudentProvider>
    );

    const dialog = await screen.findByRole('dialog', { name: /CA-301 Section Roster/i });
    expect(dialog.firstElementChild.className).toContain('bg-white/95');

    const closeBtn = screen.getByRole('button', { name: /close roster modal/i });
    expect(closeBtn.className).toContain('focus-visible:ring-2');

    const idCardBtn = await screen.findByTitle('Digital ID Card');
    expect(idCardBtn.className).toContain('focus-visible:ring-2');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows only selected student name, 6-subject dropdown with already-recorded subjects locked, and allows changing marks', async () => {
    const patchCalls = [];
    const postCalls = [];
    const baseFetch = global.fetch;

    global.fetch = vi.fn(async (url, opts = {}) => {
      const reqUrl = String(url);
      const method = (opts.method || 'GET').toUpperCase();

      if (reqUrl.includes('/api/students') && method === 'GET') {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            students: [
              {
                id: 'STU-3SEM-B021',
                name: 'SAYAN CHATTERJEE',
                email: 'sayan@aura.edu',
                department: 'Computer Science',
                year: '2nd Year',
                semester: '3rd Sem • Sec-B',
                section: 'Sec-B',
                gpa: 3.3,
                attendance: 55,
                status: 'Active',
                tuition_status: 'Paid',
                grades: [
                  {
                    id: 'GRD-EXISTING-1',
                    student_id: 'STU-3SEM-B021',
                    code: 'CA-301',
                    title: 'Data Science',
                    score: 88,
                    grade: 'B+',
                    semester: 'Spring 2026'
                  }
                ]
              },
              {
                id: 'STU-3SEM-B042',
                name: 'TANUSHRI BASURI',
                email: 'tanushri@aura.edu',
                department: 'Computer Science',
                year: '2nd Year',
                semester: '3rd Sem • Sec-B',
                section: 'Sec-B',
                gpa: 0,
                attendance: 80,
                status: 'Active',
                tuition_status: 'Paid',
                grades: []
              }
            ],
            total: 2,
            totalPages: 1
          })
        };
      }

      if (reqUrl.includes('/api/students/STU-3SEM-B021/grades') && method === 'POST') {
        const body = JSON.parse(opts.body);
        postCalls.push(body);
        return {
          ok: true,
          status: 201,
          json: async () => ({
            success: true,
            grade: {
              id: 'GRD-NEW-2',
              student_id: 'STU-3SEM-B021',
              code: body.code,
              title: body.title,
              score: body.score,
              grade: 'A',
              semester: 'Spring 2026'
            },
            newGpa: 3.65
          })
        };
      }

      if (reqUrl.includes('/api/grades/GRD-EXISTING-1') && method === 'PATCH') {
        const body = JSON.parse(opts.body);
        patchCalls.push(body);
        return {
          ok: true,
          status: 200,
          json: async () => ({
            success: true,
            grade: {
              id: 'GRD-EXISTING-1',
              student_id: 'STU-3SEM-B021',
              code: 'CA-301',
              title: 'Data Science',
              score: body.score,
              grade: 'A',
              semester: 'Spring 2026'
            },
            newGpa: 4.0
          })
        };
      }

      return baseFetch(url, opts);
    });

    render(
      <StudentProvider>
        <GradebookView />
        <StudentModal />
      </StudentProvider>
    );

    // Wait for GradebookView to render SAYAN CHATTERJEE and his existing grade
    await screen.findByText('88%');

    // Open Add Evaluation modal for the currently selected scholar (SAYAN CHATTERJEE)
    fireEvent.click(screen.getByRole('button', { name: /record grade/i }));

    // Only selected student's card should appear — NO student dropdown (<select>)
    const selectedScholarCard = await screen.findByTestId('selected-grade-scholar');
    expect(selectedScholarCard.textContent).toContain('SAYAN CHATTERJEE');
    expect(screen.queryByRole('option', { name: /TANUSHRI BASURI/i })).toBeNull();

    // Subject dropdown must contain all 6 subjects, with CA-301 locked/disabled and auto-selecting CA-302
    const subjectSelect = screen.getByLabelText(/^subject/i);
    const options = Array.from(subjectSelect.querySelectorAll('option'));
    expect(options).toHaveLength(6);
    expect(options.map((o) => o.value)).toEqual(['CA-301', 'CA-302', 'CA-303', 'CA-304', 'CA-305', 'CA-391']);
    expect(options[0].disabled).toBe(true); // CA-301 already recorded -> cannot select again
    expect(options[1].disabled).toBe(false);
    expect(subjectSelect.value).toBe('CA-302');

    // Also update marks for CA-301 inside the modal
    const modalDialog = screen.getByRole('dialog');
    fireEvent.click(within(modalDialog).getByRole('button', { name: /edit marks for ca-301/i }));
    const editMarksInput = within(modalDialog).getByLabelText(/edit marks for ca-301/i);
    fireEvent.change(editMarksInput, { target: { value: '95' } });
    fireEvent.click(within(modalDialog).getByRole('button', { name: /save marks for ca-301/i }));

    await waitFor(() => {
      expect(patchCalls).toEqual([{ score: 95 }]);
    });

    // Now submit new evaluation for CA-302
    const scoreInput = within(modalDialog).getByLabelText(/evaluation marks/i);
    fireEvent.change(scoreInput, { target: { value: '93' } });
    fireEvent.click(within(modalDialog).getByRole('button', { name: /add evaluation/i }));

    await waitFor(() => {
      expect(postCalls).toEqual([
        { code: 'CA-302', title: 'Software Engineering', score: 93 }
      ]);
    });

    // Back in GradebookView table, both updated CA-301 (95%) and newly added CA-302 (93%) should appear
    expect(await screen.findByText('95%')).toBeTruthy();
    expect(await screen.findByText('93%')).toBeTruthy();
  });
});
