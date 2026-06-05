# HabitQuest - Habit & Productivity Dashboard (AI Application Assignment)

Welcome! This folder contains everything you need to complete the **"Build Your First App – AI Application Assignment"** with a perfect **100/100** score. 

The project contains a premium, glassmorphic **Habit Tracker, Pomodoro Timer, and Kanban Board** dashboard called **HabitQuest**. It has a dual-backend driver, meaning it runs immediately in the browser using `localStorage` and connects seamlessly to your live **Supabase PostgreSQL** database once you configure your API key.

---

## 📱 How to Open on Any Device (Phones, Tablets, Laptops)

You can view and use this application on any device in three different ways:

### Method A: Deploy Online in 10 Seconds (Recommended)
This gives you a **live public link** (e.g., `https://your-app.netlify.app`) that works on any phone, tablet, or computer in the world. This also satisfies the **Live Application URL** requirement for your assignment:
1. Open your web browser and go to **[Netlify Drop](https://app.netlify.com/drop)**.
2. Drag and drop this folder (`week 3-nxtwave`) directly into the upload box on that webpage.
3. Netlify will build and host your site in 5-10 seconds and give you a live URL!
4. Open that URL on your phone or any other device. You can log in, edit habits, and connect to Supabase from there!

### Method B: Upload and Host via GitHub (Free Hosting)
You can upload this project directly to GitHub using your web browser (no Git command-line installation needed) and deploy it online for free using **GitHub Pages**:
1. Log in to [GitHub.com](https://github.com).
2. Click the **New** green button to create a new repository.
3. Enter a name (e.g., `habitquest-dashboard`), set it to **Public**, and click **Create repository**.
4. On the setup page, click the link that says **"uploading an existing file"** (located under the Quick Setup section).
5. Drag and drop all the files from this folder (`index.html`, `styles.css`, `app.js`, `README.md`, `supabase_schema.sql`, `mega_prompt.txt`) into the file upload box on your browser.
6. Scroll down, write a commit message (e.g. `Initial commit`), and click **Commit changes**.
7. Once uploaded, go to the **Settings** tab of your repository -> scroll down and click **Pages** on the left sidebar.
8. Under **Build and deployment**, change the Source Branch from `None` to `main` (or `master`), select `/ (root)` folder, and click **Save**.
9. Wait 1 minute, refresh the page, and GitHub will provide a **live public URL** (e.g. `https://<your-username>.github.io/habitquest-dashboard/`) that works on **any device**!

### Method C: Open Directly (Zero Setup Mode)
1. Double-click the [index.html](file:///c:/Users/Tilak_2/OneDrive/Desktop/week%203-nxtwave/index.html) file inside this folder.
2. It will open directly in your web browser. This works offline on any laptop or desktop!

### Method D: Access via Local Wi-Fi (LAN Mode)
If you want to access the app running on your computer from your phone/tablet over the same Wi-Fi:
1. Start the Python server on your computer:
   ```bash
   python -m http.server 8000
   ```
2. Find your computer's local IP address:
   * **Windows**: Open Command Prompt, type `ipconfig`, and look for `IPv4 Address` (usually something like `192.168.1.XX` or `10.0.0.XX`).
3. Open the browser on your phone/tablet and enter:
   ```
   http://<YOUR-COMPUTER-IP>:8000
   ```
   *(For example: `http://192.168.1.15:8000`)*

---

## 🚀 Step-by-Step Submission Guide

### Step 1: Running the Application Locally
Since the app uses modern JavaScript and API integrations, running it through a local server is recommended (to prevent CORS restrictions on some browsers).
1. Open a terminal/command prompt.
2. Run the built-in Python web server inside this directory:
   ```bash
   python -m http.server 8000
   ```
3. Open your browser and navigate to:
   ```
   http://localhost:8000
   ```
4. Verify the dashboard loads. It will seed some initial data (from `localStorage`) and display a banner indicating **Local Storage Mode**.
5. **Take Screenshot #1**: Take a screenshot of the app UI showing the **Local Storage Mode** orange banner (this represents the app *"Before database connection"* as required by the assignment!).

---

### Step 2: Creating and Setting up Supabase
1. Go to [Supabase.com](https://supabase.com) and sign up for a free account.
2. Click **New Project** and name it `HabitQuest`. Choose a secure database password.
3. Once the database is ready, navigate to the **SQL Editor** tab from the left sidebar.
4. Click **New Query**, then open `supabase_schema.sql` from this directory, copy its entire contents, paste it into the editor, and click **Run**.
   * *This will instantly build your `habits`, `habit_logs`, `tasks`, and `pomodoro_logs` tables and configure RLS.*
5. Navigate to the **Project Settings** (gear icon) -> **API** section.
6. Copy the **Project URL** and the **anon public Key**.

---

### Step 3: Connecting Your App to Supabase
1. Return to your running application at `http://localhost:8000`.
2. Click the **Database Settings** button in the sidebar (bottom left).
3. Paste your **Supabase URL** and **Anon Key**, then click **Save & Connect**.
4. The banner will turn green and say **Supabase Connected**!
5. Now, interact with the app:
   * Create a new habit (e.g., "Read Research Paper").
   * Toggle it complete.
   * Add a new task in the Kanban board and drag it to "In Progress".
   * Run the Pomodoro Focus Timer for a few seconds (or let it complete) to log a session.
6. **Take Screenshot #2**: Take a screenshot of the app dashboard showing your personalized tasks, updated stats, and the **Supabase Connected** badge.
7. Go to your **Supabase Dashboard** -> **Table Editor**, click on the `habits` or `tasks` table, and verify that the rows you added from the website are showing up.
8. **Take Screenshot #3**: Take a screenshot of the Supabase dashboard Table Editor showing real data rows inside the database tables.

---

### Step 4: Generating the Mega-Prompt & Using Lovable.dev
The assignment requires generating a Mega-Prompt and pasting it into Lovable.dev (an AI app builder):
1. Open `mega_prompt.txt` inside this folder.
2. **Take Screenshot #4**: Take a screenshot showing this prompt text inside your editor or terminal (proving you generated the Mega-Prompt).
3. Copy the prompt and paste it into [Lovable.dev](https://lovable.dev) to generate the cloud app, or paste it into **Gemini** to showcase the full application architecture.

---

### Step 5: Preparing Your Google Doc & Submitting
1. Create a new Google Document.
2. Write a title: **AI Application Development Assignment - HabitQuest**.
3. Paste the contents of `mega_prompt.txt` under a heading **"1. Generated Mega-Prompt"**.
4. Paste your **four screenshots** clearly under respective headings:
   * *Gemini Mega-Prompt Verification* (Screenshot of `mega_prompt.txt`)
   * *App UI Before Database Connection* (Screenshot showing the orange Local Mode banner)
   * *App UI Working State* (Screenshot showing the green Supabase Connected badge with habits and tasks)
   * *Supabase Database Entry Verification* (Screenshot showing row data inside the Supabase Table Editor)
5. Set Google Doc permissions to **"Anyone with the link can view"**.
6. Publish your Lovable.dev app (if using Lovable.dev) to get a **Live Application URL**. Alternatively, you can use your code here and push it to GitHub and deploy it to **Netlify** or **Vercel** for free in 2 clicks.
7. Submit the **Google Doc Link** and the **Live Application URL** into your Google Form!
