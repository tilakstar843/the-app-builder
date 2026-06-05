-- SUPABASE DATABASE SCHEMA SQL
-- Run this script in the SQL Editor of your Supabase Project dashboard.

-- Drop tables if they exist (clean setup)
DROP TABLE IF EXISTS habit_logs CASCADE;
DROP TABLE IF EXISTS habits CASCADE;
DROP TABLE IF EXISTS tasks CASCADE;
DROP TABLE IF EXISTS pomodoro_logs CASCADE;

-- 1. HABITS TABLE
CREATE TABLE habits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID DEFAULT NULL, -- Nullable to support simple non-auth connections as well
    title TEXT NOT NULL,
    frequency TEXT NOT NULL DEFAULT 'daily',
    streak INTEGER DEFAULT 0,
    last_completed_date DATE DEFAULT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. HABIT LOGS TABLE
CREATE TABLE habit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    habit_id UUID REFERENCES habits(id) ON DELETE CASCADE,
    completed_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. KANBAN TASKS TABLE
CREATE TABLE tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID DEFAULT NULL, -- Nullable to support simple non-auth connections as well
    title TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'completed')),
    priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
    due_date DATE DEFAULT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. POMODORO SESSION LOGS TABLE
CREATE TABLE pomodoro_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID DEFAULT NULL, -- Nullable to support simple non-auth connections as well
    duration_minutes INTEGER NOT NULL,
    completed_at TIMESTAMPTZ DEFAULT now()
);

-- ENABLE ROW LEVEL SECURITY (RLS)
ALTER TABLE habits ENABLE ROW LEVEL SECURITY;
ALTER TABLE habit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE pomodoro_logs ENABLE ROW LEVEL SECURITY;

-- CREATE SECURITY POLICIES (Allow public/anonymous access for easy testing, plus authenticated users)
-- NOTE: For production apps, you should restrict access. For this student assignment, 
-- we allow all access using the anon/anon key to ensure seamless functionality.

-- Policies for habits
CREATE POLICY "Allow public select for habits" ON habits FOR SELECT USING (true);
CREATE POLICY "Allow public insert for habits" ON habits FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update for habits" ON habits FOR UPDATE USING (true);
CREATE POLICY "Allow public delete for habits" ON habits FOR DELETE USING (true);

-- Policies for habit_logs
CREATE POLICY "Allow public select for habit_logs" ON habit_logs FOR SELECT USING (true);
CREATE POLICY "Allow public insert for habit_logs" ON habit_logs FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public delete for habit_logs" ON habit_logs FOR DELETE USING (true);

-- Policies for tasks
CREATE POLICY "Allow public select for tasks" ON tasks FOR SELECT USING (true);
CREATE POLICY "Allow public insert for tasks" ON tasks FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update for tasks" ON tasks FOR UPDATE USING (true);
CREATE POLICY "Allow public delete for tasks" ON tasks FOR DELETE USING (true);

-- Policies for pomodoro_logs
CREATE POLICY "Allow public select for pomodoro_logs" ON pomodoro_logs FOR SELECT USING (true);
CREATE POLICY "Allow public insert for pomodoro_logs" ON pomodoro_logs FOR INSERT WITH CHECK (true);

-- Seed some initial sample data (optional, for verification)
INSERT INTO habits (title, frequency, streak) VALUES 
('Read for 15 minutes', 'daily', 3),
('Drink 3L of water', 'daily', 5),
('Exercise/Stretch', 'daily', 2);

INSERT INTO tasks (title, status, priority, due_date) VALUES
('Set up Supabase database schema', 'completed', 'high', CURRENT_DATE),
('Test Pomodoro timer integration', 'in_progress', 'medium', CURRENT_DATE + 1),
('Submit assignment screenshots', 'todo', 'high', CURRENT_DATE + 2);
