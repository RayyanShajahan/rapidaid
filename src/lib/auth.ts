export type UserRole = "patient" | "doctor";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  doctorId?: string;
  medicalRecords?: string;
  createdAt: string;
}

const USER_KEY = "rapidaid_users";
const CURRENT_USER_KEY = "rapidaid_current_user";

export const loadUsers = (): UserProfile[] => {
  try {
    const raw = localStorage.getItem(USER_KEY) || "[]";
    return JSON.parse(raw) as UserProfile[];
  } catch {
    return [];
  }
};

export const saveUsers = (users: UserProfile[]) => {
  localStorage.setItem(USER_KEY, JSON.stringify(users));
};

export const registerUser = (user: UserProfile): { success: boolean; message: string } => {
  const users = loadUsers();
  if (users.some((u) => u.email.toLowerCase() === user.email.toLowerCase())) {
    return { success: false, message: "Email already registered. Please login." };
  }
  users.push(user);
  saveUsers(users);
  return { success: true, message: "Registration successful" };
};

export const loginUser = ({ email, password }: { email: string; password: string }): { success: boolean; message: string; user?: UserProfile } => {
  const users = loadUsers();
  const matched = users.find((u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
  if (!matched) {
    return { success: false, message: "Invalid email or password." };
  }
  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(matched));
  return { success: true, message: "Login successful", user: matched };
};

export const getCurrentUser = (): UserProfile | null => {
  try {
    const raw = localStorage.getItem(CURRENT_USER_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as UserProfile;
  } catch {
    return null;
  }
};

export const logout = () => {
  localStorage.removeItem(CURRENT_USER_KEY);
};
