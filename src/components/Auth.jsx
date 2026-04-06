import { useState, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import './Auth.css';

// Username validation
const validateUsername = (username) => {
    const errors = [];
    if (username.length < 3) {
        errors.push('Username must be at least 3 characters');
    }
    if (username.length > 20) {
        errors.push('Username must be at most 20 characters');
    }
    if (!/^[a-zA-Z0-9_-]+$/.test(username)) {
        errors.push('Username can only contain letters, numbers, underscores, and hyphens');
    }
    if (!/[a-zA-Z]/.test(username)) {
        errors.push('Username must contain at least one letter');
    }
    if (/^\d+$/.test(username)) {
        errors.push('Username cannot be only numbers');
    }
    return {
        isValid: errors.length === 0,
        errors
    };
};

// Password validation
const validatePassword = (password) => {
    // Special characters: .,@*!#$%^& and other common special characters
    const specialCharsRegex = /[.,@*!#$%^&()_+\-=\[\]{}|;:'"<>?\/\\~`]/;
    const requirements = {
        minLength: password.length >= 9,
        hasLetters: /[a-zA-Z]/.test(password),
        hasNumbers: /[0-9]/.test(password),
        hasSpecialChars: specialCharsRegex.test(password),
        notOnlyNumbers: !/^\d+$/.test(password)
    };
    
    const isValid = Object.values(requirements).every(req => req === true);
    
    return {
        isValid,
        requirements
    };
};

export default function Auth({ onAuthSuccess }) {
    const [isLogin, setIsLogin] = useState(true);
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [usernameTouched, setUsernameTouched] = useState(false);
    const [passwordTouched, setPasswordTouched] = useState(false);

    const usernameValidation = useMemo(() => validateUsername(username), [username]);
    const passwordValidation = useMemo(() => validatePassword(password), [password]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        setUsernameTouched(true);
        setPasswordTouched(true);

        // Validate before submission
        if (!isLogin) {
            if (!usernameValidation.isValid) {
                setError('Please fix username validation errors');
                setLoading(false);
                return;
            }
            if (!passwordValidation.isValid) {
                setError('Please meet all password requirements');
                setLoading(false);
                return;
            }
        }

        const email = `${username}@app.local`;

        try {
            if (isLogin) {
                const { data, error } = await supabase.auth.signInWithPassword({
                    email,
                    password,
                });

                if (error) throw error;
                onAuthSuccess(data.user);
            } else {
                const { data, error } = await supabase.auth.signUp({
                    email,
                    password,
                });

                if (error) throw error;
                onAuthSuccess(data.user);
            }
        } catch (err) {
            setError(err.message || 'An error occurred');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-background">
                <div className="auth-gradient-orb orb-1"></div>
                <div className="auth-gradient-orb orb-2"></div>
                <div className="auth-gradient-orb orb-3"></div>
            </div>

            <div className="auth-card">
                <div className="auth-header">
                    <div className="auth-logo">
                        <div className="logo-icon">
                            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                <path d="M2 17L12 22L22 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                <path d="M2 12L12 17L22 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </div>
                        <h1>Lexora</h1>
                    </div>
                    <p className="auth-subtitle">
                        {isLogin ? 'Welcome back' : 'Create your account'}
                    </p>
                </div>

                <div className="auth-tabs">
                    <button
                        className={`auth-tab ${isLogin ? 'active' : ''}`}
                        onClick={() => {
                            setIsLogin(true);
                            setError('');
                            setUsernameTouched(false);
                            setPasswordTouched(false);
                        }}
                    >
                        Login
                    </button>
                    <button
                        className={`auth-tab ${!isLogin ? 'active' : ''}`}
                        onClick={() => {
                            setIsLogin(false);
                            setError('');
                            setUsernameTouched(false);
                            setPasswordTouched(false);
                        }}
                    >
                        Sign Up
                    </button>
                    <div className={`auth-tab-indicator ${!isLogin ? 'right' : ''}`}></div>
                </div>

                <form onSubmit={handleSubmit} className="auth-form">
                    {error && (
                        <div className="auth-error">
                            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
                                <line x1="12" y1="8" x2="12" y2="12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                                <circle cx="12" cy="16" r="0.5" fill="currentColor" stroke="currentColor" />
                            </svg>
                            {error}
                        </div>
                    )}

                    <div className="form-group">
                        <label htmlFor="username">Username</label>
                        <div className="input-wrapper">
                            <svg className="input-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M20 21V19C20 17.9391 19.5786 16.9217 18.8284 16.1716C18.0783 15.4214 17.0609 15 16 15H8C6.93913 15 5.92172 15.4214 5.17157 16.1716C4.42143 16.9217 4 17.9391 4 19V21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                <circle cx="12" cy="7" r="4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                            <input
                                id="username"
                                type="text"
                                value={username}
                                onChange={(e) => {
                                    setUsername(e.target.value);
                                    setUsernameTouched(true);
                                }}
                                onBlur={() => setUsernameTouched(true)}
                                placeholder="Enter your username"
                                required
                                autoComplete="username"
                                className={usernameTouched && !usernameValidation.isValid ? 'input-error' : ''}
                            />
                            {usernameTouched && usernameValidation.isValid && username && (
                                <svg className="input-check-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <path d="M20 6L9 17L4 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            )}
                        </div>
                        {usernameTouched && !usernameValidation.isValid && (
                            <div className="validation-errors">
                                <ul>
                                    {usernameValidation.errors.map((err, idx) => (
                                        <li key={idx}>{err}</li>
                                    ))}
                                </ul>
                            </div>
                        )}
                        {!isLogin && usernameTouched && (
                            <div className="username-requirements">
                                <p className="requirements-title">Username requirements:</p>
                                <ul>
                                    <li className={username.length >= 3 && username.length <= 20 && username.length > 0 ? 'requirement-met' : ''}>
                                        3-20 characters
                                    </li>
                                    <li className={/^[a-zA-Z0-9_-]+$/.test(username) && username.length > 0 ? 'requirement-met' : ''}>
                                        Only letters, numbers, underscores, and hyphens
                                    </li>
                                    <li className={/[a-zA-Z]/.test(username) ? 'requirement-met' : ''}>
                                        Must contain at least one letter
                                    </li>
                                    <li className={username.length > 0 && !/^\d+$/.test(username) ? 'requirement-met' : ''}>
                                        Cannot be only numbers
                                    </li>
                                </ul>
                            </div>
                        )}
                    </div>

                    <div className="form-group">
                        <label htmlFor="password">Password</label>
                        <div className="input-wrapper">
                            <svg className="input-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                <path d="M7 11V7C7 5.67392 7.52678 4.40215 8.46447 3.46447C9.40215 2.52678 10.6739 2 12 2C13.3261 2 14.5979 2.52678 15.5355 3.46447C16.4732 4.40215 17 5.67392 17 7V11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                            <input
                                id="password"
                                type="password"
                                value={password}
                                onChange={(e) => {
                                    setPassword(e.target.value);
                                    setPasswordTouched(true);
                                }}
                                onBlur={() => setPasswordTouched(true)}
                                placeholder="Enter your password"
                                required
                                autoComplete={isLogin ? 'current-password' : 'new-password'}
                                className={passwordTouched && !isLogin && !passwordValidation.isValid ? 'input-error' : ''}
                            />
                            {passwordTouched && !isLogin && passwordValidation.isValid && password && (
                                <svg className="input-check-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <path d="M20 6L9 17L4 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            )}
                        </div>
                        {!isLogin && passwordTouched && (
                            <div className="password-requirements">
                                <p className="requirements-title">Password requirements:</p>
                                <ul>
                                    <li className={passwordValidation.requirements.minLength ? 'requirement-met' : ''}>
                                        Minimum 9 characters
                                    </li>
                                    <li className={passwordValidation.requirements.hasLetters ? 'requirement-met' : ''}>
                                        Must contain letters
                                    </li>
                                    <li className={passwordValidation.requirements.hasNumbers ? 'requirement-met' : ''}>
                                        Must contain numbers
                                    </li>
                                    <li className={passwordValidation.requirements.hasSpecialChars ? 'requirement-met' : ''}>
                                        Must contain special characters (.,@*!#$%^&, etc.)
                                    </li>
                                    <li className={passwordValidation.requirements.notOnlyNumbers ? 'requirement-met' : ''}>
                                        Cannot be only numbers
                                    </li>
                                </ul>
                            </div>
                        )}
                    </div>

                    <button 
                        type="submit" 
                        className="auth-submit" 
                        disabled={loading || (!isLogin && (!usernameValidation.isValid || !passwordValidation.isValid))}
                    >
                        {loading ? (
                            'Loading...'
                        ) : (
                            <>
                                {isLogin ? 'Login' : 'Sign Up'}
                                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <path d="M5 12H19M19 12L12 5M19 12L12 19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            </>
                        )}
                    </button>
                </form>

                <div className="auth-footer">
                    <p>
                        {isLogin ? "Don't have an account? " : 'Already have an account? '}
                        <button
                            type="button"
                            className="auth-link"
                            onClick={() => {
                                setIsLogin(!isLogin);
                                setError('');
                                setUsernameTouched(false);
                                setPasswordTouched(false);
                            }}
                        >
                            {isLogin ? 'Sign Up' : 'Login'}
                        </button>
                    </p>
                </div>
            </div>
        </div>
    );
}
