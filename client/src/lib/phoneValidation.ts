export function validateIndianPhone(phone: string): boolean {
  const phoneRegex = /^(\+91[\-\s]?)?[0]?(91)?[789]\d{9}$/;
  return phoneRegex.test(phone);
}

export function formatIndianPhone(phone: string): string {
  // Remove all non-digits
  const cleaned = phone.replace(/\D/g, '');
  
  // If it starts with 91, add + prefix
  if (cleaned.startsWith('91') && cleaned.length === 12) {
    return `+${cleaned}`;
  }
  
  // If it's 10 digits, add +91 prefix
  if (cleaned.length === 10) {
    return `+91${cleaned}`;
  }
  
  return phone; // Return original if can't format
}
