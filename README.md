# BarberPro — Salon Booking System

A React Native mobile application and Node.js backend for salon appointments, staff workflows and customer communication.

The application separates customer, barber and admin experiences, with a shared MongoDB database and Socket.io messaging.

## Workflows

| Role | Main workflows |
| --- | --- |
| Customer | Browse services and barbers, book appointments, review booking history and chat |
| Barber | Manage availability, review booking requests, view schedules and earnings |
| Admin | Manage services, customers, payments and salon settings |

Other components include role-based authentication, shared mobile UI components, booking-status updates and review data.

## Technology

| Layer | Stack |
| --- | --- |
| Mobile | React Native, Expo, Expo Router, TypeScript |
| Backend | Node.js, Express, MongoDB / Mongoose |
| Authentication | JWT and bcrypt |
| Real-time communication | Socket.io |
| Supporting integrations | Cloudinary and email dependencies are included in the backend |

## Local setup

Use a Node.js version compatible with the included dependencies, a MongoDB instance, and an Expo-compatible development environment.

### 1. Install the backend

~~~bash
git clone https://github.com/ehsanshahid522/booking_system.git
cd booking_system/Backend
npm install
~~~

Create `Backend/.env` with your own configuration:

| Variable | Purpose |
| --- | --- |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Authentication signing secret |
| `JWT_EXPIRES_IN` | Token lifetime configuration |
| `PORT` | API port; the server defaults to 5000 |
| `NODE_ENV` | Runtime environment |

Configure any additional services you intend to use according to their backend implementation. Keep real credentials out of Git.

~~~bash
npm run dev
~~~

### 2. Install and start the mobile app

In a second terminal, from the repository root:

~~~bash
cd Frontend
npm install
~~~

Set `EXPO_PUBLIC_API_URL` in `Frontend/.env` to the API address reachable from your device. For a client running on the same computer as a backend on port 5000:

~~~dotenv
EXPO_PUBLIC_API_URL=http://127.0.0.1:5000/api
~~~

**Physical phone:** replace `127.0.0.1` with your computer's reachable network address. Match the port to your backend. The fallback in `Frontend/api/client.ts` uses port 5005, so configure this value explicitly when using the backend's default port 5000.

~~~bash
npx expo start
~~~

## Backend scripts

Run these inside `Backend/`:

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the server with nodemon |
| `npm start` | Start the Node.js server |
| `npm test` | Run the included Node.js tests |

## Repository guide

| Location | Purpose |
| --- | --- |
| `Frontend/app/` | Screens and navigation |
| `Frontend/components/` | Reusable UI |
| `Frontend/api/client.ts` | API client and base URL |
| `Frontend/context/` | Shared application state |
| `Backend/src/controllers/` | Request handling |
| `Backend/src/models/` | MongoDB data models |
| `Backend/src/routes/` | API routes |
| `Backend/src/socket/` | Real-time communication |
| `Backend/tests/` | Backend tests |
| `Backend/server.js` | Server entry point |

## Contact

[Ehsan Shahid](https://ehsanshahid.online/) · [LinkedIn](https://www.linkedin.com/in/chehsanshahid/) · [Email](mailto:ehsanshahid522@gmail.com)
