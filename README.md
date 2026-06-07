# JioSaavn Explorer Web App

A clean, premium, black & white dark-themed music search and playback application built with React and Tailwind CSS, powered by the unofficial JioSaavn API.

## Project Structure

- `/frontend` - The React application providing the UI, built with Tailwind CSS.
- `/backend/jiosaavn-api-main` - The Node.js/TypeScript backend API for JioSaavn.

## Getting Started

You can run the frontend and backend locally to test, or point the frontend to a deployed backend (like Render).

### 1. Run the Backend API

```bash
cd backend/jiosaavn-api-main
npm install
npm run build
npm start &
```
The API server will run on `http://localhost:3000`.

### 2. Run the Frontend App

```bash
cd frontend
npm install
npm start &
```
The React development server will start, typically on `http://localhost:3001` (if 3000 is occupied).

### Deploying the Backend
If you are deploying the backend on a service like Render:
1. Deploy the code in `/backend/jiosaavn-api-main`.
2. Once you have your public Render URL (e.g., `https://my-jiosaavn-api.onrender.com`), create a `.env` file in the `/frontend` directory:

```env
REACT_APP_API_URL=https://my-jiosaavn-api.onrender.com
```

3. Restart the frontend server or build it for production.

## Features Included
- **Modern UI**: Black/White minimalist dark theme using Tailwind CSS.
- **Search capabilities**: Direct search query to the API.
- **Audio Playback**: Uses HTML5 Audio to play the direct stream URLs from the API.
- **Diagnostics Test Mode**: A dedicated button to print out API logs, sample data structures, and errors to the in-app and browser console.
- **Animations**: Hover effects, fade-in for search results, pulsing playback indicators, and loading skeletons.
