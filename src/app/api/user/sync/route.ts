import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { CustomScenarioItem, SrsWord, TrackId } from '@/types/curriculum';

export async function GET() {
  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ synced: false, reason: 'supabase_not_configured' });
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ synced: false, reason: 'unauthenticated' });
    }

    const [wordsRes, scenariosRes, progressRes] = await Promise.all([
      supabase
        .from('user_words')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false }),
      supabase
        .from('custom_scenarios')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false }),
      supabase.from('learning_progress').select('*').eq('user_id', user.id).maybeSingle(),
    ]);

    const words: SrsWord[] = (wordsRes.data || []).map((row) => ({
      id: String(row.id),
      track: (row.track || 'all') as TrackId | 'all',
      phrase: String(row.phrase || ''),
      phonetic: String(row.phonetic || ''),
      category: String(row.category || 'Saved'),
      level: String(row.level || 'B2–C1'),
      czech: String(row.czech || ''),
      czenglishTrap: String(row.czenglish_trap || ''),
      example: String(row.example || ''),
      easeFactor: Number(row.ease_factor || 2.5),
      intervalDays: Number(row.interval_days || 0),
      repetitions: Number(row.repetitions || 0),
      lapses: Number(row.lapses || 0),
      nextReviewAt: row.next_review_at || new Date().toISOString(),
      lastReviewedAt: row.last_reviewed_at || undefined,
    }));

    const customScenarios: CustomScenarioItem[] = (scenariosRes.data || []).map((row) => ({
      id: String(row.id),
      title: String(row.title || ''),
      name: String(row.counterpart_name || ''),
      role: String(row.counterpart_role || ''),
      avatar: String(row.avatar || 'CS'),
      initialMessage: String(row.initial_message || ''),
      customFollowUp: String(row.custom_followup || ''),
      czechTip: String(row.coaching_tip || ''),
      pitchScript: String(row.pitch_script || ''),
    }));

    return NextResponse.json({
      synced: true,
      words,
      customScenarios,
      progress: progressRes.data
        ? {
            briefingsRead: Array.isArray(progressRes.data.briefings_read)
              ? progressRes.data.briefings_read
              : [],
            quizBestByTrack: progressRes.data.quiz_best_by_track || {},
          }
        : null,
    });
  } catch (err) {
    console.error('[API GET /api/user/sync]', err);
    return NextResponse.json({ synced: false, error: 'Sync read failed' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ synced: false, reason: 'supabase_not_configured' });
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ synced: false, reason: 'unauthenticated' });
    }

    const body = (await req.json()) as {
      words?: SrsWord[];
      customScenarios?: CustomScenarioItem[];
      progress?: {
        briefingsRead: string[];
        quizBestByTrack: Record<string, number>;
      };
    };

    if (Array.isArray(body.words)) {
      await supabase.from('user_words').delete().eq('user_id', user.id);
      if (body.words.length > 0) {
        const rows = body.words.slice(0, 300).map((w) => ({
          user_id: user.id,
          track: w.track || 'all',
          phrase: String(w.phrase || '').slice(0, 160),
          phonetic: String(w.phonetic || '').slice(0, 160),
          category: String(w.category || 'Saved').slice(0, 80),
          level: String(w.level || 'B2–C1').slice(0, 20),
          czech: String(w.czech || '').slice(0, 300),
          czenglish_trap: String(w.czenglishTrap || '').slice(0, 300),
          example: String(w.example || '').slice(0, 400),
          ease_factor: Number(w.easeFactor || 2.5),
          interval_days: Math.max(0, Math.round(Number(w.intervalDays || 0))),
          repetitions: Math.max(0, Math.round(Number(w.repetitions || 0))),
          lapses: Math.max(0, Math.round(Number(w.lapses || 0))),
          next_review_at: w.nextReviewAt || new Date().toISOString(),
          last_reviewed_at: w.lastReviewedAt || null,
        }));
        await supabase.from('user_words').insert(rows);
      }
    }

    if (Array.isArray(body.customScenarios)) {
      await supabase.from('custom_scenarios').delete().eq('user_id', user.id);
      if (body.customScenarios.length > 0) {
        const rows = body.customScenarios.slice(0, 60).map((c) => ({
          user_id: user.id,
          title: String(c.title || '').slice(0, 140),
          counterpart_name: String(c.name || '').slice(0, 80),
          counterpart_role: String(c.role || '').slice(0, 120),
          avatar: String(c.avatar || 'CS').slice(0, 4),
          initial_message: String(c.initialMessage || '').slice(0, 800),
          custom_followup: String(c.customFollowUp || '').slice(0, 500),
          coaching_tip: String(c.czechTip || '').slice(0, 500),
          pitch_script: String(c.pitchScript || '').slice(0, 4000),
        }));
        await supabase.from('custom_scenarios').insert(rows);
      }
    }

    if (body.progress) {
      await supabase.from('learning_progress').upsert({
        user_id: user.id,
        briefings_read: Array.isArray(body.progress.briefingsRead) ? body.progress.briefingsRead : [],
        quiz_best_by_track: body.progress.quizBestByTrack || {},
        updated_at: new Date().toISOString(),
      });
    }

    return NextResponse.json({ synced: true });
  } catch (err) {
    console.error('[API POST /api/user/sync]', err);
    return NextResponse.json({ synced: false, error: 'Sync write failed' }, { status: 500 });
  }
}
