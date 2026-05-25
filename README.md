# ⚡ FocusFlow

FocusFlow is a powerful Chrome Extension designed to boost productivity through automated session management. It combines a Pomodoro timer, hydration reminders, and dynamic web automations (like website blocking and automatic tab launching) into a sleek, glassmorphism UI.

## ✨ Features

- **Pomodoro Timer**: Easily configure custom focus sessions and break durations.
- **Hydration Reminders**: Set custom intervals to receive hydration notifications directly on your active web pages.
- **Automations Engine**: Automatically open specific URLs (like Spotify or your Notion workspace) when a focus session starts, and close distracting tabs when a break begins.
- **Web-Overlay UI**: Get non-intrusive modal overlays directly on top of your current tabs when your timer or hydration interval completes, without having to switch back to the dashboard!
- **Cross-Device Syncing**: Secure, cloud-based syncing via Supabase (Row Level Security ensures your data stays completely private).

---

## 🚀 Getting Started (For Developers)

### 1. Prerequisites
Ensure you have [Node.js](https://nodejs.org/) installed on your machine.

### 2. Installation
Clone the project and install the dependencies using npm:
```bash
npm install
```

### 3. Setup Supabase
FocusFlow requires a Supabase instance to store user data and automations.
1. Create a new project on [Supabase](https://supabase.com).
2. Create two tables: `tasks` and `automations`.
3. Enable **Row Level Security (RLS)** and apply policies to both tables:
```sql
-- Allow users to manage their own tasks
CREATE POLICY "Users can manage their own tasks" ON tasks 
FOR ALL USING (auth.uid() = user_id);

-- Allow users to manage their own automations
CREATE POLICY "Users can manage their own automations" ON automations 
FOR ALL USING (auth.uid() = user_id);

-- Allow users to manage their own focus sessions
CREATE POLICY "Users can manage their own focus sessions" ON focus_sessions 
FOR ALL USING (auth.uid() = user_id);
```
4. Create a `.env` file in the root of the project with your credentials:
```env
VITE_SUPABASE_URL=your-supabase-url
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

### 4. Build the Extension
To package the extension, run:
```bash
npm run build
```
This will generate a `dist` folder in the root of your project.

---

## 🧩 Installing the Extension in Chrome / Brave

1. Open your browser and navigate to `chrome://extensions` (or `brave://extensions`).
2. Toggle on **Developer mode** in the top-right corner.
3. Click the **Load unpacked** button in the top-left corner.
4. Select the `dist` folder generated from the build step.
5. The extension is now installed! Open a **New Tab** or click the extension icon to view the Dashboard and login.

---

## 🛠 Tech Stack

- **Framework**: React 18, Vite
- **Styling**: Tailwind CSS
- **Database / Auth**: Supabase
- **Icons**: Lucide React
- **Build Plugin**: crxjs/vite-plugin (Manifest V3)
