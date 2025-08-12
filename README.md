# Perma-Press

Autonomous permaweb-native newsletter builder powered by AO agents, APUS (AI), RANDAO (randomness), 0rbit (web fetch), and Arweave/Irys (permanent hosting).

## Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Prerequisites](#prerequisites)
- [Environment Setup](#environment-setup)
  - [Backend Configuration](#backend-configuration)
  - [Frontend Configuration](#frontend-configuration)
  - [Arweave Wallet](#arweave-wallet)
- [Deployment](#deployment)
- [Available Commands](#available-commands)
- [Health Checks](#health-checks)

## Overview

Perma-Press is a powerful, decentralized newsletter platform that leverages the capabilities of the AO ecosystem to deliver a seamless and autonomous publishing experience. It integrates with various AO agents for AI-powered content generation, randomness, and web fetching, with all data permanently stored on Arweave.

## Architecture

The application is composed of four main services orchestrated by Docker Compose:

-   **`frontend`**: A Next.js and React application that provides the user interface for managing projects, uploading content, and interacting with the platform.
-   **`backend`**: A FastAPI application that serves as the main API, handling business logic, database interactions, and communication with the `ao-bridge`.
-   **`ao-bridge`**: A Node.js service that acts as a bridge between the backend and the AO network. It spawns and manages AO processes, proxies uploads, and polls for callbacks.
-   **`db`**: A PostgreSQL database for storing application data, such as users, projects, and newsletters.

## Prerequisites

Before you begin, ensure you have the following installed and configured:

-   **Docker and Docker Compose**: For running the application stack in a containerized environment.
-   **ArConnect**: A browser extension for interacting with the Arweave network.
-   **Node.js and npm**: For running the provided utility scripts.

## Environment Setup

### Backend Configuration

1.  Create a `.env` file in the `backend` directory by copying the example file:
    ```bash
    cp backend/.env.example backend/.env
    ```
2.  Open `backend/.env` and configure the following variables:

    -   **`SECRET_KEY`** and **`REFRESH_SECRET`**: Replace the default values with strong, unique secrets for token encryption.
    -   **`AO_APUS_PROCESS_ID`**: The process ID for your APUS AO agent.
    -   **`AO_RANDAO_PROCESS_ID`**: The process ID for your RANDAO AO agent.
    -   **`AO_ORBIT_PROCESS_ID`**: The process ID for your 0rbit AO agent.
    -   **`RESEND_API_KEY`**: If you plan to use the email-sending feature, provide your Resend API key.

### Frontend Configuration

1.  Create a `.env` file in the `frontend` directory:
    ```bash
    cp frontend/.env.example frontend/.env
    ```
2.  The `NEXT_PUBLIC_BACKEND_URL` is pre-configured for the local Docker environment and does not need to be changed.

### Arweave Wallet

The `ao-bridge` service requires an Arweave wallet to pay for data uploads.

1.  Rename the placeholder wallet file:
    ```bash
    mv ao-bridge/wallet.example.json ao-bridge/wallet.json
    ```
2.  Replace the placeholder content in `ao-bridge/wallet.json` with your actual Arweave wallet JWK.
3.  Ensure the wallet is sufficiently funded to cover transaction fees.

## Deployment

Once the environment is configured, you can deploy the application with a single command:

```bash
npm run up
```

This command will build the Docker images, start all the services, and run the necessary database migrations.

The frontend will be available at `http://localhost:3000`.

## Available Commands

The following commands are available in the `package.json` file for managing the application stack:

-   **`npm run up`**: Builds the images and starts the application.
-   **`npm run down`**: Stops the containers and removes the associated volumes.
-   **`npm run logs`**: Tails the logs for all running services.
-   **`npm run backend:migrate`**: Runs database migrations in the `backend` container.
-   **`npm run fmt`**: Formats the repository files with Prettier.
-   **`npm run test`**: Runs the backend tests.

## Health Checks

You can monitor the health of the services by accessing the following endpoints:

-   **Backend**: `http://localhost:8000/api/health`
-   **Metrics**: `http://localhost:8000/api/metrics`
-   **AO Bridge**: `http://localhost:8787/health`