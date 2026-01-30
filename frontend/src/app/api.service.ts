import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Pokemon, PokemonType, Team } from './models';

const BASE_URL = 'http://localhost:4000/api';

@Injectable({ providedIn: 'root' })
export class ApiService {
  constructor(private http: HttpClient) {}

  getTypes(): Observable<PokemonType[]> {
    return this.http.get<PokemonType[]>(`${BASE_URL}/pokemon-types`);
  }

  getPokemons(): Observable<Pokemon[]> {
    return this.http.get<Pokemon[]>(`${BASE_URL}/pokemons`);
  }

  updatePokemon(pokemon: Pokemon): Observable<Pokemon> {
    return this.http.put<Pokemon>(`${BASE_URL}/pokemons/${pokemon.id}`, {
      name: pokemon.name,
      type_id: pokemon.type_id,
      image: pokemon.image,
      power: pokemon.power,
      life: pokemon.life
    });
  }

  getTeams(): Observable<Team[]> {
    return this.http.get<Team[]>(`${BASE_URL}/teams`);
  }

  createTeam(name: string, pokemonIds: string[]): Observable<any> {
    return this.http.post(`${BASE_URL}/teams`, {
      name,
      pokemon_ids: pokemonIds
    });
  }

  getTeamMembers(teamId: string): Observable<any[]> {
    return this.http.get<any[]>(`${BASE_URL}/teams/${teamId}/members`);
  }
}

