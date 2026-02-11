# Experimental Gateway API user interface

This project is a prototypical user interface for Kubernetes Gateway API resources.

## Screenshot

![Screenshot](docs/screenshot.png)

As of 2026-02-11

## Installation

1. Clone the repository
2. Make sure to use a current NodeJS version (tested with v24)
2. Install dependencies in both `frontend` and `backend` directories using `npm install`

## Usage

1. Set your current kubectl context to the cluster you want to use
2. Start the backend server using `npm run dev` in the `backend` directory
3. Start the frontend using `npm run dev` in the `frontend` directory
4. Open `http://localhost:5173/` in your browser

You should see a graph representation of your Gateway API resources. You can click on the nodes to see more details about each resource.
