# Dating App Frontend

A modern React-based frontend for the dating application.

## Features

- 🔐 User authentication (Login, Register, Guest mode)
- 👤 Profile management (view, edit, upload photos)
- 💕 Discover and match with people
- 🛡️ Safety features (emergency contacts, block users, safety tips)
- 🎨 Responsive design
- ⚡ Fast development with Vite

## Getting Started

### Install Dependencies

```bash
cd frontend
npm install
```

### Run Development Server

```bash
npm run dev
```

The app will be available at `http://localhost:3000`

### Build for Production

```bash
npm run build
```

## Project Structure

```
frontend/
├── src/
│   ├── components/       # React components
│   │   ├── Login.jsx
│   │   ├── Register.jsx
│   │   ├── Profile.jsx
│   │   ├── Discover.jsx
│   │   └── Safety.jsx
│   ├── api.js           # API client
│   ├── App.jsx          # Main app component
│   ├── main.jsx         # Entry point
│   └── index.css        # Global styles
├── index.html
├── package.json
└── vite.config.js
```

## Available Pages

- **Login/Register** - User authentication
- **Discover** - Browse potential matches
- **Profile** - View and edit your profile
- **Safety** - Safety tips, emergency contacts, blocked users

## API Integration

The frontend connects to the backend API at `http://localhost:5000/api`

All API calls are configured in `src/api.js` using axios.
