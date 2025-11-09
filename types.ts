export type MuscleGroup = 'Chest' | 'Back' | 'Legs' | 'Shoulders' | 'Biceps' | 'Triceps' | 'Abs' | 'Calves' | 'Full Body';

export interface ExerciseDefinition {
    name: string;
    muscle: MuscleGroup;
}

export interface SetEntry {
    reps: string;
    weight: string;
}

export interface ExerciseLog {
    id: string; // Unique ID for this specific log entry in a workout
    def: ExerciseDefinition;
    sets: SetEntry[];
}

export interface Workout {
    id: number; // Timestamp
    date: string; // ISO String
    exercises: ExerciseLog[];
}

// For user authentication
export type FitnessLevel = 'beginner' | 'intermediate' | 'advanced';
export type Goal = 'build_muscle' | 'lose_fat' | 'improve_strength';

export interface User {
    username: string;
    password: string; // In a real app, this would be a hash
    role: 'user' | 'admin';
    fitnessLevel?: FitnessLevel;
    goal?: Goal;
}

// For new recommendation engine
export interface RecommendedExercise {
    def: ExerciseDefinition;
    sets: string;
    reps: string;
}

export interface ProgramDay {
    day: string;
    focus: string;
    exercises?: RecommendedExercise[];
}

export interface RecommendedProgram {
    name: string;
    description: string;
    days: ProgramDay[];
}