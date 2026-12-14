# Northstar Academy Student Management Portal

This project follows the React + Vite + Supabase layout in the reference image. **Supabase is the backend** (database, authentication, storage, and database functions). Node.js runs the local React/Vite development tools; there is no Express/JSON-file backend in this version.

## Folder layout

```text
student-management-portal/
├── src/
│   ├── components/   # Brand, Field, Notice, PageFrame
│   ├── lib/          # Supabase client and small helpers
│   ├── pages/        # Home, student, teacher, and admin portals
│   ├── App.jsx
│   ├── main.jsx
│   └── styles.css
├── supabase/
│   ├── schema.sql
│   └── add-teachers.sql
│   └── functions/create-teacher-account/index.ts
├── .env.example
├── index.html
├── package.json
└── vite.config.js
```

## Open and connect it

1. Open the portfolio folder in VS Code, then open its `school-portal` folder.
2. In Chrome, open your Supabase project dashboard.
3. Open **SQL Editor**, paste in `supabase/schema.sql`, and run it. This creates the student tables, RLS rules, profile lookup function, and private passport-photo bucket.
4. In Supabase **Authentication → Users**, create your school admin account. Copy that account’s user ID.
5. In SQL Editor, add the account to the admin list. Replace the example UUID with the user ID you copied:

   ```sql
   insert into public.admins (user_id)
   values ('PASTE-ADMIN-USER-UUID-HERE')
   on conflict (user_id) do nothing;
   ```

6. Copy `.env.example` to `.env`. From Supabase **Project Settings → API Keys**, enter your **Project URL** and **publishable key**. This client-side project needs no secret/service-role key. Keep any secret key out of the browser and out of the source files.
7. Install Node.js 24 LTS if needed. In the VS Code terminal, run:

   ```bash
   npm install
   npm run dev
   ```

8. Open **http://localhost:5173** in Chrome.

If your Supabase project already has the earlier schema, run `supabase/student-portal.sql` once in SQL Editor to add the student profile sign-in function. Until the project URL/key are set and the required SQL has been run, Supabase actions will not work. The app does not use mock records or silently fall back to local files.

For an existing project, run `supabase/add-teachers.sql` in SQL Editor to add teacher email assignments and class-only, read-only access. Deploy `supabase/functions/create-teacher-account/index.ts` as an Edge Function. This secure function uses Supabase's built-in `SUPABASE_SECRET_KEYS` environment value; do not add a secret key to the browser app. In the admin dashboard, enter the teacher's name, email, class, and initial password. The teacher signs in at `/teacher/login` and can only view the roster for their assigned class. Only admins can edit or delete student profiles; the admin dashboard continues to show all students.

## Portal features

- Student registration collects name, surname, address, phone, gender, class (JSS1–SS3), and a JPG, PNG, or WebP passport photo up to 4 MB.
- Student IDs use name and surname, such as `ALEX-JOHNSON`; a number is added if names repeat.
- The registration confirmation shows a 12-character access code once. Copy it and share it privately with the student or guardian. Admins can issue a replacement; the old code is disabled.
- The student portal lets a student sign in with their student ID and access code to view their own name, class, gender, phone, address, and enrollment status. Passport photos remain admin-only.
- Admin pages use Supabase Auth, manage student profiles, issue replacement student portal codes, set a student active/inactive, and view passport photos.
- Teachers use a separate Supabase Auth sign-in and get a read-only roster for their assigned class. Row-level security blocks teacher accounts from changing student profiles or viewing other classes.

## How the data is protected

- The browser uses only the Supabase publishable key. Supabase RLS blocks the browser from reading student rows directly; limited database functions handle registration and verify student access before returning that student’s profile.
- Passport photos live in a private Storage bucket. Registration can upload to the incoming folder; signed-in admins can read passport photos.
- Student access codes are hashed inside the database. They are not stored in the browser as a permanent credential or shown in the admin directory.

Use sample information until your school has approved the Supabase project and who may access student details and passport photos. The homepage video, fallback image, and Google Fonts load from the internet.

## Homepage video

The home page uses a Pexels video with an Unsplash image fallback. Both need an internet connection. The source is [Classmates Studying Together by George Pak](https://www.pexels.com/video/classmates-studying-together-7969418/).
