
import type { ExerciseDefinition, MuscleGroup, FitnessLevel, Goal } from './types';

export const MUSCLE_GROUPS: MuscleGroup[] = ['Chest', 'Back', 'Legs', 'Shoulders', 'Biceps', 'Triceps', 'Abs', 'Calves'];

export const FITNESS_LEVELS: { id: FitnessLevel; name: string }[] = [
    { id: 'beginner', name: 'Beginner' },
    { id: 'intermediate', name: 'Intermediate' },
    { id: 'advanced', name: 'Advanced' },
];

export const GOALS: { id: Goal; name: string }[] = [
    { id: 'build_muscle', name: 'Build Muscle' },
    { id: 'lose_fat', name: 'Lose Fat' },
    { id: 'improve_strength', name: 'Improve Strength' },
];

export const EXERCISES: ExerciseDefinition[] = [
    // Chest
    { name: 'Bench Press', muscle: 'Chest' },
    { name: 'Incline Bench Press', muscle: 'Chest' },
    { name: 'Dumbbell Flyes', muscle: 'Chest' },
    { name: 'Push Ups', muscle: 'Chest' },
    { name: 'Cable Crossover', muscle: 'Chest' },
    { name: 'Decline Bench Press', muscle: 'Chest' },
    { name: 'Dips', muscle: 'Chest' },

    // Back
    { name: 'Pull Ups', muscle: 'Back' },
    { name: 'Deadlift', muscle: 'Back' },
    { name: 'Bent Over Row', muscle: 'Back' },
    { name: 'Lat Pulldown', muscle: 'Back' },
    { name: 'T-Bar Row', muscle: 'Back' },
    { name: 'Seated Cable Row', muscle: 'Back' },
    { name: 'Dumbbell Row', muscle: 'Back' },

    // Legs
    { name: 'Squat', muscle: 'Legs' },
    { name: 'Leg Press', muscle: 'Legs' },
    { name: 'Lunges', muscle: 'Legs' },
    { name: 'Leg Curls', muscle: 'Legs' },
    { name: 'Leg Extensions', muscle: 'Legs' },
    { name: 'Romanian Deadlift', muscle: 'Legs' },
    { name: 'Goblet Squat', muscle: 'Legs' },

    // Shoulders
    { name: 'Overhead Press', muscle: 'Shoulders' },
    { name: 'Arnold Press', muscle: 'Shoulders' },
    { name: 'Lateral Raises', muscle: 'Shoulders' },
    { name: 'Front Raises', muscle: 'Shoulders' },
    { name: 'Face Pulls', muscle: 'Shoulders' },
    { name: 'Shrugs', muscle: 'Shoulders' },

    // Biceps
    { name: 'Barbell Curl', muscle: 'Biceps' },
    { name: 'Dumbbell Curl', muscle: 'Biceps' },
    { name: 'Hammer Curl', muscle: 'Biceps' },
    { name: 'Preacher Curl', muscle: 'Biceps' },
    { name: 'Cable Curl', muscle: 'Biceps' },

    // Triceps
    { name: 'Skull Crushers', muscle: 'Triceps' },
    { name: 'Tricep Pushdown', muscle: 'Triceps' },
    { name: 'Overhead Tricep Extension', muscle: 'Triceps' },
    { name: 'Close Grip Bench Press', muscle: 'Triceps' },
    { name: 'Tricep Dips', muscle: 'Triceps' },

    // Abs
    { name: 'Crunches', muscle: 'Abs' },
    { name: 'Leg Raises', muscle: 'Abs' },
    { name: 'Plank', muscle: 'Abs' },
    { name: 'Russian Twist', muscle: 'Abs' },
    { name: 'Cable Crunches', muscle: 'Abs' },
    
    // Calves
    { name: 'Calf Raises', muscle: 'Calves' },
    { name: 'Seated Calf Raises', muscle: 'Calves' },
];