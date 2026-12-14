# Revealed Word — Church App

The mobile app for Revealed Word of God Global Ministry. It runs on iOS and Android and is built with React Native (Expo) and Supabase.

## Features
**Members:**
- **Home:** greeting, today's devotional, latest sermon, recent announcements, shortcuts
- **Daily Devotional:** scripture, message, prayer and confession. Members can mark one as read (the app counts reads) and share it.
- **Sunday Scriptural Study:** weekly outline with memory verse, Bible reading, introduction, numbered points with scriptures, discussion questions and conclusion
- **Sermons:** audio player (keeps playing in the background or with the phone on silent, skip ±15s/30s) and video player, with search and audio/video filters
- **Attendance:** check in to an open service, optionally with a code announced in church. Shows your monthly and all-time totals and your history.
- **Prayer Requests:** private to the member and church leadership, with an option to stay anonymous and a status (open, prayed, answered)
- **Give:** the ministry's bank accounts for tithes, offerings and projects, with tap-to-copy account numbers
- **Ebook Store:** free and paid ebooks. To buy one, a member transfers to the ebook account and uploads a screenshot or receipt as proof. The book unlocks once an admin approves it.
- **Announcements & Events**
- **Profile:** edit your details and sign out

**Admins** (More → Admin Dashboard):
- Write, edit, delete and **schedule** devotionals. A devotional with a future date stays hidden until that day.
- Build Sunday Scriptural Study outlines (add as many points and questions as you need)
- **Bulk upload** devotionals or Sunday Scriptural Study outlines for 1, 3, 6 or 12 months: download a CSV template with the dates filled in, complete it in Excel or Google Sheets, upload it, check the preview (missing dates and errors are listed), then publish
- Manage ebooks (PDF or EPUB, optional cover, price or free), and approve or reject proofs of transfer
- Manage bank accounts for giving and for ebook payments
- **Church Settings:** the YouTube channel link (shown under Sermons → Video) and the church's contact email and phone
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
6. Run `supabase/giving_store.sql` in the SQL Editor. It adds giving, the ebook store and bulk upload.
7. Run `supabase/settings.sql` (church settings: YouTube channel and contact details).
8. Sign up in the app, then make yourself an admin by running this in the SQL Editor:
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

## Building the Android app (EAS)
For now there's a single build profile, `preview`. It makes an `.apk` you can install directly on Android phones for testers and church members while corrections are still being made. A Play Store (`production`) profile can be added once the app is ready to launch.

```bash
npx eas-cli@latest login                                   # once
npx eas-cli@latest build -p android --profile preview      # shareable APK
```
On the first build, answer **Yes** when asked to generate an Android keystore. EAS stores it for you, and every future update must be signed with the same key.

Builds run on Expo's servers. The free plan has a queue and a monthly limit. When a build finishes you get a link and a QR code to download it.

The Supabase URL and anon key are set in `eas.json`, because `.env` isn't uploaded. Both are public values. Never put the `service_role` key there.

**Push notifications in real builds.** Expo Go handles push for you, but a built app needs Firebase Cloud Messaging:
1. Create a Firebase project and add an Android app with the package name `ng.revealedword.app`.
2. Download `google-services.json` into the project root, and add `"googleServicesFile": "./google-services.json"` under `expo.android` in `app.json`.
3. In Firebase, go to Project settings → Service accounts → Generate new private key. Then run `npx eas-cli@latest credentials`, choose Android → production → Google Service Account → FCM V1, and upload the key.

**Play Store submission.** You need a Google Play developer account, which costs a one-time $25. To let `eas submit` upload builds for you, create a Google service account key with Play Console access.

## Building for iOS
Run `npx eas-cli@latest build -p ios --profile production`. You need an Apple Developer account ($99/year). EAS creates the certificates and the push key for you.

## Project layout
```
app/(auth)/      sign in / sign up
app/(tabs)/      Home, Devotional, Sunday Scriptural Study, Sermons, More
app/admin/       admin editors (also protected by database rules)
app/*.tsx        attendance, prayer, announcements, detail screens
lib/             supabase client, auth context, theme (logo colours)
supabase/        database schema
```

## Ideas for later
Online giving, a Bible reader, a sermon notes field, a birthday list for admins, and offline sermon downloads.
