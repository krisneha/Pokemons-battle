require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');

const app = express();
app.use(cors());
app.use(express.json());

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceRoleKey) {
  console.warn(
    'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env. Backend will not be able to access database until you configure them.'
  );
}

const supabase =
  supabaseUrl && supabaseServiceRoleKey
    ? createClient(supabaseUrl, supabaseServiceRoleKey, {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      })
    : null;

// No mock data - using only Supabase database

// Utility to wrap async route handlers
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

// GET /api/pokemon-types
app.get(
  '/api/pokemon-types',
  asyncHandler(async (req, res) => {
    if (!supabase) {
      return res.status(500).json({ error: 'Database not configured' });
    }
    const { data, error } = await supabase.from('pokemon_type').select('*').order('name');
    if (error) {
      console.error('Supabase error:', error.message);
      return res.status(500).json({ error: error.message });
    }
    res.json(data);
  })
);

// GET /api/pokemons
app.get(
  '/api/pokemons',
  asyncHandler(async (req, res) => {
    if (!supabase) {
      return res.status(500).json({ error: 'Database not configured' });
    }
    // Fetch pokemons and types separately and join in Node to avoid PostgREST
    // relationship naming issues that can cause 500 errors.
    const [{ data: pokemonRows, error: pokemonError }, { data: typeRows, error: typeError }] =
      await Promise.all([
        supabase.from('pokemon').select('id, name, image, power, life, type').order('name'),
        supabase.from('pokemon_type').select('id, name')
      ]);

    if (pokemonError) {
      console.error('Pokemon fetch error:', pokemonError.message);
      return res.status(500).json({ error: pokemonError.message });
    }
    if (typeError) {
      console.error('Type fetch error:', typeError.message);
      return res.status(500).json({ error: typeError.message });
    }

    const typeMap = new Map(typeRows.map((t) => [t.id, t.name]));

    const result = pokemonRows.map((p) => ({
      id: p.id,
      name: p.name,
      image: p.image,
      power: p.power,
      life: p.life,
      type_id: p.type,
      type_name: typeMap.get(p.type) || 'Unknown'
    }));
    
    res.json(result);
  })
);

// PUT /api/pokemons/:id
app.put(
  '/api/pokemons/:id',
  asyncHandler(async (req, res) => {
    const id = req.params.id;
    const { name, type_id, image, power, life } = req.body;
    
    if (!supabase) {
      return res.status(500).json({ error: 'Database not configured' });
    }
    
    const { data, error } = await supabase
      .from('pokemon')
      .update({ name, type: type_id, image, power, life })
      .eq('id', id)
      .select()
      .single();
    
    if (error) {
      console.error('Update error:', error.message);
      return res.status(500).json({ error: error.message });
    }
    
    // Fetch the updated pokemon with type name
    const [{ data: updatedPokemon, error: fetchError }, { data: typeRows, error: typeError }] =
      await Promise.all([
        supabase.from('pokemon').select('id, name, image, power, life, type').eq('id', id).single(),
        supabase.from('pokemon_type').select('id, name')
      ]);
    
    if (fetchError || typeError) {
      console.error('Fetch error after update:', fetchError?.message || typeError?.message);
      return res.json(data); // Return the basic data if fetch fails
    }
    
    const typeMap = new Map(typeRows.map((t) => [t.id, t.name]));
    const result = {
      id: updatedPokemon.id,
      name: updatedPokemon.name,
      image: updatedPokemon.image,
      power: updatedPokemon.power,
      life: updatedPokemon.life,
      type_id: updatedPokemon.type,
      type_name: typeMap.get(updatedPokemon.type) || 'Unknown'
    };
    
    res.json(result);
  })
);

// GET /api/teams
app.get(
  '/api/teams',
  asyncHandler(async (req, res) => {
    if (!supabase) {
      return res.status(500).json({ error: 'Database not configured' });
    }
    
    const { data, error } = await supabase.rpc('get_teams_with_power');
    
    if (error) {
      console.error('Teams fetch error:', error.message);
      return res.status(500).json({ error: error.message });
    }
    
    // Transform to match frontend expectations
    const result = data.map(team => ({
      team_id: team.team_id,
      team_name: team.team_name,
      total_power: team.total_power
    }));
    
    res.json(result);
  })
);

// POST /api/teams
// body: { name: string, pokemon_ids: string[6] }
app.post(
  '/api/teams',
  asyncHandler(async (req, res) => {
    const { name, pokemon_ids } = req.body;
    if (!Array.isArray(pokemon_ids) || pokemon_ids.length !== 6) {
      return res
        .status(400)
        .json({ error: 'pokemon_ids must be an array of exactly 6 pokemon IDs.' });
    }
    
    if (!supabase) {
      return res.status(500).json({ error: 'Database not configured' });
    }
    
    const { data, error } = await supabase.rpc('insert_team_of_six', {
      p_name: name,
      p_pokemon_ids: pokemon_ids
    });
    
    if (error) {
      console.error('Insert team error:', error.message);
      return res.status(500).json({ error: error.message });
    }
    
    // Return success response
    res.status(201).json({ message: 'Team created successfully', team_id: data });
  })
);

// GET /api/teams/:id/members
app.get(
  '/api/teams/:id/members',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    
    if (!supabase) {
      return res.status(500).json({ error: 'Database not configured' });
    }
    
    // Fetch team members with their details
    const { data, error } = await supabase
      .from('team_pokemon')
      .select(`
        pokemon_id,
        pokemon (
          id,
          name,
          image,
          power,
          life,
          type (
            name
          )
        )
      `)
      .eq('team_id', id)
      .order('slot');
    
    if (error) {
      console.error('Team members fetch error:', error.message);
      return res.status(500).json({ error: error.message });
    }
    
    // Transform the data to match frontend expectations
    const members = data.map(item => ({
      id: item.pokemon.id,
      name: item.pokemon.name,
      image: item.pokemon.image,
      power: item.pokemon.power,
      life: item.pokemon.life,
      type_name: item.pokemon.type.name
    }));
    
    res.json(members);
  })
);

// Battle simulation is done purely in frontend; backend only used for persistence.

// Basic health endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Unexpected server error' });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});

