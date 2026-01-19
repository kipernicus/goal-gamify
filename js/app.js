// Main Alpine.js Application
document.addEventListener('alpine:init', () => {
    Alpine.data('app', () => ({
        // State
        loading: true,
        user: null,
        currentScreen: 'home',
        goalSets: [],
        currentGoalSet: null,
        currentItems: [],
        currentRewards: [],
        accomplishments: [],
        purchases: [],
        showHistory: false,

        // Auth state
        isSignUp: false,
        authLoading: false,
        authError: null,
        authForm: {
            email: '',
            password: ''
        },

        // Wizard state
        wizardStep: 1,
        saving: false,
        newGoalSet: {
            name: '',
            items: [],
            rewards: []
        },
        newItem: {
            name: '',
            points: null,
            repeatable: false
        },
        newReward: {
            name: '',
            cost: null
        },

        // Edit state
        editName: '',

        // Toast
        toast: {
            show: false,
            message: '',
            type: 'success'
        },

        // Initialize
        async init() {
            // Listen for auth changes
            auth.onAuthStateChange((event, session) => {
                this.user = session?.user || null;
                if (this.user) {
                    this.loadGoalSets();
                }
            });

            // Check initial session
            try {
                const session = await auth.getSession();
                this.user = session?.user || null;
                if (this.user) {
                    await this.loadGoalSets();
                }
            } catch (error) {
                console.error('Session check error:', error);
            }

            this.loading = false;
        },

        // Auth methods
        async handleAuth() {
            this.authLoading = true;
            this.authError = null;

            try {
                if (this.isSignUp) {
                    await auth.signUp(this.authForm.email, this.authForm.password);
                    this.showToast('Account created! Please check your email to verify.', 'success');
                } else {
                    await auth.signIn(this.authForm.email, this.authForm.password);
                }
                this.authForm = { email: '', password: '' };
            } catch (error) {
                this.authError = error.message;
            }

            this.authLoading = false;
        },

        async signOut() {
            try {
                await auth.signOut();
                this.goalSets = [];
                this.currentScreen = 'home';
            } catch (error) {
                this.showToast('Error signing out', 'error');
            }
        },

        // Navigation
        goHome() {
            this.currentScreen = 'home';
            this.currentGoalSet = null;
            this.resetWizard();
        },

        // Goal Sets
        async loadGoalSets() {
            try {
                const goalSets = await db.getGoalSets();
                // Calculate balance for each goal set
                for (const gs of goalSets) {
                    gs.balance = await db.getBalance(gs.id);
                }
                this.goalSets = goalSets;
            } catch (error) {
                console.error('Error loading goal sets:', error);
                this.showToast('Error loading goal sets', 'error');
            }
        },

        startNewGoalSet() {
            this.resetWizard();
            this.currentScreen = 'wizard';
        },

        resetWizard() {
            this.wizardStep = 1;
            this.newGoalSet = { name: '', items: [], rewards: [] };
            this.resetNewItem();
            this.resetNewReward();
        },

        // Wizard methods
        addItemToWizard() {
            if (this.newItem.name.trim() && this.newItem.points > 0) {
                this.newGoalSet.items.push({
                    name: this.newItem.name.trim(),
                    points: parseInt(this.newItem.points),
                    repeatable: this.newItem.repeatable
                });
                this.resetNewItem();
            }
        },

        addRewardToWizard() {
            if (this.newReward.name.trim() && this.newReward.cost > 0) {
                this.newGoalSet.rewards.push({
                    name: this.newReward.name.trim(),
                    cost: parseInt(this.newReward.cost)
                });
                this.resetNewReward();
            }
        },

        resetNewItem() {
            this.newItem = { name: '', points: null, repeatable: false };
        },

        resetNewReward() {
            this.newReward = { name: '', cost: null };
        },

        async createGoalSet() {
            this.saving = true;

            try {
                // Create goal set
                const goalSet = await db.createGoalSet(this.newGoalSet.name, this.user.id);

                // Create items
                if (this.newGoalSet.items.length > 0) {
                    const items = this.newGoalSet.items.map(item => ({
                        goal_set_id: goalSet.id,
                        name: item.name,
                        points: item.points,
                        repeatable: item.repeatable
                    }));
                    await db.createItems(items);
                }

                // Create rewards
                if (this.newGoalSet.rewards.length > 0) {
                    const rewards = this.newGoalSet.rewards.map(reward => ({
                        goal_set_id: goalSet.id,
                        name: reward.name,
                        cost: reward.cost
                    }));
                    await db.createRewards(rewards);
                }

                this.showToast('Goal set created!', 'success');
                await this.loadGoalSets();
                this.goHome();
            } catch (error) {
                console.error('Error creating goal set:', error);
                this.showToast('Error creating goal set', 'error');
            }

            this.saving = false;
        },

        // Goal Set Detail
        async openGoalSet(goalSet) {
            this.currentGoalSet = goalSet;
            this.editName = goalSet.name;
            this.showHistory = false;

            try {
                // Load all data for this goal set
                const [items, rewards, accomplishments, purchases] = await Promise.all([
                    db.getItems(goalSet.id),
                    db.getRewards(goalSet.id),
                    db.getAccomplishments(goalSet.id),
                    db.getPurchases(goalSet.id)
                ]);

                this.currentItems = items;
                this.currentRewards = rewards;
                this.accomplishments = accomplishments;
                this.purchases = purchases;

                // Update balance
                this.currentGoalSet.balance = await db.getBalance(goalSet.id);

                this.currentScreen = 'detail';
            } catch (error) {
                console.error('Error loading goal set:', error);
                this.showToast('Error loading goal set', 'error');
            }
        },

        // Computed: available items (hide completed one-time items)
        get availableItems() {
            const completedItemIds = new Set(
                this.accomplishments
                    .filter(a => a.item_id)
                    .map(a => a.item_id)
            );

            return this.currentItems.filter(item =>
                item.repeatable || !completedItemIds.has(item.id)
            );
        },

        // Computed: combined history
        get combinedHistory() {
            const history = [
                ...this.accomplishments.map(a => ({
                    id: a.id,
                    type: 'accomplishment',
                    name: a.item_name,
                    points: a.points_earned,
                    created_at: a.created_at
                })),
                ...this.purchases.map(p => ({
                    id: p.id,
                    type: 'purchase',
                    name: p.reward_name,
                    points: p.points_spent,
                    created_at: p.created_at
                }))
            ];

            return history.sort((a, b) =>
                new Date(b.created_at) - new Date(a.created_at)
            );
        },

        // Record accomplishment
        async recordAccomplishment(item) {
            try {
                await db.createAccomplishment(
                    this.currentGoalSet.id,
                    item.id,
                    item.name,
                    item.points
                );

                // Refresh data
                this.accomplishments = await db.getAccomplishments(this.currentGoalSet.id);
                this.currentGoalSet.balance = await db.getBalance(this.currentGoalSet.id);

                // Update balance in goalSets array too
                const gsIndex = this.goalSets.findIndex(gs => gs.id === this.currentGoalSet.id);
                if (gsIndex !== -1) {
                    this.goalSets[gsIndex].balance = this.currentGoalSet.balance;
                }

                this.showToast(`+${item.points} points!`, 'success');
            } catch (error) {
                console.error('Error recording accomplishment:', error);
                this.showToast('Error recording accomplishment', 'error');
            }
        },

        // Purchase reward
        async purchaseReward(reward) {
            if ((this.currentGoalSet?.balance || 0) < reward.cost) {
                this.showToast('Not enough points!', 'error');
                return;
            }

            try {
                await db.createPurchase(
                    this.currentGoalSet.id,
                    reward.id,
                    reward.name,
                    reward.cost
                );

                // Refresh data
                this.purchases = await db.getPurchases(this.currentGoalSet.id);
                this.currentGoalSet.balance = await db.getBalance(this.currentGoalSet.id);

                // Update balance in goalSets array too
                const gsIndex = this.goalSets.findIndex(gs => gs.id === this.currentGoalSet.id);
                if (gsIndex !== -1) {
                    this.goalSets[gsIndex].balance = this.currentGoalSet.balance;
                }

                this.showToast(`Purchased ${reward.name}!`, 'success');
            } catch (error) {
                console.error('Error purchasing reward:', error);
                this.showToast('Error purchasing reward', 'error');
            }
        },

        // Edit methods
        async updateGoalSetName() {
            if (this.editName.trim() && this.editName !== this.currentGoalSet.name) {
                try {
                    await db.updateGoalSet(this.currentGoalSet.id, { name: this.editName.trim() });
                    this.currentGoalSet.name = this.editName.trim();

                    // Update in goalSets array
                    const gsIndex = this.goalSets.findIndex(gs => gs.id === this.currentGoalSet.id);
                    if (gsIndex !== -1) {
                        this.goalSets[gsIndex].name = this.editName.trim();
                    }

                    this.showToast('Name updated', 'success');
                } catch (error) {
                    console.error('Error updating name:', error);
                    this.showToast('Error updating name', 'error');
                }
            }
        },

        async addItem() {
            if (this.newItem.name.trim() && this.newItem.points > 0) {
                try {
                    const item = await db.createItem(
                        this.currentGoalSet.id,
                        this.newItem.name.trim(),
                        parseInt(this.newItem.points),
                        this.newItem.repeatable
                    );
                    this.currentItems.push(item);
                    this.resetNewItem();
                    this.showToast('Item added', 'success');
                } catch (error) {
                    console.error('Error adding item:', error);
                    this.showToast('Error adding item', 'error');
                }
            }
        },

        async deleteItem(item) {
            if (confirm(`Delete "${item.name}"?`)) {
                try {
                    await db.deleteItem(item.id);
                    this.currentItems = this.currentItems.filter(i => i.id !== item.id);
                    this.showToast('Item deleted', 'success');
                } catch (error) {
                    console.error('Error deleting item:', error);
                    this.showToast('Error deleting item', 'error');
                }
            }
        },

        async addReward() {
            if (this.newReward.name.trim() && this.newReward.cost > 0) {
                try {
                    const reward = await db.createReward(
                        this.currentGoalSet.id,
                        this.newReward.name.trim(),
                        parseInt(this.newReward.cost)
                    );
                    this.currentRewards.push(reward);
                    this.resetNewReward();
                    this.showToast('Reward added', 'success');
                } catch (error) {
                    console.error('Error adding reward:', error);
                    this.showToast('Error adding reward', 'error');
                }
            }
        },

        async deleteReward(reward) {
            if (confirm(`Delete "${reward.name}"?`)) {
                try {
                    await db.deleteReward(reward.id);
                    this.currentRewards = this.currentRewards.filter(r => r.id !== reward.id);
                    this.showToast('Reward deleted', 'success');
                } catch (error) {
                    console.error('Error deleting reward:', error);
                    this.showToast('Error deleting reward', 'error');
                }
            }
        },

        async deleteGoalSet() {
            if (confirm(`Delete "${this.currentGoalSet.name}"? This cannot be undone.`)) {
                try {
                    await db.deleteGoalSet(this.currentGoalSet.id);
                    this.goalSets = this.goalSets.filter(gs => gs.id !== this.currentGoalSet.id);
                    this.showToast('Goal set deleted', 'success');
                    this.goHome();
                } catch (error) {
                    console.error('Error deleting goal set:', error);
                    this.showToast('Error deleting goal set', 'error');
                }
            }
        },

        // Utilities
        formatDate(dateString) {
            const date = new Date(dateString);
            const now = new Date();
            const diffMs = now - date;
            const diffMins = Math.floor(diffMs / 60000);
            const diffHours = Math.floor(diffMs / 3600000);
            const diffDays = Math.floor(diffMs / 86400000);

            if (diffMins < 1) return 'just now';
            if (diffMins < 60) return `${diffMins}m ago`;
            if (diffHours < 24) return `${diffHours}h ago`;
            if (diffDays < 7) return `${diffDays}d ago`;

            return date.toLocaleDateString();
        },

        showToast(message, type = 'success') {
            this.toast = { show: true, message, type };
            setTimeout(() => {
                this.toast.show = false;
            }, 3000);
        }
    }));
});
