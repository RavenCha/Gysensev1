// FIX: Import `useEffect`, `useRef` from `react`.
import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useLocalStorage } from './hooks/useLocalStorage';
import type { Workout, ExerciseLog, SetEntry, ExerciseDefinition, MuscleGroup, User, FitnessLevel, Goal, RecommendedProgram } from './types';
import { EXERCISES, MUSCLE_GROUPS, FITNESS_LEVELS, GOALS } from './constants';
import { TRAINED_WORKOUT_MODEL } from './model/recommendationModel';
import { DumbbellIcon, ChartLineUpIcon, PlusIcon, TrashIcon, CheckIcon, BookOpenIcon, SparklesIcon, XIcon, ArrowLeftIcon, ChevronDownIcon, CameraIcon, UserShieldIcon, LogoutIcon, UserIcon, TargetIcon, TrendingUpIcon } from './components/Icons';

// --- Reusable Class Strings for Consistent Styling ---
const primaryButtonClasses = "w-full flex items-center justify-center bg-gradient-to-br from-cyan-500 to-blue-600 text-white font-bold py-3 px-4 rounded-lg shadow-lg hover:shadow-cyan-500/40 transition-all duration-300 ease-in-out transform hover:-translate-y-1 active:translate-y-0 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed";
const secondaryButtonClasses = "w-full flex items-center justify-center bg-gray-700 text-gray-200 font-bold py-3 px-4 rounded-lg hover:bg-gray-600 transition-colors duration-200 transform hover:-translate-y-px active:translate-y-0 disabled:opacity-50";
const formInputClasses = "w-full bg-gray-700 rounded-md p-2 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 transition";
const formSelectClasses = "w-full bg-gray-700 rounded-md p-2 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500 transition appearance-none";


// Main App Component
const App: React.FC = () => {
    const [users, setUsers] = useLocalStorage<User[]>('gymsense-users', []);
    const [currentUser, setCurrentUser] = useState<User | null>(() => {
        const savedUser = sessionStorage.getItem('gymsense-currentUser');
        return savedUser ? JSON.parse(savedUser) : null;
    });

    const [activeView, setActiveView] = useState<'dashboard' | 'workout' | 'history' | 'progress' | 'recommendations' | 'scanner' | 'admin' | 'profile'>('dashboard');
    const [workouts, setWorkouts] = useState<Workout[]>([]);
    const [currentWorkout, setCurrentWorkout] = useState<Workout | null>(null);
    const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

    // Load workouts when user logs in
    useEffect(() => {
        if (currentUser) {
            const userWorkouts = localStorage.getItem(`workouts_${currentUser.username}`);
            setWorkouts(userWorkouts ? JSON.parse(userWorkouts) : []);
        } else {
            setWorkouts([]); // Clear workouts on logout
        }
    }, [currentUser]);

    // Save workouts when they change for the current user
    useEffect(() => {
        if (currentUser) {
            localStorage.setItem(`workouts_${currentUser.username}`, JSON.stringify(workouts));
        }
    }, [workouts, currentUser]);

    // Add keyboard listener for closing logout modal with Escape key
    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setShowLogoutConfirm(false);
            }
        };

        if (showLogoutConfirm) {
            window.addEventListener('keydown', handleKeyDown);
        }

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [showLogoutConfirm]);
    
    const handleLogin = (username: string, password: string): boolean => {
        const user = users.find(u => u.username === username && u.password === password);
        if (user) {
            setCurrentUser(user);
            sessionStorage.setItem('gymsense-currentUser', JSON.stringify(user));
            return true;
        }
        return false;
    };
    
    const handleSignup = (username: string, password: string): boolean => {
        if (users.some(u => u.username === username)) {
            return false; // Username already exists
        }
        const newUser: User = {
            username,
            password,
            // First user to sign up is admin
            role: users.length === 0 ? 'admin' : 'user',
        };
        const updatedUsers = [...users, newUser];
        setUsers(updatedUsers);
        setCurrentUser(newUser);
        sessionStorage.setItem('gymsense-currentUser', JSON.stringify(newUser));
        return true;
    };

    const handleUpdateUserProfile = (updatedProfile: Partial<Omit<User, 'username' | 'password' | 'role'>>) => {
        if (!currentUser) return;
        const updatedUser = { ...currentUser, ...updatedProfile };
        setCurrentUser(updatedUser);
        sessionStorage.setItem('gymsense-currentUser', JSON.stringify(updatedUser));
        setUsers(users.map(u => u.username === currentUser.username ? updatedUser : u));
    };
    
    const handleLogout = () => {
        setCurrentUser(null);
        sessionStorage.removeItem('gymsense-currentUser');
        setActiveView('dashboard');
    };

    if (!currentUser) {
        return <AuthScreen onLogin={handleLogin} onSignup={handleSignup} />;
    }

    const startWorkout = () => {
        setCurrentWorkout({
            id: Date.now(),
            date: new Date().toISOString(),
            exercises: [],
        });
        setActiveView('workout');
    };

    const addExerciseToWorkout = (exercise: ExerciseDefinition) => {
        if (!currentWorkout) return;
        const newExerciseLog: ExerciseLog = {
            id: `${exercise.name}-${Date.now()}`,
            def: exercise,
            sets: [{ reps: '', weight: '' }],
        };
        setCurrentWorkout(prev => prev ? { ...prev, exercises: [...prev.exercises, newExerciseLog] } : null);
    };

    const updateSet = (exerciseId: string, setIndex: number, field: 'reps' | 'weight', value: string) => {
        if (!currentWorkout) return;
        const updatedExercises = currentWorkout.exercises.map(ex => {
            if (ex.id === exerciseId) {
                const updatedSets = [...ex.sets];
                updatedSets[setIndex] = { ...updatedSets[setIndex], [field]: value };
                return { ...ex, sets: updatedSets };
            }
            return ex;
        });
        setCurrentWorkout({ ...currentWorkout, exercises: updatedExercises });
    };

    const addSet = (exerciseId: string) => {
        if (!currentWorkout) return;
        const updatedExercises = currentWorkout.exercises.map(ex => {
            if (ex.id === exerciseId) {
                const lastSet = ex.sets[ex.sets.length - 1] || { reps: '', weight: '' };
                return { ...ex, sets: [...ex.sets, { reps: lastSet.reps, weight: lastSet.weight }] };
            }
            return ex;
        });
        setCurrentWorkout({ ...currentWorkout, exercises: updatedExercises });
    };

    const removeSet = (exerciseId: string, setIndex: number) => {
        if (!currentWorkout) return;
        const updatedExercises = currentWorkout.exercises.map(ex => {
            if (ex.id === exerciseId && ex.sets.length > 1) {
                const updatedSets = ex.sets.filter((_, i) => i !== setIndex);
                return { ...ex, sets: updatedSets };
            }
            return ex;
        });
        setCurrentWorkout({ ...currentWorkout, exercises: updatedExercises });
    };

    const finishWorkout = () => {
        if (currentWorkout && currentWorkout.exercises.length > 0) {
            // Filter out empty sets before saving
            const cleanedWorkout: Workout = {
                ...currentWorkout,
                exercises: currentWorkout.exercises.map(ex => ({
                    ...ex,
                    sets: ex.sets.filter(set => set.reps.trim() !== '' && set.weight.trim() !== '')
                })).filter(ex => ex.sets.length > 0)
            };
            
            if(cleanedWorkout.exercises.length > 0) {
               setWorkouts(prev => [cleanedWorkout, ...prev]);
            }
        }
        setCurrentWorkout(null);
        setActiveView('dashboard');
    };
    
    const cancelWorkout = () => {
        setCurrentWorkout(null);
        setActiveView('dashboard');
    };

    const deleteWorkout = (workoutId: number) => {
        setWorkouts(prev => prev.filter(w => w.id !== workoutId));
    };


    const renderView = () => {
        switch (activeView) {
            case 'workout':
                return currentWorkout && <WorkoutScreen 
                    workout={currentWorkout} 
                    onAddExercise={addExerciseToWorkout}
                    onUpdateSet={updateSet}
                    onAddSet={addSet}
                    onRemoveSet={removeSet}
                    onFinish={finishWorkout}
                    onCancel={cancelWorkout}
                />;
            case 'history':
                return <HistoryScreen workouts={workouts} onDelete={deleteWorkout} />;
            case 'progress':
                return <ProgressScreen workouts={workouts} />;
            case 'recommendations':
                return <RecommendationsScreen currentUser={currentUser} onUpdateProfile={handleUpdateUserProfile} />;
            case 'scanner':
                return <ScannerScreen />;
            case 'admin':
                return <AdminScreen users={users} setUsers={setUsers} currentUser={currentUser} />;
            case 'profile':
                return <ProfileScreen currentUser={currentUser} workouts={workouts} />;
            case 'dashboard':
            default:
                return <DashboardScreen onStartWorkout={startWorkout} lastWorkout={workouts[0]} />;
        }
    };

    return (
        <div className="min-h-screen bg-gray-900 text-gray-100 font-sans flex h-screen">
            <Sidebar user={currentUser} activeView={activeView} setActiveView={setActiveView} onLogout={() => setShowLogoutConfirm(true)} />
            
            <div className="flex-1 flex flex-col overflow-y-auto">
                <div className="container mx-auto max-w-4xl p-4 sm:p-6">
                    <Header user={currentUser} setActiveView={setActiveView} onLogout={() => setShowLogoutConfirm(true)} />
                    <main className="mt-8">
                        {renderView()}
                    </main>
                </div>
            </div>

            <NavBar activeView={activeView} setActiveView={setActiveView} user={currentUser} />
            
             {showLogoutConfirm && (
                <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4" role="dialog" aria-modal="true" aria-labelledby="logout-confirm-title">
                    <div className="bg-gray-800 rounded-lg shadow-xl w-full max-w-sm p-6 text-center">
                        <h3 id="logout-confirm-title" className="text-xl font-bold text-white mb-4">Confirm Logout</h3>
                        <p className="text-gray-300 mb-6">Are you sure you want to log out?</p>
                        <div className="flex justify-center gap-4">
                            <button
                                onClick={() => setShowLogoutConfirm(false)}
                                className="px-6 py-2 bg-gray-600 text-white font-semibold rounded-lg hover:bg-gray-500 transition focus:outline-none focus:ring-2 focus:ring-gray-400"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => { handleLogout(); setShowLogoutConfirm(false); }}
                                className="px-6 py-2 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-500 transition focus:outline-none focus:ring-2 focus:ring-red-400"
                            >
                                Logout
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

const AuthScreen: React.FC<{
    onLogin: (u: string, p: string) => boolean;
    onSignup: (u: string, p: string) => boolean;
}> = ({ onLogin, onSignup }) => {
    const [isLogin, setIsLogin] = useState(true);
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        if (!username || !password) {
            setError('Username and password are required.');
            return;
        }

        let success = false;
        if (isLogin) {
            success = onLogin(username, password);
            if (!success) setError('Invalid username or password.');
        } else {
            success = onSignup(username, password);
            if (!success) setError('Username already taken.');
        }
    };

    return (
        <div className="min-h-screen bg-gray-900 text-gray-100 flex flex-col items-center justify-center p-4">
             <div className="w-full max-w-md">
                <Header onLogout={() => {}} />
                <form onSubmit={handleSubmit} className="bg-gray-800 shadow-xl rounded-lg p-6 sm:p-8 mt-8 space-y-6">
                    <h2 className="text-3xl font-bold text-center text-white">{isLogin ? 'Login' : 'Sign Up'}</h2>
                    {error && <p className="bg-red-900/50 text-red-400 text-sm font-semibold p-3 rounded-md text-center">{error}</p>}
                    <div>
                        <label className="block text-sm font-bold mb-2 text-gray-400" htmlFor="username">
                            Username
                        </label>
                        <input
                            id="username"
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            className={formInputClasses}
                            autoComplete="username"
                        />
                    </div>
                     <div>
                        <label className="block text-sm font-bold mb-2 text-gray-400" htmlFor="password">
                            Password
                        </label>
                        <input
                            id="password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className={formInputClasses}
                            autoComplete={isLogin ? "current-password" : "new-password"}
                        />
                    </div>
                    <button
                        type="submit"
                        className={primaryButtonClasses}
                    >
                        {isLogin ? 'Login' : 'Create Account'}
                    </button>
                    <p className="text-center text-sm text-gray-400">
                        {isLogin ? "Don't have an account?" : "Already have an account?"}
                        <button type="button" onClick={() => {setIsLogin(!isLogin); setError('')}} className="font-bold text-cyan-400 hover:underline ml-2">
                             {isLogin ? 'Sign Up' : 'Login'}
                        </button>
                    </p>
                </form>
            </div>
        </div>
    );
};

const AdminScreen: React.FC<{ users: User[], setUsers: (users: User[]) => void, currentUser: User }> = ({ users, setUsers, currentUser }) => {
    const handleDeleteUser = (usernameToDelete: string) => {
        if (usernameToDelete === currentUser.username) {
            alert("You cannot delete your own account.");
            return;
        }
        if(window.confirm(`Are you sure you want to delete the user "${usernameToDelete}"? This action cannot be undone.`)) {
            setUsers(users.filter(u => u.username !== usernameToDelete));
        }
    };
    
    return (
        <div className="space-y-4 pb-24">
            <h2 className="text-2xl font-bold mb-4">User Management</h2>
            <div className="bg-gray-800 rounded-lg p-4">
                <ul className="divide-y divide-gray-700">
                    {users.map(user => (
                        <li key={user.username} className="py-3 flex items-center justify-between">
                            <div>
                                <p className="font-semibold text-white">{user.username}</p>
                                <span className={`text-xs font-bold px-2 py-1 rounded-full ${user.role === 'admin' ? 'bg-cyan-500/20 text-cyan-400' : 'bg-gray-600/50 text-gray-300'}`}>
                                    {user.role}
                                </span>
                            </div>
                            {user.username !== currentUser.username && (
                                <button
                                    onClick={() => handleDeleteUser(user.username)}
                                    className="text-gray-500 hover:text-red-500 p-2 rounded-md hover:bg-gray-700 transition"
                                    aria-label={`Delete user ${user.username}`}
                                >
                                    <TrashIcon className="w-5 h-5" />
                                </button>
                            )}
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
};


// Child Components

interface NavProps {
    activeView: string;
    setActiveView: (view: 'dashboard' | 'history' | 'progress' | 'recommendations' | 'scanner' | 'admin' | 'profile') => void;
    user: User;
    onLogout?: () => void;
}

const Sidebar: React.FC<NavProps> = ({ activeView, setActiveView, user, onLogout }) => {
    const navItems = [
        { id: 'dashboard', label: 'Home', icon: DumbbellIcon, adminOnly: false },
        { id: 'history', label: 'History', icon: BookOpenIcon, adminOnly: false },
        { id: 'scanner', label: 'Scanner', icon: CameraIcon, adminOnly: false },
        { id: 'progress', label: 'Progress', icon: ChartLineUpIcon, adminOnly: false },
        { id: 'recommendations', label: 'Recommendations', icon: SparklesIcon, adminOnly: false },
        { id: 'admin', label: 'Admin', icon: UserShieldIcon, adminOnly: true },
    ].filter(item => !item.adminOnly || user.role === 'admin');

    return (
        <aside className="hidden md:flex flex-col w-64 bg-gray-800 p-4 border-r border-gray-700">
            <div className="flex items-center space-x-3 mb-10">
                 <DumbbellIcon className="w-10 h-10 text-cyan-400" />
                 <h1 className="text-2xl font-bold tracking-tighter text-white">
                    Gym<span className="text-cyan-400">Sense</span>
                </h1>
            </div>
            <nav className="flex-1 space-y-2">
                {navItems.map(item => (
                     <button
                        key={item.id}
                        onClick={() => setActiveView(item.id as any)}
                        className={`w-full flex items-center space-x-3 p-3 rounded-lg text-left transition-colors duration-200 ${
                            activeView === item.id ? 'bg-cyan-500/20 text-cyan-400 font-semibold' : 'text-gray-300 hover:bg-gray-700'
                        }`}
                    >
                        <item.icon className="w-6 h-6" />
                        <span>{item.label}</span>
                    </button>
                ))}
            </nav>
            <div className="mt-auto pt-4 border-t border-gray-700">
                 <button
                    onClick={onLogout}
                    className="w-full flex items-center space-x-3 p-3 rounded-lg text-left text-gray-300 hover:bg-red-900/50 hover:text-red-400 transition-colors duration-200"
                >
                    <LogoutIcon className="w-6 h-6" />
                    <span>Logout</span>
                </button>
            </div>
        </aside>
    );
};

const Header: React.FC<{
    user?: User | null;
    onLogout: () => void;
    setActiveView?: (view: 'dashboard' | 'history' | 'progress' | 'recommendations' | 'scanner' | 'admin' | 'profile') => void;
}> = ({ user, onLogout, setActiveView }) => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [menuRef]);
    
    return (
        <header className="flex items-center justify-between md:justify-end">
            <div className="flex items-center space-x-3 md:hidden">
                <DumbbellIcon className="w-10 h-10 text-cyan-400" />
                <h1 className="text-3xl font-bold tracking-tighter text-white">
                    Gym<span className="text-cyan-400">Sense</span>
                </h1>
            </div>
            {user && setActiveView && (
                <div className="relative" ref={menuRef}>
                    <button 
                        onClick={() => setIsMenuOpen(!isMenuOpen)} 
                        className="flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-700 transition"
                        aria-haspopup="true"
                        aria-expanded={isMenuOpen}
                    >
                        <span className="text-sm text-gray-300">
                            Welcome, <span className="font-bold text-white">{user.username}</span>
                        </span>
                        <ChevronDownIcon className={`w-4 h-4 text-gray-400 transition-transform ${isMenuOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {isMenuOpen && (
                        <div className="absolute right-0 mt-2 w-48 bg-gray-800 border border-gray-700 rounded-lg shadow-lg z-20 py-1">
                            <button 
                                onClick={() => {
                                    setActiveView('profile');
                                    setIsMenuOpen(false);
                                }}
                                className="w-full flex items-center space-x-3 px-4 py-2 text-sm text-left text-gray-300 hover:bg-gray-700 transition-colors duration-200"
                            >
                                <UserIcon className="w-5 h-5" />
                                <span>Profile</span>
                            </button>
                            {user.role === 'admin' && (
                                <button 
                                    onClick={() => {
                                        setActiveView('admin');
                                        setIsMenuOpen(false);
                                    }}
                                    className="w-full flex items-center space-x-3 px-4 py-2 text-sm text-left text-gray-300 hover:bg-gray-700 transition-colors duration-200"
                                >
                                    <UserShieldIcon className="w-5 h-5" />
                                    <span>Admin Panel</span>
                                </button>
                            )}
                            <button 
                                onClick={() => {
                                    onLogout();
                                    setIsMenuOpen(false);
                                }}
                                className="w-full flex items-center space-x-3 px-4 py-2 text-sm text-left text-gray-300 hover:bg-red-900/50 hover:text-red-400 transition-colors duration-200"
                            >
                                <LogoutIcon className="w-5 h-5" />
                                <span>Logout</span>
                            </button>
                        </div>
                    )}
                </div>
            )}
        </header>
    );
};

const NavBar: React.FC<Omit<NavProps, 'onLogout'>> = ({ activeView, setActiveView, user }) => {
    // Hardcode order for consistent layout, scanner is always in the middle of the main 5.
    const navItemOrder = ['dashboard', 'history', 'scanner', 'progress', 'recommendations'];
    
    const navItems = navItemOrder.map(id => {
        switch(id) {
            case 'dashboard': return { id: 'dashboard', label: 'Home', icon: DumbbellIcon, adminOnly: false };
            case 'history': return { id: 'history', label: 'History', icon: BookOpenIcon, adminOnly: false };
            case 'scanner': return { id: 'scanner', label: 'Scanner', icon: CameraIcon, adminOnly: false };
            case 'progress': return { id: 'progress', label: 'Progress', icon: ChartLineUpIcon, adminOnly: false };
            case 'recommendations': return { id: 'recommendations', label: 'Recommended', icon: SparklesIcon, adminOnly: false };
            case 'admin': return { id: 'admin', label: 'Admin', icon: UserShieldIcon, adminOnly: true };
            default: return null;
        }
    }).filter(item => item && (!item.adminOnly || user.role === 'admin'));

    return (
        <nav className="fixed bottom-0 left-0 right-0 bg-gray-800/80 backdrop-blur-sm border-t border-gray-700 shadow-lg md:hidden h-16 z-30">
            <div className="flex justify-around items-center h-full max-w-2xl mx-auto">
                {navItems.map(item => {
                    if (!item) return null;
                    if (item.id === 'scanner') {
                        return (
                            <div key={item.id} className="w-1/5 flex justify-center">
                                <button
                                    onClick={() => setActiveView('scanner')}
                                    className={`relative -top-6 flex items-center justify-center w-16 h-16 rounded-full shadow-lg transition-all duration-300 transform hover:-translate-y-1 ${
                                        activeView === 'scanner' ? 'bg-cyan-400 shadow-cyan-400/50' : 'bg-gradient-to-br from-cyan-500 to-blue-600'
                                    }`}
                                    aria-label={item.label}
                                >
                                    <item.icon className="w-8 h-8 text-white" />
                                </button>
                            </div>
                        );
                    }
                    return (
                        <button
                            key={item.id}
                            onClick={() => setActiveView(item.id as any)}
                            className={`flex flex-col items-center justify-center w-1/5 h-full pt-2 pb-1 text-xs transition-colors duration-200 ${
                                activeView === item.id ? 'text-cyan-400' : 'text-gray-400 hover:text-cyan-300'
                            }`}
                        >
                            <item.icon className="w-6 h-6 mb-1" />
                            <span>{item.label}</span>
                        </button>
                    );
                })}
            </div>
        </nav>
    );
};


interface DashboardScreenProps {
    onStartWorkout: () => void;
    lastWorkout?: Workout;
}

const DashboardScreen: React.FC<DashboardScreenProps> = ({ onStartWorkout, lastWorkout }) => {
    return (
        <div className="space-y-6 pb-24">
            <div className="p-6 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-xl shadow-lg text-white">
                <h2 className="text-3xl font-bold">Ready to Train?</h2>
                <p className="mt-2 text-blue-100">Start a new session and make today count.</p>
                <button
                    onClick={onStartWorkout}
                    className="mt-6 w-full flex items-center justify-center bg-white/90 text-blue-600 font-bold py-3 px-4 rounded-lg shadow-md hover:bg-white transition-all duration-300 ease-in-out transform hover:-translate-y-1 active:translate-y-0"
                >
                    <PlusIcon className="w-5 h-5 mr-2" />
                    Start New Workout
                </button>
            </div>
            {lastWorkout && (
                <div>
                    <h3 className="text-xl font-semibold mb-3 text-gray-300">Last Workout</h3>
                    <WorkoutCard workout={lastWorkout} isInitiallyOpen={false}/>
                </div>
            )}
            {!lastWorkout && (
                <div className="text-center py-10 px-6 bg-gray-800 rounded-lg">
                    <p className="text-gray-400">No workouts logged yet. Start your first session!</p>
                </div>
            )}
        </div>
    );
};

interface WorkoutScreenProps {
    workout: Workout;
    onAddExercise: (exercise: ExerciseDefinition) => void;
    onUpdateSet: (exerciseId: string, setIndex: number, field: 'reps' | 'weight', value: string) => void;
    onAddSet: (exerciseId: string) => void;
    onRemoveSet: (exerciseId: string, setIndex: number) => void;
    onFinish: () => void;
    onCancel: () => void;
}

const WorkoutScreen: React.FC<WorkoutScreenProps> = ({ workout, onAddExercise, onUpdateSet, onAddSet, onRemoveSet, onFinish, onCancel }) => {
    const [isAddingExercise, setIsAddingExercise] = useState(false);

    return (
        <div className="space-y-4 pb-24">
            <div className="flex justify-between items-center">
                 <button onClick={onCancel} className="flex items-center text-cyan-400 hover:text-cyan-300">
                    <ArrowLeftIcon className="w-5 h-5 mr-1"/> Back
                </button>
                <h2 className="text-2xl font-bold">Current Workout</h2>
                <div />
            </div>

            {workout.exercises.map(exLog => (
                <div key={exLog.id} className="bg-gray-800 p-4 rounded-lg">
                    <h3 className="font-semibold text-lg text-white">{exLog.def.name}</h3>
                    <p className="text-sm text-gray-400 mb-3">{exLog.def.muscle}</p>
                    <div className="space-y-3">
                        {exLog.sets.map((set, i) => (
                             <div key={i} className="flex flex-col sm:flex-row sm:items-end gap-3 p-3 bg-gray-900/50 rounded-md">
                                <div className="font-bold text-gray-200 sm:w-12 text-left self-start sm:self-center">SET {i + 1}</div>
                                <div className="flex-1">
                                    <label htmlFor={`weight-${exLog.id}-${i}`} className="text-xs font-medium text-gray-400">WEIGHT (kg)</label>
                                    <input
                                        id={`weight-${exLog.id}-${i}`}
                                        type="number"
                                        value={set.weight}
                                        onChange={(e) => onUpdateSet(exLog.id, i, 'weight', e.target.value)}
                                        placeholder="0"
                                        className="w-full bg-gray-700 rounded p-2 text-center text-white mt-1"
                                    />
                                </div>
                                 <div className="flex-1">
                                    <label htmlFor={`reps-${exLog.id}-${i}`} className="text-xs font-medium text-gray-400">REPS</label>
                                    <input
                                        id={`reps-${exLog.id}-${i}`}
                                        type="number"
                                        value={set.reps}
                                        onChange={(e) => onUpdateSet(exLog.id, i, 'reps', e.target.value)}
                                        placeholder="0"
                                        className="w-full bg-gray-700 rounded p-2 text-center text-white mt-1"
                                    />
                                </div>
                                <div className="self-center">
                                     <button onClick={() => onRemoveSet(exLog.id, i)} className="text-gray-500 hover:text-red-500 p-2 rounded-md hover:bg-gray-700 transition">
                                        <TrashIcon className="w-5 h-5" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                    <button onClick={() => onAddSet(exLog.id)} className="w-full mt-3 text-cyan-400 font-semibold py-2 rounded-md bg-gray-700 hover:bg-gray-600 transition">
                        Add Set
                    </button>
                </div>
            ))}
            
            <div className="space-y-3">
                 <button
                    onClick={() => setIsAddingExercise(true)}
                    className={secondaryButtonClasses}
                >
                    <PlusIcon className="w-5 h-5 mr-2" />
                    Add Exercise
                </button>
                <button
                    onClick={onFinish}
                    className={primaryButtonClasses}
                    disabled={workout.exercises.length === 0}
                >
                    <CheckIcon className="w-5 h-5 mr-2" />
                    Finish Workout
                </button>
            </div>


            {isAddingExercise && (
                <ExerciseSelectionModal
                    onSelect={onAddExercise}
                    onClose={() => setIsAddingExercise(false)}
                    currentExercises={workout.exercises.map(e => e.def.name)}
                />
            )}
        </div>
    );
};

interface ExerciseSelectionModalProps {
    onSelect: (exercise: ExerciseDefinition) => void;
    onClose: () => void;
    currentExercises: string[];
}

const ExerciseSelectionModal: React.FC<ExerciseSelectionModalProps> = ({ onSelect, onClose, currentExercises }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroup | 'All'>('All');

    const filteredExercises = useMemo(() => {
        return EXERCISES
            .filter(ex => selectedMuscle === 'All' || ex.muscle === selectedMuscle)
            .filter(ex => ex.name.toLowerCase().includes(searchTerm.toLowerCase()))
            .filter(ex => !currentExercises.includes(ex.name));
    }, [searchTerm, selectedMuscle, currentExercises]);
    
    const handleSelect = (exercise: ExerciseDefinition) => {
        onSelect(exercise);
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4">
            <div className="bg-gray-800 rounded-lg shadow-xl w-full max-w-md max-h-[90vh] flex flex-col">
                <div className="p-4 border-b border-gray-700 flex justify-between items-center">
                    <h3 className="text-xl font-bold">Select Exercise</h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-white">
                        <XIcon className="w-6 h-6" />
                    </button>
                </div>
                <div className="p-4 space-y-4">
                    <input
                        type="text"
                        placeholder="Search exercises..."
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        className={formInputClasses}
                    />
                     <div className="flex flex-wrap gap-2">
                        <button onClick={() => setSelectedMuscle('All')} className={`px-3 py-1 text-sm rounded-full transition ${selectedMuscle === 'All' ? 'bg-cyan-500 text-white font-semibold' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}>All</button>
                        {MUSCLE_GROUPS.map(muscle => (
                             <button key={muscle} onClick={() => setSelectedMuscle(muscle)} className={`px-3 py-1 text-sm rounded-full transition ${selectedMuscle === muscle ? 'bg-cyan-500 text-white font-semibold' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}>{muscle}</button>
                        ))}
                    </div>
                </div>
                <div className="overflow-y-auto flex-grow p-4">
                    <ul className="space-y-2">
                        {filteredExercises.map(ex => (
                            <li key={ex.name}>
                                <button
                                    onClick={() => handleSelect(ex)}
                                    className="w-full text-left p-3 bg-gray-700 rounded-lg hover:bg-cyan-500 hover:text-white transition-all duration-200"
                                >
                                    <p className="font-semibold">{ex.name}</p>
                                    <p className="text-sm text-gray-400">{ex.muscle}</p>
                                </button>
                            </li>
                        ))}
                         {filteredExercises.length === 0 && (
                            <p className="text-center text-gray-400 py-4">No exercises found.</p>
                        )}
                    </ul>
                </div>
            </div>
        </div>
    );
};


interface HistoryScreenProps {
    workouts: Workout[];
    onDelete: (id: number) => void;
}

const HistoryScreen: React.FC<HistoryScreenProps> = ({ workouts, onDelete }) => (
    <div className="space-y-4 pb-24">
        <h2 className="text-2xl font-bold mb-4">Workout History</h2>
        {workouts.length > 0 ? (
            workouts.map(workout => (
               <WorkoutCard key={workout.id} workout={workout} onDelete={onDelete} isInitiallyOpen={false}/>
            ))
        ) : (
            <div className="text-center py-10 px-6 bg-gray-800 rounded-lg">
                <p className="text-gray-400">No history yet. Complete a workout to see it here.</p>
            </div>
        )}
    </div>
);


interface WorkoutCardProps {
    workout: Workout;
    onDelete?: (id: number) => void;
    isInitiallyOpen?: boolean;
}

const WorkoutCard: React.FC<WorkoutCardProps> = ({ workout, onDelete, isInitiallyOpen=true }) => {
    const [isOpen, setIsOpen] = useState(isInitiallyOpen);

    const totalVolume = workout.exercises.reduce((total, ex) => {
        return total + ex.sets.reduce((exTotal, set) => {
            const weight = parseFloat(set.weight) || 0;
            const reps = parseFloat(set.reps) || 0;
            return exTotal + (weight * reps);
        }, 0);
    }, 0);

    const totalSets = workout.exercises.reduce((total, ex) => total + ex.sets.length, 0);

    return (
         <div className="bg-gray-800 rounded-lg shadow-md overflow-hidden">
            <button onClick={() => setIsOpen(!isOpen)} className="w-full p-4 flex justify-between items-center bg-gray-800 hover:bg-gray-700/50 transition">
                <div>
                    <p className="font-bold text-lg text-left">{new Date(workout.date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                    <p className="text-sm text-gray-400 text-left">{workout.exercises.length} exercises, {totalSets} sets, {totalVolume.toFixed(0)} kg total volume</p>
                </div>
                <ChevronDownIcon className={`w-6 h-6 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>
            {isOpen && (
                <div className="p-4 border-t border-gray-700">
                    <ul className="space-y-4">
                        {workout.exercises.map(exLog => (
                            <li key={exLog.id}>
                                <p className="font-semibold text-cyan-400">{exLog.def.name}</p>
                                <ul className="text-sm text-gray-300 mt-1 pl-2 space-y-1">
                                    {exLog.sets.map((set, i) => (
                                        <li key={i} className="flex justify-between items-center text-gray-400">
                                            <span><span className="font-semibold text-gray-300">Set {i + 1}:</span></span>
                                            <span className="font-mono">{set.weight || 0} kg x {set.reps || 0} reps</span>
                                        </li>
                                    ))}
                                </ul>
                            </li>
                        ))}
                    </ul>
                    {onDelete && (
                         <button onClick={() => onDelete(workout.id)} className="w-full mt-4 text-red-500 font-semibold py-2 rounded-md bg-gray-700 hover:bg-red-900/50 transition flex items-center justify-center">
                            <TrashIcon className="w-4 h-4 mr-2" /> Delete Workout
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}

const ProfileScreen: React.FC<{ currentUser: User; workouts: Workout[] }> = ({ currentUser, workouts }) => {
    const totalWorkouts = workouts.length;

    const totalVolume = useMemo(() => {
        return workouts.reduce((total, workout) => {
            return total + workout.exercises.reduce((exTotal, ex) => {
                return exTotal + ex.sets.reduce((setTotal, set) => {
                    const weight = parseFloat(set.weight) || 0;
                    const reps = parseFloat(set.reps) || 0;
                    return setTotal + (weight * reps);
                }, 0);
            }, 0);
        }, 0);
    }, [workouts]);

    const favoriteMuscle = useMemo(() => {
        if (workouts.length === 0) return 'N/A';
        const muscleCounts = workouts
            .flatMap(w => w.exercises.map(e => e.def.muscle))
            .reduce((acc, muscle) => {
                acc[muscle] = (acc[muscle] || 0) + 1;
                return acc;
            }, {} as Record<MuscleGroup, number>);

        const mostTrained = Object.entries(muscleCounts).sort((a, b) => b[1] - a[1]);
        return mostTrained.length > 0 ? mostTrained[0][0] : 'N/A';
    }, [workouts]);

    return (
        <div className="space-y-6 pb-24">
            <div className="flex flex-col items-center space-y-2">
                <div className="w-24 h-24 bg-gray-700 rounded-full flex items-center justify-center">
                    <UserIcon className="w-12 h-12 text-cyan-400" />
                </div>
                <h2 className="text-3xl font-bold text-white">{currentUser.username}</h2>
                <span className={`text-sm font-bold px-3 py-1 rounded-full ${currentUser.role === 'admin' ? 'bg-cyan-500/20 text-cyan-400' : 'bg-gray-600/50 text-gray-300'}`}>
                    {currentUser.role}
                </span>
            </div>

            <div className="bg-gray-800 rounded-lg p-6">
                <h3 className="text-xl font-bold text-white mb-4">Workout Stats</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
                    <div>
                        <p className="text-2xl font-bold text-cyan-400">{totalWorkouts}</p>
                        <p className="text-sm text-gray-400">Workouts</p>
                    </div>
                    <div>
                        <p className="text-2xl font-bold text-cyan-400">{totalVolume.toLocaleString()}</p>
                        <p className="text-sm text-gray-400">Total Volume (kg)</p>
                    </div>
                    <div>
                        <p className="text-2xl font-bold text-cyan-400">{favoriteMuscle}</p>
                        <p className="text-sm text-gray-400">Favorite Muscle</p>
                    </div>
                </div>
            </div>

            <div className="bg-gray-800 rounded-lg p-6">
                <h3 className="text-xl font-bold text-white mb-4">Account Settings</h3>
                <button className={secondaryButtonClasses + " opacity-50 cursor-not-allowed"}>
                    Change Password (Coming Soon)
                </button>
            </div>
        </div>
    );
};


interface ProgressScreenProps {
    workouts: Workout[];
}

const RecommendationsScreen: React.FC<{
    currentUser: User;
    onUpdateProfile: (profile: Partial<User>) => void;
}> = ({ currentUser, onUpdateProfile }) => {
    const [level, setLevel] = useState<FitnessLevel | ''>(currentUser.fitnessLevel || '');
    const [goal, setGoal] = useState<Goal | ''>(currentUser.goal || '');
    const [isEditing, setIsEditing] = useState(!currentUser.fitnessLevel || !currentUser.goal);

    const recommendedProgram = useMemo(() => {
        if (currentUser.fitnessLevel && currentUser.goal) {
            const modelKey = `${currentUser.fitnessLevel}-${currentUser.goal}`;
            return TRAINED_WORKOUT_MODEL[modelKey] || null;
        }
        return null;
    }, [currentUser.fitnessLevel, currentUser.goal]);
    
    const handleProfileSave = () => {
        if (level && goal) {
            onUpdateProfile({ fitnessLevel: level, goal });
            setIsEditing(false);
        }
    };

    if (isEditing || !recommendedProgram) {
        return (
            <div className="space-y-6 pb-24">
                <h2 className="text-2xl font-bold mb-4">Personalize Your Plan</h2>
                <div className="bg-gray-800 rounded-lg p-6 space-y-6">
                    <div>
                        <label className="flex items-center text-sm font-bold mb-2 text-gray-400">
                            <TrendingUpIcon className="w-5 h-5 mr-2 text-cyan-400" />
                            What is your experience level?
                        </label>
                        <div className="relative">
                             <select
                                value={level}
                                onChange={(e) => setLevel(e.target.value as FitnessLevel)}
                                className={formSelectClasses}
                            >
                                <option value="" disabled>Select level...</option>
                                {FITNESS_LEVELS.map(l => (
                                    <option key={l.id} value={l.id}>{l.name}</option>
                                ))}
                            </select>
                            <ChevronDownIcon className="w-5 h-5 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                    </div>
                    <div>
                        <label className="flex items-center text-sm font-bold mb-2 text-gray-400">
                            <TargetIcon className="w-5 h-5 mr-2 text-cyan-400" />
                            What is your primary goal?
                        </label>
                        <div className="relative">
                            <select
                                value={goal}
                                onChange={(e) => setGoal(e.target.value as Goal)}
                                className={formSelectClasses}
                            >
                                <option value="" disabled>Select goal...</option>
                                {GOALS.map(g => (
                                    <option key={g.id} value={g.id}>{g.name}</option>
                                ))}
                            </select>
                             <ChevronDownIcon className="w-5 h-5 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                    </div>
                     <button onClick={handleProfileSave} className={primaryButtonClasses} disabled={!level || !goal}>
                        Generate My Plan
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6 pb-24">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                <h2 className="text-2xl font-bold">Your Recommended Program</h2>
                <button onClick={() => setIsEditing(true)} className="text-sm bg-gray-700 hover:bg-gray-600 text-white font-semibold py-2 px-4 rounded-lg transition self-start sm:self-center">
                    Change Profile
                </button>
            </div>
            
            <div className="bg-gray-800 rounded-lg p-4 sm:p-6">
                 <h3 className="text-xl font-bold text-cyan-400 mb-2">{recommendedProgram.name}</h3>
                 <p className="text-sm text-gray-300 mb-3">{recommendedProgram.description}</p>
                 <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-300 border-t border-gray-700 pt-3">
                    <span className="capitalize">Level: <span className="font-semibold text-white">{currentUser.fitnessLevel}</span></span>
                    <span className="capitalize">Goal: <span className="font-semibold text-white">{currentUser.goal?.replace('_', ' ')}</span></span>
                 </div>
            </div>
            
            <div className="space-y-4">
                {recommendedProgram.days.map((dayPlan) => (
                    <div key={dayPlan.day} className="bg-gray-800 p-4 rounded-lg">
                        <h4 className="font-bold text-white text-lg">{dayPlan.day}: <span className="text-gray-300">{dayPlan.focus}</span></h4>
                        {dayPlan.exercises ? (
                            <ul className="mt-2 space-y-2">
                                {dayPlan.exercises.map((ex, idx) => (
                                    <li key={idx} className="flex justify-between items-center bg-gray-700/50 p-3 rounded-md">
                                        <div>
                                            <p className="font-semibold text-white">{ex.def.name}</p>
                                            <p className="text-xs text-gray-400">{ex.def.muscle}</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-mono text-sm text-cyan-400">{ex.sets} sets</p>
                                            <p className="font-mono text-sm text-cyan-400">{ex.reps} reps</p>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="text-gray-400 text-sm mt-2 italic">Rest or active recovery.</p>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
};


const ScannerScreen: React.FC = () => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [capturedImage, setCapturedImage] = useState<string | null>(null);
    const [isCameraInitializing, setIsCameraInitializing] = useState(true);

    const stopCamera = useCallback(() => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
    }, []);

    const startCamera = useCallback(async () => {
        // First, ensure any existing stream is stopped.
        stopCamera();
        setError(null);
        setCapturedImage(null);
        setIsCameraInitializing(true);

        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'environment' }
            });
            streamRef.current = stream;
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                // Use a promise to handle the video playing
                await videoRef.current.play();
            }
        } catch (err) {
            console.error("Error accessing camera:", err);
            if (err instanceof Error) {
                if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
                    setError("Camera access was denied. Please allow camera permission in your browser settings.");
                } else if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
                    setError("No camera found. Please ensure a camera is connected and enabled.");
                } else {
                    setError("Could not access the camera. Please try again.");
                }
            } else {
                setError("An unknown error occurred while accessing the camera.");
            }
        } finally {
            setIsCameraInitializing(false);
        }
    }, [stopCamera]);

    // Start the camera when the component mounts.
    useEffect(() => {
        startCamera();
        // Stop the camera when the component unmounts.
        return () => {
            stopCamera();
        };
    }, [startCamera]);

    const handleCapture = () => {
        if (videoRef.current && canvasRef.current) {
            const video = videoRef.current;
            const canvas = canvasRef.current;
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const context = canvas.getContext('2d');
            if (context) {
                context.drawImage(video, 0, 0, canvas.width, canvas.height);
                const imageDataUrl = canvas.toDataURL('image/jpeg');
                setCapturedImage(imageDataUrl);
                // Stop the camera stream after capturing the image to save battery
                stopCamera();
            }
        }
    };

    const handleRetake = () => {
        // The startCamera function will handle resetting the state and restarting the stream.
        startCamera();
    };

    return (
        <div className="space-y-4 pb-24">
            <h2 className="text-2xl font-bold mb-4">Equipment Scanner</h2>
            <div className="bg-gray-800 rounded-lg p-2 aspect-[4/3] overflow-hidden relative flex items-center justify-center">
                <canvas ref={canvasRef} className="hidden"></canvas>
                
                {error ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900/80 p-4 text-center z-10">
                        <XIcon className="w-12 h-12 text-red-400 mb-4" />
                        <p className="text-red-300 font-semibold mb-4">{error}</p>
                        <p className="text-gray-400 text-sm mb-6">
                            Click the lock icon (🔒) in your browser's address bar to change permissions.
                        </p>
                        <button onClick={startCamera} className={secondaryButtonClasses + " max-w-xs"}>
                             Retry Camera Access
                        </button>
                    </div>
                ) : capturedImage ? (
                    <img src={capturedImage} alt="Captured equipment" className="w-full h-full object-contain" />
                ) : (
                    <>
                        {isCameraInitializing && (
                            <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900/50 z-10">
                                <p className="text-white">Starting Camera...</p>
                            </div>
                        )}
                        <video
                            ref={videoRef}
                            autoPlay
                            playsInline
                            muted
                            className={`w-full h-full object-cover`}
                        />
                    </>
                )}
            </div>

            {capturedImage ? (
                <div className="flex gap-4">
                    <button onClick={handleRetake} className={secondaryButtonClasses}>
                        <ArrowLeftIcon className="w-5 h-5 mr-2" /> Retake
                    </button>
                    <button className={primaryButtonClasses + " opacity-50 cursor-not-allowed"} disabled>
                        Analyze (Coming Soon)
                    </button>
                </div>
            ) : (
                <button onClick={handleCapture} className={primaryButtonClasses} disabled={!!error || isCameraInitializing}>
                    <CameraIcon className="w-6 h-6 mr-2" />
                    {isCameraInitializing ? 'Initializing...' : 'Capture Image'}
                </button>
            )}

            {!capturedImage && !error && !isCameraInitializing && (
                <div className="text-center text-gray-400 text-sm p-2 bg-gray-800/50 rounded-lg">
                    Point your camera at a piece of gym equipment.
                </div>
            )}
        </div>
    );
};


// FIX: Complete the ProgressScreen component to render charts and fix the return type error.
const ProgressScreen: React.FC<ProgressScreenProps> = ({ workouts }) => {
    const [selectedExercise, setSelectedExercise] = useState<string>('');

    const loggedExercises = useMemo(() => {
        const exerciseSet = new Set<string>();
        workouts.forEach(w => w.exercises.forEach(e => exerciseSet.add(e.def.name)));
        return Array.from(exerciseSet).sort();
    }, [workouts]);
    
    useEffect(() => {
        if (!selectedExercise && loggedExercises.length > 0) {
            setSelectedExercise(loggedExercises[0]);
        }
    }, [loggedExercises, selectedExercise]);

    const chartData = useMemo(() => {
        if (!selectedExercise) return [];
        
        const data: { date: string; maxWeight: number; totalVolume: number; }[] = [];
        
        const sortedWorkouts = [...workouts].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

        sortedWorkouts.forEach(w => {
            w.exercises.forEach(e => {
                if (e.def.name === selectedExercise) {
                    const sessionMaxWeight = Math.max(0, ...e.sets.map(s => parseFloat(s.weight)).filter(v => !isNaN(v)));
                    const sessionTotalVolume = e.sets.reduce((sum, s) => {
                        const weight = parseFloat(s.weight);
                        const reps = parseFloat(s.reps);
                        return sum + (isNaN(weight) || isNaN(reps) ? 0 : weight * reps);
                    }, 0);

                    if (sessionTotalVolume > 0) {
                        data.push({
                            date: new Date(w.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                            maxWeight: sessionMaxWeight,
                            totalVolume: sessionTotalVolume,
                        });
                    }
                }
            });
        });

        return data;
    }, [workouts, selectedExercise]);

    if (loggedExercises.length === 0) {
        return (
            <div className="text-center py-10 px-6 bg-gray-800 rounded-lg">
                <p className="text-gray-400">No progress to show. Log some workouts first!</p>
            </div>
        );
    }

    return (
        <div className="space-y-4 pb-24">
            <h2 className="text-2xl font-bold mb-4">Progress Tracker</h2>
            <div className="bg-gray-800 rounded-lg p-4">
                 <label htmlFor="exercise-select" className="block text-sm font-medium text-gray-400 mb-2">Select Exercise:</label>
                 <select
                    id="exercise-select"
                    value={selectedExercise}
                    onChange={e => setSelectedExercise(e.target.value)}
                    className={formInputClasses}
                >
                    {loggedExercises.map(ex => <option key={ex} value={ex}>{ex}</option>)}
                </select>
            </div>

            {chartData.length > 1 ? (
                <div className="bg-gray-800 rounded-lg p-4 pt-8">
                    <h3 className="text-lg font-semibold mb-4 text-white text-center">{selectedExercise} Progress</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <LineChart data={chartData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#4A5568" />
                            <XAxis dataKey="date" stroke="#A0AEC0" />
                            <YAxis yAxisId="left" label={{ value: 'Max Weight (kg)', angle: -90, position: 'insideLeft', fill: '#81E6D9', style: {textAnchor: 'middle'} }} stroke="#81E6D9" />
                            <YAxis yAxisId="right" orientation="right" label={{ value: 'Total Volume (kg)', angle: -90, position: 'insideRight', fill: '#A3BFFA', style: {textAnchor: 'middle'} }} stroke="#A3BFFA" />
                            <Tooltip
                                contentStyle={{ backgroundColor: '#1A202C', border: '1px solid #4A5568' }}
                                labelStyle={{ color: '#E2E8F0' }}
                            />
                            <Legend />
                            <Line yAxisId="left" type="monotone" dataKey="maxWeight" name="Max Weight" stroke="#81E6D9" strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 8 }} />
                            <Line yAxisId="right" type="monotone" dataKey="totalVolume" name="Total Volume" stroke="#A3BFFA" strokeWidth={2} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            ) : (
                <div className="text-center py-10 px-6 bg-gray-800 rounded-lg">
                     <p className="text-gray-400">Not enough data for {selectedExercise}. Complete at least two workouts with this exercise to see a chart.</p>
                </div>
            )}
        </div>
    );
};

// FIX: Add default export for the App component to fix module import error in index.tsx.
export default App;