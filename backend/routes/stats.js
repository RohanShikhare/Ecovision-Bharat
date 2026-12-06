const express = require('express');
const supabase = require('../supabaseClient');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();
const SCORE_RULES = {
  resolvedReward: 15,
  rejectedPenalty: 5,
};
const SCORING_MODEL_VERSION = 'v1.0-proxy-weighted';

const severityWeightMap = {
  low: 1,
  medium: 2,
  high: 3,
  critical: 4,
};

const clamp01 = (value) => Math.max(0, Math.min(1, Number(value) || 0));
const round1 = (value) => Number((Number(value) || 0).toFixed(1));

function computeCitizenScores(reports, totals) {
  const total = totals.totalReports || 0;
  if (!total) {
    return {
      swaachtScore: 0,
      lifeIndexScore: 0,
    };
  }

  const resolvedRate = clamp01(totals.resolvedReports / total);
  const verifiedRate = clamp01(totals.verifiedReports / total);
  const rejectionRate = clamp01(totals.rejectedReports / total);
  const validityRate = clamp01(1 - rejectionRate);
  const activityRate = clamp01(total / 20);

  const avgSceneLitter = clamp01(
    reports.reduce((sum, report) => sum + (Number(report.scene_litter_score) || 0), 0) / total
  );

  const avgConfidence = clamp01(
    reports.reduce((sum, report) => sum + (Number(report.trash_confidence) || 0), 0) / total
  );

  const avgSeverity = clamp01(
    reports.reduce((sum, report) => {
      const normalizedSeverity = (severityWeightMap[report.ml_severity] || 1) / 4;
      return sum + normalizedSeverity;
    }, 0) / total
  );

  const mlSignal = clamp01((avgSceneLitter * 0.5) + (avgConfidence * 0.3) + (avgSeverity * 0.2));

  const swaachtScore = round1(
    100 * ((resolvedRate * 0.4) + (verifiedRate * 0.25) + (validityRate * 0.2) + (mlSignal * 0.15))
  );

  // LiFE uses proxy pillars until category-level tracking is available.
  const lifeIndexScore = round1(
    100 * ((resolvedRate * 0.3) + (verifiedRate * 0.25) + (mlSignal * 0.2) + (activityRate * 0.15) + (validityRate * 0.1))
  );

  return {
    swaachtScore,
    lifeIndexScore,
  };
}

// GET user statistics (protected route)
router.get('/user', verifyToken, async (req, res) => {
  try {
    const userId = req.user.sub || req.user.id;

    console.log('Fetching stats for user:', userId);

    // Count total reports submitted
    const { data: reportsData, error: reportsError } = await supabase
      .from('waste_reports')
      .select('id, status, ml_severity, trash_confidence, scene_litter_score', { count: 'exact' })
      .eq('user_id', userId);

    if (reportsError) {
      console.error('Reports count error:', reportsError);
      return res.status(500).json({ error: reportsError.message });
    }

    const reports = reportsData || [];
    const totalReports = reports.length;
    const resolvedReports = reports.filter((r) => r.status === 'resolved').length;
    const rejectedReports = reports.filter((r) => r.status === 'rejected').length;
    const verifiedReports = reports.filter((r) => ['verified', 'in_progress', 'resolved'].includes(r.status)).length;

    const pointsFromResolved = resolvedReports * SCORE_RULES.resolvedReward;
    const pointsLostFromRejected = rejectedReports * SCORE_RULES.rejectedPenalty;
    const computedTotalScore = pointsFromResolved - pointsLostFromRejected;
    const { swaachtScore, lifeIndexScore } = computeCitizenScores(reports, {
      totalReports,
      resolvedReports,
      rejectedReports,
      verifiedReports,
    });

    const totalScore = computedTotalScore;

    const scorePayload = {
      user_id: userId,
      total_reports: totalReports,
      verified_reports: verifiedReports,
      points: totalScore,
      updated_at: new Date().toISOString(),
    };

    const { error: upsertError } = await supabase
      .from('user_scores')
      .upsert([scorePayload], { onConflict: 'user_id' });

    if (upsertError) {
      console.warn('Score sync warning:', upsertError.message);
    }

    const { data: leaderboardData, error: leaderboardError } = await supabase
      .from('user_scores')
      .select('user_id, points')
      .order('points', { ascending: false })
      .order('updated_at', { ascending: true });

    if (leaderboardError) {
      console.warn('Leaderboard fetch warning:', leaderboardError.message);
    }

    const userRankIndex = (leaderboardData || []).findIndex((row) => row.user_id === userId);
    const userRank = userRankIndex >= 0 ? userRankIndex + 1 : null;

    // Fetch user profile for role info
    const { data: profile, error: profileError } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single();

    if (profileError && profileError.code !== 'PGRST116') {
      console.warn('Profile fetch warning:', profileError.message);
    }

    res.status(200).json({
      stats: {
        totalReports,
        verifiedReports,
        resolvedReports,
        rejectedReports,
        totalScore,
        scoreRules: SCORE_RULES,
        pointsFromResolved,
        pointsLostFromRejected,
        swaachtScore,
        lifeIndexScore,
        scoringModelVersion: SCORING_MODEL_VERSION,
        rank: userRank ? `#${userRank}` : '#--',
        role: profile?.role || 'citizen',
        email: profile?.email,
        fullName: profile?.full_name,
      },
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
