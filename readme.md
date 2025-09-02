# Church Attendance Tracker

A simple, efficient attendance tracking app for church classes with role-based authentication.

## Quick Setup

1. **Install dependencies:**
   ```bash
   npm install
   cd functions && npm install && cd ..
   ```

2. **Set up environment variables:**
   ```bash
   # Copy the example environment file
   cp .env.example .env
   
   # Edit .env with your Firebase project credentials
   # Get these from Firebase Console > Project Settings > General > Your apps
   ```
   
   Update `.env` with your Firebase project configuration:
   ```
   VITE_FIREBASE_API_KEY=your-api-key
   VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your-project-id
   VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
   VITE_FIREBASE_APP_ID=your-app-id
   ```

3. **Configure Firebase:**
   - Deploy firestore rules: `firebase deploy --only firestore:rules`
   - Deploy functions: `firebase deploy --only functions` (requires Blaze plan)

4. **Run development server:**
   ```bash
   npm run dev
   ```

5. **Initialize demo data:**
   - Sign up with any email/password
   - Select "Admin" role
   - Click "Setup Demo Data" to create sample classes and accounts

## Authentication Flow

1. **Sign In/Up**: Email + password authentication
2. **Role Selection**: Choose Teacher or Admin on first login
3. **Role-based Access**: Different interfaces based on selected role

### Demo Accounts (created by setup):
- **Admin**: admin@demo.com / password
- **Teacher**: teacher@demo.com / password

## Features

### For Teachers
- **Class Selection**: See only assigned classes
- **This Week** view: Simple checklist to mark who's present
- Auto-saves as you toggle attendance
- "Mark All Present" bulk action
- Shows real-time count: "12/15 present"

### For Admins  
- **Full Access**: Can view all classes and use teacher interface
- **Weekly Dashboard**: See all classes with attendance rates
- **CSV Export**: One-click download for Excel
- **Demo Setup**: Initialize sample data and accounts
- **Session Management**: Lock sessions to prevent late edits

## Data Flow

1. **Sign In** → Role selection → Profile stored in Firestore
2. **Teachers** mark attendance → writes to `attendance/{userId}` subcollection
3. **Cloud Function** auto-updates `presentCount` on the session doc
4. **Admin** sees instant totals without heavy queries
5. **Export** generates CSV with all student rows

## Architecture

- **Frontend**: React + Vite (simple JSX, no TypeScript)
- **Backend**: Firebase (Firestore + Functions + Auth)
- **Data**: Present-only storage (absences are implied)
- **Security**: Role-based rules (teachers can mark, admins can manage)
- **Users**: Profiles stored in `users/{uid}` with role information

## Week Handling

Uses Asia/Seoul timezone with ISO week format (`2025-W33`). Weeks run Monday-Sunday.

## User Roles

- **Teacher**: Can mark attendance for assigned classes only
- **Admin**: Full access to all features plus management capabilities

## Security

### Environment Variables
- Firebase configuration is stored in `.env` file (not committed to git)
- Copy `.env.example` to `.env` and add your project credentials
- Never commit sensitive keys to version control

### Firebase Security
- Role-based Firestore security rules
- Authentication required for all operations
- Teachers can only access their assigned classes
- Admins have full management access

### Best Practices
- Keep your `.env` file secure and never share it
- Use Firebase project settings to restrict domains
- Regularly review user permissions and roles

## Vercel Deployment (Secure)

1. Environment variables (Vercel → Project → Settings → Environment Variables)
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
   - (Recommended) `VITE_APPCHECK_SITE_KEY` (reCAPTCHA v3 site key)

2. Firestore rules (deploy before going live)
   - `firebase deploy --only firestore:rules`
   - Rules enforce admin-only writes to classes, teachers limited to assigned classes, attendance create/delete only.

3. App Check (recommended)
   - Enable App Check in Firebase Console for Firestore + Cloud Functions.
   - Add your Vercel domains to the site key and set `VITE_APPCHECK_SITE_KEY` on Vercel.

4. Auth hardening
   - Firebase Auth → Authorized Domains: add Vercel preview + prod domains.
   - Consider MFA for admin accounts. Disable unused providers.

5. Build settings (Vercel)
   - Framework Preset: Vite
   - Install: `npm ci`
   - Build: `npm run build`
   - Output: `dist`

6. Security headers & SPA routing
   - `vercel.json` is included to set security headers (HSTS, CSP, etc.) and SPA fallback to `index.html`.

7. Production logs & demo code
   - PII logs are suppressed in production builds.
   - Demo credentials and CSV export have been removed.

Quick checklist: env vars → rules deploy → App Check → authorized domains → Vercel build → verify teacher/admin access in preview.
