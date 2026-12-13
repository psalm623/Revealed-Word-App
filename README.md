# Revealed Word — Church App

The mobile app for Revealed Word of God Global Ministry. It runs on iOS and Android and is built with React Native (Expo) and Supabase.

## Features
**Members:**
- **Home:** greeting, today's devotional, latest sermon, recent announcements, shortcuts
- **Daily Devotional:** scripture, message, prayer and confession. Members can mark one as read (the app counts reads) and share it.
- **Sunday Bible Study:** weekly outline with memory verse, Bible reading, introduction, numbered points with scriptures, discussion questions and conclusion
- **Sermons:** audio player (keeps playing in the background or with the phone on silent, skip ±15s/30s) and video player, with search and audio/video filters
- **Attendance:** check in to an open service, optionally with a code announced in church. Shows your monthly and all-time totals and your history.
- **Prayer Requests:** private to the member and church leadership, with an option to stay anonymous and a status (open, prayed, answered)
- **Announcements & Events**
- **Profile:** edit your details and sign out

**Admins** (More → Admin Dashboard):
- Write, edit, delete and **schedule** devotionals. A devotional with a future date stays hidden until that day.
- Build Sunday study outlines (add as many points and questions as you need)
- Upload sermon audio or video files (sent straight from the file to storage), or paste a direct media link
- Post announcements
- Open or close check-in for a service, set a check-in code, see who attended, and export the list
- Manage prayer requests

## Setup
1. **Create a Supabase project** at supabase.com.
2. In **SQL Editor**, paste and run `supabase/schema.sql`. This creates the tables, the security rules (RLS) and the `sermons` storage bucket.
3. Copy `.env.example` to `.env` and fill in your project URL and anon key.
4. Under **Storage → sermons**, raise the file size limit so videos fit. Supabase's free plan allows up to 50 MB per file; paid plans allow more.
5. Run the app:
   ```bash
   npm install
   npx expo start        # scan the QR code with Expo Go, or press i / a
   ```
6. Sign up in the app, then make yourself an admin by running this in the SQL Editor:
   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'you@example.com');
   ```

## Push notifications
Members get a notification when a sermon is uploaded and when the day's devotional is published. A devotional scheduled for a future date is announced at 6:00 am Lagos time on that day. Tapping a notification opens that devotional or sermon.

Setup:
1. Run `supabase/push.sql` in the Supabase SQL Editor. It turns on `pg_net` and `pg_cron`, creates the `push_tokens` table, and adds the triggers and the daily job.
2. Link the app to an Expo project so phones can get push tokens:
   ```bash
   npx eas-cli@latest login   # free Expo account
   npx eas-cli@latest init    # writes extra.eas.projectId into app.json
   ```
3. Restart the app and allow notifications when asked.

Notes: iOS simulators can't receive push notifications, so test on a real phone or the Android emulator (it needs Google Play services). Expo Go supports push notifications on SDK 52 only; later SDKs need a development build (`eas build --profile development`). For store builds, follow Expo's push credentials guide (FCM for Android, APNs for iOS).

## Building for the App Store and Play Store
```bash
npm i -g eas-cli
eas build:configure
eas build --platform all
eas submit
```
Bundle IDs are set in `app.json` (`ng.revealedword.app`). Change them if you need to.

## Project layout
```
app/(auth)/      sign in / sign up
app/(tabs)/      Home, Devotional, Bible Study, Sermons, More
app/admin/       admin editors (also protected by database rules)
app/*.tsx        attendance, prayer, announcements, detail screens
lib/             supabase client, auth context, theme (logo colours)
supabase/        database schema
```

## Ideas for later
Online giving, a Bible reader, a sermon notes field, a birthday list for admins, and offline sermon downloads.
