export interface AuthUser {
  id: string;
  email: string;
  username?: string;
}

export interface UserRow {
  id?: string;
  user_id: string;
  email: string;
  username?: string | null;
  created_at?: string;
}

export interface TaskRow {
  id: number;
  user_id?: string | null;
  title: string;
  description: string;
  notes: string;
  targetDuration: number;
  timeSpent: number;
  priority: string | null;
  is_completed?: boolean;
  category?: string | null;
  due_date?: string | null;
  created_at?: string;
}

export interface CredentialRow {
  id: number;
  user_id?: string | null;
  app: string;
  username: string;
  password: string;
  created_at?: string;
}

export interface ReflectionRow {
  id: number;
  user_id?: string | null;
  content: string;
  mood?: string | null;
  date: string;
  created_at?: string;
}

export interface TimelogRow {
  id: number;
  user_id?: string | null;
  task_id: number;
  start_time: string;
  end_time: string;
  total_time: number;
  date: string;
}

export interface Quote {
  id: number;
  quote: string;
  author: string;
}
