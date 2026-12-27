// Complete, production-ready Node.js + Express backend for MarathwadaSportsHub
// Compatible with both Railway and Render free-tier deployments.
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// --- SECURITY & CORS CONFIGURATION ---
app.use(helmet());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || '*', // Set to https://your-site.netlify.app in production
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  })
);
app.use(express.json());

// --- SUPABASE SERVICE-ROLE CLIENT (SERVER ONLY — NEVER EXPOSE IN FRONTEND) ---
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.warn(
    '[WARN] SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY missing. Set them in Railway/Render environment variables.'
  );
}

const supabase =
  supabaseUrl && supabaseServiceKey
    ? createClient(supabaseUrl, supabaseServiceKey)
    : null;

// --- HEALTH CHECK ---
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'MarathwadaSportsHub API',
    region: 'Marathwada (8 districts)',
    database: supabase ? 'Supabase Connected' : 'Not Configured',
    timestamp: new Date().toISOString()
  });
});

// --- ATHLETES ENDPOINTS ---
app.get('/api/athletes', async (req, res) => {
  try {
    if (!supabase) {
      return res.status(503).json({ error: 'Database not configured' });
    }

    const { sport, district, tier, search } = req.query;
    let query = supabase
      .from('athletes')
      .select('*')
      .order('created_at', { ascending: false });

    if (sport && sport !== 'All') query = query.eq('sport', sport);
    if (district && district !== 'All') query = query.eq('district', district);
    if (tier && tier !== 'All') query = query.eq('tier', tier);
    if (search) {
      query = query.or(
        `name.ilike.%${search}%,organization.ilike.%${search}%,ranking_or_role.ilike.%${search}%`
      );
    }

    const { data, error } = await query;
    if (error) throw error;

    // Map snake_case DB columns to camelCase expected by frontend
    const formatted = (data || []).map((row) => ({
      id: row.id,
      name: row.name,
      sport: row.sport,
      district: row.district,
      tier: row.tier,
      organization: row.organization,
      rankingOrRole: row.ranking_or_role,
      gearFocus: row.gear_focus,
      verified: row.verified
    }));

    res.json(formatted);
  } catch (err) {
    console.error('GET /api/athletes error:', err);
    res.status(500).json({ error: err.message || 'Failed to fetch athletes' });
  }
});

app.post('/api/athletes', async (req, res) => {
  try {
    if (!supabase) {
      return res.status(503).json({ error: 'Database not configured' });
    }

    const {
      name,
      sport,
      district,
      tier,
      organization,
      rankingOrRole,
      gearFocus
    } = req.body;

    if (!name || !sport || !district) {
      return res
        .status(400)
        .json({ error: 'name, sport, and district are required' });
    }

    const { data, error } = await supabase
      .from('athletes')
      .insert([
        {
          name,
          sport,
          district,
          tier: tier || 'Collegiate / SRTMUN',
          organization: organization || '',
          ranking_or_role: rankingOrRole || '',
          gear_focus: gearFocus || '',
          verified: false
        }
      ])
      .select()
      .single();

    if (error) throw error;

    res.status(201).json({
      id: data.id,
      name: data.name,
      sport: data.sport,
      district: data.district,
      tier: data.tier,
      organization: data.organization,
      rankingOrRole: data.ranking_or_role,
      gearFocus: data.gear_focus,
      verified: data.verified
    });
  } catch (err) {
    console.error('POST /api/athletes error:', err);
    res.status(500).json({ error: err.message || 'Failed to create athlete' });
  }
});

// --- SPORTS SHOPS ENDPOINTS ---
app.get('/api/shops', async (req, res) => {
  try {
    if (!supabase) {
      return res.status(503).json({ error: 'Database not configured' });
    }

    const { district, multiBranchOnly, search } = req.query;
    let query = supabase
      .from('sports_shops')
      .select('*')
      .order('created_at', { ascending: false });

    if (district && district !== 'All') query = query.eq('district', district);
    if (multiBranchOnly === 'true') query = query.eq('is_multi_branch', true);
    if (search) {
      query = query.or(
        `name.ilike.%${search}%,city.ilike.%${search}%,address.ilike.%${search}%`
      );
    }

    const { data, error } = await query;
    if (error) throw error;

    const formatted = (data || []).map((row) => ({
      id: row.id,
      name: row.name,
      district: row.district,
      city: row.city,
      address: row.address,
      isMultiBranch: row.is_multi_branch,
      branchesCount: row.branches_count,
      type: row.type,
      gearCategories: row.gear_categories || []
    }));

    res.json(formatted);
  } catch (err) {
    console.error('GET /api/shops error:', err);
    res.status(500).json({ error: err.message || 'Failed to fetch shops' });
  }
});

app.post('/api/shops', async (req, res) => {
  try {
    if (!supabase) {
      return res.status(503).json({ error: 'Database not configured' });
    }

    const {
      name,
      district,
      city,
      address,
      isMultiBranch,
      branchesCount,
      type,
      gearCategories
    } = req.body;

    if (!name || !district) {
      return res.status(400).json({ error: 'name and district are required' });
    }

    const { data, error } = await supabase
      .from('sports_shops')
      .insert([
        {
          name,
          district,
          city: city || district,
          address: address || '',
          is_multi_branch: Boolean(isMultiBranch),
          branches_count: Number(branchesCount) || 1,
          type: type || 'Independent Specialist',
          gear_categories: Array.isArray(gearCategories) ? gearCategories : []
        }
      ])
      .select()
      .single();

    if (error) throw error;

    res.status(201).json({
      id: data.id,
      name: data.name,
      district: data.district,
      city: data.city,
      address: data.address,
      isMultiBranch: data.is_multi_branch,
      branchesCount: data.branches_count,
      type: data.type,
      gearCategories: data.gear_categories
    });
  } catch (err) {
    console.error('POST /api/shops error:', err);
    res.status(500).json({ error: err.message || 'Failed to create shop' });
  }
});

// --- START SERVER ---
app.listen(PORT, () => {
  console.log(`MarathwadaSportsHub API listening on port ${PORT}`);
});