// Supabase Configuration
// Replace these with your actual Supabase project credentials
const SUPABASE_URL = 'https://ksnryqrpdnxggnlnazde.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_7tBqQilXfWfOlbYStOjbAA_45DJyGBc';

// Initialize Supabase client
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Database helper functions
const db = {
    // Goal Sets
    async getGoalSets() {
        const { data, error } = await supabaseClientClient
            .from('goal_sets')
            .select('*')
            .order('created_at', { ascending: false });
        if (error) throw error;
        return data;
    },

    async createGoalSet(name, userId) {
        const { data, error } = await supabaseClient
            .from('goal_sets')
            .insert({ name, user_id: userId })
            .select()
            .single();
        if (error) throw error;
        return data;
    },

    async updateGoalSet(id, updates) {
        const { data, error } = await supabaseClient
            .from('goal_sets')
            .update(updates)
            .eq('id', id)
            .select()
            .single();
        if (error) throw error;
        return data;
    },

    async deleteGoalSet(id) {
        const { error } = await supabaseClient
            .from('goal_sets')
            .delete()
            .eq('id', id);
        if (error) throw error;
    },

    // Items
    async getItems(goalSetId) {
        const { data, error } = await supabaseClient
            .from('items')
            .select('*')
            .eq('goal_set_id', goalSetId)
            .order('created_at', { ascending: true });
        if (error) throw error;
        return data;
    },

    async createItem(goalSetId, name, points, repeatable) {
        const { data, error } = await supabaseClient
            .from('items')
            .insert({ goal_set_id: goalSetId, name, points, repeatable })
            .select()
            .single();
        if (error) throw error;
        return data;
    },

    async createItems(items) {
        const { data, error } = await supabaseClient
            .from('items')
            .insert(items)
            .select();
        if (error) throw error;
        return data;
    },

    async deleteItem(id) {
        const { error } = await supabaseClient
            .from('items')
            .delete()
            .eq('id', id);
        if (error) throw error;
    },

    // Rewards
    async getRewards(goalSetId) {
        const { data, error } = await supabaseClient
            .from('rewards')
            .select('*')
            .eq('goal_set_id', goalSetId)
            .order('created_at', { ascending: true });
        if (error) throw error;
        return data;
    },

    async createReward(goalSetId, name, cost) {
        const { data, error } = await supabaseClient
            .from('rewards')
            .insert({ goal_set_id: goalSetId, name, cost })
            .select()
            .single();
        if (error) throw error;
        return data;
    },

    async createRewards(rewards) {
        const { data, error } = await supabaseClient
            .from('rewards')
            .insert(rewards)
            .select();
        if (error) throw error;
        return data;
    },

    async deleteReward(id) {
        const { error } = await supabaseClient
            .from('rewards')
            .delete()
            .eq('id', id);
        if (error) throw error;
    },

    // Accomplishments
    async getAccomplishments(goalSetId) {
        const { data, error } = await supabaseClient
            .from('accomplishments')
            .select('*')
            .eq('goal_set_id', goalSetId)
            .order('created_at', { ascending: false });
        if (error) throw error;
        return data;
    },

    async createAccomplishment(goalSetId, itemId, itemName, pointsEarned) {
        const { data, error } = await supabaseClient
            .from('accomplishments')
            .insert({
                goal_set_id: goalSetId,
                item_id: itemId,
                item_name: itemName,
                points_earned: pointsEarned
            })
            .select()
            .single();
        if (error) throw error;
        return data;
    },

    // Purchases
    async getPurchases(goalSetId) {
        const { data, error } = await supabaseClient
            .from('purchases')
            .select('*')
            .eq('goal_set_id', goalSetId)
            .order('created_at', { ascending: false });
        if (error) throw error;
        return data;
    },

    async createPurchase(goalSetId, rewardId, rewardName, pointsSpent) {
        const { data, error } = await supabaseClient
            .from('purchases')
            .insert({
                goal_set_id: goalSetId,
                reward_id: rewardId,
                reward_name: rewardName,
                points_spent: pointsSpent
            })
            .select()
            .single();
        if (error) throw error;
        return data;
    },

    // Calculate balance for a goal set
    async getBalance(goalSetId) {
        const [accomplishments, purchases] = await Promise.all([
            this.getAccomplishments(goalSetId),
            this.getPurchases(goalSetId)
        ]);

        const earned = accomplishments.reduce((sum, a) => sum + a.points_earned, 0);
        const spent = purchases.reduce((sum, p) => sum + p.points_spent, 0);

        return earned - spent;
    }
};

// Auth helper functions
const auth = {
    async signUp(email, password) {
        const { data, error } = await supabaseClient.auth.signUp({ email, password });
        if (error) throw error;
        return data;
    },

    async signIn(email, password) {
        const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
        if (error) throw error;
        return data;
    },

    async signOut() {
        const { error } = await supabaseClient.auth.signOut();
        if (error) throw error;
    },

    async getSession() {
        const { data, error } = await supabaseClient.auth.getSession();
        if (error) throw error;
        return data.session;
    },

    onAuthStateChange(callback) {
        return supabaseClient.auth.onAuthStateChange(callback);
    }
};
