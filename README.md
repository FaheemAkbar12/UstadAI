<div align="center">

# Ustaad AI · استاد اے آئی

**Learning in Urdu, Sindhi and English**

**ALIBABA HACKATHON · NATIONAL FINALIST**  
One of 100 projects selected from 16,000 ideas

[Learning experience](#learning-experience) · [Hackathon journey](#hackathon-journey) · [Local setup](#local-setup) · [Code guide](#code-guide)

</div>

## Why Ustaad AI?

I proposed Ustaad AI to help children who are still learning to read. They can speak to an Urdu assistant, practice letters and math, and choose what happens next in a story. In live classes, students can ask questions and review AI-generated notes from lecture transcripts.

### Meet Chulbuli

<a href="https://faheemakbar.me/#ask-chulbuli"><img align="right" width="115" src="https://raw.githubusercontent.com/FaheemAkbar12/FaheemAkbar12/main/assets/chulbuli.svg" alt="Chulbuli waving. Ask about Faheem’s work."></a>

Chulbuli, the parrot guide, gives spoken instructions in Urdu and English. Children can listen before each activity, earn stars and pick up where they left off.

[Ask Chulbuli about my work ↗](https://faheemakbar.me/#ask-chulbuli)

<br clear="right">

## Learning experience

### Kids · Start without an account

Follow the [local setup](#local-setup) instructions first. With the development server running, open [Kids on localhost](http://localhost:3000/kids) and enter a name. The game opens at `/kids/game`.

[View the Kids entry screen source](src/app/kids/page.tsx)

Chulbuli guides learners through a four-stage game with Urdu and English narration.

| Stage | Activity | What children practice |
| --- | --- | --- |
| 01 | English letters | Recognizing letters with spoken guidance |
| 02 | Math challenges | Solving arithmetic problems |
| 03 | Urdu letters | Recognizing Urdu characters |
| 04 | Word matching | Connecting matching words |

Children earn stars as they progress. The game saves completed activities and the current stage in browser storage, so learners can resume on the same device and browser. Clearing site data removes that progress.

Two additional experiences let children explore beyond the game. In [interactive Urdu stories](src/app/kids/stories/page.tsx), readers choose what happens next. In [kids’ chat](src/app/kids/chat/page.tsx), they can ask questions in Urdu.

### Classroom · Teach, join and review

- **Teachers** create and manage courses and start live video sessions.
- **Students** browse courses, enroll, join active classes and ask the AI assistant questions.
- **Developers** can send a transcript to [the notes endpoint](src/app/api/notes/route.ts) to generate structured study notes. It accepts text as input and can organize it with rules when AI generation is unavailable.

## Hackathon journey

<img src="https://raw.githubusercontent.com/FaheemAkbar12/FaheemAkbar12/main/assets/journey.svg" width="100%" alt="Faheem Akbar’s journey from Lansdowne Bridge in Sukkur, past Mazar-e-Quaid in Karachi, to Faisal Mosque in Islamabad">

As a computer science student at Sukkur IBA University, I wanted to make educational software easier to use for children who speak Urdu at home. I proposed the idea, built the prototype and presented our work to the judges.

| Round | Milestone |
| --- | --- |
| 01 · Idea selection | I proposed voice-guided learning as a way for children to get started before they could read instructions independently. The idea advanced to the online evaluation. |
| 02 · Online evaluation | I turned the proposal into a working prototype. The judges’ feedback was encouraging, and we qualified for the regional pitch. |
| 03 · Karachi | I pitched in person at the [National Aerospace Science and Technology Park (NASTP)](https://nastp.gov.pk/). We earned a place in the national final among **100 projects selected from 16,000 ideas**. |
| 04 · Islamabad | I delivered the final pitch at the [Pakistan-China Friendship Center in Islamabad](https://www.google.com/maps/search/?api=1&query=Pakistan-China+Friendship+Center+Islamabad), where we finished as **national runners-up**. |

## Local setup

Use Node.js 22 LTS and npm. For the classroom experience, you’ll also need MongoDB and a Daily account.

```bash
git clone https://github.com/FaheemAkbar12/UstadAI.git
cd UstadAI
npm install
```

Create `.env.local` in the repository root. Replace the example values with your own configuration and leave unused provider keys blank. Keep credentials out of version control.

```dotenv
MONGODB_URI=mongodb://127.0.0.1:27017/ustaad_ai
JWT_SECRET=replace_with_a_long_random_secret
DAILY_API_KEY=
GEMINI_API_KEY=
OPENAI_API_KEY=
```

| Configuration | Used for |
| --- | --- |
| `MONGODB_URI`, `JWT_SECRET` | Account data, courses and signed sessions |
| `DAILY_API_KEY` | Creating live video rooms |
| `GEMINI_API_KEY` | Kids’ AI chat and general Q&A |
| `OPENAI_API_KEY` | General Q&A fallback and AI-generated notes |
| `OPENAI_MODEL` | Optional OpenAI model override |

```bash
npm run dev
```

Open [localhost:3000](http://localhost:3000). Start with [Kids](http://localhost:3000/kids) to explore the game. For a classroom walkthrough, [sign up](http://localhost:3000/signup) as a teacher, create a course and start a session. Use a separate browser profile for the student account. Allow microphone and camera access for video.

Voice playback depends on the browser and installed voices. For Urdu narration, use a device with an Urdu speech voice available.

Run `npm run lint` for linting. Use `npm run build` followed by `npm start` to run a production build locally.
## 🔧 Troubleshooting

### MongoDB connection failed
- Verify that MONGODB_URI is configured correctly in `.env.local`.
- Ensure your MongoDB service is running.

### AI assistant is not responding
- Check your Gemini or OpenAI API credentials.
- Verify your API usage limits and internet connection.
- Restart the development server after updating environment variables.

### Camera or microphone not working
- Allow camera and microphone permissions in your browser.
- Check that your selected input devices are available.
- Verify your Daily API configuration.

### Urdu voice narration is unavailable.
- Check whether your device supports Urdu text-to-speech.
- Install an Urdu voice if available and restart your browser.
## Code guide

| Area | Implementation |
| --- | --- |
| Interface | Next.js App Router, React, TypeScript, Tailwind CSS and Framer Motion |
| Kids’ learning | [Stage activities](src/app/kids/game/%5Bstage%5D/page.tsx), [narration](src/lib/kids/narration.ts) and [local progress](src/lib/kids/gameProgress.ts) |
| Courses | [Teacher dashboard](src/app/teacher/page.tsx) and [student dashboard](src/app/student/page.tsx) |
| Video | [Daily integration](src/lib/daily.ts) and [live classroom](src/app/classroom/%5Bid%5D/page.tsx) |
| AI | [General Q&A](src/app/api/chat/route.ts), [kids’ chat](src/app/api/kids/chat/route.ts) and [transcript processing](src/app/api/notes/route.ts) |
| Data and authentication | [MongoDB and Mongoose](src/lib/mongodb.ts), [JWT sessions](src/lib/jwt.ts) and [login](src/app/api/auth/login/route.ts) |

**Project and pitch** · [Faheem Akbar](https://github.com/FaheemAkbar12) · [Portfolio](https://faheemakbar.me/projects.html#ustaad-ai)
