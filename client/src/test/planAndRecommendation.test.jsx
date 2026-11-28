import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import RecommendationCard from '../components/RecommendationCard/RecommendationCard';
import Plan from '../pages/dashboard/Plan';
import * as HouseholdContextModule from '../context/HouseholdContext';
import * as ApiModule from '../lib/api';

const VALID_HH_ID = '11111111-1111-4111-8111-111111111111';

const sampleItem = {
  key: 'wear_n95_respirator',
  category: 'routines',
  title: 'Wear a well-fitted N95/FFP2 respirator',
  action: 'Use a snug N95 mask outdoors.',
  why_it_helps: 'Filters fine PM2.5 particles effectively.',
  effort: 'low',
  when_text: 'Best window: 12:00–15:00',
  impact: {
    health: { level: 'high', summary_en: 'Cuts fine PM2.5 inhalation.' },
    cost_inr: { kind: 'costs', min: 80, max: 250, period: 'month' },
    emissions: { level: 'none', direction: 'neutral', summary_en: 'Negligible impact.' },
    assumptions: ['Assumes 2–4 reusable masks per month.'],
  },
};

const samplePlan = {
  headline: 'Your Delhi Air Plan',
  summary: 'Stay indoors during evening peaks.',
  source: 'gemini',
  created_at: '2026-11-29T05:00:00Z',
  top_3_keys: ['wear_n95_respirator'],
  routines: [sampleItem],
  indoor: [],
  swaps: [],
};

describe('RecommendationCard & Plan Page', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(HouseholdContextModule, 'useHousehold').mockReturnValue({
      households: [{ id: VALID_HH_ID, city_name: 'Delhi', timezone: 'Asia/Kolkata', preferred_language: 'en' }],
    });
  });

  it('RecommendationCard renders impact chips, assumptions disclosure, and Mark as done toggle', () => {
    const onToggle = vi.fn();
    render(<RecommendationCard item={sampleItem} isDone={false} onToggleDone={onToggle} />);

    expect(screen.getByText('Low cost')).toBeInTheDocument();
    expect(screen.getByText(/Health \(est\.\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Est\. ₹80–₹250\/month/i)).toBeInTheDocument();
    expect(screen.getByText('Assumptions')).toBeInTheDocument();

    const btn = screen.getByRole('button', { name: /Mark as done/i });
    expect(btn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(btn);
    expect(onToggle).toHaveBeenCalledWith('wear_n95_respirator');
  });

  it('Plan page loads plan, supports language switch, and rolls back Mark as done on API error', async () => {
    const apiSpy = vi.spyOn(ApiModule, 'apiFetch').mockImplementation(async (url, opts) => {
      if (url.includes('/actions') && opts?.method === 'POST') {
        throw new Error('Action save failed');
      }
      if (url.includes('/actions')) {
        return { data: { today: [] } };
      }
      if (url.includes('/plan')) {
        return { data: samplePlan };
      }
      return { data: null };
    });

    render(
      <MemoryRouter initialEntries={[`/dashboard/${VALID_HH_ID}/plan`]}>
        <Routes>
          <Route path="/dashboard/:householdId/plan" element={<Plan />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: /Your Delhi Air Plan/i })).toBeInTheDocument();
    expect(screen.getByText(/AI-personalized/i)).toBeInTheDocument();
    expect(screen.getByText(/not medical advice/i)).toBeInTheDocument();

    // Mark as done -> optimistic update -> API fails -> rolls back + shows error
    const doneBtn = screen.getByRole('button', { name: /Mark as done/i });
    fireEvent.click(doneBtn);
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Action save failed/i);
      expect(screen.getByRole('button', { name: /Mark as done/i })).toHaveAttribute('aria-pressed', 'false');
    });

    // Switch language to Hindi
    fireEvent.change(screen.getByLabelText(/Plan language/i), { target: { value: 'hi' } });
    await waitFor(() => {
      expect(apiSpy).toHaveBeenCalledWith(expect.stringContaining('language=hi'));
    });
  });
});

