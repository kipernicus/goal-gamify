-- Goal Gamify Database Schema
-- Run this in your Supabase SQL Editor

-- Enable Row Level Security
-- Note: Supabase Auth handles the users table automatically

-- Goal Sets table
CREATE TABLE goal_sets (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Items table (things users can accomplish)
CREATE TABLE items (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    goal_set_id UUID REFERENCES goal_sets(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    points INTEGER NOT NULL CHECK (points > 0),
    repeatable BOOLEAN DEFAULT false NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Rewards table (things users can purchase with points)
CREATE TABLE rewards (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    goal_set_id UUID REFERENCES goal_sets(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    cost INTEGER NOT NULL CHECK (cost > 0),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Accomplishments table (history of completed items)
CREATE TABLE accomplishments (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    goal_set_id UUID REFERENCES goal_sets(id) ON DELETE CASCADE NOT NULL,
    item_id UUID REFERENCES items(id) ON DELETE SET NULL,
    item_name TEXT NOT NULL, -- Denormalized for history preservation
    points_earned INTEGER NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Purchases table (history of purchased rewards)
CREATE TABLE purchases (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    goal_set_id UUID REFERENCES goal_sets(id) ON DELETE CASCADE NOT NULL,
    reward_id UUID REFERENCES rewards(id) ON DELETE SET NULL,
    reward_name TEXT NOT NULL, -- Denormalized for history preservation
    points_spent INTEGER NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Enable Row Level Security on all tables
ALTER TABLE goal_sets ENABLE ROW LEVEL SECURITY;
ALTER TABLE items ENABLE ROW LEVEL SECURITY;
ALTER TABLE rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE accomplishments ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchases ENABLE ROW LEVEL SECURITY;

-- Policies for goal_sets
CREATE POLICY "Users can view their own goal sets"
    ON goal_sets FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own goal sets"
    ON goal_sets FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own goal sets"
    ON goal_sets FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own goal sets"
    ON goal_sets FOR DELETE
    USING (auth.uid() = user_id);

-- Policies for items (access via goal_set ownership)
CREATE POLICY "Users can view items in their goal sets"
    ON items FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM goal_sets WHERE goal_sets.id = items.goal_set_id AND goal_sets.user_id = auth.uid()
    ));

CREATE POLICY "Users can create items in their goal sets"
    ON items FOR INSERT
    WITH CHECK (EXISTS (
        SELECT 1 FROM goal_sets WHERE goal_sets.id = items.goal_set_id AND goal_sets.user_id = auth.uid()
    ));

CREATE POLICY "Users can update items in their goal sets"
    ON items FOR UPDATE
    USING (EXISTS (
        SELECT 1 FROM goal_sets WHERE goal_sets.id = items.goal_set_id AND goal_sets.user_id = auth.uid()
    ));

CREATE POLICY "Users can delete items in their goal sets"
    ON items FOR DELETE
    USING (EXISTS (
        SELECT 1 FROM goal_sets WHERE goal_sets.id = items.goal_set_id AND goal_sets.user_id = auth.uid()
    ));

-- Policies for rewards (access via goal_set ownership)
CREATE POLICY "Users can view rewards in their goal sets"
    ON rewards FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM goal_sets WHERE goal_sets.id = rewards.goal_set_id AND goal_sets.user_id = auth.uid()
    ));

CREATE POLICY "Users can create rewards in their goal sets"
    ON rewards FOR INSERT
    WITH CHECK (EXISTS (
        SELECT 1 FROM goal_sets WHERE goal_sets.id = rewards.goal_set_id AND goal_sets.user_id = auth.uid()
    ));

CREATE POLICY "Users can update rewards in their goal sets"
    ON rewards FOR UPDATE
    USING (EXISTS (
        SELECT 1 FROM goal_sets WHERE goal_sets.id = rewards.goal_set_id AND goal_sets.user_id = auth.uid()
    ));

CREATE POLICY "Users can delete rewards in their goal sets"
    ON rewards FOR DELETE
    USING (EXISTS (
        SELECT 1 FROM goal_sets WHERE goal_sets.id = rewards.goal_set_id AND goal_sets.user_id = auth.uid()
    ));

-- Policies for accomplishments (access via goal_set ownership)
CREATE POLICY "Users can view accomplishments in their goal sets"
    ON accomplishments FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM goal_sets WHERE goal_sets.id = accomplishments.goal_set_id AND goal_sets.user_id = auth.uid()
    ));

CREATE POLICY "Users can create accomplishments in their goal sets"
    ON accomplishments FOR INSERT
    WITH CHECK (EXISTS (
        SELECT 1 FROM goal_sets WHERE goal_sets.id = accomplishments.goal_set_id AND goal_sets.user_id = auth.uid()
    ));

-- Policies for purchases (access via goal_set ownership)
CREATE POLICY "Users can view purchases in their goal sets"
    ON purchases FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM goal_sets WHERE goal_sets.id = purchases.goal_set_id AND goal_sets.user_id = auth.uid()
    ));

CREATE POLICY "Users can create purchases in their goal sets"
    ON purchases FOR INSERT
    WITH CHECK (EXISTS (
        SELECT 1 FROM goal_sets WHERE goal_sets.id = purchases.goal_set_id AND goal_sets.user_id = auth.uid()
    ));

-- Create indexes for better query performance
CREATE INDEX idx_goal_sets_user_id ON goal_sets(user_id);
CREATE INDEX idx_items_goal_set_id ON items(goal_set_id);
CREATE INDEX idx_rewards_goal_set_id ON rewards(goal_set_id);
CREATE INDEX idx_accomplishments_goal_set_id ON accomplishments(goal_set_id);
CREATE INDEX idx_accomplishments_item_id ON accomplishments(item_id);
CREATE INDEX idx_purchases_goal_set_id ON purchases(goal_set_id);
CREATE INDEX idx_purchases_reward_id ON purchases(reward_id);
