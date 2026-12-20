# 🚑 RapidAid — Emergency Healthcare Dashboard

A real-time emergency healthcare dashboard for tracking **alerts, ambulances, and nearby hospitals** — with separate **patient** and **doctor** experiences. Built as a web app and packaged for **Android** with Capacitor.

![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-FFCA28?style=flat-square&logo=firebase&logoColor=black)
![Capacitor](https://img.shields.io/badge/Capacitor-119EFF?style=flat-square&logo=capacitor&logoColor=white)

## Features

- 🗺️ **Live map** of nearby hospitals and ambulances (Leaflet / React-Leaflet).
- 🚨 **Emergency alerts** — raise and track incidents in real time.
- 🚑 **Ambulance tracker** with status and location.
- 👤👨‍⚕️ **Role-based dashboards** — distinct patient and doctor views.
- 🔐 **Authentication** with Firebase (login / signup).
- 🎙️ **Voice input** via Capacitor speech recognition.
- 📊 Stats and charts (Recharts) in a clean shadcn/ui + Tailwind interface.
- 📱 **Cross-platform** — runs in the browser and builds to a native Android app.

## Tech stack

| Area | Tools |
| --- | --- |
| Frontend | React 18, TypeScript, Vite |
| UI | Tailwind CSS, shadcn/ui (Radix), Lucide icons |
| State / data | TanStack Query, React Hook Form, Zod |
| Maps | Leaflet, React-Leaflet |
| Backend / auth | Firebase |
| Mobile | Capacitor (Android) |
| Testing | Vitest, Testing Library, Playwright |

## Getting started

```bash
# install
npm install

# copy env and fill in your Firebase keys
cp .env.example .env

# run the web app
npm run dev

# build + sync the Android project
npm run build:android
npm run android      # opens Android Studio
```

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Production web build |
| `npm run build:android` | Build web + `cap sync android` |
| `npm run test` | Run the Vitest suite |
| `npm run lint` | Lint with ESLint |

## Project structure

```
src/
├── pages/        # Index, Login, Signup, PatientDashboard, DoctorDashboard, Profile, Settings
├── components/   # MapView, AmbulanceTracker, HospitalSidebar, AlertCard, StatsBar, Navbar
│   └── ui/       # shadcn/ui primitives
android/          # Capacitor Android project
```

## About

Built at KMEA Engineering College (BuildX). RapidAid explores how a lightweight, real-time dashboard can coordinate emergency response between patients, doctors and ambulances.

---

Made by [Rayyan Shajahan](https://github.com/RayyanShajahan).
