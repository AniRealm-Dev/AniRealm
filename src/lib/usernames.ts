const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;

export function normalizeUsername(value: string): string {
  return value.trim().toLowerCase();
}

export function isValidUsername(value: string): boolean {
  return USERNAME_PATTERN.test(value);
}

// Existing accounts were allowed broader names. Keep safe legacy names usable
// for login while new registrations follow the narrower canonical policy.
export function isValidUsernameLookup(value: string): boolean {
  return value.length > 0
    && value.length <= 128
    && !value.includes('@')
    && !/[\/\\\u0000-\u001f\u007f]/.test(value);
}
