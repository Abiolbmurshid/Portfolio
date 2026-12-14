const namePattern = /^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u;
const phonePattern = /^\+?[0-9 ().-]+$/;
const classLevels = ['JSS1', 'JSS2', 'JSS3', 'SS1', 'SS2', 'SS3'];

export function validatePhone(value, label = 'Phone number') {
  const phone = String(value || '').trim();
  const digitCount = phone.replace(/[^0-9]/g, '').length;
  if (!phonePattern.test(phone) || digitCount < 7 || digitCount > 15) {
    return `${label} must contain 7 to 15 digits and use only numbers, spaces, +, -, or parentheses.`;
  }
  return '';
}

export function validateStudentDetails(values, includePassword = false) {
  const name = String(values.name || '').trim();
  const surname = String(values.surname || '').trim();
  const address = String(values.address || '').trim();

  if (!name || name.length > 80 || !namePattern.test(name)) {
    return 'Enter a valid name using letters, spaces, apostrophes, dots, or hyphens (maximum 80 characters).';
  }
  if (!surname || surname.length > 80 || !namePattern.test(surname)) {
    return 'Enter a valid surname using letters, spaces, apostrophes, dots, or hyphens (maximum 80 characters).';
  }
  if (address.length < 5 || address.length > 240) {
    return 'Address must be between 5 and 240 characters.';
  }

  const phoneError = validatePhone(values.phone, 'Phone number');
  if (phoneError) return phoneError;

  const guardianError = validatePhone(values.guardianPhone ?? values.guardian_phone, 'Parent or guardian phone');
  if (guardianError) return guardianError;

  if (!['Female', 'Male', 'Prefer not to say'].includes(values.gender)) {
    return 'Choose a gender from the list.';
  }
  if (!classLevels.includes(values.classLevel ?? values.class_level)) {
    return 'Choose a class from JSS1 to SS3.';
  }

  if (includePassword) {
    const password = String(values.password || '');
    const confirmPassword = String(values.confirmPassword || '');
    if (password.length < 8 || password.length > 100) {
      return 'Password must be between 8 and 100 characters.';
    }
    if (password !== confirmPassword) {
      return 'The passwords do not match.';
    }
  }

  return '';
}
