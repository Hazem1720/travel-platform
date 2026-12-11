// The backend's rule for new passwords (ACC-01, ACC-07, ACC-08):
// backend/src/auth/dto/register.dto.ts PASSWORD_REGEX. Checked here too so a
// weak password is caught before it is sent; the backend still decides.
export const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,72}$/;

export const PASSWORD_RULE =
  "8-72 characters, with at least one letter and one digit.";
