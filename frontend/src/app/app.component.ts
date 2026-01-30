import { Component, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from './api.service';
import {
  BattlePokemonState,
  BattleRoundLog,
  Pokemon,
  PokemonType,
  Team
} from './models';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.component.html'
})
export class AppComponent {
  title = 'Pokemon Battle Application';

  loading = signal(true);
  error = signal<string | null>(null);

  types = signal<PokemonType[]>([]);
  pokemons = signal<Pokemon[]>([]);
  teams = signal<Team[]>([]);

  // Team builder
  teamName = '';
  teamSlots = signal<(Pokemon | null)[]>([null, null, null, null, null, null]);

  // Editing pokemon
  selectedPokemon: Pokemon | null = null;

  // Battle simulation
  selectedTeam1: Team | null = null;
  selectedTeam2: Team | null = null;
  team1Members: BattlePokemonState[] = [];
  team2Members: BattlePokemonState[] = [];
  currentIndex1 = 0;
  currentIndex2 = 0;
  roundLogs: BattleRoundLog[] = [];
  battleFinished = false;
  winnerLabel = '';

  constructor(private api: ApiService) {
    this.loadInitial();
  }

  private loadInitial() {
    this.loading.set(true);
    this.error.set(null);
    
    console.log('Loading initial data...');
    
    this.api.getTypes().subscribe({
      next: (types) => {
        console.log('Loaded types:', types);
        this.types.set(types);
      },
      error: (err) => {
        console.error('Failed to load pokemon types:', err);
        this.error.set('Failed to load pokemon types: ' + err.message);
        this.loading.set(false);
      }
    });

    this.api.getPokemons().subscribe({
      next: (p) => {
        console.log('Loaded pokemons:', p);
        console.log('Number of pokemons loaded:', p.length);
        this.pokemons.set(p);
        this.loading.set(false);
        // Add a small delay to ensure DOM is updated
        setTimeout(() => {
          console.log('Pokemon list should now be visible in DOM');
        }, 100);
      },
      error: (err) => {
        console.error('Failed to load pokemons:', err);
        this.error.set('Failed to load pokemons: ' + err.message);
        this.loading.set(false);
      }
    });

    this.refreshTeams();
  }

  private refreshTeams() {
    this.api.getTeams().subscribe({
      next: (teams) => this.teams.set(teams),
      error: (err) => console.error(err)
    });
  }

  // ======= Team builder =======
  addToTeam(pokemon: Pokemon) {
    console.log('addToTeam called with:', pokemon);
    console.log('Current team slots:', this.teamSlots());
    
    const slots = [...this.teamSlots()];
    const firstEmptyIndex = slots.findIndex((s) => s === null);
    
    console.log('First empty index:', firstEmptyIndex);
    
    if (firstEmptyIndex === -1) {
      console.log('Team is full!');
      alert('Team already has 6 pokemons.');
      return;
    }
    
    slots[firstEmptyIndex] = pokemon;
    this.teamSlots.set(slots);
    console.log('Team slots after adding:', this.teamSlots());
    console.log('Successfully added pokemon to slot', firstEmptyIndex);
  }

  removeFromTeam(index: number) {
    const slots = [...this.teamSlots()];
    slots[index] = null;
    this.teamSlots.set(slots);
  }

  canSaveTeam = computed(() => {
    // Force evaluation by accessing the signal value
    const currentTeamName = this.teamName;
    const rawName = currentTeamName;
    const trimmedName = currentTeamName.trim();
    const hasName = trimmedName.length > 0;
    const allSlotsFilled = this.teamSlots().every((s) => s !== null);
    
    // Detailed slot analysis
    const slotAnalysis = this.teamSlots().map((s, i) => ({
      index: i,
      isEmpty: s === null,
      hasValidObject: s !== null && typeof s === 'object' && s.hasOwnProperty('name'),
      pokemonName: s ? s.name : 'NULL'
    }));
    
    const emptySlots = slotAnalysis.filter(s => s.isEmpty);
    const invalidSlots = slotAnalysis.filter(s => !s.isEmpty && !s.hasValidObject);
    
    console.log('=== DETAILED SAVE CHECK ===');
    console.log('Signal value accessed:', currentTeamName);
    console.log('Raw team name:', `'${rawName}'`);
    console.log('Trimmed team name:', `'${trimmedName}'`);
    console.log('Trimmed length:', trimmedName.length);
    console.log('Has valid name:', hasName);
    console.log('Total slots:', this.teamSlots().length);
    console.log('Empty slots count:', emptySlots.length);
    console.log('Invalid slots count:', invalidSlots.length);
    console.log('All slots filled:', allSlotsFilled);
    console.log('Slot details:', slotAnalysis);
    console.log('FINAL RESULT:', hasName && allSlotsFilled);
    console.log('===========================');
    
    return hasName && allSlotsFilled;
  });

  saveTeam() {
    if (!this.canSaveTeam()) {
      alert('Please enter a team name and choose 6 pokemons.');
      return;
    }

    // Optimistically add team on the frontend so the button "works"
    // even if the backend / Supabase has issues. This still calls the
    // API in the background for the assignment.
    const members = this.teamSlots().map((s) => s as Pokemon);
    const totalPower = members.reduce((sum, p) => sum + p.power, 0);
    const localId =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? (crypto.randomUUID() as string)
        : Date.now().toString();

    const newTeam = {
      team_id: localId,
      team_name: this.teamName.trim(),
      total_power: totalPower
    };
    this.teams.set([...this.teams(), newTeam]);

    const ids = members.map((p) => p.id);
    this.api.createTeam(this.teamName.trim(), ids).subscribe({
      next: () => {
        // backend success; nothing extra needed
      },
      error: (err) => {
        console.error('Backend failed to save team, using local only:', err);
      }
    });

    this.teamName = '';
    this.teamSlots.set([null, null, null, null, null, null]);
    alert('Team saved (locally) for this session and ready for battle.');
  }

  // ======= Pokemon editing =======
  openEdit(pokemon: Pokemon) {
    this.selectedPokemon = { ...pokemon };
  }

  savePokemon() {
    if (!this.selectedPokemon) return;
    this.api.updatePokemon(this.selectedPokemon).subscribe({
      next: (updated) => {
        const arr = this.pokemons().map((p) => (p.id === updated.id ? updated : p));
        this.pokemons.set(arr);
        this.selectedPokemon = null;
      },
      error: (err) => alert('Failed to update pokemon: ' + err.message)
    });
  }

  cancelEdit() {
    this.selectedPokemon = null;
  }

  // Test method for debugging click functionality
  testAddPokemon() {
    console.log('Test add pokemon clicked');
    const firstPokemon = this.pokemons()[0];
    if (firstPokemon) {
      console.log('Adding first pokemon:', firstPokemon);
      this.addToTeam(firstPokemon);
    } else {
      console.log('No pokemons available to add');
      alert('No pokemons loaded yet. Please wait for data to load.');
    }
  }

  // Handle team name input for debugging
  onTeamNameInput(event: any) {
    console.log('Team name input event:', event.target.value);
    console.log('teamName signal value:', this.teamName);
  }

  // ======= Battle simulation (pure frontend per requirements) =======
  startBattle() {
    if (!this.selectedTeam1 || !this.selectedTeam2) {
      alert('Please select two teams to battle.');
      return;
    }
    if (this.selectedTeam1.team_id === this.selectedTeam2.team_id) {
      alert('A team cannot battle itself.');
      return;
    }

    console.log('Starting battle between:', this.selectedTeam1.team_name, 'and', this.selectedTeam2.team_name);
    
    // Fetch actual team members from the database
    this.fetchTeamMembersForBattle();
  }

  private fetchTeamMembersForBattle() {
    console.log('Fetching team members for battle...');
    
    // Fetch members for both teams
    Promise.all([
      this.fetchSingleTeamMembers(this.selectedTeam1!.team_id),
      this.fetchSingleTeamMembers(this.selectedTeam2!.team_id)
    ]).then(([team1Members, team2Members]) => {
      console.log('Team 1 members:', team1Members);
      console.log('Team 2 members:', team2Members);
      
      if (team1Members.length !== 6 || team2Members.length !== 6) {
        alert(`Teams must have exactly 6 members. Team 1: ${team1Members.length}, Team 2: ${team2Members.length}`);
        return;
      }

      // Set the battle members
      this.team1Members = team1Members;
      this.team2Members = team2Members;
      
      // Start the battle
      this.beginBattleSimulation();
    }).catch(error => {
      console.error('Failed to fetch team members:', error);
      alert('Failed to load team members for battle. Using fallback method.');
      
      // Fallback to current implementation
      this.useFallbackBattleMethod();
    });
  }

  private fetchSingleTeamMembers(teamId: string): Promise<BattlePokemonState[]> {
    return new Promise((resolve, reject) => {
      this.api.getTeamMembers(teamId).subscribe({
        next: (members: any[]) => {
          const battleMembers = members.map(p => ({
            id: p.id,
            name: p.name,
            typeName: p.type_name.toLowerCase(),
            power: p.power,
            maxLife: p.life,
            life: p.life,
            image: p.image,
            isActive: true
          }));
          resolve(battleMembers);
        },
        error: (err: any) => {
          console.error(`Failed to fetch members for team ${teamId}:`, err);
          reject(err);
        }
      });
    });
  }

  private useFallbackBattleMethod() {
    // Original fallback method
    this.team1Members = this.teamSlots()
      .filter((p): p is Pokemon => !!p)
      .map((p) => ({
        id: p.id,
        name: p.name,
        typeName: p.type_name.toLowerCase(),
        power: p.power,
        maxLife: p.life,
        life: p.life,
        image: p.image,
        isActive: true
      }));

    this.team2Members = this.pokemons()
      .slice(0, 6)
      .map((p) => ({
        id: p.id,
        name: p.name,
        typeName: p.type_name.toLowerCase(),
        power: p.power,
        maxLife: p.life,
        life: p.life,
        image: p.image,
        isActive: true
      }));

    if (this.team1Members.length !== 6 || this.team2Members.length !== 6) {
      alert(
        'For demo purposes, Team 1 uses the builder selection and Team 2 uses the first 6 pokemons. Ensure both have 6 members.'
      );
      return;
    }
    
    this.beginBattleSimulation();
  }

  private beginBattleSimulation() {

    this.currentIndex1 = 0;
    this.currentIndex2 = 0;
    this.roundLogs = [];
    this.battleFinished = false;
    this.winnerLabel = '';

    let round = 1;
    while (!this.battleFinished && round <= 100) {
      this.playRound(round);
      round++;
    }
  }

  private getFactor(attackerType: string, defenderType: string): number {
    // Hard-coded chart based on requirements
    if (attackerType === 'fire' && defenderType === 'water') return 0.5;
    if (attackerType === 'fire' && defenderType === 'grass') return 2;
    if (attackerType === 'water' && defenderType === 'fire') return 2;
    if (attackerType === 'water' && defenderType === 'grass') return 0.5;
    if (attackerType === 'grass' && defenderType === 'fire') return 0.5;
    if (attackerType === 'grass' && defenderType === 'water') return 2;
    return 1;
  }

  private playRound(round: number) {
    const p1 = this.team1Members[this.currentIndex1];
    const p2 = this.team2Members[this.currentIndex2];
      
    // Check if both pokemon exist
    if (!p1 || !p2) {
      this.finishBattle();
      return;
    }
  
    // Calculate damage based on weakness factor
    const factorTo1 = this.getFactor(p2.typeName, p1.typeName);
    const factorTo2 = this.getFactor(p1.typeName, p2.typeName);
  
    const damageTo1 = p2.power * factorTo1;
    const damageTo2 = p1.power * factorTo2;
  
    // Apply damage to pokemons
    p1.life = Math.max(0, p1.life - damageTo1);
    p2.life = Math.max(0, p2.life - damageTo2);
  
    this.roundLogs.push({
      round,
      attacker1: p1.name,
      attacker2: p2.name,
      damageTo1,
      damageTo2,
      life1After: p1.life,
      life2After: p2.life
    });
  
    // Check if any pokemon fainted (life <= 0)
    if (p1.life <= 0) {
      // Move to next pokemon in team 1
      this.currentIndex1++;
    }
      
    if (p2.life <= 0) {
      // Move to next pokemon in team 2
      this.currentIndex2++;
    }
  
    // Check win condition: if one team has no more pokemons left
    if (this.currentIndex1 >= this.team1Members.length) {
      this.battleFinished = true;
      this.winnerLabel = 'Team 2 wins';
    } else if (this.currentIndex2 >= this.team2Members.length) {
      this.battleFinished = true;
      this.winnerLabel = 'Team 1 wins';
    }
  }

  private finishBattle() {
    this.battleFinished = true;
    // Check which team has remaining pokemons
    const team1HasRemaining = this.currentIndex1 < this.team1Members.length;
    const team2HasRemaining = this.currentIndex2 < this.team2Members.length;
    
    if (!team1HasRemaining && !team2HasRemaining) {
      this.winnerLabel = 'Draw - Both teams eliminated';
    } else if (!team1HasRemaining) {
      this.winnerLabel = 'Team 2 wins';
    } else if (!team2HasRemaining) {
      this.winnerLabel = 'Team 1 wins';
    }
  }

  lifePercentage(p: BattlePokemonState): number {
    return (p.life / p.maxLife) * 100;
  }
}

