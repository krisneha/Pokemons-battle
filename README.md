# Pokemon Battle Application

A full-stack Pokemon battle application built with Angular, Node.js, and Supabase PostgreSQL. This application allows users to manage Pokemon, create teams, and simulate battles with realistic type effectiveness mechanics.

## Features

- **Pokemon Management**: View, edit, and manage Pokemon with name, type, power, and life stats
- **Team Building**: Create teams of exactly 6 Pokemon each
- **Battle Simulation**: Real-time battle simulation with type effectiveness calculations
- **Visual Battle Interface**: Live visualization of active Pokemon during battles
- **Data Persistence**: Store all data in Supabase PostgreSQL database

## Tech Stack

- **Frontend**: Angular 17+, TypeScript, Bootstrap
- **Backend**: Node.js, Express.js
- **Database**: PostgreSQL (Supabase)
- **API**: RESTful endpoints
- **Styling**: CSS with Bootstrap

## Data Schema

The application uses a normalized PostgreSQL schema with the following tables:

### pokemon_type
- `id`: UUID primary key
- `name`: Text (fire, water, grass, etc.)

### pokemon
- `id`: UUID primary key
- `name`: Text (Pokemon name)
- `type`: UUID foreign key referencing pokemon_type
- `image`: Text (URL to Pokemon image)
- `power`: Integer (10-100)
- `life`: Integer (50-100)

### weakness
- `id`: UUID primary key
- `type1`: UUID foreign key referencing pokemon_type
- `type2`: UUID foreign key referencing pokemon_type
- `factor`: Numeric (weakness multiplier)

### team
- `id`: UUID primary key
- `name`: Text (unique team name)

### team_pokemon
- `id`: UUID primary key
- `team_id`: UUID foreign key referencing team
- `pokemon_id`: UUID foreign key referencing pokemon
- `slot`: Integer (1-6)

## Battle Mechanics

The battle system implements the following rules:

1. **Type Effectiveness**: Damage calculation based on type matchups
   - Fire → Grass = 2.0x damage
   - Fire → Water = 0.5x damage
   - Water → Fire = 2.0x damage
   - Water → Grass = 0.5x damage
   - Grass → Fire = 0.5x damage
   - Grass → Water = 2.0x damage

2. **Damage Formula**: `damage = opponent_power × effectiveness_factor`

3. **Battle Flow**:
   - Both active Pokemon attack simultaneously each round
   - Damage is calculated based on type effectiveness
   - Pokemon with 0 or less life are switched out for the next in their team
   - Battle continues until one team has no remaining Pokemon
   - Winner is determined by which team eliminates the opposing team first

4. **Team Composition**: Exactly 6 Pokemon per team (enforced by database constraints)

## PostgreSQL Functions

### `insert_team_of_six(p_name text, p_pokemon_ids uuid[])`
- Creates a new team with 6 Pokemon
- Validates that exactly 6 Pokemon IDs are provided
- Returns the new team ID

### `get_teams_with_power()`
- Returns all teams with their total power (sum of Pokemon powers)
- Results ordered by total power (descending) then team name

## Setup Instructions

### Prerequisites
- Node.js (v16 or higher)
- npm
- Supabase account

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd Pokemons-battle-application
```

2. Install backend dependencies:
```bash
cd backend
npm install
```

3. Install frontend dependencies:
```bash
cd ../frontend
npm install
```

4. Return to main directory:
```bash
cd ..
```

5. Set up environment variables:
Create a `.env` file in the `backend` directory with the following:
```env
SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
PORT=4000
```

6. Initialize the database:
- Run the SQL script in `sql/schema_and_data.sql` in your Supabase dashboard
- This creates all tables, inserts initial data, and sets up PostgreSQL functions

### Running the Application

Start both frontend and backend servers:
```bash
npm start
```

Or run individually:

Backend:
```bash
npm run dev:backend
```

Frontend:
```bash
npm run dev:frontend
```

The application will be available at `http://localhost:4200`

## API Endpoints

- `GET /api/pokemon-types` - Get all Pokemon types
- `GET /api/pokemons` - Get all Pokemon
- `PUT /api/pokemons/:id` - Update a Pokemon
- `GET /api/teams` - Get all teams
- `POST /api/teams` - Create a new team

## Why This Architecture?

1. **Separation of Concerns**: Frontend handles UI and battle simulation, backend manages data persistence
2. **Scalability**: PostgreSQL with Supabase provides robust data management
3. **Real-time Battle Simulation**: Battle logic runs in frontend for immediate feedback
4. **Type Safety**: TypeScript ensures data integrity across the application
5. **Responsive UI**: Bootstrap ensures mobile-friendly interface
6. **Modular Design**: Clean separation between data models, services, and components

## Database Design Rationale

The database schema is designed to:
- Enforce data integrity through foreign keys and constraints
- Support complex queries for team power calculations
- Allow flexible type effectiveness system
- Scale with additional Pokemon types and complex battle mechanics

## Algorithm Choice

The battle simulation algorithm was implemented in the frontend for:
- Real-time visualization without API latency
- Immediate feedback during battle progression
- Reduced server load during intensive battle calculations
- Better user experience with live animations and updates 

<!-- .env -->

SUPABASE_URL=https://fljygesgtqfzkhzwnjhd.supabase.co
SUPABASE_SERVICE_ROLE_KEY=sb_publishable_cYw_Im29bqYKTI1s5f1NYg_ARR8CwH9
PORT=4000