// HabitQuest Core Application JavaScript
// Supports Dual-Backend: Supabase Integration & LocalStorage fallback

// --- STATE MANAGEMENT ---
let state = {
    habits: [],
    tasks: [],
    pomodoroLogs: [],
    timer: {
        mode: 'focus', // 'focus', 'short', 'long'
        duration: 25 * 60, // in seconds
        timeLeft: 25 * 60,
        isRunning: false,
        intervalId: null,
        totalFocusToday: 0
    },
    isSupabaseConnected: false
};

// --- DUAL DATABASE DRIVER ---
let supabaseClient = null;

// LocalStorage Mock Data Fallback Seeds
const MOCK_SEEDS = {
    habits: [
        { id: "h1", title: "Read for 15 minutes", frequency: "daily", streak: 3, last_completed_date: null, created_at: new Date().toISOString() },
        { id: "h2", title: "Drink 3L of water", frequency: "daily", streak: 5, last_completed_date: new Date().toISOString().split('T')[0], created_at: new Date().toISOString() },
        { id: "h3", title: "Exercise/Stretch", frequency: "daily", streak: 2, last_completed_date: null, created_at: new Date().toISOString() }
    ],
    habit_logs: [
        { id: "l1", habit_id: "h2", completed_date: new Date().toISOString().split('T')[0], created_at: new Date().toISOString() }
    ],
    tasks: [
        { id: "t1", title: "Set up Supabase database schema", status: "completed", priority: "high", due_date: new Date().toISOString().split('T')[0], created_at: new Date().toISOString() },
        { id: "t2", title: "Test Pomodoro timer integration", status: "in_progress", priority: "medium", due_date: new Date(Date.now() + 86400000).toISOString().split('T')[0], created_at: new Date().toISOString() },
        { id: "t3", title: "Submit assignment screenshots", status: "todo", priority: "high", due_date: new Date(Date.now() + 172800000).toISOString().split('T')[0], created_at: new Date().toISOString() }
    ],
    pomodoro_logs: [
        { id: "p1", duration_minutes: 25, completed_at: new Date().toISOString() }
    ]
};

// Database interface wrapper
const DB = {
    // Get all habits
    async getHabits() {
        if (state.isSupabaseConnected) {
            const { data, error } = await supabaseClient.from('habits').select('*').order('created_at', { ascending: true });
            if (error) throw error;
            return data;
        } else {
            return getLocalItem('hq_habits', MOCK_SEEDS.habits);
        }
    },

    // Add new habit
    async createHabit(title, frequency) {
        if (state.isSupabaseConnected) {
            const { data, error } = await supabaseClient
                .from('habits')
                .insert([{ title, frequency, streak: 0 }])
                .select();
            if (error) throw error;
            return data[0];
        } else {
            const newHabit = {
                id: 'local_' + Math.random().toString(36).substr(2, 9),
                title,
                frequency,
                streak: 0,
                last_completed_date: null,
                created_at: new Date().toISOString()
            };
            const habits = getLocalItem('hq_habits', MOCK_SEEDS.habits);
            habits.push(newHabit);
            setLocalItem('hq_habits', habits);
            return newHabit;
        }
    },

    // Update habit completion (streak, last completed date)
    async updateHabitStreak(habitId, isCompleted) {
        const todayStr = new Date().toISOString().split('T')[0];
        const habits = await this.getHabits();
        const habit = habits.find(h => h.id === habitId);
        if (!habit) return null;

        let newStreak = habit.streak;
        let lastDate = habit.last_completed_date;

        if (isCompleted) {
            // Calculate streak changes
            const yesterdayStr = new Date(Date.now() - 86400000).toISOString().split('T')[0];
            if (habit.last_completed_date === yesterdayStr) {
                newStreak += 1;
            } else if (habit.last_completed_date !== todayStr) {
                newStreak = 1;
            }
            lastDate = todayStr;
        } else {
            // Uncompleted
            if (newStreak > 0) newStreak -= 1;
            lastDate = null; // Reset or keep previous? Reset is simpler for this logic
        }

        if (state.isSupabaseConnected) {
            const { data, error } = await supabaseClient
                .from('habits')
                .update({ streak: newStreak, last_completed_date: lastDate })
                .eq('id', habitId)
                .select();
            
            if (error) throw error;

            // Handle logging habit_logs
            if (isCompleted) {
                await supabaseClient.from('habit_logs').insert([{ habit_id: habitId, completed_date: todayStr }]);
            } else {
                await supabaseClient.from('habit_logs').delete().eq('habit_id', habitId).eq('completed_date', todayStr);
            }
            return data[0];
        } else {
            habit.streak = newStreak;
            habit.last_completed_date = lastDate;
            setLocalItem('hq_habits', habits);

            // Log completion in local storage logs
            const logs = getLocalItem('hq_habit_logs', MOCK_SEEDS.habit_logs);
            if (isCompleted) {
                logs.push({ id: 'log_' + Math.random().toString(36).substr(2, 9), habit_id: habitId, completed_date: todayStr });
            } else {
                const idx = logs.findIndex(l => l.habit_id === habitId && l.completed_date === todayStr);
                if (idx > -1) logs.splice(idx, 1);
            }
            setLocalItem('hq_habit_logs', logs);
            return habit;
        }
    },

    // Delete habit
    async deleteHabit(habitId) {
        if (state.isSupabaseConnected) {
            const { error } = await supabaseClient.from('habits').delete().eq('id', habitId);
            if (error) throw error;
        } else {
            const habits = getLocalItem('hq_habits', MOCK_SEEDS.habits);
            const index = habits.findIndex(h => h.id === habitId);
            if (index > -1) habits.splice(index, 1);
            setLocalItem('hq_habits', habits);

            // Cascade delete logs locally
            const logs = getLocalItem('hq_habit_logs', MOCK_SEEDS.habit_logs);
            const filteredLogs = logs.filter(l => l.habit_id !== habitId);
            setLocalItem('hq_habit_logs', filteredLogs);
        }
    },

    // Get all Kanban Tasks
    async getTasks() {
        if (state.isSupabaseConnected) {
            const { data, error } = await supabaseClient.from('tasks').select('*').order('created_at', { ascending: true });
            if (error) throw error;
            return data;
        } else {
            return getLocalItem('hq_tasks', MOCK_SEEDS.tasks);
        }
    },

    // Create Kanban task
    async createTask(title, priority, dueDate) {
        if (state.isSupabaseConnected) {
            const { data, error } = await supabaseClient
                .from('tasks')
                .insert([{ title, priority, due_date: dueDate || null, status: 'todo' }])
                .select();
            if (error) throw error;
            return data[0];
        } else {
            const newTask = {
                id: 'task_' + Math.random().toString(36).substr(2, 9),
                title,
                priority,
                due_date: dueDate || null,
                status: 'todo',
                created_at: new Date().toISOString()
            };
            const tasks = getLocalItem('hq_tasks', MOCK_SEEDS.tasks);
            tasks.push(newTask);
            setLocalItem('hq_tasks', tasks);
            return newTask;
        }
    },

    // Move Task Status
    async updateTaskStatus(taskId, newStatus) {
        if (state.isSupabaseConnected) {
            const { data, error } = await supabaseClient
                .from('tasks')
                .update({ status: newStatus })
                .eq('id', taskId)
                .select();
            if (error) throw error;
            return data[0];
        } else {
            const tasks = getLocalItem('hq_tasks', MOCK_SEEDS.tasks);
            const task = tasks.find(t => t.id === taskId);
            if (task) {
                task.status = newStatus;
                setLocalItem('hq_tasks', tasks);
            }
            return task;
        }
    },

    // Delete Kanban task
    async deleteTask(taskId) {
        if (state.isSupabaseConnected) {
            const { error } = await supabaseClient.from('tasks').delete().eq('id', taskId);
            if (error) throw error;
        } else {
            const tasks = getLocalItem('hq_tasks', MOCK_SEEDS.tasks);
            const index = tasks.findIndex(t => t.id === taskId);
            if (index > -1) tasks.splice(index, 1);
            setLocalItem('hq_tasks', tasks);
        }
    },

    // Get Pomodoro Logs
    async getPomodoroLogs() {
        if (state.isSupabaseConnected) {
            const { data, error } = await supabaseClient.from('pomodoro_logs').select('*');
            if (error) throw error;
            return data;
        } else {
            return getLocalItem('hq_pomodoro_logs', MOCK_SEEDS.pomodoro_logs);
        }
    },

    // Log Focus Session
    async logPomodoroSession(minutes) {
        if (state.isSupabaseConnected) {
            const { data, error } = await supabaseClient
                .from('pomodoro_logs')
                .insert([{ duration_minutes: minutes }])
                .select();
            if (error) throw error;
            return data[0];
        } else {
            const newLog = {
                id: 'pom_' + Math.random().toString(36).substr(2, 9),
                duration_minutes: minutes,
                completed_at: new Date().toISOString()
            };
            const logs = getLocalItem('hq_pomodoro_logs', MOCK_SEEDS.pomodoro_logs);
            logs.push(newLog);
            setLocalItem('hq_pomodoro_logs', logs);
            return newLog;
        }
    }
};

// LocalStorage Utility Helpers
function getLocalItem(key, defaultVal) {
    const val = localStorage.getItem(key);
    if (!val) {
        localStorage.setItem(key, JSON.stringify(defaultVal));
        return defaultVal;
    }
    return JSON.parse(val);
}

function setLocalItem(key, val) {
    localStorage.setItem(key, JSON.stringify(val));
}

// --- DATABASE CONNECTION MANAGER ---

async function tryConnectSupabase(url, key, saveToStorage = true) {
    try {
        if (typeof supabase === 'undefined') {
            throw new Error("Supabase library not loaded. Check internet connection.");
        }
        
        // Temporarily instantiate client to test it
        const testClient = supabase.createClient(url, key);
        
        // Run test query: select 1 row from habits
        const { data, error } = await testClient.from('habits').select('*').limit(1);
        
        if (error) throw error;

        // Connection successful! Apply globally
        supabaseClient = testClient;
        state.isSupabaseConnected = true;
        
        if (saveToStorage) {
            localStorage.setItem('hq_supabase_url', url);
            localStorage.setItem('hq_supabase_key', key);
        }
        
        updateConnectionStatusUI('connected');
        return true;
    } catch (err) {
        console.error("Supabase Database Connection Failed: ", err);
        updateConnectionStatusUI('failed', err.message);
        return false;
    }
}

function disconnectSupabase() {
    localStorage.removeItem('hq_supabase_url');
    localStorage.removeItem('hq_supabase_key');
    supabaseClient = null;
    state.isSupabaseConnected = false;
    updateConnectionStatusUI('local');
    syncAndReloadData();
}

function updateConnectionStatusUI(status, errorMsg = '') {
    const badge = document.getElementById('connection-badge');
    const banner = document.getElementById('connection-banner');
    const badgeDot = badge.querySelector('.badge-dot');
    const badgeText = badge.querySelector('.badge-text');
    const disconnectBtn = document.getElementById('disconnect-db-btn');
    const testResult = document.getElementById('db-test-result');

    // Reset classes
    badge.className = 'badge';
    
    if (status === 'connected') {
        badge.classList.add('badge-connected');
        badgeText.textContent = "Supabase Connected";
        banner.classList.add('hidden');
        disconnectBtn.classList.remove('hidden');
        if (testResult) {
            testResult.className = "connection-status-msg success-text";
            testResult.textContent = "✓ Connected Successfully to Supabase!";
        }
    } else if (status === 'failed') {
        badge.classList.add('badge-failed');
        badgeText.textContent = "Supabase Error";
        banner.classList.remove('hidden');
        banner.querySelector('p').innerHTML = `⚠️ Supabase Connection Failed: <strong>${errorMsg}</strong>. Verify credentials in your settings.`;
        if (testResult) {
            testResult.className = "connection-status-msg error-text";
            testResult.textContent = `✗ Connection failed: ${errorMsg}`;
        }
    } else { // Local offline
        badge.classList.add('badge-local');
        badgeText.textContent = "Local Storage Mode";
        banner.classList.remove('hidden');
        banner.querySelector('p').innerHTML = `⚡ You are in Local Offline Mode. <a href="#" id="banner-connect-link-inner">Connect to Supabase</a> to save data securely to your database.`;
        disconnectBtn.classList.add('hidden');
        if (testResult) {
            testResult.className = "";
            testResult.textContent = "";
        }
        
        // Re-bind click handlers in banner
        const bannerLink = document.getElementById('banner-connect-link-inner');
        if (bannerLink) {
            bannerLink.addEventListener('click', (e) => {
                e.preventDefault();
                openModal('settings-modal');
            });
        }
    }
    
    // Refresh lucide icons in badge if needed
    lucide.createIcons();
}

// Initial Database Handshake
async function bootstrapDatabase() {
    const savedUrl = localStorage.getItem('hq_supabase_url');
    const savedKey = localStorage.getItem('hq_supabase_key');
    
    if (savedUrl && savedKey) {
        const success = await tryConnectSupabase(savedUrl, savedKey, false);
        if (!success) {
            // Fallback to local offline mode
            state.isSupabaseConnected = false;
            updateConnectionStatusUI('failed', "Failed to connect to saved credentials.");
        }
    } else {
        updateConnectionStatusUI('local');
    }
    
    await syncAndReloadData();
}

// --- DATA SYNC & DISPLAY REFRESH ---

async function syncAndReloadData() {
    try {
        state.habits = await DB.getHabits();
        state.tasks = await DB.getTasks();
        const logs = await DB.getPomodoroLogs();
        
        // Calculate focus minutes today
        const todayStr = new Date().toISOString().split('T')[0];
        state.pomodoroLogs = logs;
        state.timer.totalFocusToday = logs
            .filter(log => log.completed_at.startsWith(todayStr))
            .reduce((sum, log) => sum + log.duration_minutes, 0);

        renderHabits();
        renderTasks();
        renderDashboardStats();
    } catch (e) {
        console.error("Error loading application data: ", e);
        // If query fails on Supabase (e.g. database schema is missing), display local error banner
        if (state.isSupabaseConnected) {
            updateConnectionStatusUI('failed', "Database error. Did you run the SQL schema file in Supabase SQL editor?");
        }
    }
}

// --- DASHBOARD UI RENDERING ---

function renderDashboardStats() {
    // 1. Habit Stats
    const totalHabits = state.habits.length;
    const todayStr = new Date().toISOString().split('T')[0];
    const completedToday = state.habits.filter(h => h.last_completed_date === todayStr).length;
    
    const habitProgressPercent = totalHabits > 0 ? Math.round((completedToday / totalHabits) * 100) : 0;
    
    document.getElementById('habit-completion-stat').textContent = `${completedToday}/${totalHabits}`;
    document.getElementById('habit-progress-bar').style.width = `${habitProgressPercent}%`;
    
    // 2. Pomodoro Stats
    const todaySessions = state.pomodoroLogs.filter(log => log.completed_at.startsWith(todayStr));
    document.getElementById('focus-time-stat').textContent = `${state.timer.totalFocusToday}m`;
    document.getElementById('focus-sessions-count').textContent = `${todaySessions.length} session${todaySessions.length === 1 ? '' : 's'} logged today`;

    // 3. Kanban Stats
    const totalTasks = state.tasks.length;
    const completedTasks = state.tasks.filter(t => t.status === 'completed').length;
    
    const taskCompletionPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
    document.getElementById('task-completion-stat').textContent = `${taskCompletionPercent}%`;
    document.getElementById('task-ratio-text').textContent = `${completedTasks} of ${totalTasks} tasks done`;
}

function renderHabits() {
    const listEl = document.getElementById('habit-list');
    listEl.innerHTML = '';
    
    if (state.habits.length === 0) {
        listEl.innerHTML = `
            <div class="empty-state">
                <i data-lucide="award"></i>
                <p>No habits tracked yet. Create one to begin your journey!</p>
            </div>
        `;
        lucide.createIcons();
        return;
    }

    const todayStr = new Date().toISOString().split('T')[0];

    state.habits.forEach(habit => {
        const isCompleted = habit.last_completed_date === todayStr;
        const li = document.createElement('li');
        li.className = `habit-item ${isCompleted ? 'completed' : ''}`;
        li.dataset.id = habit.id;

        li.innerHTML = `
            <div class="habit-item-info">
                <label class="habit-checkbox">
                    <input type="checkbox" ${isCompleted ? 'checked' : ''} onchange="toggleHabit('${habit.id}', this.checked)">
                    <span class="checkmark"></span>
                </label>
                <span class="habit-title-text">${escapeHTML(habit.title)}</span>
            </div>
            <div class="habit-actions">
                <div class="habit-streak-badge">
                    <i data-lucide="flame"></i>
                    <span>${habit.streak || 0}d</span>
                </div>
                <button class="delete-habit-btn" onclick="deleteHabit('${habit.id}')" aria-label="Delete habit">
                    <i data-lucide="trash-2"></i>
                </button>
            </div>
        `;
        listEl.appendChild(li);
    });
    
    lucide.createIcons();
}

function renderTasks() {
    const cols = {
        todo: document.getElementById('cards-todo'),
        in_progress: document.getElementById('cards-in_progress'),
        completed: document.getElementById('cards-completed')
    };

    const counts = {
        todo: document.getElementById('count-todo'),
        in_progress: document.getElementById('count-in_progress'),
        completed: document.getElementById('count-completed')
    };

    // Clear lists
    Object.values(cols).forEach(el => el.innerHTML = '');
    
    // Sort tasks into columns
    const columnsData = { todo: 0, in_progress: 0, completed: 0 };
    
    state.tasks.forEach(task => {
        const colEl = cols[task.status];
        if (!colEl) return;
        
        columnsData[task.status]++;
        
        const card = document.createElement('div');
        card.className = 'task-card';
        card.draggable = true;
        card.dataset.id = task.id;
        
        // Add Drag Event Listeners
        card.addEventListener('dragstart', handleDragStart);
        card.addEventListener('dragend', handleDragEnd);

        // Format date
        let dateHTML = '';
        if (task.due_date) {
            const dateObj = new Date(task.due_date);
            const formattedDate = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            dateHTML = `
                <div class="task-due-date">
                    <i data-lucide="calendar"></i>
                    <span>${formattedDate}</span>
                </div>
            `;
        }

        // Action controls for shifting tasks manually (mobile friendly)
        let manualNavHTML = '<div class="task-navigation">';
        if (task.status !== 'todo') {
            manualNavHTML += `<button class="task-nav-btn" onclick="moveTask('${task.id}', 'prev')" title="Move Left"><i data-lucide="arrow-left"></i></button>`;
        }
        if (task.status !== 'completed') {
            manualNavHTML += `<button class="task-nav-btn" onclick="moveTask('${task.id}', 'next')" title="Move Right"><i data-lucide="arrow-right"></i></button>`;
        }
        manualNavHTML += '</div>';

        card.innerHTML = `
            <div class="task-card-header">
                <span class="task-card-title">${escapeHTML(task.title)}</span>
                <button class="delete-task-btn" onclick="deleteTask('${task.id}')" aria-label="Delete task">
                    <i data-lucide="trash-2"></i>
                </button>
            </div>
            <div class="task-card-footer">
                <div class="task-tags">
                    <span class="tag-priority priority-${task.priority}">${task.priority}</span>
                </div>
                ${dateHTML}
            </div>
            ${manualNavHTML}
        `;
        
        colEl.appendChild(card);
    });

    // Update Counts
    Object.keys(counts).forEach(status => {
        counts[status].textContent = columnsData[status];
        
        // Empty placeholder
        if (columnsData[status] === 0) {
            cols[status].innerHTML = `
                <div class="empty-state" style="padding: 1.5rem 0.5rem; font-size: 0.8rem;">
                    <p>No tasks here</p>
                </div>
            `;
        }
    });

    lucide.createIcons();
}

// --- USER ACTIONS ---

// Toggling Habits
window.toggleHabit = async function(habitId, isChecked) {
    try {
        const updated = await DB.updateHabitStreak(habitId, isChecked);
        if (updated) {
            await syncAndReloadData();
        }
    } catch (e) {
        console.error(e);
        alert("Failed to toggle habit completion.");
    }
};

// Deleting Habits
window.deleteHabit = async function(habitId) {
    if (!confirm("Are you sure you want to delete this habit?")) return;
    try {
        await DB.deleteHabit(habitId);
        await syncAndReloadData();
    } catch (e) {
        console.error(e);
        alert("Failed to delete habit.");
    }
};

// Manual Task Shifting
window.moveTask = async function(taskId, direction) {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;
    
    const statuses = ['todo', 'in_progress', 'completed'];
    let idx = statuses.indexOf(task.status);
    
    if (direction === 'next' && idx < 2) idx++;
    else if (direction === 'prev' && idx > 0) idx--;
    
    try {
        await DB.updateTaskStatus(taskId, statuses[idx]);
        await syncAndReloadData();
    } catch (e) {
        console.error(e);
    }
};

// Deleting Task
window.deleteTask = async function(taskId) {
    if (!confirm("Delete this task?")) return;
    try {
        await DB.deleteTask(taskId);
        await syncAndReloadData();
    } catch (e) {
        console.error(e);
    }
};

// Modal Operations
function openModal(id) {
    document.getElementById(id).classList.remove('hidden');
}

function closeModal(id) {
    document.getElementById(id).classList.add('hidden');
}

// --- POMODORO TIMER CORE ---

const timerCircle = document.getElementById('timer-progress');
const timerDigits = document.getElementById('timer-countdown');
const timerStateText = document.getElementById('timer-status-text');
const timerCard = document.getElementById('pomodoro-section');

// Circumference of radius 45 is 2 * PI * 45 = 282.74
const CIRCUMFERENCE = 282.743;

function setProgress(percent) {
    const offset = CIRCUMFERENCE - (percent / 100) * CIRCUMFERENCE;
    timerCircle.style.strokeDashoffset = offset;
}

function selectTimerMode(mode) {
    state.timer.mode = mode;
    state.timer.isRunning = false;
    
    if (state.timer.intervalId) {
        clearInterval(state.timer.intervalId);
    }
    
    // Manage modes
    document.querySelectorAll('.timer-mode-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.mode === mode) btn.classList.add('active');
    });

    // Reset styles
    timerCard.className = 'panel pomodoro-panel';
    
    if (mode === 'focus') {
        state.timer.duration = 25 * 60;
        timerStateText.textContent = "Stay Focused";
        timerCard.classList.add('timer-mode-focus');
    } else if (mode === 'short') {
        state.timer.duration = 5 * 60;
        timerStateText.textContent = "Take a Short Break";
        timerCard.classList.add('timer-mode-break');
    } else if (mode === 'long') {
        state.timer.duration = 15 * 60;
        timerStateText.textContent = "Take a Long Break";
        timerCard.classList.add('timer-mode-break');
    }

    state.timer.timeLeft = state.timer.duration;
    updateTimerDisplay();
    
    document.getElementById('timer-play-btn').classList.remove('hidden');
    document.getElementById('timer-pause-btn').classList.add('hidden');
}

function updateTimerDisplay() {
    const mins = Math.floor(state.timer.timeLeft / 60);
    const secs = state.timer.timeLeft % 60;
    timerDigits.textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    
    const pct = (state.timer.timeLeft / state.timer.duration) * 100;
    setProgress(pct);
}

function startTimer() {
    if (state.timer.isRunning) return;
    
    state.timer.isRunning = true;
    document.getElementById('timer-play-btn').classList.add('hidden');
    document.getElementById('timer-pause-btn').classList.remove('hidden');
    
    state.timer.intervalId = setInterval(async () => {
        state.timer.timeLeft--;
        updateTimerDisplay();
        
        if (state.timer.timeLeft <= 0) {
            clearInterval(state.timer.intervalId);
            state.timer.isRunning = false;
            playChime();
            
            // Log focus session completed
            if (state.timer.mode === 'focus') {
                const focusMins = Math.round(state.timer.duration / 60);
                try {
                    await DB.logPomodoroSession(focusMins);
                    await syncAndReloadData();
                } catch (e) {
                    console.error("Failed to log pomodoro", e);
                }
                alert("✨ Great work! Your focus session is logged.");
                selectTimerMode('short'); // Switch to break
            } else {
                alert("⏰ Break is over! Let's get back to work.");
                selectTimerMode('focus'); // Switch back to focus
            }
        }
    }, 1000);
}

function pauseTimer() {
    if (!state.timer.isRunning) return;
    
    state.timer.isRunning = false;
    clearInterval(state.timer.intervalId);
    
    document.getElementById('timer-play-btn').classList.remove('hidden');
    document.getElementById('timer-pause-btn').classList.add('hidden');
}

function resetTimer() {
    selectTimerMode(state.timer.mode);
}

// Synthesise retro chime sound using Web Audio API
function playChime() {
    if (!document.getElementById('sound-toggle').checked) return;
    
    try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        
        // 1st note (E5)
        const osc1 = audioCtx.createOscillator();
        const gain1 = audioCtx.createGain();
        osc1.connect(gain1);
        gain1.connect(audioCtx.destination);
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(659.25, audioCtx.currentTime); 
        gain1.gain.setValueAtTime(0.2, audioCtx.currentTime);
        gain1.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.35);
        osc1.start(audioCtx.currentTime);
        osc1.stop(audioCtx.currentTime + 0.4);

        // 2nd note (G5)
        const osc2 = audioCtx.createOscillator();
        const gain2 = audioCtx.createGain();
        osc2.connect(gain2);
        gain2.connect(audioCtx.destination);
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(783.99, audioCtx.currentTime + 0.15); 
        gain2.gain.setValueAtTime(0, audioCtx.currentTime);
        gain2.gain.setValueAtTime(0.2, audioCtx.currentTime + 0.15);
        gain2.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);
        osc2.start(audioCtx.currentTime + 0.15);
        osc2.stop(audioCtx.currentTime + 0.55);

        // 3rd note (C6)
        const osc3 = audioCtx.createOscillator();
        const gain3 = audioCtx.createGain();
        osc3.connect(gain3);
        gain3.connect(audioCtx.destination);
        osc3.type = 'sine';
        osc3.frequency.setValueAtTime(1046.50, audioCtx.currentTime + 0.3); 
        gain3.gain.setValueAtTime(0, audioCtx.currentTime);
        gain3.gain.setValueAtTime(0.3, audioCtx.currentTime + 0.3);
        gain3.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.8);
        osc3.start(audioCtx.currentTime + 0.3);
        osc3.stop(audioCtx.currentTime + 0.85);

    } catch (e) {
        console.warn("Audio Context blocked or unsupported: ", e);
    }
}

// --- DRAG AND DROP HANDLERS ---

let draggedCard = null;

function handleDragStart(e) {
    draggedCard = this;
    this.style.opacity = '0.5';
    e.dataTransfer.setData('text/plain', this.dataset.id);
}

function handleDragEnd() {
    this.style.opacity = '1';
    draggedCard = null;
}

// Kanban drag over listener
document.querySelectorAll('.column-cards').forEach(container => {
    container.addEventListener('dragover', function(e) {
        e.preventDefault();
        this.classList.add('drag-over');
    });
    
    container.addEventListener('dragleave', function() {
        this.classList.remove('drag-over');
    });

    container.addEventListener('drop', async function(e) {
        e.preventDefault();
        this.classList.remove('drag-over');
        
        const taskId = e.dataTransfer.getData('text/plain');
        const column = this.closest('.kanban-column');
        const newStatus = column.dataset.status;

        if (taskId) {
            try {
                await DB.updateTaskStatus(taskId, newStatus);
                await syncAndReloadData();
            } catch (err) {
                console.error("Error dragging task status: ", err);
            }
        }
    });
});

// --- INITIAL EVENT BINDINGS ---

document.addEventListener('DOMContentLoaded', () => {
    // 1. Initialize Dashboard & Database Setup
    bootstrapDatabase();

    // Initialize stroke dasharray parameters
    timerCircle.style.strokeDasharray = CIRCUMFERENCE;
    selectTimerMode('focus');

    // 2. Tab Navigation
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', function(e) {
            document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
            this.classList.add('active');
            
            // Clean scrolling behavior to sections on mobile
            const targetSection = this.getAttribute('href');
            if (targetSection && targetSection !== '#') {
                const el = document.querySelector(targetSection);
                if (el) {
                    el.scrollIntoView({ behavior: 'smooth' });
                }
            }
        });
    });

    // 3. Modal Triggers
    // Add Habit modal
    document.getElementById('add-habit-btn').addEventListener('click', () => openModal('add-habit-modal'));
    // Add Task modal
    document.getElementById('add-task-btn').addEventListener('click', () => openModal('add-task-modal'));
    // Settings modal
    document.getElementById('open-settings-btn').addEventListener('click', () => openModal('settings-modal'));
    
    // Close Modals buttons
    document.querySelectorAll('.close-modal-btn, .btn-secondary').forEach(btn => {
        btn.addEventListener('click', function() {
            const modalId = this.dataset.modal || this.closest('.modal-overlay').id;
            closeModal(modalId);
        });
    });

    // 4. Form Submissions
    // Create Habit Form
    document.getElementById('add-habit-form').addEventListener('submit', async function(e) {
        e.preventDefault();
        const title = document.getElementById('habit-title').value.trim();
        const freq = document.getElementById('habit-frequency').value;
        
        if (title) {
            try {
                await DB.createHabit(title, freq);
                closeModal('add-habit-modal');
                this.reset();
                await syncAndReloadData();
            } catch (err) {
                console.error(err);
                alert("Failed to create habit.");
            }
        }
    });

    // Create Kanban Task Form
    document.getElementById('add-task-form').addEventListener('submit', async function(e) {
        e.preventDefault();
        const title = document.getElementById('task-title').value.trim();
        const priority = document.getElementById('task-priority').value;
        const dueDate = document.getElementById('task-due-date').value;
        
        if (title) {
            try {
                await DB.createTask(title, priority, dueDate);
                closeModal('add-task-modal');
                this.reset();
                await syncAndReloadData();
            } catch (err) {
                console.error(err);
                alert("Failed to create task.");
            }
        }
    });

    // Supabase Connect Form
    document.getElementById('settings-form').addEventListener('submit', async function(e) {
        e.preventDefault();
        const url = document.getElementById('supabase-url').value.trim();
        const key = document.getElementById('supabase-key').value.trim();
        
        const testResult = document.getElementById('db-test-result');
        testResult.className = "connection-status-msg info-text";
        testResult.textContent = "Testing database connection...";
        
        const success = await tryConnectSupabase(url, key, true);
        if (success) {
            await syncAndReloadData();
            setTimeout(() => {
                closeModal('settings-modal');
            }, 1000);
        }
    });

    // Connection Test button in Settings Form
    document.getElementById('test-db-btn').addEventListener('click', async () => {
        const url = document.getElementById('supabase-url').value.trim();
        const key = document.getElementById('supabase-key').value.trim();
        
        if (!url || !key) {
            alert("Please provide both Supabase URL and Anon Key to test connection.");
            return;
        }

        const testResult = document.getElementById('db-test-result');
        testResult.className = "connection-status-msg info-text";
        testResult.textContent = "Testing database connection...";
        
        await tryConnectSupabase(url, key, false);
    });

    // Disconnect Supabase button
    document.getElementById('disconnect-db-btn').addEventListener('click', () => {
        if (confirm("Disconnect database? This will clear local database credentials and switch back to Local Mode.")) {
            disconnectSupabase();
            closeModal('settings-modal');
        }
    });

    // Bind Timer Click events
    document.getElementById('timer-play-btn').addEventListener('click', startTimer);
    document.getElementById('timer-pause-btn').addEventListener('click', pauseTimer);
    document.getElementById('timer-reset-btn').addEventListener('click', resetTimer);

    // Bind Timer Mode change events
    document.querySelectorAll('.timer-mode-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            selectTimerMode(this.dataset.mode);
        });
    });

    // Seed credentials inputs in settings modal from storage if exists
    const url = localStorage.getItem('hq_supabase_url');
    const key = localStorage.getItem('hq_supabase_key');
    if (url) document.getElementById('supabase-url').value = url;
    if (key) document.getElementById('supabase-key').value = key;
});

// Helper to escape HTML tags for rendering
function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}
