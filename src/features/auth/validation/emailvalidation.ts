export function validateEmail(email: string): void {
    if (!email) {
        throw new Error("Email not found");
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email)) {
        throw new Error("Invalid email address");
    }
}

export function validatePassword(password: string): void {
    if (!password) {
        throw new Error("Password not found");
    }
    if (password.length < 8) {
        throw new Error("Password must be at least 8 characters long");
    }
    if (!/[a-z]/.test(password)) {
        throw new Error("Password must contain a lowercase letter");
    }
    if (!/[A-Z]/.test(password)) {
        throw new Error("Password must contain an uppercase letter");
    }
    if (!/\d/.test(password)) {
        throw new Error("Password must contain a number");
    }
    if (!/[^A-Za-z0-9]/.test(password)) {
        throw new Error("Password must contain a special character");
    }
}

export function validatePasswordConfirmation(password: string, confirmation: string): void {
    if (password !== confirmation) {
        throw new Error("Passwords do not match");
    }
}
