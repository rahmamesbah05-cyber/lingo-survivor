# Lingo Survivor — setup (about 20 minutes)
1. **Firebase**: console.firebase.google.com → Add project → Build → *Authentication* → Get started → Sign-in method → enable **Anonymous**.
2. Build → *Firestore Database* → Create database (production mode). Open the **Rules** tab, paste the contents of `firestore.rules`, click Publish.
3. Project settings (gear) → Your apps → Web (`</>`) → register app. Copy `apiKey`, `authDomain`, `projectId`, `appId`.
4. **Netlify**: push this folder to GitHub, then Netlify → Add new site → Import from Git. Build command `npm run build`, publish dir `dist`.
   In *Site configuration → Environment variables* add `VITE_FB_API_KEY`, `VITE_FB_AUTH_DOMAIN`, `VITE_FB_PROJECT_ID`, `VITE_FB_APP_ID` (see `.env.example`). Deploy.
   (Local test: copy `.env.example` to `.env`, fill it, run `npm install && npm run dev`.)
5. In Firebase → Authentication → Settings → Authorized domains, add your `xxx.netlify.app` domain.
6. Your public URL is shown in Netlify. Teacher: open it, click **Create Room**, show the QR code/room code. Players scan it and enter a nickname.

Notes: the teacher is whoever created the room, tied to that browser's anonymous Firebase login (enforced by the Firestore rules). Use the same browser/device to keep control of the room.



