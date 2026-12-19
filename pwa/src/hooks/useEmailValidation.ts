/**
 * Email Validation Hook
 * Provides real-time email format validation and availability checking
 */

import { useState, useEffect, useCallback } from 'react';
import { fetchAPI } from '@/lib/api';
import { ValidationStatus } from '@/components/ui/PremiumInput';

interface UseEmailValidationOptions {
    /** Debounce delay in milliseconds (default: 500) */
    debounceMs?: number;
    /** Whether to check availability with backend (default: true) */
    checkAvailability?: boolean;
    /** Minimum length before validating (default: 5) */
    minLength?: number;
}

interface UseEmailValidationReturn {
    /** Current validation status */
    status: ValidationStatus;
    /** Whether the email is valid (format + available) */
    isValid: boolean;
    /** Whether the email format is correct */
    isFormatValid: boolean;
    /** Whether the email is available (not taken) */
    isAvailable: boolean | null;
    /** Error message if any */
    errorMessage: string | null;
    /** false when the server says this email clearly cannot receive messages (2026-12-19) */
    deliverable: boolean;
    /** Validate an email address */
    validate: (email: string) => void;
    /** Reset validation state */
    reset: () => void;
}

// RFC 5322 compliant email regex (simplified)
/**
 * The availability checks give up after 8 s (owner 2026-12-07: on a slow network "Checking your
 * email…" could spin for ever and Join stayed grey). Giving up counts as "free"; the server still
 * refuses a real duplicate when the person taps Join.
 */
function checkTimeout(ms = 8000): AbortSignal | undefined {
    if (typeof AbortController === 'undefined') return undefined;
    const c = new AbortController();
    setTimeout(() => c.abort(), ms);
    return c.signal;
}

const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/; // "+": ada@gmail has no .com, and the server refuses it

export const CANNOT_RECEIVE =
    "This email can't receive messages. Check the part after the @, like gmail.com or yahoo.com.";

export function useEmailValidation(options: UseEmailValidationOptions = {}): UseEmailValidationReturn {
    const {
        debounceMs = 500,
        checkAvailability = true,
        minLength = 5,
    } = options;

    const [status, setStatus] = useState<ValidationStatus>('idle');
    const [isFormatValid, setIsFormatValid] = useState(false);
    const [isAvailable, setIsAvailable] = useState<boolean | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [currentEmail, setCurrentEmail] = useState('');
    const [deliverable, setDeliverable] = useState(true);

    // Check email availability with backend
    const checkEmailAvailability = useCallback(async (email: string) => {
        try {
            const response = await fetchAPI(`/auth/check-email?email=${encodeURIComponent(email)}`, {
                method: 'GET',
                signal: checkTimeout(),
            });
            
            // Handle various response formats
            if (response.success !== undefined) {
                return {
                    available: (response.data?.available ?? response.available ?? true) as boolean,
                    // Only a clear "no" from the server counts; missing means fine.
                    deliverable: response.data?.deliverable !== false,
                };
            }
            return { available: true, deliverable: true }; // Assume fine if the format is unexpected
        } catch (error: any) {
            console.warn('Email availability check failed:', error.message);
            // If the endpoint doesn't exist or fails, assume email is available
            // This prevents blocking signup if the check endpoint isn't implemented
            return { available: true, deliverable: true };
        }
    }, []);

    // Validate email format
    const validateFormat = useCallback((email: string): boolean => {
        if (!email || email.length < minLength) {
            return false;
        }
        return EMAIL_REGEX.test(email);
    }, [minLength]);

    // Main validation function
    const validate = useCallback((email: string) => {
        setCurrentEmail(email);
        setDeliverable(true);
        
        // Reset state for empty input
        if (!email || email.trim() === '') {
            setStatus('idle');
            setIsFormatValid(false);
            setIsAvailable(null);
            setErrorMessage(null);
            return;
        }

        // Check format first
        const formatValid = validateFormat(email);
        setIsFormatValid(formatValid);

        if (!formatValid) {
            if (email.length >= minLength) {
                setStatus('invalid');
                setErrorMessage('Please enter a valid email address');
            } else {
                setStatus('idle');
                setErrorMessage(null);
            }
            setIsAvailable(null);
            return;
        }

        // Format is valid, now check availability if enabled
        if (checkAvailability) {
            setStatus('checking');
            setErrorMessage(null);
        } else {
            setStatus('valid');
            setIsAvailable(true);
        }
    }, [validateFormat, checkAvailability, minLength]);

    // Debounced availability check
    useEffect(() => {
        if (status !== 'checking' || !currentEmail || !checkAvailability) {
            return;
        }

        // A slow answer about an earlier text must not decide for what is typed now.
        let live = true;
        const timer = setTimeout(async () => {
            const { available, deliverable: canReceive } = await checkEmailAvailability(currentEmail);
            
            if (!live) return;
            setIsAvailable(available);
            setDeliverable(canReceive);
            if (!canReceive) {
                setStatus('invalid');
                setErrorMessage(CANNOT_RECEIVE);
            } else if (available) {
                setStatus('valid');
                setErrorMessage(null);
            } else {
                setStatus('taken');
                setErrorMessage('This email is already registered');
            }
        }, debounceMs);

        return () => {
            live = false;
            clearTimeout(timer);
        };
    }, [status, currentEmail, checkAvailability, debounceMs, checkEmailAvailability]);

    // Reset function
    const reset = useCallback(() => {
        setStatus('idle');
        setIsFormatValid(false);
        setIsAvailable(null);
        setErrorMessage(null);
        setCurrentEmail('');
        setDeliverable(true);
    }, []);

    return {
        status,
        isValid: isFormatValid && deliverable && (isAvailable === true || isAvailable === null),
        isFormatValid,
        isAvailable,
        errorMessage,
        deliverable,
        validate,
        reset,
    };
}

/**
 * Hook for username validation with availability check
 */
export function useUsernameValidation(options: UseEmailValidationOptions = {}) {
    const {
        debounceMs = 500,
        checkAvailability = true,
        minLength = 3,
    } = options;

    const [status, setStatus] = useState<ValidationStatus>('idle');
    const [isFormatValid, setIsFormatValid] = useState(false);
    const [isAvailable, setIsAvailable] = useState<boolean | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [currentUsername, setCurrentUsername] = useState('');

    // Username regex: alphanumeric, underscores, 3-30 chars
    const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,30}$/;

    const checkUsernameAvailability = useCallback(async (username: string) => {
        try {
            const response = await fetchAPI(`/auth/check-username?username=${encodeURIComponent(username)}`, {
                method: 'GET',
                signal: checkTimeout(),
            });
            return response.data?.available ?? response.available ?? true;
        } catch {
            return true;
        }
    }, []);

    const validate = useCallback((username: string) => {
        setCurrentUsername(username);

        if (!username || username.trim() === '') {
            setStatus('idle');
            setIsFormatValid(false);
            setIsAvailable(null);
            setErrorMessage(null);
            return;
        }

        const formatValid = USERNAME_REGEX.test(username);
        setIsFormatValid(formatValid);

        if (!formatValid) {
            if (username.length >= minLength) {
                setStatus('invalid');
                if (username.length < 3) {
                    setErrorMessage('Username must be at least 3 characters');
                } else if (username.length > 30) {
                    setErrorMessage('Username must be less than 30 characters');
                } else {
                    setErrorMessage('Only letters, numbers, and underscores allowed');
                }
            } else {
                setStatus('idle');
                setErrorMessage(null);
            }
            setIsAvailable(null);
            return;
        }

        if (checkAvailability) {
            setStatus('checking');
            setErrorMessage(null);
        } else {
            setStatus('valid');
            setIsAvailable(true);
        }
    }, [checkAvailability, minLength]);

    useEffect(() => {
        if (status !== 'checking' || !currentUsername || !checkAvailability) {
            return;
        }

        // A slow answer about an earlier text must not decide for what is typed now.
        let live = true;
        const timer = setTimeout(async () => {
            const available = await checkUsernameAvailability(currentUsername);
            if (!live) return;
            setIsAvailable(available);
            if (available) {
                setStatus('valid');
                setErrorMessage(null);
            } else {
                setStatus('taken');
                setErrorMessage('This username is already taken');
            }
        }, debounceMs);

        return () => {
            live = false;
            clearTimeout(timer);
        };
    }, [status, currentUsername, checkAvailability, debounceMs, checkUsernameAvailability]);

    const reset = useCallback(() => {
        setStatus('idle');
        setIsFormatValid(false);
        setIsAvailable(null);
        setErrorMessage(null);
        setCurrentUsername('');
    }, []);

    return {
        status,
        isValid: isFormatValid && (isAvailable === true || isAvailable === null),
        isFormatValid,
        isAvailable,
        errorMessage,
        validate,
        reset,
    };
}
