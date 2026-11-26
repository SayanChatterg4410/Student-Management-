import React from 'react';
import { describe, it, expect } from 'vitest';
import { renderToString } from 'react-dom/server';
import App from '../src/App.jsx';
import { StudentProvider } from '../src/context/StudentContext.jsx';
import { DashboardView } from '../src/components/DashboardView.jsx';
import { StudentsView } from '../src/components/StudentsView.jsx';
import { GradebookView } from '../src/components/GradebookView.jsx';
import { AttendanceView } from '../src/components/AttendanceView.jsx';
import { CoursesView } from '../src/components/CoursesView.jsx';
import { FinanceView } from '../src/components/FinanceView.jsx';
import { ReportsView } from '../src/components/ReportsView.jsx';
import { AdminSettingsView } from '../src/components/AdminSettingsView.jsx';
import { LoginView } from '../src/components/LoginView.jsx';
import { HeroLanding } from '../src/components/HeroLanding.jsx';
import { AboutCreator } from '../src/components/AboutCreator.jsx';
import { StudentModal } from '../src/components/StudentModal.jsx';
import { PaymentModal } from '../src/components/PaymentModal.jsx';
import { CourseRosterModal } from '../src/components/CourseRosterModal.jsx';
import { DigitalStudentIdModal } from '../src/components/DigitalStudentIdModal.jsx';
import { NotificationDropdown } from '../src/components/NotificationDropdown.jsx';
import { ProfileModal } from '../src/components/ProfileModal.jsx';
import { GlassConfirmModal } from '../src/components/ui/GlassConfirmModal.jsx';
import { ToastContainer } from '../src/components/ui/ToastContainer.jsx';
import { LandingIntro } from '../src/components/LandingIntro.jsx';

describe('All Views & Modals Component Tree Rendering', () => {
  if (typeof window === 'undefined') {
    global.window = {
      location: { search: '', hash: '', pathname: '/' },
      localStorage: {
        getItem: (k) => {
          if (k === 'aura_auth_user') {
            return JSON.stringify({
              id: 'USR-ADMIN',
              name: 'Dr. Sunha Admin',
              email: 'admin@aura.edu',
              role: 'System Administrator'
            });
          }
          if (k === 'aura_auth_token') return 'dummy-jwt-token';
          return null;
        },
        setItem: () => {},
        removeItem: () => {}
      }
    };
    global.localStorage = global.window.localStorage;
  }

  const renderWithContext = (ui) => {
    return renderToString(<StudentProvider>{ui}</StudentProvider>);
  };

  it('renders root App successfully without throwing', () => {
    const html = renderToString(<App />);
    expect(html).toBeDefined();
  });

  it('renders DashboardView cleanly', () => {
    expect(renderWithContext(<DashboardView />)).toBeDefined();
  });

  it('renders StudentsView cleanly', () => {
    expect(renderWithContext(<StudentsView />)).toBeDefined();
  });

  it('renders GradebookView cleanly', () => {
    expect(renderWithContext(<GradebookView />)).toBeDefined();
  });

  it('renders AttendanceView cleanly', () => {
    expect(renderWithContext(<AttendanceView />)).toBeDefined();
  });

  it('renders CoursesView cleanly', () => {
    expect(renderWithContext(<CoursesView />)).toBeDefined();
  });

  it('renders FinanceView cleanly', () => {
    expect(renderWithContext(<FinanceView />)).toBeDefined();
  });

  it('renders ReportsView cleanly', () => {
    expect(renderWithContext(<ReportsView />)).toBeDefined();
  });

  it('renders AdminSettingsView cleanly', () => {
    expect(renderWithContext(<AdminSettingsView />)).toBeDefined();
  });

  it('renders LoginView cleanly', () => {
    expect(renderWithContext(<LoginView onBack={() => {}} />)).toBeDefined();
  });

  it('renders HeroLanding cleanly in both dark and light modes', () => {
    const darkHtml = renderWithContext(<HeroLanding onEnterPortal={() => {}} onExploreStudents={() => {}} />);
    expect(darkHtml).toContain('bg-black');

    const prevGetItem = global.window.localStorage.getItem;
    global.window.localStorage.getItem = (k) => (k === 'aura_theme' ? 'light' : prevGetItem(k));
    try {
      const lightHtml = renderWithContext(<HeroLanding onEnterPortal={() => {}} onExploreStudents={() => {}} />);
      expect(lightHtml).toContain('bg-[#eef4fc]');
      expect(lightHtml).toContain('text-slate-900');
    } finally {
      global.window.localStorage.getItem = prevGetItem;
    }
  });

  it('renders AboutCreator cleanly in both dark and light modes with circular profile images and no tool stack names', () => {
    const darkHtml = renderWithContext(<AboutCreator onBack={() => {}} onEnterPortal={() => {}} />);
    expect(darkHtml).toContain('bg-black');
    expect(darkHtml).toContain('rounded-full');
    expect(darkHtml).toContain('Subhajit Banerjee');
    expect(darkHtml).toContain('/team/sayan-chatterjee.jpg');
    expect(darkHtml).not.toContain('VS Code');
    expect(darkHtml).not.toContain('Vitest');

    const prevGetItem = global.window.localStorage.getItem;
    global.window.localStorage.getItem = (k) => (k === 'aura_theme' ? 'light' : prevGetItem(k));
    try {
      const lightHtml = renderWithContext(<AboutCreator onBack={() => {}} onEnterPortal={() => {}} />);
      expect(lightHtml).toContain('bg-[#eef4fc]');
      expect(lightHtml).toContain('bg-white/80');
      expect(lightHtml).toContain('rounded-full');
    } finally {
      global.window.localStorage.getItem = prevGetItem;
    }
  });

  it('renders StudentModal cleanly', () => {
    expect(renderWithContext(<StudentModal />)).toBeDefined();
  });

  it('renders PaymentModal cleanly', () => {
    const mockInvoice = { id: 'INV-1', studentName: 'Test Student', amount: 1500, status: 'Pending', term: 'Spring 2026' };
    expect(renderWithContext(<PaymentModal isOpen={true} invoice={mockInvoice} onClose={() => {}} />)).toBeDefined();
  });

  it('renders CourseRosterModal cleanly', () => {
    const mockCourse = { id: 'CRS-1', code: 'CS101', title: 'Intro to CS', capacity: 40, enrolled: 12 };
    expect(renderWithContext(<CourseRosterModal isOpen={true} course={mockCourse} onClose={() => {}} />)).toBeDefined();
  });

  it('renders DigitalStudentIdModal cleanly', () => {
    const mockStudent = { id: 'STU-1', name: 'Elena Rostova', department: 'Computer Science', year: '1st Year' };
    expect(renderWithContext(<DigitalStudentIdModal isOpen={true} student={mockStudent} onClose={() => {}} />)).toBeDefined();
  });

  it('renders NotificationDropdown cleanly', () => {
    expect(renderWithContext(<NotificationDropdown isOpen={true} onClose={() => {}} />)).toBeDefined();
  });

  it('renders ProfileModal cleanly', () => {
    expect(renderWithContext(<ProfileModal isOpen={true} onClose={() => {}} />)).toBeDefined();
  });

  it('renders GlassConfirmModal cleanly in dark and light modes', () => {
    const darkHtml = renderToString(
      <GlassConfirmModal
        isOpen={true}
        title="Delete Scholar"
        message="Delete record?"
        badge="Registry Deletion"
        tone="danger"
        onConfirm={() => {}}
        onCancel={() => {}}
      />
    );
    const lightHtml = renderToString(
      <GlassConfirmModal
        isOpen={true}
        title="Withdraw"
        message="Withdraw from course?"
        tone="warning"
        isLight={true}
        onConfirm={() => {}}
        onCancel={() => {}}
      />
    );
    expect(darkHtml).toContain('Delete Scholar');
    expect(lightHtml).toContain('Withdraw');
  });

  it('renders ToastContainer with high-contrast styles in light and dark modes', () => {
    const sampleToasts = [
      { id: 't1', type: 'info', message: 'Settings synced' },
      { id: 't2', type: 'success', message: 'Scholar saved' },
      { id: 't3', type: 'error', message: 'Validation failed' }
    ];
    const lightHtml = renderToString(<ToastContainer toasts={sampleToasts} onDismiss={() => {}} isLight={true} />);
    const darkHtml = renderToString(<ToastContainer toasts={sampleToasts} onDismiss={() => {}} isLight={false} />);

    expect(lightHtml).toContain('bg-white/95');
    expect(lightHtml).toContain('text-slate-900');
    expect(darkHtml).toContain('bg-emerald-950/90');
    expect(darkHtml).toContain('Settings synced');
  });

  it('renders LandingIntro split-flap animation board in both light and dark modes', () => {
    const lightHtml = renderToString(<LandingIntro isVisible={true} isLight={true} onEnter={() => {}} />);
    const darkHtml = renderToString(<LandingIntro isVisible={true} isLight={false} onEnter={() => {}} />);

    expect(lightHtml).toContain('bg-[#eef4fc]');
    expect(lightHtml).toContain('bg-white/95');
    expect(lightHtml).toContain('bg-[#f8fafc]');
    expect(darkHtml).toContain('bg-black');
    expect(darkHtml).toContain('bg-[#0b0b0d]');
    expect(darkHtml).toContain('bg-[#141416]');
  });
});
