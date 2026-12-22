# Brightside AI Literacy

A no-account learning platform for practicing AI literacy with scenario-based multiple-choice quizzes. Learners choose a topic, difficulty, and quiz length; the app generates real-world scenarios with OpenRouter and explains every answer after submission.

## Requirements

- Node.js 20.9 or later
- An OpenRouter API key

## Run locally

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local` and add your OpenRouter API key.

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000).

`OPENROUTER_MODEL` is optional and defaults to `openai/gpt-4o-mini`; any override must support OpenRouter structured outputs. The API key is used only by the server and is never sent to the browser. No sign-in or registration is required.
