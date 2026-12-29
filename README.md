# Frontend

This is the website of the Restaurant Management System, the part you open in the browser. It is built with React and Vite.

The frontend gets all its data from the backend. [Set up and start the backend](../backend/README.md) first.

## 1. What you need

- **Node.js** 22.12 or newer (20.19 or newer in version 20 also works): https://nodejs.org
- The **backend** running in another terminal

The frontend does not connect to the database itself. The database is set up in the backend.

## 2. Install the packages

Open a new terminal in the main project folder and run:

```bash
cd frontend
npm install
```

## 3. Settings (environment variables)

**You can skip this step** if the backend uses its normal port, 5000.

If you changed the backend port, create a file named `.env` in the `frontend` folder with this line. Use your own port in place of `5001`:

```
VITE_API_URL=http://localhost:5001/api
```

| Variable | What it is | Default value |
| -------- | ---------- | ------------- |
| `VITE_API_URL` | Address of the backend | `http://localhost:5000/api` |

After you change this file, stop the frontend and start it again.

## 4. Start the frontend

```bash
npm run dev
```

Keep this terminal open. To stop the frontend, press `Ctrl + C`.

## 5. Open the app and sign in

Open **http://localhost:5173** in your browser. Use one of these accounts:

| Role    | Username  | Password      |
| ------- | --------- | ------------- |
| Owner   | `owner`   | `Owner@123`   |
| Manager | `manager` | `Manager@123` |
| Cashier | `cashier` | `Cashier@123` |

Only the cashier can take orders.

These passwords are for testing only. Change them before real use (the key button in the top bar).

## All commands

| Command | What it does |
| ------- | ------------ |
| `npm install` | Installs the packages |
| `npm run dev` | Starts the frontend. The page updates when you change the code |
| `npm run build` | Creates the final version for a live website, in the `dist` folder |
| `npm run preview` | Shows the final version on your computer (run `npm run build` first) |

## Troubleshooting

| Problem | Solution |
| ------- | -------- |
| `node` or `npm` is not recognized | Install Node.js, then close the terminal and open a new one. |
| Windows PowerShell says "running scripts is disabled on this system" | Use Command Prompt instead, or type `npm.cmd` in place of `npm`. |
| `'vite' is not recognized` | Run `npm install` in the `frontend` folder. |
| `Missing script` or `Could not read package.json` | You are in the wrong folder. Go to the `frontend` folder. |
| The page does not open on port 5173 | Look at the terminal. If 5173 is busy, Vite uses another port and shows the address there. |
| "Cannot connect to the server" | Start the backend with `npm start` in the `backend` folder. If you changed its port, see step 3. |
| `Could not sign in. Has "npm run setup-db" been run?` | Run `npm run setup-db` in the `backend` folder, then start the backend again. |
| "Please sign in to continue" | Your sign-in has ended. Sign in again. |
