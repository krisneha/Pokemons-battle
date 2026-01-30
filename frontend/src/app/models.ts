export interface PokemonType {
  id: string;
  name: string;
}

export interface Pokemon {
  id: string;
  name: string;
  type_id: string;
  type_name: string;
  image: string;
  power: number;
  life: number;
}

export interface Team {
  team_id: string;
  team_name: string;
  total_power: number;
}

export interface BattlePokemonState {
  id: string;
  name: string;
  typeName: string;
  power: number;
  maxLife: number;
  life: number;
  image: string;
  isActive?: boolean;
}

export interface BattleRoundLog {
  round: number;
  attacker1: string;
  attacker2: string;
  damageTo1: number;
  damageTo2: number;
  life1After: number;
  life2After: number;
}

